"""运营后台-内容管理路由

对应 openapi.yaml 中的 admin-content 端点：
- GET /api/admin/content/articles - 文章列表
- GET /api/admin/content/articles/{id} - 文章详情
- POST /api/admin/content/articles - 创建文章
- PUT /api/admin/content/articles/{id} - 更新文章
- DELETE /api/admin/content/articles/{id} - 删除文章
- PATCH /api/admin/content/articles/{id}/publish - 发布文章
- PATCH /api/admin/content/articles/{id}/draft - 下架文章（转为草稿）
- GET /api/admin/content/categories - 分类列表
- POST /api/admin/content/categories - 创建分类
- PUT /api/admin/content/categories/{id} - 更新分类
- DELETE /api/admin/content/categories/{id} - 删除分类
- PATCH /api/admin/content/categories/{id}/sort - 调整分类排序
- GET /api/admin/content/tags - 标签列表
- POST /api/admin/content/tags - 创建标签
- PUT /api/admin/content/tags/{id} - 更新标签
- DELETE /api/admin/content/tags/{id} - 删除标签

分层规范：
- 所有后台接口需校验 admin 角色
- Router 层只做参数解析、调用 Service、返回响应
- 关键操作记录操作日志
"""

from fastapi import APIRouter, Depends, Query, Request, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.dependencies import CurrentUser, get_current_admin
from app.schemas.admin import (
    AdminArticleCreateRequest,
    AdminArticleDetailResponse,
    AdminArticleListItem,
    AdminArticleListResponse,
    AdminArticleUpdateRequest,
    AdminCategoryBrief,
    AdminCategoryCreateRequest,
    AdminCategoryItem,
    AdminCategoryListResponse,
    AdminCategorySortRequest,
    AdminCategoryUpdateRequest,
    AdminTagBrief,
    AdminTagCreateRequest,
    AdminTagItem,
    AdminTagListResponse,
    AdminTagUpdateRequest,
)
from app.services.admin.content_service import AdminContentService

router = APIRouter(prefix="/api/admin/content", tags=["admin-content"])


# ========== 文章相关路由 ==========


def _article_to_list_item(article, author_nickname: str | None = None) -> AdminArticleListItem:
    """将 Article ORM 对象转换为列表项响应模型"""
    return AdminArticleListItem(
        id=article.id,
        title=article.title,
        summary=article.summary,
        category=AdminCategoryBrief(
            id=article.category.id if article.category else 0,
            name=article.category.name if article.category else "",
        ),
        tags=[
            AdminTagBrief(id=t.id, name=t.name)
            for t in article.tags
        ],
        status=article.status or "draft",
        view_count=article.view_count or 0,
        author=author_nickname,
        created_at=article.created_at,
        updated_at=article.updated_at,
    )


def _article_to_detail(article) -> AdminArticleDetailResponse:
    """将 Article ORM 对象转换为详情响应模型"""
    return AdminArticleDetailResponse(
        id=article.id,
        title=article.title,
        summary=article.summary,
        content=article.content_md or "",
        category_id=article.category_id,
        category=AdminCategoryBrief(
            id=article.category.id if article.category else 0,
            name=article.category.name if article.category else "",
        ),
        tags=[
            AdminTagBrief(id=t.id, name=t.name)
            for t in article.tags
        ],
        status=article.status or "draft",
        view_count=article.view_count or 0,
        cover_image=article.cover_image,
        seo_title=article.seo_title,
        seo_description=article.seo_description,
        created_at=article.created_at,
        updated_at=article.updated_at,
    )


