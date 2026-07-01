"""内容管理路由（岗位库 + 题库 + 文章技巧库）

对应 openapi.yaml 中的端点：
- GET /api/positions — 获取岗位列表（按分类筛选）
- GET /api/positions/{position_id} — 获取岗位详情
- GET /api/questions — 按岗位获取题目列表
- GET /api/articles/categories — 获取文章分类树
- GET /api/articles/tags — 获取所有标签
- GET /api/articles — 文章列表（分页+筛选）
- GET /api/articles/search — 全文搜索
- GET /api/articles/{id} — 文章详情
- GET /api/articles/{id}/related — 相关推荐
- POST /api/articles/{id}/view — 记录阅读

分层规范：
- 所有内容接口公开访问，无需登录
- Router 层只做参数解析、调用 Service、返回响应
"""


from fastapi import APIRouter, Depends, Query
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.schemas.content import (
    ArticleCategoryNode,
    ArticleDetail,
    ArticleListItem,
    ArticleListResponse,
    ArticleSearchResponse,
    ArticleSearchResult,
    ArticleTagItem,
    PositionDetail,
    PositionItem,
    QuestionItem,
)
from app.services.content_service import ArticleService, ContentService

router = APIRouter(prefix="/api", tags=["content"])


@router.get("/positions", response_model=list[PositionItem])
async def get_positions(
    category: str | None = Query(
        None,
        description="按岗位分类筛选",
        enum=["技术", "产品", "运营", "市场", "设计", "全部"],
    ),
    db: AsyncSession = Depends(get_db),
):
    """获取岗位列表

    - 公开访问，无需登录
    - category 参数可选，传"全部"或不传表示返回所有岗位
    """
    positions = await ContentService.get_positions(db, category)
    return [
        PositionItem(
            id=p.id,
            title=p.title,
            category=p.category,
            icon=p.icon,
        )
        for p in positions
    ]


@router.get("/positions/{position_id}", response_model=PositionDetail)
async def get_position_detail(
    position_id: int,
    db: AsyncSession = Depends(get_db),
):
    """获取岗位详情

    - 公开访问，无需登录
    - 岗位不存在时返回 404（NOT_FOUND_003）
    """
    position = await ContentService.get_position_by_id(db, position_id)
    return PositionDetail(
        id=position.id,
        title=position.title,
        category=position.category,
        description=position.description,
        icon=position.icon,
    )


@router.get("/questions", response_model=list[QuestionItem])
async def get_questions(
    position_id: int = Query(..., description="岗位 ID（必填）"),
    difficulty: int | None = Query(
        None,
        description="难度等级（1-5，可选）",
        ge=1,
        le=5,
    ),
    question_type: str | None = Query(
        None,
        description="题目类型（可选）",
        enum=["技术题", "行为题", "场景题", "压力题"],
    ),
    db: AsyncSession = Depends(get_db),
):
    """按岗位获取题目列表

    - 公开访问，无需登录
    - position_id 必填，difficulty 和 question_type 可选
    - 默认按难度升序排列
    """
    questions = await ContentService.get_questions(
        db,
        position_id=position_id,
        difficulty=difficulty,
        question_type=question_type,
    )
    return [
        QuestionItem(
            id=q.id,
            question_text=q.question_text,
            difficulty=q.difficulty,
            question_type=q.question_type,
            keywords=q.keywords,
        )
        for q in questions
    ]


# ========== 文章技巧库路由 ==========


def _article_to_list_item(article) -> ArticleListItem:
    """将 Article ORM 对象转换为列表项响应模型"""
    return ArticleListItem(
        id=article.id,
        title=article.title,
        summary=article.summary,
        category_id=article.category_id,
        category_name=article.category.name if article.category else "",
        view_count=article.view_count or 0,
        like_count=article.like_count or 0,
        read_time_minutes=article.read_time_minutes or 5,
        is_featured=article.is_featured or False,
        tags=[
            ArticleTagItem(id=t.id, name=t.name, color=t.color)
            for t in article.tags
        ],
        published_at=article.published_at.isoformat() if article.published_at else None,
    )


@router.get("/articles/categories", response_model=list[ArticleCategoryNode])
async def get_article_categories(
    db: AsyncSession = Depends(get_db),
):
    """获取文章分类树（3 级结构）

    - 公开访问，无需登录
    - 返回树状结构，每个节点含 children 字段
    """
    tree = await ArticleService.get_category_tree(db)
    return tree


