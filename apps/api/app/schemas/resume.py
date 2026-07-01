"""简历模块 Pydantic 请求/响应模型

对应 openapi.yaml 中的：
- ResumeUpdateRequest
- ResumeResponse
- ParseResumeResponse
- ExtractedData
- PersonalInfo
- ConfidenceScores
- OptimizeResumeRequest
- OptimizeResumeResponse
- ImprovementItem
- CoverLetterRequest
- CoverLetterResponse
- SelfIntroRequest
- SelfIntroResponse
"""

from datetime import datetime
from typing import Literal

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


class PersonalInfo(BaseModel):
    """个人基本信息"""

    name: str | None = Field(None, description="姓名")
    phone: str | None = Field(None, description="电话")
    email: str | None = Field(None, description="邮箱")


class ExtractedData(BaseModel):
    """提取的结构化数据"""

    education: str | None = Field(None, description="教育背景")
    skills: str | None = Field(None, description="技能关键词")
    project_exp: str | None = Field(None, description="项目经历")
    work_exp: str | None = Field(None, description="工作经历")
    personal_info: PersonalInfo | None = Field(None, description="个人信息")


class ConfidenceScores(BaseModel):
    """各字段提取置信度"""

    education: float = Field(..., description="教育背景置信度", ge=0, le=1)
    skills: float = Field(..., description="技能置信度", ge=0, le=1)
    project_exp: float = Field(..., description="项目经历置信度", ge=0, le=1)


class ParseResumeResponse(BaseModel):
    """简历解析响应"""

    success: bool = Field(..., description="解析是否成功")
    file_name: str = Field(..., description="原始文件名")
    file_type: str = Field(..., description="文件类型（pdf/docx）")
    raw_text_length: int = Field(..., description="提取的原始文本长度")
    extracted_data: ExtractedData = Field(..., description="提取的结构化数据")
    confidence: ConfidenceScores = Field(..., description="置信度评分")
    warnings: list[str] = Field(..., description="解析警告信息")


# ========== Task 17: 简历优化相关模型 ==========

class OptimizeResumeRequest(BaseModel):
    """简历优化请求"""

    target_position_id: int | None = Field(
        None,
        description="目标岗位 ID（可选）",
    )
    optimize_type: Literal["full", "skills", "projects"] = Field(
        "full",
        description="优化类型：full（全部）/ skills（仅技能）/ projects（仅项目）",
    )


class ImprovementItem(BaseModel):
    """改进点条目"""

    section: str = Field(..., description="所属字段")
    original_text: str = Field(..., description="原文片段")
    optimized_text: str = Field(..., description="优化后片段")
    improvement_type: str = Field(..., description="改进类型")
    reason: str = Field(..., description="改进说明")


class OptimizedContent(BaseModel):
    """优化后的内容"""

    education: str | None = Field(None, description="优化后的教育背景")
    skills: str | None = Field(None, description="优化后的技能特长")
    project_exp: str | None = Field(None, description="优化后的项目经历")
    awards: str | None = Field(None, description="优化后的获奖情况")


class OptimizeResumeResponse(BaseModel):
    """简历优化响应"""

    optimization_id: int = Field(..., description="优化记录 ID")
    optimize_type: str = Field(..., description="优化类型")
    is_ai_generated: bool = Field(..., description="是否 AI 生成")
    optimized_content: OptimizedContent = Field(..., description="优化后内容")
    improvements: list[ImprovementItem] = Field(..., description="改进点列表")
    overall_suggestions: list[str] = Field(..., description="总体建议")
    created_at: datetime = Field(..., description="创建时间")


class OptimizeHistoryItem(BaseModel):
    """优化历史记录项"""

    id: int = Field(..., description="优化记录 ID")
    optimize_type: str = Field(..., description="优化类型")
    is_ai_generated: bool = Field(..., description="是否 AI 生成")
    is_applied: bool = Field(..., description="是否已应用")
    target_position: str | None = Field(None, description="目标岗位名称")
    created_at: datetime = Field(..., description="创建时间")


class OptimizeHistoryListResponse(BaseModel):
    """优化历史列表响应"""

    items: list[OptimizeHistoryItem] = Field(..., description="历史记录列表")
    total: int = Field(..., description="总记录数")
    page: int = Field(..., description="当前页码")
    page_size: int = Field(..., description="每页数量")


class CoverLetterRequest(BaseModel):
    """求职信生成请求"""

    position_id: int | None = Field(
        None,
        description="目标岗位 ID（可选）",
    )
    job_description: str | None = Field(
        None,
        description="职位描述（可选）",
        max_length=5000,
    )
    style: Literal["professional", "passionate", "concise"] = Field(
        "professional",
        description="风格类型：professional / passionate / concise",
    )


class CoverLetterResponse(BaseModel):
    """求职信响应"""

    record_id: int = Field(..., description="记录 ID")
    content: str = Field(..., description="求职信内容")
    is_ai_generated: bool = Field(..., description="是否 AI 生成")


class SelfIntroRequest(BaseModel):
    """自我介绍生成请求"""

    position_id: int | None = Field(
        None,
        description="目标岗位 ID（可选）",
    )
    duration: Literal["1min", "2min", "3min"] = Field(
        "2min",
        description="时长版本：1min / 2min / 3min",
    )


class SelfIntroResponse(BaseModel):
    """自我介绍响应"""

    content: str = Field(..., description="自我介绍内容")
    is_ai_generated: bool = Field(..., description="是否 AI 生成")


class CoverLetterHistoryItem(BaseModel):
    """求职信历史记录项"""

    id: int = Field(..., description="记录 ID")
    position_title: str | None = Field(None, description="目标岗位名称")
    style: str = Field(..., description="风格类型")
    is_ai_generated: bool = Field(..., description="是否 AI 生成")
    created_at: datetime = Field(..., description="创建时间")


class CoverLetterHistoryResponse(BaseModel):
    """求职信历史列表响应"""

    items: list[CoverLetterHistoryItem] = Field(..., description="历史记录列表")
    total: int = Field(..., description="总记录数")
    page: int = Field(..., description="当前页码")
    page_size: int = Field(..., description="每页数量")
