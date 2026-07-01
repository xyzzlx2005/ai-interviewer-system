"""添加简历优化与求职信记录表（二期 Task 17）

Revision ID: 006_add_resume_optimizations
Revises: 005_add_career_pathways
Create Date: 2026-07-01

"""
import sqlalchemy as sa

from alembic import op

# revision identifiers, used by Alembic.
revision = '006_add_resume_optimizations'
down_revision = '005_add_career_pathways'
branch_labels = None
depends_on = None


def upgrade() -> None:
    # 创建简历优化记录表
    op.create_table(
        'resume_optimizations',
        sa.Column('id', sa.Integer, primary_key=True, index=True),
        sa.Column(
            'user_id',
            sa.Integer,
            sa.ForeignKey('users.id'),
            nullable=False,
            comment='用户 ID',
        ),
        sa.Column(
            'target_position_id',
            sa.Integer,
            sa.ForeignKey('positions.id'),
            nullable=True,
            comment='目标岗位 ID',
        ),
        sa.Column(
            'optimize_type',
            sa.String(20),
            nullable=False,
            default='full',
            comment='优化类型',
        ),
        sa.Column(
            'original_content',
            sa.JSON,
            nullable=False,
            comment='原始内容快照',
        ),
        sa.Column(
            'optimized_content',
            sa.JSON,
            nullable=False,
            comment='优化后内容',
        ),
        sa.Column(
            'improvements',
            sa.JSON,
            nullable=True,
            comment='改进点列表',
        ),
        sa.Column(
            'overall_suggestions',
            sa.JSON,
            nullable=True,
            comment='总体建议',
        ),
        sa.Column(
            'is_ai_generated',
            sa.Boolean,
            default=True,
            nullable=False,
            comment='是否 AI 生成',
        ),
        sa.Column(
            'is_applied',
            sa.Boolean,
            default=False,
            nullable=False,
            comment='是否已应用到简历',
        ),
        sa.Column(
            'created_at',
            sa.DateTime(timezone=True),
            server_default=sa.func.now(),
            comment='创建时间',
        ),
    )
    op.create_index(
        'ix_resume_optimizations_user_id',
        'resume_optimizations',
        ['user_id'],
    )

    # 创建求职信记录表
    op.create_table(
        'cover_letter_records',
        sa.Column('id', sa.Integer, primary_key=True, index=True),
        sa.Column(
            'user_id',
            sa.Integer,
            sa.ForeignKey('users.id'),
            nullable=False,
            comment='用户 ID',
        ),
        sa.Column(
            'position_id',
            sa.Integer,
            sa.ForeignKey('positions.id'),
            nullable=True,
            comment='目标岗位 ID',
        ),
        sa.Column(
            'content',
            sa.Text,
            nullable=False,
            comment='求职信内容',
        ),
        sa.Column(
            'job_description',
            sa.Text,
            nullable=True,
            comment='职位描述原文',
        ),
        sa.Column(
            'style',
            sa.String(20),
            nullable=False,
            default='professional',
            comment='风格类型',
        ),
        sa.Column(
            'is_ai_generated',
            sa.Boolean,
            default=True,
            nullable=False,
            comment='是否 AI 生成',
        ),
        sa.Column(
            'created_at',
            sa.DateTime(timezone=True),
            server_default=sa.func.now(),
            comment='创建时间',
        ),
    )
    op.create_index(
        'ix_cover_letter_records_user_id',
        'cover_letter_records',
        ['user_id'],
    )


def downgrade() -> None:
    op.drop_index('ix_cover_letter_records_user_id', table_name='cover_letter_records')
    op.drop_table('cover_letter_records')

    op.drop_index('ix_resume_optimizations_user_id', table_name='resume_optimizations')
    op.drop_table('resume_optimizations')
