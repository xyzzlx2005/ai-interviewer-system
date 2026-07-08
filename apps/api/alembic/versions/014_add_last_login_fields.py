"""用户表新增 last_login_at 和 last_login_ip 字段

Revision ID: 014
Revises: 013
Create Date: 2026-07-02

调整说明：
- 新增 last_login_at 字段（最后登录时间）
- 新增 last_login_ip 字段（最后登录 IP）
"""

from alembic import op
import sqlalchemy as sa


revision = "014_add_last_login_fields"
down_revision = "013_unify_question_bank"
branch_labels = None
depends_on = None


def _table_exists(table_name: str) -> bool:
    conn = op.get_bind()
    inspector = sa.inspect(conn)
    return table_name in inspector.get_table_names()


def _column_exists(table_name: str, column_name: str) -> bool:
    conn = op.get_bind()
    inspector = sa.inspect(conn)
    if table_name not in inspector.get_table_names():
        return False
    columns = [c["name"] for c in inspector.get_columns(table_name)]
    return column_name in columns


def upgrade() -> None:
    if not _table_exists("users"):
        return

    if not _column_exists("users", "last_login_at"):
        op.add_column(
            "users",
            sa.Column(
                "last_login_at",
                sa.DateTime(timezone=True),
                nullable=True,
                comment="最后登录时间",
            ),
        )

    if not _column_exists("users", "last_login_ip"):
        op.add_column(
            "users",
            sa.Column(
                "last_login_ip",
                sa.String(50),
                nullable=True,
                comment="最后登录 IP",
            ),
        )


def downgrade() -> None:
    if not _table_exists("users"):
        return

    if _column_exists("users", "last_login_ip"):
        op.drop_column("users", "last_login_ip")

    if _column_exists("users", "last_login_at"):
        op.drop_column("users", "last_login_at")
