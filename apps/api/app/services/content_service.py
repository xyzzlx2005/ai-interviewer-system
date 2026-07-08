"""内容服务层（岗位库 + 题库 + 文章技巧库）

职责（backend-design.md §3.2 / §4.3 / §9.5）：
- 岗位列表查询（按分类筛选）
- 岗位详情查询
- 题目列表查询（按岗位/难度/类型筛选）
- 内存题库缓存管理（启动时加载，降级兜底用）
- 文章分类树构建
- 文章列表查询（分页+筛选）
- 文章全文搜索
- 文章详情 + 目录提取
- 相关文章推荐
- 阅读计数

设计要点：
- 内存题库缓存：dict[position_id, list[Question]]，启动时全量加载
- 降级抽题：按 position_id 找题目列表，random.choice() 随机抽取
- 题目去重：记录已出题 ID，避免连续抽到同一题
- 文章搜索：SQLite 使用 LIKE，PostgreSQL 使用 tsvector（自动适配）
- 分类树：递归构建，最多 3 级
"""

import random
import re

from sqlalchemy import func, or_, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.core.exceptions import not_found_article, not_found_category, not_found_position
from app.core.logging import logger
from app.models.article import Article, ArticleCategory, ArticleTag, ArticleTagRelation
from app.models.position import Position
from app.models.question import InterviewQuestion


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
    ) -> list[InterviewQuestion]:
        """按岗位获取题目列表（面试引擎用）

        Args:
            db: 数据库会话
            position_id: 岗位 ID（必填）
            difficulty: 难度等级（1-5，可选）
            question_type: 面试场景类型（技术题/行为题/场景题/压力题，可选）

        Returns:
            题目列表（按难度升序）
        """
        stmt = (
            select(InterviewQuestion)
            .where(
                InterviewQuestion.position_id == position_id,
                InterviewQuestion.is_active,
                ~InterviewQuestion.is_deleted,
            )
        )
        if difficulty is not None:
            stmt = stmt.where(InterviewQuestion.difficulty == difficulty)
        if question_type is not None:
            stmt = stmt.where(InterviewQuestion.interview_type == question_type)
        stmt = stmt.order_by(InterviewQuestion.difficulty.asc())

        result = await db.execute(stmt)
        return list(result.scalars().all())


class QuestionBankCache:
    """内存题库缓存（降级兜底用）

    设计说明（backend-design.md §9.5）：
    - 加载时机：应用启动时从 interview_questions 表全量加载
    - 数据结构：dict[position_id, list[InterviewQuestion]]
    - 更新时机：运营后台编辑题目后可刷新
    - 兜底抽题：random.choice() 随机抽取，去重避免连续重复
    """

    _cache: dict[int, list[InterviewQuestion]] = {}
    _loaded: bool = False

    @classmethod
    async def load_from_db(cls, db: AsyncSession) -> None:
        """从数据库全量加载题库到内存

        启动时调用，构建降级缓存。
        只加载启用且未删除的题目。
        """
        stmt = select(InterviewQuestion).where(
            InterviewQuestion.is_active,
            ~InterviewQuestion.is_deleted,
        )
        result = await db.execute(stmt)
        questions = result.scalars().all()

        cache: dict[int, list[InterviewQuestion]] = {}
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
    def get_questions_by_position(cls, position_id: int) -> list[InterviewQuestion]:
        """获取指定岗位的题目列表（从缓存）"""
        return cls._cache.get(position_id, [])

    @classmethod
    def pick_random_question(
        cls,
        position_id: int,
        exclude_ids: set[int] | None = None,
    ) -> InterviewQuestion | None:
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
                candidates = questions

        return random.choice(candidates)

    @classmethod
    def clear(cls) -> None:
        """清空缓存（测试用）"""
        cls._cache = {}
        cls._loaded = False


