"""操作日志模型"""

from sqlalchemy import Column, DateTime, Integer, String, Text
from sqlalchemy.sql import func

from app.core.database import Base


class OperationLog(Base):
    """管理员操作日志表

    记录所有后台敏感操作，用于审计追溯。
    只追加不修改，操作人从 JWT 中获取，不可伪造。
    """

    __tablename__ = "admin_operation_logs"

    id = Column(Integer, primary_key=True, index=True)
    admin_id = Column(Integer, index=True, nullable=False, comment="操作人 ID（管理员用户 ID）")
    operation_type = Column(String(50), index=True, nullable=False, comment="操作类型：login/create/update/delete/reset_password")
    target_type = Column(String(50), index=True, nullable=True, comment="操作对象类型：user/article/question/position")
    target_id = Column(Integer, index=True, nullable=True, comment="操作对象 ID")
    detail = Column(Text, nullable=True, comment="操作详情（JSON 字符串，敏感字段脱敏）")
    ip_address = Column(String(50), nullable=True, comment="操作 IP 地址")
    user_agent = Column(String(500), nullable=True, comment="浏览器 User-Agent")
    created_at = Column(DateTime(timezone=True), server_default=func.now(), index=True, comment="操作时间")

    def __repr__(self):
        return f"<OperationLog(id={self.id}, admin_id={self.admin_id}, type={self.operation_type})>"
