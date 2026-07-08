"""运营后台-面试记录管理 Pydantic 模型

对应 openapi.yaml 中的 admin-interviews schemas:
- AdminInterviewListResponse / AdminInterviewListItem
- AdminInterviewDetailResponse / AdminInterviewMessage
- AdminInterviewReportResponse / AdminQuestionReview
- AdminInterviewStatsOverviewResponse
- AdminInterviewStatsTrendResponse / AdminInterviewDailyStat
- AdminInterviewStatsByPositionResponse / AdminInterviewPositionStat
- AdminInterviewScoreDistributionResponse / AdminScoreBucket
- AdminUserBrief / AdminPositionBrief
"""

from datetime import date, datetime

from pydantic import BaseModel, Field

# ========== 通用精简模型 ==========


class AdminUserBrief(BaseModel):
    """用户精简信息"""

    id: int
    nickname: str
    avatar_url: str | None = None

    class Config:
        from_attributes = True


class AdminPositionBrief(BaseModel):
    """岗位精简信息"""

    id: int
    title: str

    class Config:
        from_attributes = True


# ========== 面试列表 ==========


class AdminInterviewListItem(BaseModel):
    """面试记录列表项"""

    id: int
    user_id: int
    user_nickname: str = Field(..., description="用户昵称")
    user_avatar: str | None = Field(None, description="用户头像 URL")
    position_id: int
    position_title: str = Field(..., description="岗位名称")
    status: str = Field(..., description="状态（in_progress/completed/cancelled/timeout）")
    total_score: float | None = Field(None, description="总得分（0-100）")
    question_count: int = Field(..., description="题目数量")
    duration_seconds: int | None = Field(None, description="时长（秒）")
    report_status: str = Field(..., description="报告状态（not_generated/generating/generated/failed）")
    created_at: datetime
    completed_at: datetime | None = None

    class Config:
        from_attributes = True


class AdminInterviewListResponse(BaseModel):
    """面试列表响应"""

    items: list[AdminInterviewListItem]
    total: int
    page: int
    page_size: int


# ========== 面试详情 ==========


class AdminInterviewMessage(BaseModel):
    """对话消息"""

    id: int
    role: str = Field(..., description="角色（interviewer/candidate/system）")
    content: str
    question_id: int | None = None
    score: float | None = None
    is_follow_up: bool = Field(False, description="是否为追问")
    timestamp: datetime

    class Config:
        from_attributes = True


class AdminInterviewDetailResponse(BaseModel):
    """面试详情响应"""

    id: int
    user: AdminUserBrief
    position: AdminPositionBrief
    status: str = Field(..., description="状态（in_progress/completed/cancelled/timeout）")
    difficulty: int = Field(3, description="难度等级（1-5）")
    total_score: float | None = None
    duration_seconds: int | None = None
    question_count: int
    answered_count: int
    messages: list[AdminInterviewMessage] = Field(default_factory=list)
    created_at: datetime
    completed_at: datetime | None = None

    class Config:
        from_attributes = True


# ========== 面试报告 ==========


class AdminDimensionScores(BaseModel):
    """维度得分（5维）"""

    professional: float = Field(..., description="专业能力")
    logic: float = Field(..., description="逻辑思维")
    communication: float = Field(..., description="沟通表达")
    matching: float = Field(..., description="岗位匹配")
    stress_resistance: float = Field(..., description="抗压能力")


class AdminQuestionReview(BaseModel):
    """逐题点评"""

    question_id: int
    question_text: str
    score: float
    user_answer_summary: str = Field("", description="回答摘要")
    review_comment: str = Field(..., description="点评内容")
    is_follow_up: bool = False


class AdminInterviewReportResponse(BaseModel):
    """面试报告详情响应"""

    id: int
    interview_id: int
    total_score: float
    dimension_scores: AdminDimensionScores
    overall_evaluation: str = Field(..., description="综合评价")
    question_reviews: list[AdminQuestionReview] = Field(default_factory=list, description="逐题点评")
    improvement_suggestions: list[str] = Field(default_factory=list, description="改进建议")
    strengths: list[str] = Field(default_factory=list, description="优势亮点")
    generated_at: datetime
    is_ai_generated: bool

    class Config:
        from_attributes = True


# ========== 统计相关 ==========


class AdminInterviewStatsOverviewResponse(BaseModel):
    """面试总览统计响应"""

    total_interviews: int = Field(..., description="总面试次数")
    completed_count: int = Field(..., description="完成次数")
    completion_rate: float = Field(..., description="完成率（%）")
    avg_score: float | None = Field(None, description="平均得分")
    avg_duration: int | None = Field(None, description="平均时长（秒）")
    pass_rate: float | None = Field(None, description="通过率（60分以上，%）")


class AdminInterviewDailyStat(BaseModel):
    """每日面试统计数据点"""

    date: date
    count: int = Field(..., description="面试次数")
    avg_score: float | None = None
    completion_rate: float = Field(..., description="完成率（%）")


class AdminInterviewStatsTrendResponse(BaseModel):
    """面试趋势统计响应"""

    daily_stats: list[AdminInterviewDailyStat]


class AdminInterviewPositionStat(BaseModel):
    """岗位面试统计"""

    position_id: int
    position_title: str
    interview_count: int
    completion_rate: float = Field(..., description="完成率（%）")
    avg_score: float | None = None


class AdminInterviewStatsByPositionResponse(BaseModel):
    """按岗位统计响应"""

    items: list[AdminInterviewPositionStat]


class AdminScoreBucket(BaseModel):
    """得分分布区间"""

    range: str = Field(..., description="分数区间（如 '0-59', '60-69'）")
    count: int
    percentage: float = Field(..., description="占比（%）")


class AdminInterviewScoreDistributionResponse(BaseModel):
    """得分分布统计响应"""

    total_count: int
    buckets: list[AdminScoreBucket]
