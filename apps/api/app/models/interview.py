"""面试会话模型"""

from sqlalchemy import JSON, Boolean, Column, DateTime, ForeignKey, Integer, String, Text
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


class InterviewReport(Base):
    """面试评估报告表（二期 Task 19）"""
    __tablename__ = "interview_reports"

    id = Column(Integer, primary_key=True, index=True)
    session_id = Column(
        Integer,
        ForeignKey("interview_sessions.id"),
        nullable=False,
        unique=True,
        comment="面试会话 ID（一对一）",
    )
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False, comment="用户 ID")
    total_score = Column(Integer, nullable=True, comment="综合总分（0-100）")
    dimension_scores = Column(JSON, nullable=True, comment="5 维度得分 JSON")
    strengths = Column(JSON, nullable=True, default=list, comment="优势分析（字符串数组）")
    weaknesses = Column(JSON, nullable=True, default=list, comment="不足分析（字符串数组）")
    summary = Column(Text, nullable=True, comment="总体评价")
    question_reviews = Column(JSON, nullable=True, default=list, comment="逐题点评（JSON 数组）")
    improvement_tips = Column(JSON, nullable=True, default=list, comment="改进建议（JSON 数组）")
    is_degraded = Column(Boolean, default=False, nullable=False, comment="是否为降级生成")
    status = Column(
        String(20),
        nullable=False,
        default="generating",
        comment="生成状态（generating/completed/failed）",
    )
    error_message = Column(Text, nullable=True, comment="失败时的错误信息")
    created_at = Column(DateTime(timezone=True), server_default=func.now(), comment="创建时间")
    updated_at = Column(
        DateTime(timezone=True),
        server_default=func.now(),
        onupdate=func.now(),
        comment="更新时间",
    )

    def __repr__(self):
        return f"<InterviewReport(id={self.id}, session_id={self.session_id}, status={self.status})>"
