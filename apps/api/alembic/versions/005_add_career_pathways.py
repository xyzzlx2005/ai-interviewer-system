"""添加职业路径与技能进度表（二期 Task 16）

Revision ID: 005_add_career_pathways
Revises: 004_add_career_assessments
Create Date: 2026-07-01

"""
import sqlalchemy as sa

from alembic import op

# revision identifiers, used by Alembic.
revision = '005_add_career_pathways'
down_revision = '004_add_career_assessments'
branch_labels = None
depends_on = None


def upgrade() -> None:
    # 创建职业路径模板表
    op.create_table(
        'career_pathways',
        sa.Column('id', sa.Integer, primary_key=True, index=True),
        sa.Column(
            'position_id',
            sa.Integer,
            sa.ForeignKey('positions.id'),
            nullable=False,
            comment='岗位 ID',
        ),
        sa.Column('position_title', sa.String(100), nullable=False, comment='岗位名称'),
        sa.Column('description', sa.Text, nullable=True, comment='路径描述'),
        sa.Column('phases', sa.JSON, nullable=False, default=list, comment='阶段定义（JSON数组）'),
        sa.Column('nodes', sa.JSON, nullable=False, default=list, comment='路径节点（JSON数组）'),
        sa.Column('skill_tree', sa.JSON, nullable=False, default=list, comment='技能树数据（JSON数组）'),
        sa.Column('total_phases', sa.Integer, nullable=False, default=3, comment='阶段总数'),
        sa.Column('total_nodes', sa.Integer, nullable=False, default=0, comment='节点总数'),
        sa.Column('total_skills', sa.Integer, nullable=False, default=0, comment='技能总数'),
        sa.Column('difficulty', sa.String(20), nullable=True, comment='难度等级'),
        sa.Column('estimated_duration', sa.String(50), nullable=True, comment='预计时长'),
        sa.Column(
            'is_active',
            sa.Boolean,
            default=True,
            nullable=False,
            comment='是否启用',
        ),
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
    op.create_index('ix_career_pathways_position_id', 'career_pathways', ['position_id'])
    op.create_index('ix_career_pathways_active', 'career_pathways', ['is_active'])

    # 创建用户路径进度表
    op.create_table(
        'user_pathway_progress',
        sa.Column('id', sa.Integer, primary_key=True, index=True),
        sa.Column(
            'user_id',
            sa.Integer,
            sa.ForeignKey('users.id'),
            nullable=False,
            comment='用户 ID',
        ),
        sa.Column(
            'pathway_id',
            sa.Integer,
            sa.ForeignKey('career_pathways.id'),
            nullable=False,
            comment='路径 ID',
        ),
        sa.Column('current_phase', sa.Integer, nullable=False, default=0, comment='当前阶段索引'),
        sa.Column(
            'completed_nodes',
            sa.JSON,
            nullable=False,
            default=list,
            comment='已完成节点 ID 列表',
        ),
        sa.Column(
            'node_progress',
            sa.JSON,
            nullable=False,
            default=dict,
            comment='各节点详细进度（JSON）',
        ),
        sa.Column(
            'ai_advice_status',
            sa.String(20),
            nullable=False,
            default='none',
            comment='AI 建议状态（none/generating/completed/failed）',
        ),
        sa.Column('ai_advice', sa.JSON, nullable=True, comment='AI 个性化建议（JSON）'),
        sa.Column(
            'is_degraded',
            sa.Boolean,
            default=False,
            nullable=False,
            comment='是否为降级状态',
        ),
        sa.Column('last_studied_at', sa.DateTime(timezone=True), nullable=True, comment='最后学习时间'),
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
    op.create_index('ix_user_pathway_progress_user_id', 'user_pathway_progress', ['user_id'])
    op.create_index('ix_user_pathway_progress_pathway_id', 'user_pathway_progress', ['pathway_id'])

    # 创建用户技能进度表
    op.create_table(
        'user_skill_progress',
        sa.Column('id', sa.Integer, primary_key=True, index=True),
        sa.Column(
            'user_id',
            sa.Integer,
            sa.ForeignKey('users.id'),
            nullable=False,
            comment='用户 ID',
        ),
        sa.Column(
            'pathway_id',
            sa.Integer,
            sa.ForeignKey('career_pathways.id'),
            nullable=False,
            comment='路径 ID',
        ),
        sa.Column('skill_id', sa.String(100), nullable=False, comment='技能 ID'),
        sa.Column(
            'status',
            sa.String(20),
            nullable=False,
            default='not_started',
            comment='学习状态（not_started/learning/mastered）',
        ),
        sa.Column('progress', sa.Integer, nullable=False, default=0, comment='进度百分比（0-100）'),
        sa.Column('notes', sa.Text, nullable=True, comment='学习笔记'),
        sa.Column('completed_at', sa.DateTime(timezone=True), nullable=True, comment='掌握时间'),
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
    op.create_index('ix_user_skill_progress_user_id', 'user_skill_progress', ['user_id'])
    op.create_index('ix_user_skill_progress_pathway_id', 'user_skill_progress', ['pathway_id'])
    op.create_index('ix_user_skill_progress_skill_id', 'user_skill_progress', ['skill_id'])


def downgrade() -> None:
    op.drop_index('ix_user_skill_progress_skill_id', table_name='user_skill_progress')
    op.drop_index('ix_user_skill_progress_pathway_id', table_name='user_skill_progress')
    op.drop_index('ix_user_skill_progress_user_id', table_name='user_skill_progress')
    op.drop_table('user_skill_progress')

    op.drop_index('ix_user_pathway_progress_pathway_id', table_name='user_pathway_progress')
    op.drop_index('ix_user_pathway_progress_user_id', table_name='user_pathway_progress')
    op.drop_table('user_pathway_progress')

    op.drop_index('ix_career_pathways_active', table_name='career_pathways')
    op.drop_index('ix_career_pathways_position_id', table_name='career_pathways')
    op.drop_table('career_pathways')
