"""简历模型"""

from sqlalchemy import JSON, Boolean, Column, DateTime, ForeignKey, Integer, String, Text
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


class ResumeOptimization(Base):
    """简历优化记录表"""
    __tablename__ = "resume_optimizations"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False, index=True, comment="用户 ID")
    target_position_id = Column(Integer, ForeignKey("positions.id"), nullable=True, comment="目标岗位 ID")
    optimize_type = Column(String(20), nullable=False, default="full", comment="优化类型")
    original_content = Column(JSON, nullable=False, comment="原始内容快照")
    optimized_content = Column(JSON, nullable=False, comment="优化后内容")
    improvements = Column(JSON, nullable=True, comment="改进点列表")
    overall_suggestions = Column(JSON, nullable=True, comment="总体建议")
    is_ai_generated = Column(Boolean, default=True, comment="是否 AI 生成")
    is_applied = Column(Boolean, default=False, comment="是否已应用到简历")
    created_at = Column(DateTime(timezone=True), server_default=func.now(), comment="创建时间")

    def __repr__(self):
        return f"<ResumeOptimization(id={self.id}, user_id={self.user_id})>"


class CoverLetterRecord(Base):
    """求职信记录表"""
    __tablename__ = "cover_letter_records"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False, index=True, comment="用户 ID")
    position_id = Column(Integer, ForeignKey("positions.id"), nullable=True, comment="目标岗位 ID")
    content = Column(Text, nullable=False, comment="求职信内容")
    job_description = Column(Text, nullable=True, comment="职位描述原文")
    style = Column(String(20), nullable=False, default="professional", comment="风格类型")
    is_ai_generated = Column(Boolean, default=True, comment="是否 AI 生成")
    created_at = Column(DateTime(timezone=True), server_default=func.now(), comment="创建时间")

    def __repr__(self):
        return f"<CoverLetterRecord(id={self.id}, user_id={self.user_id})>"


class SelfIntroRecord(Base):
    """自我介绍稿记录表"""
    __tablename__ = "self_intro_records"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False, index=True, comment="用户 ID")
    position_id = Column(Integer, ForeignKey("positions.id"), nullable=True, comment="目标岗位 ID")
    content = Column(Text, nullable=False, comment="自我介绍内容")
    duration = Column(String(10), nullable=False, default="2min", comment="时长类型")
    is_ai_generated = Column(Boolean, default=True, comment="是否 AI 生成")
    created_at = Column(DateTime(timezone=True), server_default=func.now(), comment="创建时间")

    def __repr__(self):
        return f"<SelfIntroRecord(id={self.id}, user_id={self.user_id})>"
