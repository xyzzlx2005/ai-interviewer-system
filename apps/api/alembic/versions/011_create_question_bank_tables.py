"""创建题库管理表（运营后台-题库管理）

创建 question_categories 和 interview_questions 表，
用于运营后台的题目分类管理和题目 CRUD 管理。

Revision ID: 011_create_question_bank_tables
Revises: 010_alter_content_tables
Create Date: 2026-07-01

"""
import sqlalchemy as sa

from alembic import op

# revision identifiers, used by Alembic.
revision = '011_create_question_bank_tables'
down_revision = '010_alter_content_tables'
branch_labels = None
depends_on = None


def upgrade() -> None:
    # ========== question_categories 表（题目分类） ==========
    op.create_table(
        'question_categories',
        sa.Column('id', sa.Integer, primary_key=True, autoincrement=True),
        sa.Column('name', sa.String(50), nullable=False, comment='分类名称'),
        sa.Column(
            'parent_id',
            sa.Integer,
            sa.ForeignKey('question_categories.id'),
            nullable=True,
            comment='父分类 ID（NULL 为顶级）',
        ),
        sa.Column('sort_order', sa.Integer, default=0, comment='排序权重'),
        sa.Column('level', sa.Integer, nullable=False, default=1, comment='层级'),
        sa.Column('is_active', sa.Boolean, default=True, comment='是否启用'),
        sa.Column('question_count', sa.Integer, default=0, comment='题目数量（缓存）'),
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
        'idx_question_category_parent',
        'question_categories',
        ['parent_id'],
    )
    op.create_index(
        'idx_question_category_sort',
        'question_categories',
        ['sort_order'],
    )
    op.create_index(
        'idx_question_category_active',
        'question_categories',
        ['is_active'],
    )

    # ========== interview_questions 表（面试题目） ==========
    op.create_table(
        'interview_questions',
        sa.Column('id', sa.Integer, primary_key=True, autoincrement=True),
        sa.Column(
            'question_type',
            sa.String(20),
            nullable=False,
            comment='题型：single_choice/multiple_choice/true_false/short_answer/essay/coding',
        ),
        sa.Column(
            'category_id',
            sa.Integer,
            sa.ForeignKey('question_categories.id'),
            nullable=False,
            comment='所属分类 ID',
        ),
        sa.Column(
            'difficulty',
            sa.String(10),
            nullable=False,
            default='medium',
            comment='难度：easy/medium/hard',
        ),
        sa.Column('question_text', sa.Text, nullable=False, comment='题干'),
        sa.Column('options', sa.JSON, nullable=True, comment='选项列表（JSON 格式）'),
        sa.Column('correct_answer', sa.Text, nullable=True, comment='正确答案'),
        sa.Column('explanation', sa.Text, nullable=True, comment='答案解析'),
        sa.Column('reference_answer', sa.Text, nullable=True, comment='参考答案要点'),
        sa.Column('keywords', sa.JSON, nullable=True, comment='评分关键词列表'),
        sa.Column(
            'position_id',
            sa.Integer,
            sa.ForeignKey('positions.id'),
            nullable=True,
            comment='关联岗位 ID（可选）',
        ),
        sa.Column('is_active', sa.Boolean, default=True, comment='是否启用'),
        sa.Column('sort_order', sa.Integer, default=0, comment='排序权重'),
        sa.Column('created_by', sa.Integer, nullable=True, comment='创建人用户 ID'),
        sa.Column('updated_by', sa.Integer, nullable=True, comment='更新人用户 ID'),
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
        sa.Column('is_deleted', sa.Boolean, default=False, comment='是否软删除'),
    )
    op.create_index(
        'idx_interview_question_category',
        'interview_questions',
        ['category_id'],
    )
    op.create_index(
        'idx_interview_question_type',
        'interview_questions',
        ['question_type'],
    )
    op.create_index(
        'idx_interview_question_difficulty',
        'interview_questions',
        ['difficulty'],
    )
    op.create_index(
        'idx_interview_question_active',
        'interview_questions',
        ['is_active'],
    )
    op.create_index(
        'idx_interview_question_deleted',
        'interview_questions',
        ['is_deleted'],
    )
    op.create_index(
        'idx_interview_question_position',
        'interview_questions',
        ['position_id'],
    )


def downgrade() -> None:
    # ========== 回滚 interview_questions 表 ==========
    op.drop_index('idx_interview_question_position', table_name='interview_questions')
    op.drop_index('idx_interview_question_deleted', table_name='interview_questions')
    op.drop_index('idx_interview_question_active', table_name='interview_questions')
    op.drop_index('idx_interview_question_difficulty', table_name='interview_questions')
    op.drop_index('idx_interview_question_type', table_name='interview_questions')
    op.drop_index('idx_interview_question_category', table_name='interview_questions')
    op.drop_table('interview_questions')

    # ========== 回滚 question_categories 表 ==========
    op.drop_index('idx_question_category_active', table_name='question_categories')
    op.drop_index('idx_question_category_sort', table_name='question_categories')
    op.drop_index('idx_question_category_parent', table_name='question_categories')
    op.drop_table('question_categories')
