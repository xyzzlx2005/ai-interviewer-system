"""添加面试评估报告表（二期 Task 19）

Revision ID: 003_add_interview_reports
Revises: 002_add_username
Create Date: 2026-06-30

"""
import sqlalchemy as sa

from alembic import op

# revision identifiers, used by Alembic.
revision = '003_add_interview_reports'
down_revision = '002_add_username'
branch_labels = None
depends_on = None


def upgrade() -> None:
    # 创建面试评估报告表
    op.create_table(
        'interview_reports',
        sa.Column('id', sa.Integer, primary_key=True, index=True),
        sa.Column(
            'session_id',
            sa.Integer,
            sa.ForeignKey('interview_sessions.id'),
            nullable=False,
            unique=True,
            comment='面试会话 ID（一对一）',
        ),
        sa.Column(
            'user_id',
            sa.Integer,
            sa.ForeignKey('users.id'),
            nullable=False,
            comment='用户 ID',
        ),
        sa.Column('total_score', sa.Integer, nullable=True, comment='综合总分（0-100）'),
        sa.Column('dimension_scores', sa.JSON, nullable=True, comment='5 维度得分 JSON'),
        sa.Column('strengths', sa.JSON, nullable=True, default=list, comment='优势分析'),
        sa.Column('weaknesses', sa.JSON, nullable=True, default=list, comment='不足分析'),
        sa.Column('summary', sa.Text, nullable=True, comment='总体评价'),
        sa.Column('question_reviews', sa.JSON, nullable=True, default=list, comment='逐题点评'),
        sa.Column('improvement_tips', sa.JSON, nullable=True, default=list, comment='改进建议'),
        sa.Column(
            'is_degraded',
            sa.Boolean,
            default=False,
            nullable=False,
            comment='是否为降级生成',
        ),
        sa.Column(
            'status',
            sa.String(20),
            nullable=False,
            default='generating',
            comment='生成状态（generating/completed/failed）',
        ),
        sa.Column('error_message', sa.Text, nullable=True, comment='失败时的错误信息'),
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
    op.create_index('ix_interview_reports_session_id', 'interview_reports', ['session_id'], unique=True)
    op.create_index('ix_interview_reports_user_id', 'interview_reports', ['user_id'])


def downgrade() -> None:
    op.drop_index('ix_interview_reports_user_id', table_name='interview_reports')
    op.drop_index('ix_interview_reports_session_id', table_name='interview_reports')
    op.drop_table('interview_reports')
