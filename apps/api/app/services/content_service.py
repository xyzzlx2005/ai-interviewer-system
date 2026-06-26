"""内容服务层（岗位库 + 题库）

职责（backend-design.md §3.2 / §4.3 / §9.5）：
- 岗位列表查询（按分类筛选）
- 岗位详情查询
- 题目列表查询（按岗位/难度/类型筛选）
- 内存题库缓存管理（启动时加载，降级兜底用）

设计要点：
- 内存题库缓存：dict[position_id, list[Question]]，启动时全量加载
- 降级抽题：按 position_id 找题目列表，random.choice() 随机抽取
- 题目去重：记录已出题 ID，避免连续抽到同一题
"""

import random

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.exceptions import not_found_position
from app.core.logging import logger
from app.models.position import Position
from app.models.question import Question


class ContentService:
    """内容管理服务"""

    @staticmethod
    async def get_positions(
        db: AsyncSession,
        category: str | None = None,
    ) -> list[Position]:
        """获取岗位列表

        Args:
            db: 数据库会话
            category: 分类筛选（可选，"全部"或 None 表示不筛选）

        Returns:
            岗位列表
        """
        stmt = select(Position).order_by(Position.id)
        if category and category != "全部":
            stmt = stmt.where(Position.category == category)

        result = await db.execute(stmt)
        return list(result.scalars().all())

    @staticmethod
    async def get_position_by_id(db: AsyncSession, position_id: int) -> Position:
        """获取岗位详情

        Raises:
            AppException(NOT_FOUND_003): 岗位不存在
        """
        result = await db.execute(select(Position).where(Position.id == position_id))
        position = result.scalar_one_or_none()
        if position is None:
            raise not_found_position()
        return position

    @staticmethod
    async def get_questions(
        db: AsyncSession,
        position_id: int,
        difficulty: int | None = None,
        question_type: str | None = None,
    ) -> list[Question]:
        """按岗位获取题目列表

        Args:
            db: 数据库会话
            position_id: 岗位 ID（必填）
            difficulty: 难度等级（1-5，可选）
            question_type: 题目类型（可选）

        Returns:
            题目列表（按难度升序）
        """
        stmt = select(Question).where(Question.position_id == position_id)
        if difficulty is not None:
            stmt = stmt.where(Question.difficulty == difficulty)
        if question_type is not None:
            stmt = stmt.where(Question.question_type == question_type)
        stmt = stmt.order_by(Question.difficulty.asc())

        result = await db.execute(stmt)
        return list(result.scalars().all())


class QuestionBankCache:
    """内存题库缓存（降级兜底用）

    设计说明（backend-design.md §9.5）：
    - 加载时机：应用启动时从 question_bank 表全量加载
    - 数据结构：dict[position_id, list[Question]]
    - 更新时机：MVP 阶段不更新（静态数据）
    - 兜底抽题：random.choice() 随机抽取，去重避免连续重复
    """

    _cache: dict[int, list[Question]] = {}
    _loaded: bool = False

    @classmethod
    async def load_from_db(cls, db: AsyncSession) -> None:
        """从数据库全量加载题库到内存

        启动时调用，构建降级缓存。
        """
        result = await db.execute(select(Question))
        questions = result.scalars().all()

        cache: dict[int, list[Question]] = {}
        for q in questions:
            cache.setdefault(q.position_id, []).append(q)

        cls._cache = cache
        cls._loaded = True
        logger.info(f"内存题库缓存加载完成: {len(questions)} 道题, {len(cache)} 个岗位")

    @classmethod
    def is_loaded(cls) -> bool:
        """缓存是否已加载"""
        return cls._loaded

    @classmethod
    def get_questions_by_position(cls, position_id: int) -> list[Question]:
        """获取指定岗位的题目列表（从缓存）"""
        return cls._cache.get(position_id, [])

    @classmethod
    def pick_random_question(
        cls,
        position_id: int,
        exclude_ids: set[int] | None = None,
    ) -> Question | None:
        """随机抽取一道题（降级兜底用）

        Args:
            position_id: 岗位 ID
            exclude_ids: 需排除的题目 ID 集合（避免重复）

        Returns:
            随机题目，无可用题目时返回 None
        """
        questions = cls._cache.get(position_id, [])
        if not questions:
            return None

        candidates = questions
        if exclude_ids:
            candidates = [q for q in questions if q.id not in exclude_ids]
            if not candidates:
                # 全部已用完，重置候选（允许重复）
                candidates = questions

        return random.choice(candidates)

    @classmethod
    def clear(cls) -> None:
        """清空缓存（测试用）"""
        cls._cache = {}
        cls._loaded = False
