"""内容模块 Pydantic 请求/响应模型

对应 openapi.yaml 中的：
- PositionItem / PositionDetail
- QuestionItem
"""


from pydantic import BaseModel, Field


class PositionItem(BaseModel):
    """岗位列表项（精简）"""

    id: int = Field(..., description="岗位 ID")
    title: str = Field(..., description="岗位名称")
    category: str = Field(..., description="岗位分类")
    icon: str | None = Field(None, description="图标（emoji 或 URL）")


class PositionDetail(BaseModel):
    """岗位详情"""

    id: int = Field(..., description="岗位 ID")
    title: str = Field(..., description="岗位名称")
    category: str = Field(..., description="岗位分类")
    description: str = Field(..., description="岗位描述")
    icon: str | None = Field(None, description="图标（emoji 或 URL）")


class QuestionItem(BaseModel):
    """题目项"""

    id: int = Field(..., description="题目 ID")
    question_text: str = Field(..., description="题目内容")
    difficulty: int = Field(..., description="难度等级（1-5）", ge=1, le=5)
    question_type: str = Field(..., description="题目类型")
    keywords: list[str] | None = Field(None, description="评分关键词列表")
