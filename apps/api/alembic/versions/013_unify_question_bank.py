"""统一题库：interview_questions 表字段调整（interview_type + difficulty int + position_id 必填）

Revision ID: 013
Revises: 012
Create Date: 2026-07-02

调整说明：
- 新增 interview_type 字段（面试场景分类）
- difficulty 从 string 改为 int（1-5 级）
- position_id 改为非空（面试引擎按岗位抽题必需）
- 新增组合索引优化抽题性能
"""

from alembic import op
import sqlalchemy as sa


revision = "013_unify_question_bank"
down_revision = "012_create_system_settings_table"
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
    if not _table_exists("interview_questions"):
        return

    # 1. 新增 interview_type 字段
    if not _column_exists("interview_questions", "interview_type"):
        op.add_column(
            "interview_questions",
            sa.Column(
                "interview_type",
                sa.String(20),
                nullable=False,
                server_default="技术题",
                comment="面试场景：技术题/行为题/场景题/压力题",
            ),
        )
        op.create_index(
            "idx_iq_interview_type",
            "interview_questions",
            ["interview_type"],
        )

    # 2. 修改 difficulty 从 string 改为 int（分步骤）
    if _column_exists("interview_questions", "difficulty"):
        conn = op.get_bind()
        # 检查当前列类型
        inspector = sa.inspect(conn)
        columns = {c["name"]: c for c in inspector.get_columns("interview_questions")}
        current_type = columns["difficulty"]["type"]

        # 如果当前是字符串类型，先转换为 int
        if isinstance(current_type, sa.String):
            # SQLite 不支持 ALTER COLUMN，需要重建表
            bind = op.get_bind()
            if bind.engine.dialect.name == "sqlite":
                op.execute("ALTER TABLE interview_questions RENAME TO interview_questions_old")

                op.create_table(
                    "interview_questions",
                    sa.Column("id", sa.Integer, primary_key=True),
                    sa.Column("question_type", sa.String(20), nullable=False, server_default="short_answer"),
                    sa.Column("interview_type", sa.String(20), nullable=False, server_default="技术题"),
                    sa.Column("category_id", sa.Integer, nullable=True),
                    sa.Column("difficulty", sa.Integer, nullable=False, server_default="3"),
                    sa.Column("question_text", sa.Text, nullable=False),
                    sa.Column("options", sa.JSON, nullable=True),
                    sa.Column("correct_answer", sa.Text, nullable=True),
                    sa.Column("explanation", sa.Text, nullable=True),
                    sa.Column("reference_answer", sa.Text, nullable=True),
                    sa.Column("keywords", sa.JSON, nullable=True),
                    sa.Column("position_id", sa.Integer, nullable=False, server_default="1"),
                    sa.Column("is_active", sa.Boolean, nullable=False, server_default=sa.true()),
                    sa.Column("sort_order", sa.Integer, nullable=False, server_default="0"),
                    sa.Column("created_by", sa.Integer, nullable=True),
                    sa.Column("updated_by", sa.Integer, nullable=True),
                    sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.func.now()),
                    sa.Column("updated_at", sa.DateTime(timezone=True), server_default=sa.func.now()),
                    sa.Column("is_deleted", sa.Boolean, nullable=False, server_default=sa.false()),
                )

                # 数据迁移（简单映射：easy->2, medium->3, hard->4）
                op.execute("""
                    INSERT INTO interview_questions 
                    (id, question_type, interview_type, category_id, difficulty, question_text, 
                     options, correct_answer, explanation, reference_answer, keywords, 
                     position_id, is_active, sort_order, created_by, updated_by, created_at, updated_at, is_deleted)
                    SELECT 
                        id,
                        question_type,
                        '技术题' as interview_type,
                        category_id,
                        CASE difficulty
                            WHEN 'easy' THEN 2
                            WHEN 'medium' THEN 3
                            WHEN 'hard' THEN 4
                            ELSE 3
                        END as difficulty,
                        question_text,
                        options,
                        correct_answer,
                        explanation,
                        reference_answer,
                        keywords,
                        COALESCE(position_id, 1) as position_id,
                        is_active,
                        sort_order,
                        created_by,
                        updated_by,
                        created_at,
                        updated_at,
                        COALESCE(is_deleted, 0) as is_deleted
                    FROM interview_questions_old
                """)

                op.drop_table("interview_questions_old")

                # 重建索引
                op.create_index("idx_iq_category", "interview_questions", ["category_id"])
                op.create_index("idx_iq_type", "interview_questions", ["question_type"])
                op.create_index("idx_iq_interview_type", "interview_questions", ["interview_type"])
                op.create_index("idx_iq_difficulty", "interview_questions", ["difficulty"])
                op.create_index("idx_iq_position_difficulty", "interview_questions", ["position_id", "difficulty"])
                op.create_index("idx_iq_position_interview_type", "interview_questions", ["position_id", "interview_type"])
                op.create_index("idx_iq_active", "interview_questions", ["is_active"])
                op.create_index("idx_iq_deleted", "interview_questions", ["is_deleted"])
                op.create_index("idx_iq_position", "interview_questions", ["position_id"])
            else:
                # PostgreSQL 等支持 ALTER COLUMN 的数据库
                op.alter_column(
                    "interview_questions",
                    "difficulty",
                    type_=sa.Integer,
                    postgresql_using="""
                        CASE difficulty
                            WHEN 'easy' THEN 2
                            WHEN 'medium' THEN 3
                            WHEN 'hard' THEN 4
                            ELSE 3
                        END
                    """,
                    server_default="3",
                    nullable=False,
                )

    # 3. 新增组合索引
    bind = op.get_bind()
    if bind.engine.dialect.name != "sqlite":  # SQLite 已经在重建时建了
        if not _index_exists("idx_iq_position_difficulty"):
            op.create_index(
                "idx_iq_position_difficulty",
                "interview_questions",
                ["position_id", "difficulty"],
            )
        if not _index_exists("idx_iq_position_interview_type"):
            op.create_index(
                "idx_iq_position_interview_type",
                "interview_questions",
                ["position_id", "interview_type"],
            )


def _index_exists(index_name: str) -> bool:
    conn = op.get_bind()
    inspector = sa.inspect(conn)
    if "interview_questions" not in inspector.get_table_names():
        return False
    indexes = [idx["name"] for idx in inspector.get_indexes("interview_questions")]
    return index_name in indexes


def downgrade() -> None:
    if not _table_exists("interview_questions"):
        return

    # 删除新增索引
    if _index_exists("idx_iq_position_difficulty"):
        op.drop_index("idx_iq_position_difficulty", table_name="interview_questions")
    if _index_exists("idx_iq_position_interview_type"):
        op.drop_index("idx_iq_position_interview_type", table_name="interview_questions")
    if _index_exists("idx_iq_interview_type"):
        op.drop_index("idx_iq_interview_type", table_name="interview_questions")

    # 删除 interview_type 字段
    if _column_exists("interview_questions", "interview_type"):
        op.drop_column("interview_questions", "interview_type")

    # difficulty 改回 string（SQLite 不支持 ALTER COLUMN，降级时忽略）
    bind = op.get_bind()
    if bind.engine.dialect.name != "sqlite":
        op.alter_column(
            "interview_questions",
            "difficulty",
            type_=sa.String(10),
            server_default="medium",
            nullable=False,
        )