@router.get("/articles", response_model=AdminArticleListResponse)
async def get_articles(
    page: int = Query(1, ge=1, description="页码（从 1 开始）"),
    page_size: int = Query(20, ge=1, le=100, description="每页数量"),
    keyword: str | None = Query(None, description="搜索关键词（标题/摘要模糊匹配）"),
    category_id: int | None = Query(None, description="按分类 ID 筛选"),
    tag_id: int | None = Query(None, description="按标签 ID 筛选"),
    status: str | None = Query(None, description="按状态筛选"),
    sort_by: str = Query("created_at", description="排序字段"),
    sort_order: str = Query("desc", description="排序方向"),
    current_user: CurrentUser = Depends(get_current_admin),
    db: AsyncSession = Depends(get_db),
):
    """获取文章列表（分页/搜索/筛选）

    - 需要 admin 权限
    - 支持关键词搜索、分类筛选、标签筛选、状态筛选
    - 默认按创建时间倒序排列
    """
    articles, total = await AdminContentService.get_articles(
        db,
        page=page,
        page_size=page_size,
        keyword=keyword,
        category_id=category_id,
        tag_id=tag_id,
        status=status,
        sort_by=sort_by,
        sort_order=sort_order,
    )

    items = []
    for article in articles:
        author_nickname = await AdminContentService.get_author_nickname(
            db, article.author_id
        )
        items.append(_article_to_list_item(article, author_nickname))

    return AdminArticleListResponse(
        items=items,
        total=total,
        page=page,
        page_size=page_size,
    )


@router.get("/articles/{article_id}", response_model=AdminArticleDetailResponse)
async def get_article_detail(
    article_id: int,
    current_user: CurrentUser = Depends(get_current_admin),
    db: AsyncSession = Depends(get_db),
):
    """获取文章详情

    - 需要 admin 权限
    - 文章不存在时返回 404（NOT_FOUND_006）
    """
    article = await AdminContentService.get_article_by_id(db, article_id)
    return _article_to_detail(article)


@router.post(
    "/articles",
    response_model=AdminArticleDetailResponse,
    status_code=status.HTTP_201_CREATED,
)
async def create_article(
    request: Request,
    article_data: AdminArticleCreateRequest,
    current_user: CurrentUser = Depends(get_current_admin),
    db: AsyncSession = Depends(get_db),
):
    """创建新文章

    - 需要 admin 权限
    - 默认为草稿状态
    - 记录操作日志
    """
    article = await AdminContentService.create_article(
        db,
        title=article_data.title,
        content=article_data.content,
        category_id=article_data.category_id,
        summary=article_data.summary,
        tag_ids=article_data.tag_ids,
        status=article_data.status,
        cover_image=article_data.cover_image,
        seo_title=article_data.seo_title,
        seo_description=article_data.seo_description,
        admin_id=current_user.user_id,
    )

    # 记录操作日志
    ip = request.client.host if request.client else None
    user_agent = request.headers.get("user-agent")
    await AdminContentService.log_operation(
        db,
        admin_id=current_user.user_id,
        operation_type="create",
        target_type="article",
        target_id=article.id,
        detail={"title": article_data.title},
        ip_address=ip,
        user_agent=user_agent,
    )

    await db.commit()
    return _article_to_detail(article)


@router.put("/articles/{article_id}", response_model=AdminArticleDetailResponse)
async def update_article(
    request: Request,
    article_id: int,
    article_data: AdminArticleUpdateRequest,
    current_user: CurrentUser = Depends(get_current_admin),
    db: AsyncSession = Depends(get_db),
):
    """更新文章

    - 需要 admin 权限
    - 支持部分更新（只更新传入的字段）
    - 记录操作日志
    """
    article = await AdminContentService.update_article(
        db,
        article_id=article_id,
        title=article_data.title,
        content=article_data.content,
        category_id=article_data.category_id,
        summary=article_data.summary,
        tag_ids=article_data.tag_ids,
        status=article_data.status,
        cover_image=article_data.cover_image,
        seo_title=article_data.seo_title,
        seo_description=article_data.seo_description,
        admin_id=current_user.user_id,
    )

    # 记录操作日志
    ip = request.client.host if request.client else None
    user_agent = request.headers.get("user-agent")
    await AdminContentService.log_operation(
        db,
        admin_id=current_user.user_id,
        operation_type="update",
        target_type="article",
        target_id=article_id,
        detail={"fields_updated": article_data.model_dump(exclude_none=True).keys()},
        ip_address=ip,
        user_agent=user_agent,
    )

    await db.commit()
    return _article_to_detail(article)


