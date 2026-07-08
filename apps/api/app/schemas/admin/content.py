"""运营后台-内容管理 Pydantic 模型

对应 openapi.yaml 中的 admin-content schemas:
- AdminArticleListResponse / AdminArticleListItem / AdminArticleDetailResponse
- AdminArticleCreateRequest / AdminArticleUpdateRequest
- AdminCategoryListResponse / AdminCategoryItem / AdminCategoryBrief
- AdminCategoryCreateRequest / AdminCategoryUpdateRequest / AdminCategorySortRequest
- AdminTagListResponse / AdminTagItem / AdminTagBrief
- AdminTagCreateRequest / AdminTagUpdateRequest
"""

from datetime import datetime

from pydantic import BaseModel, Field

# ========== 标签相关模型 ==========


class AdminTagBrief(BaseModel):
    """标签精简信息"""

    id: int
    name: str

    class Config:
        from_attributes = True


class AdminTagItem(BaseModel):
    """标签列表项"""

    id: int
    name: str = Field(..., description="标签名称")
    article_count: int = Field(0, description="引用文章数")
    created_at: datetime

    class Config:
        from_attributes = True


class AdminTagListResponse(BaseModel):
    """标签列表响应"""

    items: list[AdminTagItem]
    total: int
    page: int
    page_size: int


class AdminTagCreateRequest(BaseModel):
    """创建标签请求"""

    name: str = Field(..., description="标签名称", min_length=1, max_length=30)


class AdminTagUpdateRequest(BaseModel):
    """更新标签请求"""

    name: str = Field(..., description="标签名称", min_length=1, max_length=30)


# ========== 分类相关模型 ==========


class AdminCategoryBrief(BaseModel):
    """分类精简信息"""

    id: int
    name: str

    class Config:
        from_attributes = True


class AdminCategoryItem(BaseModel):
    """分类列表项（支持树形递归）"""

    id: int
    name: str = Field(..., description="分类名称")
    slug: str | None = Field(None, description="分类别名（URL 友好）")
    parent_id: int | None = Field(None, description="父分类 ID（顶级为 null）")
    sort_order: int = Field(0, description="排序权重")
    article_count: int = Field(0, description="文章数量")
    children: list["AdminCategoryItem"] = Field(
        default_factory=list, description="子分类（树形结构时返回）"
    )
    created_at: datetime

    class Config:
        from_attributes = True


class AdminCategoryListResponse(BaseModel):
    """分类列表响应"""

    items: list[AdminCategoryItem]


class AdminCategoryCreateRequest(BaseModel):
    """创建分类请求"""

    name: str = Field(..., description="分类名称", min_length=1, max_length=50)
    slug: str | None = Field(None, description="分类别名", max_length=50)
    parent_id: int | None = Field(None, description="父分类 ID")
    sort_order: int = Field(0, description="排序权重")


class AdminCategoryUpdateRequest(BaseModel):
    """更新分类请求"""

    name: str | None = Field(None, description="分类名称", min_length=1, max_length=50)
    slug: str | None = Field(None, description="分类别名", max_length=50)
    parent_id: int | None = Field(None, description="父分类 ID")
    sort_order: int | None = Field(None, description="排序权重")


class AdminCategorySortRequest(BaseModel):
    """调整分类排序请求"""

    sort_order: int = Field(..., description="排序权重（数值越小越靠前）")


# ========== 文章相关模型 ==========


class AdminArticleListItem(BaseModel):
    """文章列表项"""

    id: int
    title: str = Field(..., description="文章标题")
    summary: str | None = Field(None, description="文章摘要")
    category: AdminCategoryBrief
    tags: list[AdminTagBrief] = Field(default_factory=list, description="标签列表")
    status: str = Field(..., description="文章状态")
    view_count: int = Field(0, description="浏览次数")
    author: str | None = Field(None, description="作者昵称")
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True


class AdminArticleDetailResponse(BaseModel):
    """文章详情响应"""

    id: int
    title: str
    summary: str | None = None
    content: str = Field(..., description="文章正文（Markdown）")
    category_id: int
    category: AdminCategoryBrief
    tags: list[AdminTagBrief] = Field(default_factory=list)
    status: str
    view_count: int = 0
    cover_image: str | None = None
    seo_title: str | None = None
    seo_description: str | None = None
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True


class AdminArticleListResponse(BaseModel):
    """文章列表响应"""

    items: list[AdminArticleListItem]
    total: int
    page: int
    page_size: int


class AdminArticleCreateRequest(BaseModel):
    """创建文章请求"""

    title: str = Field(..., description="文章标题", min_length=1, max_length=200)
    summary: str | None = Field(None, description="文章摘要", max_length=500)
    content: str = Field(..., description="文章正文")
    category_id: int = Field(..., description="分类 ID")
    tag_ids: list[int] = Field(default_factory=list, description="标签 ID 列表")
    status: str = Field("draft", description="文章状态")
    cover_image: str | None = Field(None, description="封面图片 URL")
    seo_title: str | None = Field(None, description="SEO 标题")
    seo_description: str | None = Field(None, description="SEO 描述")


class AdminArticleUpdateRequest(BaseModel):
    """更新文章请求"""

    title: str | None = Field(None, description="文章标题", min_length=1, max_length=200)
    summary: str | None = Field(None, description="文章摘要", max_length=500)
    content: str | None = Field(None, description="文章正文")
    category_id: int | None = Field(None, description="分类 ID")
    tag_ids: list[int] | None = Field(None, description="标签 ID 列表")
    status: str | None = Field(None, description="文章状态")
    cover_image: str | None = Field(None, description="封面图片 URL")
    seo_title: str | None = Field(None, description="SEO 标题")
    seo_description: str | None = Field(None, description="SEO 描述")
