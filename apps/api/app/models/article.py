"""文章相关数据模型

包含：
- ArticleCategory: 分类树（自关联 parent_id）
- Article: 文章主表
- ArticleTag: 标签字典
- ArticleTagRelation: 文章-标签多对多关联
"""

from sqlalchemy import (
    Boolean,
    Column,
    DateTime,
    ForeignKey,
    Index,
    Integer,
    String,
    Text,
    func,
)
from sqlalchemy.orm import relationship

from app.core.database import Base


class ArticleCategory(Base):
    """文章分类表（支持 N 级分类树）"""

    __tablename__ = "article_categories"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(50), nullable=False, comment="分类名称")
    slug = Column(String(50), unique=True, nullable=False, comment="URL 友好标识")
    parent_id = Column(
        Integer,
        ForeignKey("article_categories.id"),
        nullable=True,
        comment="父分类 ID（NULL 为顶级）",
    )
    description = Column(String(200), nullable=True, comment="分类描述")
    icon = Column(String(30), nullable=True, comment="图标名称")
    sort_order = Column(Integer, default=0, comment="排序权重")
    level = Column(Integer, nullable=False, comment="层级（1/2/3）")
    is_active = Column(Boolean, default=True, comment="是否启用")
    article_count = Column(Integer, default=0, comment="文章数量（缓存）")
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(
        DateTime(timezone=True), server_default=func.now(), onupdate=func.now()
    )

    parent = relationship("ArticleCategory", remote_side=[id], back_populates="children")
    children = relationship(
        "ArticleCategory", back_populates="parent", order_by="ArticleCategory.sort_order"
    )
    articles = relationship("Article", back_populates="category")

    __table_args__ = (
        Index("idx_article_category_parent", "parent_id"),
        Index("idx_article_category_sort", "sort_order"),
        Index("idx_article_category_active", "is_active"),
    )

    def __repr__(self):
        return f"<ArticleCategory(id={self.id}, name={self.name})>"


class Article(Base):
    """文章主表"""

    __tablename__ = "articles"

    id = Column(Integer, primary_key=True, index=True)
    title = Column(String(200), nullable=False, comment="文章标题")
    slug = Column(String(200), unique=True, nullable=True, comment="URL 友好标识")
    summary = Column(String(500), nullable=True, comment="摘要")
    content_md = Column(Text, nullable=False, comment="Markdown 正文内容")
    cover_image = Column(String(500), nullable=True, comment="封面图片 URL")
    category_id = Column(
        Integer,
        ForeignKey("article_categories.id"),
        nullable=False,
        comment="所属分类",
    )
    author_id = Column(Integer, nullable=True, comment="作者用户 ID")
    view_count = Column(Integer, default=0, comment="阅读量")
    like_count = Column(Integer, default=0, comment="点赞数")
    read_time_minutes = Column(Integer, default=5, comment="预计阅读时间（分钟）")
    is_featured = Column(Boolean, default=False, comment="是否精选/推荐")
    is_top = Column(Boolean, default=False, comment="是否置顶")
    sort_order = Column(Integer, default=0, comment="排序权重")
    status = Column(String(20), default="draft", comment="状态：draft/published/archived")
    seo_title = Column(String(200), nullable=True, comment="SEO 标题")
    seo_description = Column(String(500), nullable=True, comment="SEO 描述")
    published_at = Column(DateTime(timezone=True), nullable=True, comment="发布时间")
    created_by = Column(Integer, nullable=True, comment="创建人用户 ID")
    updated_by = Column(Integer, nullable=True, comment="更新人用户 ID")
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(
        DateTime(timezone=True), server_default=func.now(), onupdate=func.now()
    )
    is_deleted = Column(Boolean, default=False, comment="是否软删除")

    category = relationship("ArticleCategory", back_populates="articles")
    tags = relationship(
        "ArticleTag", secondary="article_tag_relations", back_populates="articles"
    )

    __table_args__ = (
        Index("idx_article_category", "category_id"),
        Index("idx_article_status", "status"),
        Index("idx_article_featured", "is_featured"),
        Index("idx_article_top", "is_top"),
        Index("idx_article_deleted", "is_deleted"),
        Index("idx_article_published", "published_at"),
    )

    def __repr__(self):
        return f"<Article(id={self.id}, title={self.title})>"


class ArticleTag(Base):
    """文章标签表"""

    __tablename__ = "article_tags"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(30), unique=True, nullable=False, comment="标签名称")
    slug = Column(String(30), unique=True, nullable=True, comment="URL 友好标识")
    color = Column(String(20), default="blue", comment="标签颜色")
    use_count = Column(Integer, default=0, comment="使用次数（即文章数量）")
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(
        DateTime(timezone=True), server_default=func.now(), onupdate=func.now()
    )

    articles = relationship(
        "Article", secondary="article_tag_relations", back_populates="tags"
    )

    def __repr__(self):
        return f"<ArticleTag(id={self.id}, name={self.name})>"


class ArticleTagRelation(Base):
    """文章-标签多对多关联表"""

    __tablename__ = "article_tag_relations"

    article_id = Column(
        Integer, ForeignKey("articles.id"), primary_key=True, comment="文章 ID"
    )
    tag_id = Column(
        Integer, ForeignKey("article_tags.id"), primary_key=True, comment="标签 ID"
    )
