"""面试会话模型"""

from sqlalchemy import JSON, Column, DateTime, ForeignKey, Integer, String, Text
from sqlalchemy.sql import func

from app.core.database import Base


class InterviewSession(Base):
    """面试会话表"""
    __tablename__ = "interview_sessions"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False, comment="用户 ID")
    position_id = Column(Integer, ForeignKey("positions.id"), nullable=False, comment="岗位 ID")
    status = Column(String(20), nullable=False, default="进行中", comment="状态（进行中/已结束）")
    dialogue_logs = Column(JSON, nullable=True, default=list, comment="对话日志（JSON 数组）")
    final_score = Column(Integer, nullable=True, comment="最终得分（0-100）")
    feedback = Column(Text, nullable=True, comment="面试反馈")
    start_time = Column(DateTime(timezone=True), server_default=func.now(), comment="开始时间")
    end_time = Column(DateTime(timezone=True), nullable=True, comment="结束时间")

    def __repr__(self):
        return f"<InterviewSession(id={self.id}, status={self.status})>"