@router.delete("/articles/{article_id}")
async def delete_article(
    request: Request,
    article_id: int,
    current_user: CurrentUser = Depends(get_current_admin),
    db: AsyncSession = Depends(get_db),
):
    """删除文章（软删除）

    - 需要 admin 权限
    - 软删除，保留记录
    - 记录操作日志
    """
    await AdminContentService.delete_article(
        db, article_id, admin_id=current_user.user_id
    )

    # 记录操作日志
    ip = request.client.host if request.client else None
    user_agent = request.headers.get("user-agent")
    await AdminContentService.log_operation(
        db,
        admin_id=current_user.user_id,
        operation_type="delete",
        target_type="article",
        target_id=article_id,
        ip_address=ip,
        user_agent=user_agent,
    )

    await db.commit()
    return {"message": "文章删除成功"}


@router.patch("/articles/{article_id}/publish")
async def publish_article(
    request: Request,
    article_id: int,
    current_user: CurrentUser = Depends(get_current_admin),
    db: AsyncSession = Depends(get_db),
):
    """发布文章

    - 需要 admin 权限
    - 将文章状态从草稿改为已发布
    - 记录操作日志
    """
    await AdminContentService.publish_article(
        db, article_id, admin_id=current_user.user_id
    )

    # 记录操作日志
    ip = request.client.host if request.client else None
    user_agent = request.headers.get("user-agent")
    await AdminContentService.log_operation(
        db,
        admin_id=current_user.user_id,
        operation_type="publish",
        target_type="article",
        target_id=article_id,
        ip_address=ip,
        user_agent=user_agent,
    )

    await db.commit()
    return {"message": "文章发布成功"}


@router.patch("/articles/{article_id}/draft")
async def unpublish_article(
    request: Request,
    article_id: int,
    current_user: CurrentUser = Depends(get_current_admin),
    db: AsyncSession = Depends(get_db),
):
    """下架文章（转为草稿）

    - 需要 admin 权限
    - 将已发布的文章转为草稿状态
    - 记录操作日志
    """
    await AdminContentService.unpublish_article(
        db, article_id, admin_id=current_user.user_id
    )

    # 记录操作日志
    ip = request.client.host if request.client else None
    user_agent = request.headers.get("user-agent")
    await AdminContentService.log_operation(
        db,
        admin_id=current_user.user_id,
        operation_type="unpublish",
        target_type="article",
        target_id=article_id,
        ip_address=ip,
        user_agent=user_agent,
    )

    await db.commit()
    return {"message": "文章已下架"}


# ========== 分类相关路由 ==========


def _category_to_item(cat_dict: dict) -> AdminCategoryItem:
    """将分类字典（树形）转换为响应模型"""
    children = [_category_to_item(child) for child in cat_dict.get("children", [])]
    return AdminCategoryItem(
        id=cat_dict["id"],
        name=cat_dict["name"],
        slug=cat_dict.get("slug"),
        parent_id=cat_dict.get("parent_id"),
        sort_order=cat_dict.get("sort_order", 0),
        article_count=cat_dict.get("article_count", 0),
        children=children,
        created_at=cat_dict["created_at"],
    )


@router.get("/categories", response_model=AdminCategoryListResponse)
async def get_categories(
    current_user: CurrentUser = Depends(get_current_admin),
    db: AsyncSession = Depends(get_db),
):
    """获取文章分类列表（树形结构）

    - 需要 admin 权限
    - 返回树形结构，支持多级分类
    """
    tree = await AdminContentService.get_category_tree(db)
    items = [_category_to_item(node) for node in tree]
    return AdminCategoryListResponse(items=items)


@router.post(
    "/categories",
    response_model=AdminCategoryItem,
    status_code=status.HTTP_201_CREATED,
)
async def create_category(
    request: Request,
    category_data: AdminCategoryCreateRequest,
    current_user: CurrentUser = Depends(get_current_admin),
    db: AsyncSession = Depends(get_db),
):
    """创建文章分类

    - 需要 admin 权限
    - 支持创建多级分类
    - 记录操作日志
    """
    category = await AdminContentService.create_category(
        db,
        name=category_data.name,
        slug=category_data.slug,
        parent_id=category_data.parent_id,
        sort_order=category_data.sort_order,
    )

    # 记录操作日志
    ip = request.client.host if request.client else None
    user_agent = request.headers.get("user-agent")
    await AdminContentService.log_operation(
        db,
        admin_id=current_user.user_id,
        operation_type="create",
        target_type="category",
        target_id=category.id,
        detail={"name": category_data.name},
        ip_address=ip,
        user_agent=user_agent,
    )

    await db.commit()

    # 返回树形结构中的单节点
    return AdminCategoryItem(
        id=category.id,
        name=category.name,
        slug=category.slug,
        parent_id=category.parent_id,
        sort_order=category.sort_order,
        article_count=category.article_count or 0,
        children=[],
        created_at=category.created_at,
    )


