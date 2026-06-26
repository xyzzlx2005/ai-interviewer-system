"""岗位模型"""

from sqlalchemy import Column, Integer, String, Text

from app.core.database import Base


class Position(Base):
    """岗位表"""
    __tablename__ = "positions"

    id = Column(Integer, primary_key=True, index=True)
    title = Column(String(100), nullable=False, comment="岗位名称")
    category = Column(String(50), nullable=False, comment="岗位分类")
    description = Column(Text, nullable=False, comment="岗位描述")
    icon = Column(String(50), nullable=True, comment="图标（emoji 或 URL）")

    def __repr__(self):
        return f"<Position(id={self.id}, title={self.title})>"
