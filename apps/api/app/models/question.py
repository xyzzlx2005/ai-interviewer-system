"""题库模型

包含：
- Question: 原有面试题库表（保留向后兼容，供面试引擎使用）
- QuestionCategory: 题目分类表（运营后台题库管理使用）
- InterviewQuestion: 面试题目表（运营后台题库管理使用，支持完整 CRUD）
"""

from sqlalchemy import (
    JSON,
    Boolean,
    Column,
    DateTime,
    ForeignKey,
    Index,
    Integer,
    String,
    Text,
    func,
)
from sqlalchemy.orm import relationship

from app.core.database import Base


class Question(Base):
    """面试题库表（旧版，保留向后兼容）"""

    __tablename__ = "question_bank"

    id = Column(Integer, primary_key=True, index=True)
    position_id = Column(Integer, ForeignKey("positions.id"), nullable=False, comment="关联岗位 ID")
    question_text = Column(Text, nullable=False, comment="题目内容")
    difficulty = Column(Integer, nullable=False, default=3, comment="难度等级（1-5）")
    question_type = Column(String(20), nullable=False, comment="题目类型（技术题/行为题/场景题/压力题）")
    keywords = Column(JSON, nullable=True, comment="评分关键词列表")

    def __repr__(self):
        return f"<Question(id={self.id}, type={self.question_type})>"


class QuestionCategory(Base):
    """题目分类表（支持 N 级分类树）

    用于运营后台题库管理的分类体系，支持多级树形结构。
    """

    __tablename__ = "question_categories"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(50), nullable=False, comment="分类名称")
    parent_id = Column(
        Integer,
        ForeignKey("question_categories.id"),
        nullable=True,
        comment="父分类 ID（NULL 为顶级）",
    )
    sort_order = Column(Integer, default=0, comment="排序权重")
    level = Column(Integer, nullable=False, default=1, comment="层级（1/2/3...）")
    is_active = Column(Boolean, default=True, comment="是否启用")
    question_count = Column(Integer, default=0, comment="题目数量（缓存）")
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(
        DateTime(timezone=True), server_default=func.now(), onupdate=func.now()
    )

    parent = relationship("QuestionCategory", remote_side=[id], back_populates="children")
    children = relationship(
        "QuestionCategory", back_populates="parent", order_by="QuestionCategory.sort_order"
    )
    questions = relationship("InterviewQuestion", back_populates="category")

    __table_args__ = (
        Index("idx_question_category_parent", "parent_id"),
        Index("idx_question_category_sort", "sort_order"),
        Index("idx_question_category_active", "is_active"),
    )

    def __repr__(self):
        return f"<QuestionCategory(id={self.id}, name={self.name})>"


class InterviewQuestion(Base):
    """面试题目表（统一题库，面试引擎 + 运营后台共用）

    支持完整的题目管理：单选/多选/判断/简答/论述/编程 六种答题形式，
    支持面试场景分类（技术/行为/场景/压力），支持分类、难度、关键词、软删除等。
    """

    __tablename__ = "interview_questions"

    id = Column(Integer, primary_key=True, index=True)
    question_type = Column(
        String(20),
        nullable=False,
        default="short_answer",
        comment="答题形式：single_choice/multiple_choice/true_false/short_answer/essay/coding",
    )
    interview_type = Column(
        String(20),
        nullable=False,
        default="技术题",
        comment="面试场景：技术题/行为题/场景题/压力题",
        index=True,
    )
    category_id = Column(
        Integer,
        ForeignKey("question_categories.id"),
        nullable=True,
        comment="所属分类 ID（可选）",
    )
    difficulty = Column(
        Integer,
        nullable=False,
        default=3,
        comment="难度等级（1-5，1最简单，5最难）",
        index=True,
    )
    question_text = Column(Text, nullable=False, comment="题干")
    options = Column(JSON, nullable=True, comment="选项列表（JSON 格式，选择题使用）")
    correct_answer = Column(Text, nullable=True, comment="正确答案（选择题存选项标识，主观题存参考答案）")
    explanation = Column(Text, nullable=True, comment="答案解析")
    reference_answer = Column(Text, nullable=True, comment="参考答案要点（主观题使用）")
    keywords = Column(JSON, nullable=True, comment="评分关键词列表")
    position_id = Column(
        Integer,
        ForeignKey("positions.id"),
        nullable=False,
        comment="关联岗位 ID",
        index=True,
    )
    is_active = Column(Boolean, default=True, comment="是否启用", index=True)
    sort_order = Column(Integer, default=0, comment="排序权重")
    created_by = Column(Integer, nullable=True, comment="创建人用户 ID")
    updated_by = Column(Integer, nullable=True, comment="更新人用户 ID")
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(
        DateTime(timezone=True), server_default=func.now(), onupdate=func.now()
    )
    is_deleted = Column(Boolean, default=False, comment="是否软删除", index=True)

    category = relationship("QuestionCategory", back_populates="questions")

    __table_args__ = (
        Index("idx_iq_category", "category_id"),
        Index("idx_iq_type", "question_type"),
        Index("idx_iq_interview_type", "interview_type"),
        Index("idx_iq_difficulty", "difficulty"),
        Index("idx_iq_position_difficulty", "position_id", "difficulty"),
        Index("idx_iq_position_interview_type", "position_id", "interview_type"),
    )

    def __repr__(self):
        return f"<InterviewQuestion(id={self.id}, type={self.question_type})>"
