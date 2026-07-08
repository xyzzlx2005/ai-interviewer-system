"""用户操作日志模型"""

from sqlalchemy import Column, DateTime, Integer, String, Text
from sqlalchemy.sql import func

from app.core.database import Base


class UserOperationLog(Base):
    """用户操作日志表

    记录所有普通用户的关键操作，用于行为分析、问题排查和审计。
    只追加不修改，操作人从 JWT 中获取，不可伪造。
    """

    __tablename__ = "user_operation_logs"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, index=True, nullable=False, comment="用户 ID")
    operation_type = Column(String(50), index=True, nullable=False, comment="操作类型：login/register/interview_start/interview_end/resume_create/resume_update/assessment_start/assessment_end")
    target_type = Column(String(50), index=True, nullable=True, comment="操作对象类型：interview/resume/assessment/position")
    target_id = Column(Integer, index=True, nullable=True, comment="操作对象 ID")
    detail = Column(Text, nullable=True, comment="操作详情（JSON 字符串，敏感字段脱敏）")
    ip_address = Column(String(50), nullable=True, comment="操作 IP 地址")
    user_agent = Column(String(500), nullable=True, comment="浏览器 User-Agent")
    created_at = Column(DateTime(timezone=True), server_default=func.now(), index=True, comment="操作时间")

    def __repr__(self):
        return f"<UserOperationLog(id={self.id}, user_id={self.user_id}, type={self.operation_type})>"
