"""创建系统设置表（运营后台-系统设置）

创建 system_settings 表，用于存储系统全局配置项。
同时插入初始设置数据。

Revision ID: 012_create_system_settings_table
Revises: 011_create_question_bank_tables
Create Date: 2026-07-01

"""
import sqlalchemy as sa
from sqlalchemy import inspect

from alembic import op

# revision identifiers, used by Alembic.
revision = '012_create_system_settings_table'
down_revision = '011_create_question_bank_tables'
branch_labels = None
depends_on = None


def _table_exists(table_name: str) -> bool:
    conn = op.get_bind()
    inspector = inspect(conn)
    return table_name in inspector.get_table_names()


def upgrade() -> None:
    # ========== system_settings 表（系统设置） ==========
    if _table_exists('system_settings'):
        return

    op.create_table(
        'system_settings',
        sa.Column('id', sa.Integer, primary_key=True, autoincrement=True),
        sa.Column(
            'key',
            sa.String(100),
            nullable=False,
            unique=True,
            index=True,
            comment='设置项 key（唯一）',
        ),
        sa.Column('value', sa.Text, nullable=True, comment='设置值（字符串存储，按 type 解析）'),
        sa.Column(
            'value_type',
            sa.String(20),
            nullable=False,
            server_default='string',
            comment='值类型：string/number/boolean/json',
        ),
        sa.Column(
            'group_name',
            sa.String(50),
            nullable=False,
            server_default='basic',
            index=True,
            comment='分组：basic/interview/notification/security',
        ),
        sa.Column('description', sa.String(500), nullable=True, comment='设置项说明'),
        sa.Column(
            'is_system',
            sa.Boolean,
            nullable=False,
            server_default=sa.text('false'),
            comment='是否系统内置（不可删除）',
        ),
        sa.Column('updated_by', sa.Integer, nullable=True, comment='最后修改人用户 ID'),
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
        'idx_system_setting_key',
        'system_settings',
        ['key'],
        unique=True,
    )
    op.create_index(
        'idx_system_setting_group',
        'system_settings',
        ['group_name'],
    )

    # ========== 插入初始设置数据 ==========
    # basic 分组 - 基础设置
    op.bulk_insert(
        sa.table(
            'system_settings',
            sa.column('key', sa.String),
            sa.column('value', sa.Text),
            sa.column('value_type', sa.String),
            sa.column('group_name', sa.String),
            sa.column('description', sa.String),
            sa.column('is_system', sa.Boolean),
        ),
        [
            # basic
            {'key': 'site_name', 'value': 'AI模拟面试系统', 'value_type': 'string', 'group_name': 'basic', 'description': '站点名称', 'is_system': True},
            {'key': 'site_description', 'value': '专业的AI模拟面试训练平台', 'value_type': 'string', 'group_name': 'basic', 'description': '站点描述', 'is_system': True},
            {'key': 'icp_number', 'value': '', 'value_type': 'string', 'group_name': 'basic', 'description': 'ICP备案号', 'is_system': True},
            {'key': 'contact_email', 'value': 'admin@example.com', 'value_type': 'string', 'group_name': 'basic', 'description': '联系邮箱', 'is_system': True},
            # interview
            {'key': 'interview_max_questions', 'value': '8', 'value_type': 'number', 'group_name': 'interview', 'description': '单次面试最大题目数', 'is_system': True},
            {'key': 'interview_max_duration', 'value': '30', 'value_type': 'number', 'group_name': 'interview', 'description': '面试时长上限（分钟）', 'is_system': True},
            {'key': 'interview_max_followups', 'value': '2', 'value_type': 'number', 'group_name': 'interview', 'description': '每道题最多追问次数', 'is_system': True},
            {'key': 'interview_ai_timeout', 'value': '30', 'value_type': 'number', 'group_name': 'interview', 'description': 'AI响应超时时间（秒）', 'is_system': True},
            # notification
            {'key': 'email_notification_enabled', 'value': 'false', 'value_type': 'boolean', 'group_name': 'notification', 'description': '是否启用邮件通知', 'is_system': True},
            {'key': 'interview_complete_notify', 'value': 'true', 'value_type': 'boolean', 'group_name': 'notification', 'description': '面试完成通知', 'is_system': True},
            {'key': 'report_generated_notify', 'value': 'true', 'value_type': 'boolean', 'group_name': 'notification', 'description': '评估报告生成通知', 'is_system': True},
            # security
            {'key': 'password_min_length', 'value': '8', 'value_type': 'number', 'group_name': 'security', 'description': '密码最小长度', 'is_system': True},
            {'key': 'login_max_attempts', 'value': '5', 'value_type': 'number', 'group_name': 'security', 'description': '登录最大失败次数', 'is_system': True},
            {'key': 'login_lock_duration', 'value': '30', 'value_type': 'number', 'group_name': 'security', 'description': '账号锁定时长（分钟）', 'is_system': True},
            {'key': 'session_timeout', 'value': '7', 'value_type': 'number', 'group_name': 'security', 'description': '会话超时时间（天）', 'is_system': True},
            {'key': 'enable_registration', 'value': 'true', 'value_type': 'boolean', 'group_name': 'security', 'description': '是否开放用户注册', 'is_system': True},
        ],
    )


def downgrade() -> None:
    # ========== 回滚 system_settings 表 ==========
    op.drop_index('idx_system_setting_group', table_name='system_settings')
    op.drop_index('idx_system_setting_key', table_name='system_settings')
    op.drop_table('system_settings')