@router.put("/categories/{category_id}", response_model=AdminCategoryItem)
async def update_category(
    request: Request,
    category_id: int,
    category_data: AdminCategoryUpdateRequest,
    current_user: CurrentUser = Depends(get_current_admin),
    db: AsyncSession = Depends(get_db),
):
    """更新文章分类

    - 需要 admin 权限
    - 支持部分更新
    - 记录操作日志
    """
    category = await AdminContentService.update_category(
        db,
        category_id=category_id,
        name=category_data.name,
        slug=category_data.slug,
        parent_id=category_data.parent_id,
        sort_order=category_data.sort_order,
    )

    # 记录操作日志
    ip = request.client.host if request.client else None
    user_agent = request.headers.get("user-agent")
    await AdminContentService.log_operation(
        db,
        admin_id=current_user.user_id,
        operation_type="update",
        target_type="category",
        target_id=category_id,
        detail={"fields_updated": category_data.model_dump(exclude_none=True).keys()},
        ip_address=ip,
        user_agent=user_agent,
    )

    await db.commit()

    return AdminCategoryItem(
        id=category.id,
        name=category.name,
        slug=category.slug,
        parent_id=category.parent_id,
        sort_order=category.sort_order,
        article_count=category.article_count or 0,
        children=[],
        created_at=category.created_at,
    )


@router.delete("/categories/{category_id}")
async def delete_category(
    request: Request,
    category_id: int,
    current_user: CurrentUser = Depends(get_current_admin),
    db: AsyncSession = Depends(get_db),
):
    """删除文章分类

    - 需要 admin 权限
    - 若分类下存在文章或子分类，需先处理
    - 记录操作日志
    """
    await AdminContentService.delete_category(db, category_id)

    # 记录操作日志
    ip = request.client.host if request.client else None
    user_agent = request.headers.get("user-agent")
    await AdminContentService.log_operation(
        db,
        admin_id=current_user.user_id,
        operation_type="delete",
        target_type="category",
        target_id=category_id,
        ip_address=ip,
        user_agent=user_agent,
    )

    await db.commit()
    return {"message": "分类删除成功"}


@router.patch("/categories/{category_id}/sort")
async def update_category_sort(
    request: Request,
    category_id: int,
    sort_data: AdminCategorySortRequest,
    current_user: CurrentUser = Depends(get_current_admin),
    db: AsyncSession = Depends(get_db),
):
    """调整分类排序

    - 需要 admin 权限
    - 数值越小越靠前
    """
    await AdminContentService.update_category_sort(
        db, category_id, sort_data.sort_order
    )

    # 记录操作日志
    ip = request.client.host if request.client else None
    user_agent = request.headers.get("user-agent")
    await AdminContentService.log_operation(
        db,
        admin_id=current_user.user_id,
        operation_type="update",
        target_type="category",
        target_id=category_id,
        detail={"sort_order": sort_data.sort_order},
        ip_address=ip,
        user_agent=user_agent,
    )

    await db.commit()
    return {"message": "排序更新成功"}


# ========== 标签相关路由 ==========


