"""初始迁移 - 创建所有核心表

Revision ID: 001_initial
Revises:
Create Date: 2026-06-24

"""
import sqlalchemy as sa

from alembic import op

# revision identifiers, used by Alembic.
revision = '001_initial'
down_revision = None
branch_labels = None
depends_on = None


def upgrade() -> None:
    # 创建用户表
    op.create_table(
        'users',
        sa.Column('id', sa.Integer(), primary_key=True),
        sa.Column('openid', sa.String(100), unique=True, nullable=True, index=True),
        sa.Column('email', sa.String(100), unique=True, nullable=True, index=True),
        sa.Column('hashed_password', sa.String(200), nullable=True),
        sa.Column('nickname', sa.String(50), nullable=False),
        sa.Column('avatar_url', sa.String(500), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now()),
    )

    # 创建简历表
    op.create_table(
        'resumes',
        sa.Column('id', sa.Integer(), primary_key=True),
        sa.Column('user_id', sa.Integer(), sa.ForeignKey('users.id'), nullable=False, unique=True),
        sa.Column('education', sa.Text(), nullable=False),
        sa.Column('project_exp', sa.Text(), nullable=False),
        sa.Column('skills', sa.Text(), nullable=False),
        sa.Column('awards', sa.Text(), nullable=True),
        sa.Column('updated_at', sa.DateTime(timezone=True), server_default=sa.func.now()),
    )

    # 创建岗位表
    op.create_table(
        'positions',
        sa.Column('id', sa.Integer(), primary_key=True),
        sa.Column('title', sa.String(100), nullable=False),
        sa.Column('category', sa.String(50), nullable=False),
        sa.Column('description', sa.Text(), nullable=False),
        sa.Column('icon', sa.String(50), nullable=True),
    )

    # 创建题库表
    op.create_table(
        'question_bank',
        sa.Column('id', sa.Integer(), primary_key=True),
        sa.Column('position_id', sa.Integer(), sa.ForeignKey('positions.id'), nullable=False),
        sa.Column('question_text', sa.Text(), nullable=False),
        sa.Column('difficulty', sa.Integer(), nullable=False, default=3),
        sa.Column('question_type', sa.String(20), nullable=False),
        sa.Column('keywords', sa.JSON(), nullable=True),
    )

    # 创建面试会话表
    op.create_table(
        'interview_sessions',
        sa.Column('id', sa.Integer(), primary_key=True),
        sa.Column('user_id', sa.Integer(), sa.ForeignKey('users.id'), nullable=False),
        sa.Column('position_id', sa.Integer(), sa.ForeignKey('positions.id'), nullable=False),
        sa.Column('status', sa.String(20), nullable=False, default='进行中'),
        sa.Column('dialogue_logs', sa.JSON(), nullable=True),
        sa.Column('final_score', sa.Integer(), nullable=True),
        sa.Column('feedback', sa.Text(), nullable=True),
        sa.Column('start_time', sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.Column('end_time', sa.DateTime(timezone=True), nullable=True),
    )


def downgrade() -> None:
    op.drop_table('interview_sessions')
    op.drop_table('question_bank')
    op.drop_table('positions')
    op.drop_table('resumes')
    op.drop_table('users')
