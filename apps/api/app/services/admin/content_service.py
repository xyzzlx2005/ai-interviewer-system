"""运营后台-内容管理服务层

职责：
- 文章 CRUD（带软删除、发布/下架）
- 分类 CRUD（支持树形结构、排序）
- 标签 CRUD
- 文章-标签关联管理
- 操作日志记录

设计要点：
- 所有查询默认过滤 is_deleted=False 的文章
- 分类支持无限级树形结构
- 操作日志通过 OperationLog模型记录
- 使用 selectinload 预加载关联数据，避免 N+1 问题
"""

import json
from datetime import datetime

from sqlalchemy import desc, func, or_, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.core.exceptions import (
    not_found_article,
    not_found_category,
    not_found_tag,
    param_duplicate,
)
from app.core.logging import logger
from app.models.article import (
    Article,
    ArticleCategory,
    ArticleTag,
    ArticleTagRelation,
)
from app.models.operation_log import OperationLog
from app.models.user import User


class AdminContentService:
    """运营后台内容管理服务"""

    # ========== 文章相关 ==========

    @staticmethod
    async def get_articles(
        db: AsyncSession,
        page: int = 1,
        page_size: int = 20,
        keyword: str | None = None,
        category_id: int | None = None,
        tag_id: int | None = None,
        status: str | None = None,
        sort_by: str = "created_at",
        sort_order: str = "desc",
    ) -> tuple[list[Article], int]:
        """获取文章列表（分页 + 筛选）

        Args:
            db: 数据库会话
            page: 页码
            page_size: 每页数量
            keyword: 搜索关键词（标题/摘要模糊匹配）
            category_id: 分类 ID 筛选
            tag_id: 标签 ID 筛选
            status: 状态筛选（draft/published）
            sort_by: 排序字段
            sort_order: 排序方向（asc/desc）

        Returns:
            (文章列表, 总数)
        """
        stmt = select(Article).where(Article.is_deleted.is_(False))

        # 关键词搜索
        if keyword:
            keyword_pattern = f"%{keyword}%"
            stmt = stmt.where(
                or_(
                    Article.title.ilike(keyword_pattern),
                    Article.summary.ilike(keyword_pattern),
                )
            )

        # 分类筛选
        if category_id is not None:
            stmt = stmt.where(Article.category_id == category_id)

        # 标签筛选
        if tag_id is not None:
            stmt = stmt.join(
                ArticleTagRelation, Article.id == ArticleTagRelation.article_id
            ).where(ArticleTagRelation.tag_id == tag_id)

        # 状态筛选
        if status:
            stmt = stmt.where(Article.status == status)

        # 统计总数
        count_stmt = select(func.count()).select_from(stmt.subquery())
        total_result = await db.execute(count_stmt)
        total = total_result.scalar() or 0

        # 排序
        sort_column = getattr(Article, sort_by, Article.created_at)
        if sort_order == "desc":
            stmt = stmt.order_by(desc(sort_column), desc(Article.id))
        else:
            stmt = stmt.order_by(sort_column, Article.id)

        # 分页 + 预加载
        stmt = stmt.options(
            selectinload(Article.tags),
            selectinload(Article.category),
        ).offset((page - 1) * page_size).limit(page_size)

        result = await db.execute(stmt)
        articles = list(result.scalars().all())

        return articles, total

    @staticmethod
    async def get_article_by_id(db: AsyncSession, article_id: int) -> Article:
        """获取文章详情

        Raises:
            AppException(NOT_FOUND_006): 文章不存在
        """
        result = await db.execute(
            select(Article)
            .options(
                selectinload(Article.tags),
                selectinload(Article.category),
            )
            .where(Article.id == article_id, Article.is_deleted.is_(False))
        )
        article = result.scalar_one_or_none()
        if article is None:
            raise not_found_article()
        return article

    @staticmethod
    async def create_article(
        db: AsyncSession,
        title: str,
        content: str,
        category_id: int,
        summary: str | None = None,
        tag_ids: list[int] | None = None,
        status: str = "draft",
        cover_image: str | None = None,
        seo_title: str | None = None,
        seo_description: str | None = None,
        admin_id: int = 0,
    ) -> Article:
        """创建文章

        Args:
            db: 数据库会话
            title: 文章标题
            content: 文章正文（Markdown）
            category_id: 分类 ID
            summary: 摘要
            tag_ids: 标签 ID 列表
            status: 状态（draft/published）
            cover_image: 封面图片
            seo_title: SEO 标题
            seo_description: SEO 描述
            admin_id: 操作人 ID

        Returns:
            创建的文章对象

        Raises:
            AppException(NOT_FOUND_007): 分类不存在
        """
        # 验证分类存在
        category = await AdminContentService._get_category_by_id(db, category_id)
        if category is None:
            raise not_found_category()

        article = Article(
            title=title,
            summary=summary,
            content_md=content,
            category_id=category_id,
            status=status,
            cover_image=cover_image,
            seo_title=seo_title,
            seo_description=seo_description,
            created_by=admin_id,
            updated_by=admin_id,
        )

        # 如果是发布状态，设置发布时间
        if status == "published":
            article.published_at = datetime.utcnow()

        db.add(article)
        await db.flush()

        # 关联标签
        if tag_ids:
            await AdminContentService._update_article_tags(
                db, article.id, tag_ids
            )

        # 更新分类文章计数
        await AdminContentService._update_category_article_count(db, category_id)

        await db.refresh(article)
        # 预加载关联数据
        result = await db.execute(
            select(Article)
            .options(
                selectinload(Article.tags),
                selectinload(Article.category),
            )
            .where(Article.id == article.id)
        )
        article = result.scalar_one()

        return article

    @staticmethod
    async def update_article(
        db: AsyncSession,
        article_id: int,
        title: str | None = None,
        content: str | None = None,
        category_id: int | None = None,
        summary: str | None = None,
        tag_ids: list[int] | None = None,
        status: str | None = None,
        cover_image: str | None = None,
        seo_title: str | None = None,
        seo_description: str | None = None,
        admin_id: int = 0,
    ) -> Article:
        """更新文章

        Args:
            db: 数据库会话
            article_id: 文章 ID
            title: 新标题
            content: 新正文
            category_id: 新分类 ID
            summary: 新摘要
            tag_ids: 新标签 ID 列表
            status: 新状态
            cover_image: 新封面图片
            seo_title: 新 SEO 标题
            seo_description: 新 SEO 描述
            admin_id: 操作人 ID

        Returns:
            更新后的文章对象

        Raises:
            AppException(NOT_FOUND_006): 文章不存在
            AppException(NOT_FOUND_007): 分类不存在
        """
        article = await AdminContentService.get_article_by_id(db, article_id)
        old_category_id = article.category_id

        # 更新字段
        if title is not None:
            article.title = title
        if summary is not None:
            article.summary = summary
        if content is not None:
            article.content_md = content
        if cover_image is not None:
            article.cover_image = cover_image
        if seo_title is not None:
            article.seo_title = seo_title
        if seo_description is not None:
            article.seo_description = seo_description
        if status is not None:
            # 如果从草稿变为发布，设置发布时间
            if article.status != "published" and status == "published":
                article.published_at = datetime.utcnow()
            article.status = status

        # 更新分类
        if category_id is not None and category_id != article.category_id:
            category = await AdminContentService._get_category_by_id(db, category_id)
            if category is None:
                raise not_found_category()
            article.category_id = category_id

        article.updated_by = admin_id

        await db.flush()

        # 更新标签关联
        if tag_ids is not None:
            await AdminContentService._update_article_tags(db, article_id, tag_ids)

        # 更新分类文章计数（如果分类变了）
        if category_id is not None and category_id != old_category_id:
            await AdminContentService._update_category_article_count(db, old_category_id)
            await AdminContentService._update_category_article_count(db, category_id)

        await db.refresh(article)
        # 预加载关联数据
        result = await db.execute(
            select(Article)
            .options(
                selectinload(Article.tags),
                selectinload(Article.category),
            )
            .where(Article.id == article.id)
        )
        article = result.scalar_one()

        return article

    @staticmethod
    async def delete_article(
        db: AsyncSession, article_id: int, admin_id: int = 0
    ) -> None:
        """软删除文章

        Raises:
            AppException(NOT_FOUND_006): 文章不存在
        """
        article = await AdminContentService.get_article_by_id(db, article_id)
        article.is_deleted = True
        article.updated_by = admin_id
        await db.flush()

        # 更新分类文章计数
        await AdminContentService._update_category_article_count(
            db, article.category_id
        )

    @staticmethod
    async def publish_article(
        db: AsyncSession, article_id: int, admin_id: int = 0
    ) -> None:
        """发布文章

        Raises:
            AppException(NOT_FOUND_006): 文章不存在
        """
        article = await AdminContentService.get_article_by_id(db, article_id)
        if article.status != "published":
            article.status = "published"
            article.published_at = datetime.utcnow()
            article.updated_by = admin_id
            await db.flush()

            # 更新分类文章计数
            await AdminContentService._update_category_article_count(
                db, article.category_id
            )

    @staticmethod
    async def unpublish_article(
        db: AsyncSession, article_id: int, admin_id: int = 0
    ) -> None:
        """下架文章（转为草稿）

        Raises:
            AppException(NOT_FOUND_006): 文章不存在
        """
        article = await AdminContentService.get_article_by_id(db, article_id)
        if article.status != "draft":
            article.status = "draft"
            article.updated_by = admin_id
            await db.flush()

            # 更新分类文章计数
            await AdminContentService._update_category_article_count(
                db, article.category_id
            )

    @staticmethod
    async def _update_article_tags(
        db: AsyncSession, article_id: int, tag_ids: list[int]
    ) -> None:
        """更新文章-标签关联

        先删除旧关联，再插入新关联。
        """
        # 删除旧关联
        await db.execute(
            ArticleTagRelation.__table__.delete().where(
                ArticleTagRelation.article_id == article_id
            )
        )

        # 插入新关联（去重）
        unique_tag_ids = list(set(tag_ids))
        for tag_id in unique_tag_ids:
            # 验证标签存在
            tag = await AdminContentService._get_tag_by_id(db, tag_id)
            if tag is None:
                continue
            relation = ArticleTagRelation(article_id=article_id, tag_id=tag_id)
            db.add(relation)

        # 更新标签的 use_count
        for tag_id in unique_tag_ids:
            await AdminContentService._update_tag_use_count(db, tag_id)

        await db.flush()

    # ========== 分类相关 ==========

    @staticmethod
    async def get_categories(db: AsyncSession) -> list[ArticleCategory]:
        """获取全部分类（按层级排序）

        Returns:
            分类列表（扁平结构，按 level + sort_order 排序）
        """
        result = await db.execute(
            select(ArticleCategory)
            .order_by(ArticleCategory.level, ArticleCategory.sort_order, ArticleCategory.id)
        )
        return list(result.scalars().all())

    @staticmethod
    async def get_category_tree(db: AsyncSession) -> list[dict]:
        """获取分类树（树形结构）

        Returns:
            分类树节点列表（顶级分类），每个节点含 children 字段
        """
        all_cats = await AdminContentService.get_categories(db)

        cat_map: dict[int, dict] = {}
        for cat in all_cats:
            cat_map[cat.id] = {
                "id": cat.id,
                "name": cat.name,
                "slug": cat.slug,
                "parent_id": cat.parent_id,
                "sort_order": cat.sort_order,
                "article_count": cat.article_count or 0,
                "children": [],
                "created_at": cat.created_at,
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
    async def _get_category_by_id(
        db: AsyncSession, category_id: int
    ) -> ArticleCategory | None:
        """根据 ID 获取分类（内部方法，不抛异常）"""
        result = await db.execute(
            select(ArticleCategory).where(ArticleCategory.id == category_id)
        )
        return result.scalar_one_or_none()

    @staticmethod
    async def create_category(
        db: AsyncSession,
        name: str,
        slug: str | None = None,
        parent_id: int | None = None,
        sort_order: int = 0,
    ) -> ArticleCategory:
        """创建分类

        Raises:
            AppException(PARAM_004): 分类名称或 slug 重复
            AppException(NOT_FOUND_007): 父分类不存在
        """
        # 检查名称是否重复（同层级下）
        existing = await db.execute(
            select(ArticleCategory).where(
                ArticleCategory.name == name,
                ArticleCategory.parent_id == parent_id,
            )
        )
        if existing.scalar_one_or_none():
            raise param_duplicate("name")

        # 检查 slug 是否重复
        if slug:
            existing_slug = await db.execute(
                select(ArticleCategory).where(ArticleCategory.slug == slug)
            )
            if existing_slug.scalar_one_or_none():
                raise param_duplicate("slug")

        # 确定层级
        level = 1
        if parent_id is not None:
            parent = await AdminContentService._get_category_by_id(db, parent_id)
            if parent is None:
                raise not_found_category()
            level = parent.level + 1

        # 如果没传 slug，用名称生成
        if not slug:
            slug = name.lower().replace(" ", "-")

        category = ArticleCategory(
            name=name,
            slug=slug,
            parent_id=parent_id,
            sort_order=sort_order,
            level=level,
        )
        db.add(category)
        await db.flush()
        await db.refresh(category)

        return category

    @staticmethod
    async def update_category(
        db: AsyncSession,
        category_id: int,
        name: str | None = None,
        slug: str | None = None,
        parent_id: int | None = None,
        sort_order: int | None = None,
    ) -> ArticleCategory:
        """更新分类

        Raises:
            AppException(NOT_FOUND_007): 分类不存在
            AppException(PARAM_004): 名称或 slug 重复
        """
        category = await AdminContentService._get_category_by_id(db, category_id)
        if category is None:
            raise not_found_category()

        # 更新名称
        if name is not None and name != category.name:
            # 检查同层级下名称是否重复
            existing = await db.execute(
                select(ArticleCategory).where(
                    ArticleCategory.name == name,
                    ArticleCategory.parent_id == category.parent_id,
                    ArticleCategory.id != category_id,
                )
            )
            if existing.scalar_one_or_none():
                raise param_duplicate("name")
            category.name = name

        # 更新 slug
        if slug is not None and slug != category.slug:
            existing_slug = await db.execute(
                select(ArticleCategory).where(
                    ArticleCategory.slug == slug,
                    ArticleCategory.id != category_id,
                )
            )
            if existing_slug.scalar_one_or_none():
                raise param_duplicate("slug")
            category.slug = slug

        # 更新父分类
        if parent_id is not None and parent_id != category.parent_id:
            # 不能设自己为父分类
            if parent_id == category_id:
                raise param_duplicate("parent_id")

            # 检查父分类存在
            new_parent = await AdminContentService._get_category_by_id(db, parent_id)
            if new_parent is None:
                raise not_found_category()

            # 检查是否会造成循环（新父分类是当前分类的子孙）
            if await AdminContentService._is_descendant(db, category_id, parent_id):
                raise param_duplicate("parent_id")

            old_parent_id = category.parent_id
            category.parent_id = parent_id
            category.level = new_parent.level + 1

            # 递归更新子分类的层级
            await AdminContentService._update_children_level(
                db, category_id, category.level
            )

            # 更新旧父分类和新父分类的文章计数（实际上不需要，因为文章计数是缓存的）
            _ = old_parent_id  # 静默未使用变量

        # 更新排序
        if sort_order is not None:
            category.sort_order = sort_order

        await db.flush()
        await db.refresh(category)

        return category

    @staticmethod
    async def delete_category(db: AsyncSession, category_id: int) -> None:
        """删除分类

        Raises:
            AppException(NOT_FOUND_007): 分类不存在
            AppException(PARAM_004): 分类下存在文章或子分类
        """
        category = await AdminContentService._get_category_by_id(db, category_id)
        if category is None:
            raise not_found_category()

        # 检查是否有子分类
        children = await db.execute(
            select(ArticleCategory).where(
                ArticleCategory.parent_id == category_id
            )
        )
        if children.scalars().first() is not None:
            raise param_duplicate("children")

        # 检查是否有文章
        article_count = await db.execute(
            select(func.count(Article.id)).where(
                Article.category_id == category_id,
                Article.is_deleted.is_(False),
                Article.status == "published",
            )
        )
        if article_count.scalar() or 0 > 0:
            raise param_duplicate("articles")

        await db.delete(category)
        await db.flush()

    @staticmethod
    async def update_category_sort(
        db: AsyncSession, category_id: int, sort_order: int
    ) -> None:
        """调整分类排序

        Raises:
            AppException(NOT_FOUND_007): 分类不存在
        """
        category = await AdminContentService._get_category_by_id(db, category_id)
        if category is None:
            raise not_found_category()

        category.sort_order = sort_order
        await db.flush()

    @staticmethod
    async def _is_descendant(
        db: AsyncSession, ancestor_id: int, descendant_id: int
    ) -> bool:
        """检查 descendant 是否是 ancestor 的子孙分类"""
        current_id = descendant_id
        visited: set[int] = set()

        while current_id is not None and current_id not in visited:
            visited.add(current_id)
            if current_id == ancestor_id:
                return True

            result = await db.execute(
                select(ArticleCategory.parent_id).where(
                    ArticleCategory.id == current_id
                )
            )
            current_id = result.scalar_one_or_none()

        return False

    @staticmethod
    async def _update_children_level(
        db: AsyncSession, parent_id: int, parent_level: int
    ) -> None:
        """递归更新子分类的层级"""
        result = await db.execute(
            select(ArticleCategory).where(ArticleCategory.parent_id == parent_id)
        )
        children = result.scalars().all()

        for child in children:
            child.level = parent_level + 1
            await AdminContentService._update_children_level(
                db, child.id, child.level
            )

    @staticmethod
    async def _update_category_article_count(
        db: AsyncSession, category_id: int
    ) -> None:
        """更新分类的文章数量缓存"""
        # 计算该分类及所有子分类的已发布文章数
        child_ids = await AdminContentService._get_all_descendant_ids(
            db, category_id
        )
        all_category_ids = [category_id] + child_ids

        count_result = await db.execute(
            select(func.count(Article.id)).where(
                Article.category_id.in_(all_category_ids),
                Article.is_deleted.is_(False),
                Article.status == "published",
            )
        )
        count = count_result.scalar() or 0

        category = await AdminContentService._get_category_by_id(db, category_id)
        if category:
            category.article_count = count

        await db.flush()

    @staticmethod
    async def _get_all_descendant_ids(
        db: AsyncSession, parent_id: int
    ) -> list[int]:
        """获取所有子孙分类的 ID"""
        result = await db.execute(
            select(ArticleCategory.id).where(
                ArticleCategory.parent_id == parent_id
            )
        )
        child_ids = [row[0] for row in result.all()]

        all_ids = list(child_ids)
        for child_id in child_ids:
            all_ids.extend(
                await AdminContentService._get_all_descendant_ids(db, child_id)
            )

        return all_ids

    # ========== 标签相关 ==========

    @staticmethod
    async def get_tags(
        db: AsyncSession,
        page: int = 1,
        page_size: int = 50,
        keyword: str | None = None,
    ) -> tuple[list[ArticleTag], int]:
        """获取标签列表（分页 + 搜索）

        Returns:
            (标签列表, 总数)
        """
        stmt = select(ArticleTag)

        if keyword:
            keyword_pattern = f"%{keyword}%"
            stmt = stmt.where(ArticleTag.name.ilike(keyword_pattern))

        # 统计总数
        count_stmt = select(func.count()).select_from(stmt.subquery())
        total_result = await db.execute(count_stmt)
        total = total_result.scalar() or 0

        # 排序 + 分页
        stmt = stmt.order_by(desc(ArticleTag.use_count), ArticleTag.id).offset(
            (page - 1) * page_size
        ).limit(page_size)

        result = await db.execute(stmt)
        tags = list(result.scalars().all())

        return tags, total

    @staticmethod
    async def _get_tag_by_id(
        db: AsyncSession, tag_id: int
    ) -> ArticleTag | None:
        """根据 ID 获取标签（内部方法，不抛异常）"""
        result = await db.execute(
            select(ArticleTag).where(ArticleTag.id == tag_id)
        )
        return result.scalar_one_or_none()

    @staticmethod
    async def create_tag(db: AsyncSession, name: str) -> ArticleTag:
        """创建标签

        Raises:
            AppException(PARAM_004): 标签名称重复
        """
        existing = await db.execute(
            select(ArticleTag).where(ArticleTag.name == name)
        )
        if existing.scalar_one_or_none():
            raise param_duplicate("name")

        slug = name.lower().replace(" ", "-")
        tag = ArticleTag(name=name, slug=slug)
        db.add(tag)
        await db.flush()
        await db.refresh(tag)

        return tag

    @staticmethod
    async def update_tag(
        db: AsyncSession, tag_id: int, name: str
    ) -> ArticleTag:
        """更新标签

        Raises:
            AppException(NOT_FOUND_008): 标签不存在
            AppException(PARAM_004): 标签名称重复
        """
        tag = await AdminContentService._get_tag_by_id(db, tag_id)
        if tag is None:
            raise not_found_tag()

        if name != tag.name:
            existing = await db.execute(
                select(ArticleTag).where(
                    ArticleTag.name == name, ArticleTag.id != tag_id
                )
            )
            if existing.scalar_one_or_none():
                raise param_duplicate("name")

            tag.name = name
            tag.slug = name.lower().replace(" ", "-")
            await db.flush()
            await db.refresh(tag)

        return tag

    @staticmethod
    async def delete_tag(db: AsyncSession, tag_id: int) -> None:
        """删除标签

        同时删除所有文章-标签关联。

        Raises:
            AppException(NOT_FOUND_008): 标签不存在
        """
        tag = await AdminContentService._get_tag_by_id(db, tag_id)
        if tag is None:
            raise not_found_tag()

        # 删除文章-标签关联
        await db.execute(
            ArticleTagRelation.__table__.delete().where(
                ArticleTagRelation.tag_id == tag_id
            )
        )

        # 删除标签
        await db.delete(tag)
        await db.flush()

    @staticmethod
    async def _update_tag_use_count(db: AsyncSession, tag_id: int) -> None:
        """更新标签的使用次数"""
        count_result = await db.execute(
            select(func.count(ArticleTagRelation.article_id)).where(
                ArticleTagRelation.tag_id == tag_id
            )
        )
        count = count_result.scalar() or 0

        tag = await AdminContentService._get_tag_by_id(db, tag_id)
        if tag:
            tag.use_count = count

    # ========== 操作日志 ==========

    @staticmethod
    async def log_operation(
        db: AsyncSession,
        admin_id: int,
        operation_type: str,
        target_type: str,
        target_id: int | None = None,
        detail: dict | None = None,
        ip_address: str | None = None,
        user_agent: str | None = None,
    ) -> None:
        """记录操作日志

        Args:
            db: 数据库会话
            admin_id: 操作人 ID
            operation_type: 操作类型（create/update/delete/publish/unpublish）
            target_type: 操作对象类型（article/category/tag）
            target_id: 操作对象 ID
            detail: 操作详情（字典，会序列化为 JSON）
            ip_address: 操作 IP
            user_agent: 浏览器 UA
        """
        try:
            detail_str = json.dumps(detail, ensure_ascii=False) if detail else None
            log = OperationLog(
                admin_id=admin_id,
                operation_type=operation_type,
                target_type=target_type,
                target_id=target_id,
                detail=detail_str,
                ip_address=ip_address,
                user_agent=user_agent,
            )
            db.add(log)
            await db.flush()
        except Exception as e:
            # 操作日志记录失败不影响主流程
            logger.warning(f"记录操作日志失败: {e}")

    # ========== 辅助方法 ==========

    @staticmethod
    async def get_author_nickname(
        db: AsyncSession, author_id: int | None
    ) -> str | None:
        """根据作者 ID 获取昵称"""
        if author_id is None:
            return None
        result = await db.execute(
            select(User.nickname).where(User.id == author_id)
        )
        return result.scalar_one_or_none()
