"""系统设置模型

记录系统全局配置项，支持多种值类型，按分组管理。
系统内置项（is_system=True）不可删除，仅可修改值。
"""

from sqlalchemy import Boolean, Column, DateTime, Integer, String, Text
from sqlalchemy.sql import func

from app.core.database import Base


class SystemSetting(Base):
    """系统设置表

    设计要点：
    - key 全局唯一，用于程序中读取配置
    - value 统一用字符串存储，根据 value_type 解析
    - group_name 用于分组展示（basic/interview/notification/security）
    - is_system 标识系统内置项，不可删除
    - updated_by 记录最后修改人
    """

    __tablename__ = "system_settings"

    id = Column(Integer, primary_key=True, autoincrement=True, index=True)
    key = Column(String(100), unique=True, nullable=False, index=True, comment="设置项 key（唯一）")
    value = Column(Text, nullable=True, comment="设置值（字符串存储，按 type 解析）")
    value_type = Column(String(20), nullable=False, server_default="string", comment="值类型：string/number/boolean/json")
    group_name = Column(String(50), nullable=False, index=True, server_default="basic", comment="分组：basic/interview/notification/security")
    description = Column(String(500), nullable=True, comment="设置项说明")
    is_system = Column(Boolean, nullable=False, server_default="false", comment="是否系统内置（不可删除）")
    updated_by = Column(Integer, nullable=True, comment="最后修改人用户 ID")
    created_at = Column(DateTime(timezone=True), server_default=func.now(), comment="创建时间")
    updated_at = Column(
        DateTime(timezone=True),
        server_default=func.now(),
        onupdate=func.now(),
        comment="更新时间",
    )

    def __repr__(self):
        return f"<SystemSetting(key={self.key}, group={self.group_name})>"
