"""创建管理员操作日志表（运营后台 P0）

Revision ID: 009_create_admin_operation_logs
Revises: 008_add_user_role_and_active
Create Date: 2026-07-01

"""
import sqlalchemy as sa

from alembic import op

# revision identifiers, used by Alembic.
revision = '009_create_admin_operation_logs'
down_revision = '008_add_user_role_and_active'
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.create_table(
        'admin_operation_logs',
        sa.Column('id', sa.Integer, primary_key=True, index=True),
        sa.Column('admin_id', sa.Integer, index=True, nullable=False, comment='操作人 ID（管理员用户 ID）'),
        sa.Column('operation_type', sa.String(50), index=True, nullable=False, comment='操作类型：login/create/update/delete/reset_password'),
        sa.Column('target_type', sa.String(50), index=True, nullable=True, comment='操作对象类型：user/article/question/position'),
        sa.Column('target_id', sa.Integer, index=True, nullable=True, comment='操作对象 ID'),
        sa.Column('detail', sa.Text, nullable=True, comment='操作详情（JSON 字符串，敏感字段脱敏）'),
        sa.Column('ip_address', sa.String(50), nullable=True, comment='操作 IP 地址'),
        sa.Column('user_agent', sa.String(500), nullable=True, comment='浏览器 User-Agent'),
        sa.Column(
            'created_at',
            sa.DateTime(timezone=True),
            server_default=sa.func.now(),
            index=True,
            comment='操作时间',
        ),
    )


def downgrade() -> None:
    op.drop_table('admin_operation_logs')
