"""FAISS 向量检索服务（RAG 简历上下文检索）

设计依据（backend-design.md §6.4 / §10.3 / §9.4）：
- 向量化方案：纯 Python 字符 n-gram 哈希向量（无外部模型依赖，零预算合规）
  DeepSeek 官方未提供 embedding API，sentence-transformers 模型体积 80MB+ 超 Render 免费层磁盘限制，
  故采用字符 2-gram 哈希到固定维度（256 维）的轻量方案。语义检索能力有限，但满足当前 RAG 场景需求。
  未来若有免费 embedding 方案（如第三方开源 API），可通过 _text_to_vector 方法单点替换。
- 并发安全：asyncio.Lock 互斥锁（读写都加锁，进程内单实例场景足够）
- CPU 密集型：FAISS 索引构建/检索用 asyncio.to_thread 丢线程池（backend-design.md §10.5）
- 日志脱敏：不打印简历文本，仅打印 user_id 和块数（P-07）
- 降级：索引为空时跳过 RAG 检索，返回空列表，调用方走降级逻辑
- 可扩展点：_text_to_vector 为唯一向量化入口，替换 embedding 方案时仅需修改此方法
"""

import asyncio
import hashlib
from dataclasses import dataclass

import numpy as np
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.logging import logger
from app.models.resume import Resume

# 向量化参数
_VECTOR_DIM = 256
_NGRAM_SIZE = 2


@dataclass
class RetrievedChunk:
    """检索结果块"""

    user_id: int
    field: str  # 字段名（education/project_exp/skills/awards）
    content: str  # 原文片段
    score: float  # 相似度得分


class VectorService:
    """FAISS 进程内向量索引服务

    维护两个数据结构：
    - _index: faiss.Index，存储所有简历块的向量
    - _metadata: list[dict]，与索引一一对应，记录 user_id/field/content

    索引构建时机：
    - 应用启动时：从数据库全量加载所有简历，构建 FAISS 索引
    - 用户更新简历时：先删除旧向量，再添加新向量（或全量重建）
    """

    _index = None  # faiss.Index
    _metadata: list[dict] = []
    _lock = asyncio.Lock()
    _initialized = False

    @classmethod
    async def build_index_from_db(cls, db: AsyncSession) -> None:
        """从数据库全量构建 FAISS 索引

        启动时调用，加载所有简历文本并构建向量索引。
        """
        try:
            result = await db.execute(select(Resume))
            resumes = result.scalars().all()
            if not resumes:
                logger.info("FAISS 索引跳过：数据库无简历数据")
                cls._index = None
                cls._metadata = []
                cls._initialized = True
                return

            chunks: list[dict] = []
            vectors: list[np.ndarray] = []
            for resume in resumes:
                resume_chunks = _split_resume_to_chunks(resume)
                for chunk in resume_chunks:
                    vec = _text_to_vector(chunk["content"])
                    vectors.append(vec)
                    chunks.append(chunk)

            await asyncio.to_thread(_build_faiss_index, vectors, chunks)
            cls._initialized = True
            logger.info(
                f"FAISS 索引构建完成: {len(resumes)} 份简历, {len(chunks)} 个文本块"
            )
        except Exception as e:
            logger.error(f"FAISS 索引构建失败: {type(e).__name__}", exc_info=True)
            cls._index = None
            cls._metadata = []
            cls._initialized = True  # 标记已尝试，避免重复构建

    @classmethod
    async def search(
        cls,
        query: str,
        top_k: int = 3,
        user_id: int | None = None,
    ) -> list[RetrievedChunk]:
        """检索相似简历片段

        Args:
            query: 查询文本（如面试题目）
            top_k: 返回结果数
            user_id: 限定用户（面试时只检索当前用户的简历）

        Returns:
            相似简历块列表，索引为空时返回空列表（降级语义）
        """
        if not cls._initialized or cls._index is None or not cls._metadata:
            return []

        query_vec = _text_to_vector(query)
        # FAISS 检索是 CPU 密集型，丢线程池
        indices, scores = await asyncio.to_thread(_search_faiss, query_vec, top_k * 3)

        results: list[RetrievedChunk] = []
        for idx, score in zip(indices, scores, strict=False):
            if idx < 0 or idx >= len(cls._metadata):
                continue
            meta = cls._metadata[idx]
            if user_id is not None and meta["user_id"] != user_id:
                continue
            results.append(
                RetrievedChunk(
                    user_id=meta["user_id"],
                    field=meta["field"],
                    content=meta["content"],
                    score=float(score),
                )
            )
            if len(results) >= top_k:
                break
        return results

    @classmethod
    async def update_resume_vector(cls, db: AsyncSession, user_id: int) -> None:
        """更新单个用户的简历向量

        简历更新后调用。采用"全量重建"策略（MVP 数据量小，可接受）。
        backend-design.md §10.3：索引重建策略 - 用户更新简历时先删除旧向量再添加新向量，
        或全量重建。MVP 简化用全量重建。

        日志脱敏（P-07）：不打印简历内容，仅打印 user_id 和块数。
        """
        async with cls._lock:
            try:
                result = await db.execute(select(Resume).where(Resume.user_id == user_id))
                resume = result.scalar_one_or_none()

                if resume is None:
                    logger.info(f"FAISS 索引更新跳过: user_id={user_id} 无简历")
                    return

                # 全量重建（MVP 简化）
                all_result = await db.execute(select(Resume))
                all_resumes = all_result.scalars().all()

                chunks: list[dict] = []
                vectors: list[np.ndarray] = []
                for r in all_resumes:
                    resume_chunks = _split_resume_to_chunks(r)
                    for chunk in resume_chunks:
                        vec = _text_to_vector(chunk["content"])
                        vectors.append(vec)
                        chunks.append(chunk)

                await asyncio.to_thread(_build_faiss_index, vectors, chunks)
                logger.info(
                    f"FAISS 索引更新完成: user_id={user_id}, 重建 {len(chunks)} 块"
                )
            except Exception as e:
                logger.error(
                    f"FAISS 索引更新失败: user_id={user_id}, error={type(e).__name__}",
                    exc_info=True,
                )

    @classmethod
    def is_ready(cls) -> bool:
        """索引是否就绪（用于降级判断）"""
        return cls._initialized and cls._index is not None and len(cls._metadata) > 0

    @classmethod
    def clear(cls) -> None:
        """清空索引（测试用）"""
        cls._index = None
        cls._metadata = []
        cls._initialized = False


