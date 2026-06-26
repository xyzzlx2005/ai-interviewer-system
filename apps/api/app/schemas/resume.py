"""简历模块 Pydantic 请求/响应模型

对应 openapi.yaml 中的：
- ResumeUpdateRequest
- ResumeResponse
"""

from datetime import datetime

from pydantic import BaseModel, Field


class ResumeUpdateRequest(BaseModel):
    """简历更新请求（upsert 语义）"""

    education: str = Field(
        ...,
        description="教育背景（多行文本）",
        min_length=1,
        max_length=5000,
    )
    project_exp: str = Field(
        ...,
        description="项目经历（多行文本）",
        min_length=1,
        max_length=5000,
    )
    skills: str = Field(
        ...,
        description="技能特长（多行文本）",
        min_length=1,
        max_length=5000,
    )
    awards: str | None = Field(
        None,
        description="获奖情况（多行文本，可选）",
        max_length=5000,
    )


class ResumeResponse(BaseModel):
    """简历响应"""

    id: int = Field(..., description="简历 ID")
    user_id: int = Field(..., description="用户 ID")
    education: str = Field(..., description="教育背景")
    project_exp: str = Field(..., description="项目经历")
    skills: str = Field(..., description="技能特长")
    awards: str | None = Field(None, description="获奖情况")
    updated_at: datetime = Field(..., description="更新时间")
