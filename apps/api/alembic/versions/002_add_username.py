"""添加 username 字段

Revision ID: 002_add_username
Revises: 001_initial
Create Date: 2026-06-25

"""
import sqlalchemy as sa

from alembic import op

# revision identifiers, used by Alembic.
revision = '002_add_username'
down_revision = '001_initial'
branch_labels = None
depends_on = None


def upgrade() -> None:
    # 添加 username 字段（nullable=True，因为微信登录用户无 username）
    op.add_column('users', sa.Column('username', sa.String(20), nullable=True))
    op.create_index('ix_users_username', 'users', ['username'], unique=True)


def downgrade() -> None:
    op.drop_index('ix_users_username', table_name='users')
    op.drop_column('users', 'username')
