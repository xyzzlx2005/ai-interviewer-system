"""添加职业测评表（二期 Task 15）

Revision ID: 004_add_career_assessments
Revises: 003_add_interview_reports
Create Date: 2026-06-30

"""
import sqlalchemy as sa

from alembic import op

# revision identifiers, used by Alembic.
revision = '004_add_career_assessments'
down_revision = '003_add_interview_reports'
branch_labels = None
depends_on = None


def upgrade() -> None:
    # 创建职业测评表
    op.create_table(
        'career_assessments',
        sa.Column('id', sa.Integer, primary_key=True, index=True),
        sa.Column(
            'user_id',
            sa.Integer,
            sa.ForeignKey('users.id'),
            nullable=False,
            comment='用户 ID',
        ),
        sa.Column(
            'assessment_type',
            sa.String(20),
            nullable=False,
            comment='测评类型（holland/mbti）',
        ),
        sa.Column(
            'status',
            sa.String(20),
            nullable=False,
            default='in_progress',
            comment='状态（in_progress/completed）',
        ),
        sa.Column(
            'current_question',
            sa.Integer,
            nullable=False,
            default=0,
            comment='当前题目索引',
        ),
        sa.Column('answers', sa.JSON, nullable=True, default=dict, comment='答题记录（JSON）'),
        sa.Column('scores', sa.JSON, nullable=True, default=dict, comment='测评得分（JSON）'),
        sa.Column('type_code', sa.String(10), nullable=True, comment='类型代码（如 RIA/INTP）'),
        sa.Column('report_content', sa.Text, nullable=True, comment='报告内容'),
        sa.Column(
            'is_degraded',
            sa.Boolean,
            default=False,
            nullable=False,
            comment='是否为降级生成',
        ),
        sa.Column(
            'report_status',
            sa.String(20),
            nullable=False,
            default='none',
            comment='报告状态（none/generating/completed/failed）',
        ),
        sa.Column('completed_at', sa.DateTime(timezone=True), nullable=True, comment='完成时间'),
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
    op.create_index('ix_career_assessments_user_id', 'career_assessments', ['user_id'])
    op.create_index('ix_career_assessments_type', 'career_assessments', ['assessment_type'])


def downgrade() -> None:
    op.drop_index('ix_career_assessments_type', table_name='career_assessments')
    op.drop_index('ix_career_assessments_user_id', table_name='career_assessments')
    op.drop_table('career_assessments')
