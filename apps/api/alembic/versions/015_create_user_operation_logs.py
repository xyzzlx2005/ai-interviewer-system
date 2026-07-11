"""创建用户操作日志表

Revision ID: 015_create_user_operation_logs
Revises: 014_add_last_login_fields
Create Date: 2026-07-05

"""

import sqlalchemy as sa

from alembic import op

revision = "015_create_user_operation_logs"
down_revision = "014_add_last_login_fields"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.create_table(
        "user_operation_logs",
        sa.Column("id", sa.Integer, primary_key=True, index=True),
        sa.Column("user_id", sa.Integer, index=True, nullable=False, comment="用户 ID"),
        sa.Column("operation_type", sa.String(50), index=True, nullable=False, comment="操作类型"),
        sa.Column("target_type", sa.String(50), index=True, nullable=True, comment="操作对象类型"),
        sa.Column("target_id", sa.Integer, index=True, nullable=True, comment="操作对象 ID"),
        sa.Column("detail", sa.Text, nullable=True, comment="操作详情（JSON 字符串）"),
        sa.Column("ip_address", sa.String(50), nullable=True, comment="操作 IP 地址"),
        sa.Column("user_agent", sa.String(500), nullable=True, comment="浏览器 User-Agent"),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            server_default=sa.func.now(),
            index=True,
            comment="操作时间",
        ),
    )


def downgrade() -> None:
    op.drop_table("user_operation_logs")