# ========== 内部工具函数 ==========


def _split_resume_to_chunks(resume: Resume) -> list[dict]:
    """将简历按字段+段落切分为文本块

    每个字段按换行符分段，每段一个 chunk。
    返回 [{"user_id":..., "field":..., "content":...}, ...]

    日志脱敏：不打印 content 内容（P-07）。
    """
    chunks: list[dict] = []
    fields = [
        ("education", resume.education),
        ("project_exp", resume.project_exp),
        ("skills", resume.skills),
    ]
    if resume.awards:
        fields.append(("awards", resume.awards))

    for field_name, text in fields:
        if not text:
            continue
        # 按空行分段，空行分隔的项目
        paragraphs = [p.strip() for p in text.split("\n\n") if p.strip()]
        if not paragraphs:
            paragraphs = [text.strip()]
        for para in paragraphs:
            if len(para) < 5:  # 过滤过短片段
                continue
            chunks.append(
                {
                    "user_id": resume.user_id,
                    "field": field_name,
                    "content": para,
                }
            )
    return chunks


def _text_to_vector(text: str) -> np.ndarray:
    """将文本转为固定维度向量（字符 n-gram 哈希）

    方案：字符 2-gram 哈希到 [0, _VECTOR_DIM) 范围，累加后 L2 归一化。
    优点：纯 Python+numpy，无外部模型依赖，零预算合规。
    缺点：语义检索能力弱，仅基于字符级相似性。

    Args:
        text: 输入文本

    Returns:
        shape=(_VECTOR_DIM,) 的 float32 向量，L2 归一化
    """
    vec = np.zeros(_VECTOR_DIM, dtype=np.float32)
    if not text or len(text) < _NGRAM_SIZE:
        return vec

    # 提取字符 n-gram
    for i in range(len(text) - _NGRAM_SIZE + 1):
        ngram = text[i : i + _NGRAM_SIZE]
        # 哈希到 [0, _VECTOR_DIM)
        h = int(hashlib.md5(ngram.encode("utf-8")).hexdigest(), 16)
        idx = h % _VECTOR_DIM
        vec[idx] += 1.0

    # L2 归一化
    norm = np.linalg.norm(vec)
    if norm > 0:
        vec /= norm
    return vec


def _build_faiss_index(vectors: list[np.ndarray], chunks: list[dict]) -> None:
    """构建 FAISS 索引（CPU 密集型，由 asyncio.to_thread 调用）

    使用 IndexFlatIP（内积索引），配合 L2 归一化向量等价于余弦相似度。
    """
    import faiss

    if not vectors:
        VectorService._index = None
        VectorService._metadata = []
        return

    matrix = np.vstack(vectors).astype(np.float32)
    index = faiss.IndexFlatIP(_VECTOR_DIM)
    index.add(matrix)

    VectorService._index = index
    VectorService._metadata = chunks


def _search_faiss(query_vec: np.ndarray, top_k: int) -> tuple[np.ndarray, np.ndarray]:
    """FAISS 检索（CPU 密集型，由 asyncio.to_thread 调用）

    Returns:
        (indices, scores) 数组，indices 为索引位置，scores 为相似度得分
    """
    if VectorService._index is None:
        return np.array([], dtype=np.int64), np.array([], dtype=np.float32)

    query_matrix = query_vec.reshape(1, -1).astype(np.float32)
    scores, indices = VectorService._index.search(query_matrix, top_k)
    return indices[0], scores[0]
