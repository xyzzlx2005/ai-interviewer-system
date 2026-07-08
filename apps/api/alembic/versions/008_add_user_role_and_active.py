"""添加用户角色和启用状态字段（运营后台 P0）

Revision ID: 008_add_user_role_and_active
Revises: 007_add_article_tables
Create Date: 2026-07-01

"""
import sqlalchemy as sa

from alembic import op

# revision identifiers, used by Alembic.
revision = '008_add_user_role_and_active'
down_revision = '007_add_article_tables'
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.add_column(
        'users',
        sa.Column(
            'role',
            sa.String(20),
            server_default='user',
            nullable=False,
            comment='角色：user（普通用户）/ admin（管理员）',
        ),
    )
    op.add_column(
        'users',
        sa.Column(
            'is_active',
            sa.Boolean,
            server_default=sa.true(),
            nullable=False,
            comment='是否启用账号',
        ),
    )
    op.create_index(
        'idx_users_role',
        'users',
        ['role'],
    )


def downgrade() -> None:
    op.drop_index('idx_users_role', table_name='users')
    op.drop_column('users', 'is_active')
    op.drop_column('users', 'role')
