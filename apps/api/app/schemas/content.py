"""内容模块 Pydantic 请求/响应模型

对应 openapi.yaml 中的：
- PositionItem / PositionDetail
- QuestionItem
- ArticleCategory / ArticleTag / ArticleListItem / ArticleDetail
"""


from pydantic import BaseModel, Field


class PositionItem(BaseModel):
    """岗位列表项（精简）"""

    id: int = Field(..., description="岗位 ID")
    title: str = Field(..., description="岗位名称")
    category: str = Field(..., description="岗位分类")
    icon: str | None = Field(None, description="图标（emoji 或 URL）")


class PositionDetail(BaseModel):
    """岗位详情"""

    id: int = Field(..., description="岗位 ID")
    title: str = Field(..., description="岗位名称")
    category: str = Field(..., description="岗位分类")
    description: str = Field(..., description="岗位描述")
    icon: str | None = Field(None, description="图标（emoji 或 URL）")


class QuestionItem(BaseModel):
    """题目项"""

    id: int = Field(..., description="题目 ID")
    question_text: str = Field(..., description="题目内容")
    difficulty: int = Field(..., description="难度等级（1-5）", ge=1, le=5)
    question_type: str = Field(..., description="题目类型")
    keywords: list[str] | None = Field(None, description="评分关键词列表")


# ========== 文章相关模型 ==========


class ArticleTagItem(BaseModel):
    """文章标签"""

    id: int = Field(..., description="标签 ID")
    name: str = Field(..., description="标签名称")
    color: str = Field("blue", description="标签颜色")


class ArticleCategoryNode(BaseModel):
    """分类树节点（含子节点）"""

    id: int = Field(..., description="分类 ID")
    name: str = Field(..., description="分类名称")
    slug: str = Field(..., description="URL 友好标识")
    level: int = Field(..., description="层级（1/2/3）")
    description: str | None = Field(None, description="分类描述")
    icon: str | None = Field(None, description="图标")
    sort_order: int = Field(0, description="排序权重")
    children: list["ArticleCategoryNode"] = Field(default_factory=list, description="子分类列表")


class ArticleListItem(BaseModel):
    """文章列表项"""

    id: int = Field(..., description="文章 ID")
    title: str = Field(..., description="文章标题")
    summary: str | None = Field(None, description="摘要")
    category_id: int = Field(..., description="分类 ID")
    category_name: str = Field(..., description="分类名称")
    view_count: int = Field(0, description="阅读量")
    like_count: int = Field(0, description="点赞数")
    read_time_minutes: int = Field(5, description="预计阅读时间（分钟）")
    is_featured: bool = Field(False, description="是否精选")
    tags: list[ArticleTagItem] = Field(default_factory=list, description="标签列表")
    published_at: str | None = Field(None, description="发布时间")


class ArticleDetail(BaseModel):
    """文章详情"""

    id: int = Field(..., description="文章 ID")
    title: str = Field(..., description="文章标题")
    summary: str | None = Field(None, description="摘要")
    content_md: str = Field(..., description="Markdown 正文")
    category_id: int = Field(..., description="分类 ID")
    category_name: str = Field(..., description="分类名称")
    view_count: int = Field(0, description="阅读量")
    like_count: int = Field(0, description="点赞数")
    read_time_minutes: int = Field(5, description="预计阅读时间（分钟）")
    is_featured: bool = Field(False, description="是否精选")
    tags: list[ArticleTagItem] = Field(default_factory=list, description="标签列表")
    headings: list[dict] = Field(default_factory=list, description="文章目录（从 Markdown 提取）")
    published_at: str | None = Field(None, description="发布时间")


class ArticleListResponse(BaseModel):
    """文章列表分页响应"""

    items: list[ArticleListItem] = Field(..., description="文章列表")
    total: int = Field(..., description="总数")
    page: int = Field(..., description="当前页码")
    page_size: int = Field(..., description="每页数量")


class ArticleSearchResult(BaseModel):
    """文章搜索结果项"""

    id: int = Field(..., description="文章 ID")
    title: str = Field(..., description="文章标题")
    summary: str | None = Field(None, description="摘要")
    category_name: str = Field(..., description="分类名称")
    highlight: str | None = Field(None, description="搜索命中高亮片段")
    tags: list[ArticleTagItem] = Field(default_factory=list, description="标签列表")


class ArticleSearchResponse(BaseModel):
    """文章搜索响应"""

    items: list[ArticleSearchResult] = Field(..., description="搜索结果列表")
    total: int = Field(..., description="总数")
    keywords: str = Field(..., description="搜索关键词")
