"""题库模型"""

from sqlalchemy import JSON, Column, ForeignKey, Integer, String, Text

from app.core.database import Base


class Question(Base):
    """面试题库表"""
    __tablename__ = "question_bank"

    id = Column(Integer, primary_key=True, index=True)
    position_id = Column(Integer, ForeignKey("positions.id"), nullable=False, comment="关联岗位 ID")
    question_text = Column(Text, nullable=False, comment="题目内容")
    difficulty = Column(Integer, nullable=False, default=3, comment="难度等级（1-5）")
    question_type = Column(String(20), nullable=False, comment="题目类型（技术题/行为题/场景题/压力题）")
    keywords = Column(JSON, nullable=True, comment="评分关键词列表")

    def __repr__(self):
        return f"<Question(id={self.id}, type={self.question_type})>"