class ArticleService:
    """文章技巧库服务"""

    @staticmethod
    async def get_category_tree(db: AsyncSession) -> list[dict]:
        """获取分类树（3 级结构）

        Returns:
            分类树节点列表（顶级分类），每个节点含 children 字段
        """
        result = await db.execute(
            select(ArticleCategory)
            .order_by(ArticleCategory.level, ArticleCategory.sort_order, ArticleCategory.id)
        )
        all_cats = result.scalars().all()

        cat_map: dict[int, dict] = {}
        for cat in all_cats:
            cat_map[cat.id] = {
                "id": cat.id,
                "name": cat.name,
                "slug": cat.slug,
                "level": cat.level,
                "description": cat.description,
                "icon": cat.icon,
                "sort_order": cat.sort_order,
                "children": [],
            }

        roots: list[dict] = []
        for cat in all_cats:
            node = cat_map[cat.id]
            if cat.parent_id is None:
                roots.append(node)
            else:
                parent = cat_map.get(cat.parent_id)
                if parent:
                    parent["children"].append(node)

        return roots

    @staticmethod
    async def get_all_tags(db: AsyncSession) -> list[ArticleTag]:
        """获取所有标签（按使用次数排序）"""
        result = await db.execute(
            select(ArticleTag).order_by(ArticleTag.use_count.desc(), ArticleTag.id)
        )
        return list(result.scalars().all())

    @staticmethod
    async def get_articles(
        db: AsyncSession,
        category_id: int | None = None,
        tag_ids: list[int] | None = None,
        is_featured: bool | None = None,
        page: int = 1,
        page_size: int = 10,
    ) -> tuple[list[Article], int]:
        """获取文章列表（分页 + 筛选）

        Args:
            db: 数据库会话
            category_id: 分类 ID 筛选（可选）
            tag_ids: 标签 ID 列表筛选（可选，AND 关系）
            is_featured: 是否精选（可选）
            page: 页码（从 1 开始）
            page_size: 每页数量

        Returns:
            (文章列表, 总数)
        """
        stmt = select(Article).where(Article.status == "published")

        if category_id is not None:
            stmt = stmt.where(Article.category_id == category_id)

        if is_featured is not None:
            stmt = stmt.where(Article.is_featured == is_featured)

        if tag_ids:
            stmt = (
                stmt.join(ArticleTagRelation, Article.id == ArticleTagRelation.article_id)
                .where(ArticleTagRelation.tag_id.in_(tag_ids))
                .group_by(Article.id)
                .having(func.count(ArticleTagRelation.tag_id) == len(tag_ids))
            )

        count_stmt = select(func.count()).select_from(stmt.subquery())
        total_result = await db.execute(count_stmt)
        total = total_result.scalar_one()

        stmt = (
            stmt.options(selectinload(Article.tags), selectinload(Article.category))
            .order_by(Article.is_featured.desc(), Article.published_at.desc(), Article.id.desc())
            .offset((page - 1) * page_size)
            .limit(page_size)
        )
        result = await db.execute(stmt)
        articles = list(result.scalars().all())

        return articles, total

    @staticmethod
    async def search_articles(
        db: AsyncSession,
        keywords: str,
        page: int = 1,
        page_size: int = 10,
    ) -> tuple[list[Article], int, list[str]]:
        """全文搜索文章

        SQLite 使用 LIKE 模糊匹配，PostgreSQL 可升级为 tsvector。

        Args:
            db: 数据库会话
            keywords: 搜索关键词
            page: 页码
            page_size: 每页数量

        Returns:
            (文章列表, 总数, 高亮片段列表)
        """
        if not keywords.strip():
            return [], 0, []

        like_pattern = f"%{keywords}%"

        stmt = select(Article).where(
            Article.status == "published",
            or_(
                Article.title.like(like_pattern),
                Article.summary.like(like_pattern),
                Article.content_md.like(like_pattern),
            ),
        )

        count_stmt = select(func.count()).select_from(stmt.subquery())
        total_result = await db.execute(count_stmt)
        total = total_result.scalar_one()

        stmt = stmt.options(selectinload(Article.tags), selectinload(Article.category)).order_by(
            Article.is_featured.desc(), Article.published_at.desc()
        )
        stmt = stmt.offset((page - 1) * page_size).limit(page_size)
        result = await db.execute(stmt)
        articles = list(result.scalars().all())

        highlights = []
        for article in articles:
            highlight = ArticleService._extract_highlight(
                article.content_md or article.summary or "", keywords
            )
            highlights.append(highlight)

        return articles, total, highlights

    @staticmethod
    def _extract_highlight(content: str, keywords: str, max_length: int = 150) -> str:
        """从内容中提取搜索命中的高亮片段"""
        idx = content.find(keywords)
        if idx == -1:
            return content[:max_length] + "..." if len(content) > max_length else content

        start = max(0, idx - 50)
        end = min(len(content), idx + len(keywords) + 100)
        snippet = content[start:end]
        if start > 0:
            snippet = "..." + snippet
        if end < len(content):
            snippet = snippet + "..."
        return snippet

    @staticmethod
    async def get_article_by_id(db: AsyncSession, article_id: int) -> Article:
        """获取文章详情

        Raises:
            AppException(NOT_FOUND_006): 文章不存在
        """
        result = await db.execute(
            select(Article)
            .options(selectinload(Article.tags), selectinload(Article.category))
            .where(Article.id == article_id, Article.status == "published")
        )
        article = result.scalar_one_or_none()
        if article is None:
            raise not_found_article()
        return article

    @staticmethod
    async def get_related_articles(
        db: AsyncSession, article_id: int, limit: int = 5
    ) -> list[Article]:
        """获取相关文章（基于同分类 + 同标签）

        策略：同分类文章按精选优先、发布时间倒序排列。
        """
        article = await ArticleService.get_article_by_id(db, article_id)

        stmt = (
            select(Article)
            .where(
                Article.status == "published",
                Article.id != article_id,
                Article.category_id == article.category_id,
            )
            .options(selectinload(Article.tags), selectinload(Article.category))
            .order_by(
                Article.is_featured.desc(),
                Article.published_at.desc(),
                Article.id.desc(),
            )
            .limit(limit)
        )

        result = await db.execute(stmt)
        return list(result.scalars().all())

    @staticmethod
    async def increment_view_count(db: AsyncSession, article_id: int) -> int:
        """增加文章阅读量

        Returns:
            更新后的阅读量
        """
        article = await ArticleService.get_article_by_id(db, article_id)
        article.view_count = (article.view_count or 0) + 1
        await db.flush()
        return article.view_count

    @staticmethod
    def extract_headings(content_md: str) -> list[dict]:
        """从 Markdown 内容中提取标题结构（用于文章目录）

        仅提取 h1~h3 标题，返回层级、文本、锚点 ID。
        """
        headings = []
        pattern = re.compile(r"^(#{1,3})\s+(.+)$", re.MULTILINE)

        for match in pattern.finditer(content_md):
            level = len(match.group(1))
            text = match.group(2).strip()
            anchor = re.sub(r"[^\w\u4e00-\u9fa5]+", "-", text.lower()).strip("-")
            headings.append({"level": level, "text": text, "anchor": anchor})

        return headings

    @staticmethod
    async def get_category_by_slug(db: AsyncSession, slug: str) -> ArticleCategory:
        """根据 slug 获取分类

        Raises:
            AppException(NOT_FOUND_007): 分类不存在
        """
        result = await db.execute(
            select(ArticleCategory).where(ArticleCategory.slug == slug)
        )
        category = result.scalar_one_or_none()
        if category is None:
            raise not_found_category()
        return category