@router.get("/tags", response_model=AdminTagListResponse)
async def get_tags(
    page: int = Query(1, ge=1, description="页码"),
    page_size: int = Query(50, ge=1, le=200, description="每页数量"),
    keyword: str | None = Query(None, description="搜索关键词"),
    current_user: CurrentUser = Depends(get_current_admin),
    db: AsyncSession = Depends(get_db),
):
    """获取文章标签列表

    - 需要 admin 权限
    - 支持分页和搜索
    - 按使用次数降序排列
    """
    tags, total = await AdminContentService.get_tags(
        db,
        page=page,
        page_size=page_size,
        keyword=keyword,
    )

    items = [
        AdminTagItem(
            id=tag.id,
            name=tag.name,
            article_count=tag.use_count or 0,
            created_at=tag.created_at,
        )
        for tag in tags
    ]

    return AdminTagListResponse(
        items=items,
        total=total,
        page=page,
        page_size=page_size,
    )


@router.get("/tags/all", response_model=AdminTagListResponse)
async def get_all_tags(
    current_user: CurrentUser = Depends(get_current_admin),
    db: AsyncSession = Depends(get_db),
):
    """获取所有文章标签（不分页）

    - 需要 admin 权限
    - 返回所有标签，用于下拉选择等场景
    """
    tags, total = await AdminContentService.get_tags(
        db,
        page=1,
        page_size=500,
    )

    items = [
        AdminTagItem(
            id=tag.id,
            name=tag.name,
            article_count=tag.use_count or 0,
            created_at=tag.created_at,
        )
        for tag in tags
    ]

    return AdminTagListResponse(
        items=items,
        total=total,
        page=1,
        page_size=500,
    )


@router.post(
    "/tags",
    response_model=AdminTagItem,
    status_code=status.HTTP_201_CREATED,
)
async def create_tag(
    request: Request,
    tag_data: AdminTagCreateRequest,
    current_user: CurrentUser = Depends(get_current_admin),
    db: AsyncSession = Depends(get_db),
):
    """创建文章标签

    - 需要 admin 权限
    - 标签名称不可重复
    - 记录操作日志
    """
    tag = await AdminContentService.create_tag(db, name=tag_data.name)

    # 记录操作日志
    ip = request.client.host if request.client else None
    user_agent = request.headers.get("user-agent")
    await AdminContentService.log_operation(
        db,
        admin_id=current_user.user_id,
        operation_type="create",
        target_type="tag",
        target_id=tag.id,
        detail={"name": tag_data.name},
        ip_address=ip,
        user_agent=user_agent,
    )

    await db.commit()

    return AdminTagItem(
        id=tag.id,
        name=tag.name,
        article_count=tag.use_count or 0,
        created_at=tag.created_at,
    )


@router.put("/tags/{tag_id}", response_model=AdminTagItem)
async def update_tag(
    request: Request,
    tag_id: int,
    tag_data: AdminTagUpdateRequest,
    current_user: CurrentUser = Depends(get_current_admin),
    db: AsyncSession = Depends(get_db),
):
    """更新文章标签

    - 需要 admin 权限
    - 标签名称不可重复
    - 记录操作日志
    """
    tag = await AdminContentService.update_tag(
        db, tag_id=tag_id, name=tag_data.name
    )

    # 记录操作日志
    ip = request.client.host if request.client else None
    user_agent = request.headers.get("user-agent")
    await AdminContentService.log_operation(
        db,
        admin_id=current_user.user_id,
        operation_type="update",
        target_type="tag",
        target_id=tag_id,
        detail={"name": tag_data.name},
        ip_address=ip,
        user_agent=user_agent,
    )

    await db.commit()

    return AdminTagItem(
        id=tag.id,
        name=tag.name,
        article_count=tag.use_count or 0,
        created_at=tag.created_at,
    )


@router.delete("/tags/{tag_id}")
async def delete_tag(
    request: Request,
    tag_id: int,
    current_user: CurrentUser = Depends(get_current_admin),
    db: AsyncSession = Depends(get_db),
):
    """删除文章标签

    - 需要 admin 权限
    - 同时删除所有文章-标签关联
    - 记录操作日志
    """
    await AdminContentService.delete_tag(db, tag_id)

    # 记录操作日志
    ip = request.client.host if request.client else None
    user_agent = request.headers.get("user-agent")
    await AdminContentService.log_operation(
        db,
        admin_id=current_user.user_id,
        operation_type="delete",
        target_type="tag",
        target_id=tag_id,
        ip_address=ip,
        user_agent=user_agent,
    )

    await db.commit()
    return {"message": "标签删除成功"}
