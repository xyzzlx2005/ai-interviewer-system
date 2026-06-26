"""简历模型"""

from sqlalchemy import Column, DateTime, ForeignKey, Integer, Text
from sqlalchemy.sql import func

from app.core.database import Base


class Resume(Base):
    """简历表"""
    __tablename__ = "resumes"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False, unique=True, comment="用户 ID")
    education = Column(Text, nullable=False, comment="教育背景")
    project_exp = Column(Text, nullable=False, comment="项目经历")
    skills = Column(Text, nullable=False, comment="技能特长")
    awards = Column(Text, nullable=True, comment="获奖情况")
    updated_at = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now(), comment="更新时间")

    def __repr__(self):
        return f"<Resume(id={self.id}, user_id={self.user_id})>"