@router.get("/articles/tags", response_model=list[ArticleTagItem])
async def get_article_tags(
    db: AsyncSession = Depends(get_db),
):
    """获取所有文章标签

    - 公开访问，无需登录
    - 按使用次数降序排列
    """
    tags = await ArticleService.get_all_tags(db)
    return [
        ArticleTagItem(id=t.id, name=t.name, color=t.color)
        for t in tags
    ]


@router.get("/articles", response_model=ArticleListResponse)
async def get_articles(
    category_id: int | None = Query(None, description="分类 ID 筛选"),
    tag_ids: str | None = Query(
        None,
        description="标签 ID 列表（逗号分隔，AND 关系）",
    ),
    is_featured: bool | None = Query(None, description="是否精选"),
    page: int = Query(1, description="页码", ge=1),
    page_size: int = Query(10, description="每页数量", ge=1, le=50),
    db: AsyncSession = Depends(get_db),
):
    """获取文章列表（分页 + 筛选）

    - 公开访问，无需登录
    - 支持按分类、标签、精选状态筛选
    - 默认按精选优先 + 发布时间倒序排列
    """
    tag_id_list = None
    if tag_ids:
        tag_id_list = [int(t.strip()) for t in tag_ids.split(",") if t.strip().isdigit()]

    articles, total = await ArticleService.get_articles(
        db,
        category_id=category_id,
        tag_ids=tag_id_list,
        is_featured=is_featured,
        page=page,
        page_size=page_size,
    )
    return ArticleListResponse(
        items=[_article_to_list_item(a) for a in articles],
        total=total,
        page=page,
        page_size=page_size,
    )


@router.get("/articles/search", response_model=ArticleSearchResponse)
async def search_articles(
    keywords: str = Query(..., description="搜索关键词", min_length=1),
    page: int = Query(1, description="页码", ge=1),
    page_size: int = Query(10, description="每页数量", ge=1, le=50),
    db: AsyncSession = Depends(get_db),
):
    """全文搜索文章

    - 公开访问，无需登录
    - 搜索范围：标题 + 摘要 + 正文
    - SQLite 使用 LIKE 模糊匹配，PostgreSQL 可升级为 tsvector
    """
    articles, total, highlights = await ArticleService.search_articles(
        db,
        keywords=keywords,
        page=page,
        page_size=page_size,
    )
    items = []
    for i, article in enumerate(articles):
        items.append(
            ArticleSearchResult(
                id=article.id,
                title=article.title,
                summary=article.summary,
                category_name=article.category.name if article.category else "",
                highlight=highlights[i] if i < len(highlights) else None,
                tags=[
                    ArticleTagItem(id=t.id, name=t.name, color=t.color)
                    for t in article.tags
                ],
            )
        )
    return ArticleSearchResponse(
        items=items,
        total=total,
        keywords=keywords,
    )


@router.get("/articles/{article_id}", response_model=ArticleDetail)
async def get_article_detail(
    article_id: int,
    db: AsyncSession = Depends(get_db),
):
    """获取文章详情

    - 公开访问，无需登录
    - 文章不存在时返回 404（NOT_FOUND_006）
    - 返回 Markdown 正文 + 自动提取的目录结构
    """
    article = await ArticleService.get_article_by_id(db, article_id)
    headings = ArticleService.extract_headings(article.content_md or "")
    return ArticleDetail(
        id=article.id,
        title=article.title,
        summary=article.summary,
        content_md=article.content_md,
        category_id=article.category_id,
        category_name=article.category.name if article.category else "",
        view_count=article.view_count or 0,
        like_count=article.like_count or 0,
        read_time_minutes=article.read_time_minutes or 5,
        is_featured=article.is_featured or False,
        tags=[
            ArticleTagItem(id=t.id, name=t.name, color=t.color)
            for t in article.tags
        ],
        headings=headings,
        published_at=article.published_at.isoformat() if article.published_at else None,
    )


@router.get("/articles/{article_id}/related", response_model=list[ArticleListItem])
async def get_related_articles(
    article_id: int,
    limit: int = Query(5, description="返回数量", ge=1, le=10),
    db: AsyncSession = Depends(get_db),
):
    """获取相关文章推荐

    - 公开访问，无需登录
    - 策略：优先同分类且有共同标签的文章
    """
    articles = await ArticleService.get_related_articles(db, article_id, limit=limit)
    return [_article_to_list_item(a) for a in articles]


@router.post("/articles/{article_id}/view")
async def record_article_view(
    article_id: int,
    db: AsyncSession = Depends(get_db),
):
    """记录文章阅读（增加阅读量）

    - 公开访问，无需登录
    - 返回更新后的阅读量
    """
    view_count = await ArticleService.increment_view_count(db, article_id)
    await db.commit()
    return {"article_id": article_id, "view_count": view_count}
