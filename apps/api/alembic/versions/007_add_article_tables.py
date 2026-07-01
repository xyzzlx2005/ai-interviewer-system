"""添加文章相关表（二期 Task 18 技巧库）

Revision ID: 007_add_article_tables
Revises: 006_add_resume_optimizations
Create Date: 2026-07-01

"""
import sqlalchemy as sa

from alembic import op

# revision identifiers, used by Alembic.
revision = '007_add_article_tables'
down_revision = '006_add_resume_optimizations'
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.create_table(
        'article_categories',
        sa.Column('id', sa.Integer, primary_key=True, index=True),
        sa.Column('name', sa.String(50), nullable=False, comment='分类名称'),
        sa.Column('slug', sa.String(50), unique=True, nullable=False, comment='URL 友好标识'),
        sa.Column(
            'parent_id',
            sa.Integer,
            sa.ForeignKey('article_categories.id'),
            nullable=True,
            comment='父分类 ID（NULL 为顶级）',
        ),
        sa.Column('description', sa.String(200), nullable=True, comment='分类描述'),
        sa.Column('icon', sa.String(30), nullable=True, comment='图标名称'),
        sa.Column('sort_order', sa.Integer, default=0, comment='排序权重'),
        sa.Column('level', sa.Integer, nullable=False, comment='层级（1/2/3）'),
        sa.Column(
            'created_at',
            sa.DateTime(timezone=True),
            server_default=sa.func.now(),
            comment='创建时间',
        ),
        sa.Column(
            'updated_at',
            sa.DateTime(timezone=True),
            server_default=sa.func.now(),
            onupdate=sa.func.now(),
            comment='更新时间',
        ),
    )
    op.create_index(
        'idx_article_category_parent',
        'article_categories',
        ['parent_id'],
    )
    op.create_index(
        'idx_article_category_sort',
        'article_categories',
        ['sort_order'],
    )

    op.create_table(
        'articles',
        sa.Column('id', sa.Integer, primary_key=True, index=True),
        sa.Column('title', sa.String(200), nullable=False, comment='文章标题'),
        sa.Column('slug', sa.String(200), unique=True, nullable=True, comment='URL 友好标识'),
        sa.Column('summary', sa.String(500), nullable=True, comment='摘要'),
        sa.Column('content_md', sa.Text, nullable=False, comment='Markdown 正文内容'),
        sa.Column(
            'category_id',
            sa.Integer,
            sa.ForeignKey('article_categories.id'),
            nullable=False,
            comment='所属分类',
        ),
        sa.Column('view_count', sa.Integer, default=0, comment='阅读量'),
        sa.Column('like_count', sa.Integer, default=0, comment='点赞数'),
        sa.Column('read_time_minutes', sa.Integer, default=5, comment='预计阅读时间（分钟）'),
        sa.Column('is_featured', sa.Boolean, default=False, comment='是否精选/推荐'),
        sa.Column('status', sa.String(20), default='published', comment='状态：draft/published'),
        sa.Column(
            'published_at',
            sa.DateTime(timezone=True),
            nullable=True,
            comment='发布时间',
        ),
        sa.Column(
            'created_at',
            sa.DateTime(timezone=True),
            server_default=sa.func.now(),
            comment='创建时间',
        ),
        sa.Column(
            'updated_at',
            sa.DateTime(timezone=True),
            server_default=sa.func.now(),
            onupdate=sa.func.now(),
            comment='更新时间',
        ),
    )
    op.create_index(
        'idx_article_category',
        'articles',
        ['category_id'],
    )
    op.create_index(
        'idx_article_status',
        'articles',
        ['status'],
    )
    op.create_index(
        'idx_article_featured',
        'articles',
        ['is_featured'],
    )

    op.create_table(
        'article_tags',
        sa.Column('id', sa.Integer, primary_key=True, index=True),
        sa.Column('name', sa.String(30), unique=True, nullable=False, comment='标签名称'),
        sa.Column('color', sa.String(20), default='blue', comment='标签颜色'),
        sa.Column('use_count', sa.Integer, default=0, comment='使用次数'),
        sa.Column(
            'created_at',
            sa.DateTime(timezone=True),
            server_default=sa.func.now(),
            comment='创建时间',
        ),
    )

    op.create_table(
        'article_tag_relations',
        sa.Column(
            'article_id',
            sa.Integer,
            sa.ForeignKey('articles.id'),
            primary_key=True,
            comment='文章 ID',
        ),
        sa.Column(
            'tag_id',
            sa.Integer,
            sa.ForeignKey('article_tags.id'),
            primary_key=True,
            comment='标签 ID',
        ),
    )


def downgrade() -> None:
    op.drop_table('article_tag_relations')
    op.drop_table('article_tags')
    op.drop_index('idx_article_featured', table_name='articles')
    op.drop_index('idx_article_status', table_name='articles')
    op.drop_index('idx_article_category', table_name='articles')
    op.drop_table('articles')
    op.drop_index('idx_article_category_sort', table_name='article_categories')
    op.drop_index('idx_article_category_parent', table_name='article_categories')
    op.drop_table('article_categories')
