"""补充内容管理表字段（运营后台-内容管理）

为文章、分类、标签表补充后台管理所需的字段：
- article_categories: is_active, article_count
- articles: cover_image, author_id, is_top, sort_order, seo_title, seo_description, created_by, updated_by, is_deleted
- article_tags: slug, updated_at

Revision ID: 010_alter_content_tables
Revises: 009_create_admin_operation_logs
Create Date: 2026-07-01

"""
import sqlalchemy as sa

from alembic import op

# revision identifiers, used by Alembic.
revision = '010_alter_content_tables'
down_revision = '009_create_admin_operation_logs'
branch_labels = None
depends_on = None


def upgrade() -> None:
    # ========== article_categories 表补充字段 ==========
    with op.batch_alter_table('article_categories') as batch_op:
        batch_op.add_column(
            sa.Column('is_active', sa.Boolean, default=True, comment='是否启用'),
        )
        batch_op.add_column(
            sa.Column('article_count', sa.Integer, default=0, comment='文章数量（缓存）'),
        )
        batch_op.create_index(
            'idx_article_category_active',
            ['is_active'],
        )

    # ========== articles 表补充字段 ==========
    with op.batch_alter_table('articles') as batch_op:
        batch_op.add_column(
            sa.Column('cover_image', sa.String(500), nullable=True, comment='封面图片 URL'),
        )
        batch_op.add_column(
            sa.Column('author_id', sa.Integer, nullable=True, comment='作者用户 ID'),
        )
        batch_op.add_column(
            sa.Column('is_top', sa.Boolean, default=False, comment='是否置顶'),
        )
        batch_op.add_column(
            sa.Column('sort_order', sa.Integer, default=0, comment='排序权重'),
        )
        batch_op.add_column(
            sa.Column('seo_title', sa.String(200), nullable=True, comment='SEO 标题'),
        )
        batch_op.add_column(
            sa.Column('seo_description', sa.String(500), nullable=True, comment='SEO 描述'),
        )
        batch_op.add_column(
            sa.Column('created_by', sa.Integer, nullable=True, comment='创建人用户 ID'),
        )
        batch_op.add_column(
            sa.Column('updated_by', sa.Integer, nullable=True, comment='更新人用户 ID'),
        )
        batch_op.add_column(
            sa.Column('is_deleted', sa.Boolean, default=False, comment='是否软删除'),
        )
        batch_op.create_index(
            'idx_article_top',
            ['is_top'],
        )
        batch_op.create_index(
            'idx_article_deleted',
            ['is_deleted'],
        )
        batch_op.create_index(
            'idx_article_published',
            ['published_at'],
        )

    # ========== article_tags 表补充字段 ==========
    with op.batch_alter_table('article_tags') as batch_op:
        batch_op.add_column(
            sa.Column('slug', sa.String(30), nullable=True, comment='URL 友好标识'),
        )
        batch_op.create_unique_constraint(
            'uq_article_tags_slug',
            ['slug'],
        )
        batch_op.add_column(
            sa.Column(
                'updated_at',
                sa.DateTime(timezone=True),
                server_default=sa.func.now(),
                onupdate=sa.func.now(),
                comment='更新时间',
            ),
        )


def downgrade() -> None:
    # ========== article_tags 表回滚 ==========
    with op.batch_alter_table('article_tags') as batch_op:
        batch_op.drop_column('updated_at')
        batch_op.drop_constraint('uq_article_tags_slug', type_='unique')
        batch_op.drop_column('slug')

    # ========== articles 表回滚 ==========
    with op.batch_alter_table('articles') as batch_op:
        batch_op.drop_index('idx_article_published')
        batch_op.drop_index('idx_article_deleted')
        batch_op.drop_index('idx_article_top')
        batch_op.drop_column('is_deleted')
        batch_op.drop_column('updated_by')
        batch_op.drop_column('created_by')
        batch_op.drop_column('seo_description')
        batch_op.drop_column('seo_title')
        batch_op.drop_column('sort_order')
        batch_op.drop_column('is_top')
        batch_op.drop_column('author_id')
        batch_op.drop_column('cover_image')

    # ========== article_categories 表回滚 ==========
    with op.batch_alter_table('article_categories') as batch_op:
        batch_op.drop_index('idx_article_category_active')
        batch_op.drop_column('article_count')
        batch_op.drop_column('is_active')
