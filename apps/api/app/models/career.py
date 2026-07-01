"""职业测评与发展路径模型"""

from sqlalchemy import JSON, Boolean, Column, DateTime, ForeignKey, Integer, String, Text
from sqlalchemy.sql import func

from app.core.database import Base


class CareerAssessment(Base):
    """职业测评表"""

    __tablename__ = "career_assessments"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False, comment="用户 ID")
    assessment_type = Column(String(20), nullable=False, comment="测评类型（holland/mbti）")
    status = Column(String(20), nullable=False, default="in_progress", comment="状态（in_progress/completed）")
    current_question = Column(Integer, nullable=False, default=0, comment="当前题目索引")
    answers = Column(JSON, nullable=True, default=dict, comment="答题记录（JSON）")
    scores = Column(JSON, nullable=True, default=dict, comment="测评得分（JSON）")
    type_code = Column(String(10), nullable=True, comment="类型代码（如 RIA/INTP）")
    report_content = Column(Text, nullable=True, comment="报告内容")
    is_degraded = Column(Boolean, default=False, nullable=False, comment="是否为降级生成")
    report_status = Column(
        String(20),
        nullable=False,
        default="none",
        comment="报告状态（none/generating/completed/failed）",
    )
    completed_at = Column(DateTime(timezone=True), nullable=True, comment="完成时间")
    created_at = Column(DateTime(timezone=True), server_default=func.now(), comment="创建时间")
    updated_at = Column(
        DateTime(timezone=True),
        server_default=func.now(),
        onupdate=func.now(),
        comment="更新时间",
    )

    def __repr__(self):
        return f"<CareerAssessment(id={self.id}, type={self.assessment_type}, status={self.status})>"


class CareerPathway(Base):
    """职业路径模板表"""

    __tablename__ = "career_pathways"

    id = Column(Integer, primary_key=True, index=True)
    position_id = Column(Integer, ForeignKey("positions.id"), nullable=False, comment="岗位 ID")
    position_title = Column(String(100), nullable=False, comment="岗位名称")
    description = Column(Text, nullable=True, comment="路径描述")
    phases = Column(JSON, nullable=False, default=list, comment="阶段定义（JSON数组）")
    nodes = Column(JSON, nullable=False, default=list, comment="路径节点（JSON数组）")
    skill_tree = Column(JSON, nullable=False, default=list, comment="技能树数据（JSON数组）")
    total_phases = Column(Integer, nullable=False, default=3, comment="阶段总数")
    total_nodes = Column(Integer, nullable=False, default=0, comment="节点总数")
    total_skills = Column(Integer, nullable=False, default=0, comment="技能总数")
    difficulty = Column(String(20), nullable=True, comment="难度等级")
    estimated_duration = Column(String(50), nullable=True, comment="预计时长")
    is_active = Column(Boolean, default=True, nullable=False, comment="是否启用")
    created_at = Column(DateTime(timezone=True), server_default=func.now(), comment="创建时间")
    updated_at = Column(
        DateTime(timezone=True),
        server_default=func.now(),
        onupdate=func.now(),
        comment="更新时间",
    )

    def __repr__(self):
        return f"<CareerPathway(id={self.id}, position={self.position_title})>"


class UserPathwayProgress(Base):
    """用户路径进度表"""

    __tablename__ = "user_pathway_progress"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False, comment="用户 ID")
    pathway_id = Column(Integer, ForeignKey("career_pathways.id"), nullable=False, comment="路径 ID")
    current_phase = Column(Integer, nullable=False, default=0, comment="当前阶段索引")
    completed_nodes = Column(JSON, nullable=False, default=list, comment="已完成节点 ID 列表")
    node_progress = Column(JSON, nullable=False, default=dict, comment="各节点详细进度（JSON）")
    ai_advice_status = Column(
        String(20),
        nullable=False,
        default="none",
        comment="AI 建议状态（none/generating/completed/failed）",
    )
    ai_advice = Column(JSON, nullable=True, comment="AI 个性化建议（JSON）")
    is_degraded = Column(Boolean, default=False, nullable=False, comment="是否为降级状态")
    last_studied_at = Column(DateTime(timezone=True), nullable=True, comment="最后学习时间")
    created_at = Column(DateTime(timezone=True), server_default=func.now(), comment="创建时间")
    updated_at = Column(
        DateTime(timezone=True),
        server_default=func.now(),
        onupdate=func.now(),
        comment="更新时间",
    )

    def __repr__(self):
        return f"<UserPathwayProgress(user_id={self.user_id}, pathway_id={self.pathway_id})>"


class UserSkillProgress(Base):
    """用户技能学习进度表"""

    __tablename__ = "user_skill_progress"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False, comment="用户 ID")
    pathway_id = Column(Integer, ForeignKey("career_pathways.id"), nullable=False, comment="路径 ID")
    skill_id = Column(String(100), nullable=False, comment="技能 ID")
    status = Column(
        String(20),
        nullable=False,
        default="not_started",
        comment="学习状态（not_started/learning/mastered）",
    )
    progress = Column(Integer, nullable=False, default=0, comment="进度百分比（0-100）")
    notes = Column(Text, nullable=True, comment="学习笔记")
    completed_at = Column(DateTime(timezone=True), nullable=True, comment="掌握时间")
    created_at = Column(DateTime(timezone=True), server_default=func.now(), comment="创建时间")
    updated_at = Column(
        DateTime(timezone=True),
        server_default=func.now(),
        onupdate=func.now(),
        comment="更新时间",
    )

    __table_args__ = ()

    def __repr__(self):
        return f"<UserSkillProgress(user_id={self.user_id}, skill={self.skill_id}, status={self.status})>"
