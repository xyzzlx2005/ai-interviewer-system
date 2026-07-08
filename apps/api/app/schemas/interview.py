"""面试模块 Pydantic 请求/响应模型

对应 openapi.yaml 中的：
- CreateSessionRequest
- NextQuestionRequest
- QuestionWithAudio
- SessionResponse
- SessionListItem
- SessionDetail
- DialogueLog
- NextQuestionResponse
- EndSessionResponse
- AsrResponse

设计说明：
- audio_url 字段：Task7 中 TTS 未实现，降级返回空字符串（TTS 降级语义）
- avatar_state 字段：返回"说话"（Task8 实现真正的数字人动效）
- source 字段：标记题目来源（ai_generated/fallback/question_bank），不在 openapi 中但前端用于降级提示
- AsrResponse.confidence：Mock 模式返回 0.0，真实 ASR 接入后返回 0-1 浮点
"""

from datetime import datetime

from pydantic import BaseModel, Field

# ========== 请求模型 ==========


class CreateSessionRequest(BaseModel):
    """创建面试会话请求"""

    position_id: int = Field(..., description="岗位 ID")
    difficulty: int = Field(
        3,
        description="难度等级（1-5，默认 3）",
        ge=1,
        le=5,
    )
    pressure_level: str = Field(
        "L2",
        description="压力等级（L1=温和, L2=普通, L3=高压，默认 L2）",
    )


class NextQuestionRequest(BaseModel):
    """提交回答并获取下一题请求"""

    session_id: int = Field(..., description="面试会话 ID")
    question_id: int = Field(..., description="当前题目 ID")
    answer: str = Field(
        ...,
        description="用户回答（文字或 ASR 转文本）",
        min_length=1,
        max_length=10000,
    )


# ========== 响应模型 ==========


class QuestionWithAudio(BaseModel):
    """带音频的题目信息（TTS 降级时 audio_url 为空字符串）"""

    question_id: int = Field(..., description="题目 ID")
    question_text: str = Field(..., description="题目内容")
    audio_url: str = Field("", description="TTS 音频 URL（降级时为空字符串）")
    avatar_state: str = Field("说话", description="数字人头像状态（说话/思考/静止）")
    # source 字段：题目来源（不在 openapi，前端用于降级提示）
    source: str = Field("question_bank", description="题目来源（ai_generated/question_bank/fallback）")


class SessionResponse(BaseModel):
    """创建会话响应（含开场欢迎语 + 第一道题）"""

    session_id: int = Field(..., description="会话 ID")
    status: str = Field("进行中", description="会话状态（进行中/已结束）")
    greeting_audio_url: str = Field(
        "",
        description="开场欢迎语 TTS 音频 URL（降级时为空字符串，前端直接播放题目）",
    )
    greeting_text: str = Field(
        "",
        description="开场欢迎语文本（TTS 降级时前端可展示文字）",
    )
    current_question: QuestionWithAudio = Field(..., description="第一道题目")


class SessionListItem(BaseModel):
    """面试记录列表项"""

    id: int = Field(..., description="会话 ID")
    position_title: str = Field(..., description="岗位标题")
    status: str = Field(..., description="状态（进行中/已结束）")
    final_score: float | None = Field(None, description="最终得分（未结束时为 null）")
    start_time: datetime = Field(..., description="开始时间")
    end_time: datetime | None = Field(None, description="结束时间")


class DialogueLog(BaseModel):
    """对话日志项"""

    question_id: int = Field(..., description="题目 ID")
    question_text: str = Field(..., description="题目内容")
    answer: str = Field(..., description="用户回答")
    score: int = Field(..., description="单题得分（0-100）")
    is_follow_up: bool = Field(False, description="是否为追问")
    source: str = Field("question_bank", description="题目来源")


class SessionDetail(BaseModel):
    """面试详情（含对话回放）"""

    id: int = Field(..., description="会话 ID")
    position_title: str = Field(..., description="岗位标题")
    status: str = Field(..., description="状态（进行中/已结束）")
    final_score: float | None = Field(None, description="最终得分（未结束时为 null）")
    feedback: str | None = Field(None, description="面试反馈")
    dialogue_logs: list[DialogueLog] = Field(default_factory=list, description="对话日志")
    current_question: QuestionWithAudio | None = Field(
        None, description="当前题目（进行中会话返回，已结束时为 null）"
    )
    current_score: int = Field(0, description="当前累计得分（进行中会话使用）")
    start_time: datetime = Field(..., description="开始时间")
    end_time: datetime | None = Field(None, description="结束时间")


class NextQuestionResponse(BaseModel):
    """提交回答响应（含下一题或追问）"""

    next_question: QuestionWithAudio = Field(..., description="下一题或追问")
    current_score: int = Field(..., description="当前累计得分")
    is_finished: bool = Field(False, description="是否题目用完")
    is_follow_up: bool = Field(False, description="next_question 是否为追问")


class DimensionScores(BaseModel):
    """维度得分（5维）"""

    professional: int = Field(..., description="专业能力得分", ge=0, le=100)
    logical: int = Field(..., description="逻辑思维得分", ge=0, le=100)
    communication: int = Field(..., description="沟通表达得分", ge=0, le=100)
    fit: int = Field(..., description="岗位匹配度得分", ge=0, le=100)
    resilience: int = Field(..., description="抗压能力得分", ge=0, le=100)


class EndSessionResponse(BaseModel):
    """结束面试响应"""

    session_id: int = Field(..., description="会话 ID")
    final_score: float = Field(..., description="最终总分（0-100）")
    feedback: str = Field(..., description="面试反馈与建议")
    dimension_scores: DimensionScores | None = Field(None, description="维度得分")
    report_id: int | None = Field(None, description="评估报告 ID")


class QuestionReview(BaseModel):
    """逐题点评"""

    question_id: int = Field(..., description="题目 ID")
    question_text: str = Field(..., description="题目内容")
    question_type: str = Field(..., description="题目类型")
    user_answer: str = Field(..., description="用户回答")
    score: int = Field(..., description="本题得分（0-100）", ge=0, le=100)
    highlights: list[str] = Field(default_factory=list, description="回答亮点")
    improvements: list[str] = Field(default_factory=list, description="改进建议")


class ImprovementTip(BaseModel):
    """改进建议"""

    title: str = Field(..., description="建议标题")
    content: str = Field(..., description="建议内容")
    practice_method: str = Field(..., description="练习方法")
    expected_effect: str = Field(..., description="预期效果")
    related_article_id: int | None = Field(None, description="关联技巧库文章 ID")


class InterviewReportResponse(BaseModel):
    """面试评估报告响应"""

    report_id: int = Field(..., description="报告 ID")
    session_id: int = Field(..., description="面试会话 ID")
    total_score: float = Field(..., description="综合总分（0-100）")
    dimension_scores: DimensionScores = Field(..., description="5 维度得分")
    strengths: list[str] = Field(default_factory=list, description="优势分析")
    weaknesses: list[str] = Field(default_factory=list, description="不足分析")
    summary: str = Field(..., description="总体评价")
    question_reviews: list[QuestionReview] = Field(default_factory=list, description="逐题点评")
    improvement_tips: list[ImprovementTip] = Field(default_factory=list, description="改进建议")
    is_degraded: bool = Field(False, description="是否为降级生成")
    created_at: datetime = Field(..., description="报告生成时间")


class ReportGeneratingResponse(BaseModel):
    """报告生成中响应"""

    status: str = Field("generating", description="生成状态")
    estimated_time: int = Field(..., description="预计剩余时间（秒）")
    message: str = Field(..., description="提示信息")


class AsrResponse(BaseModel):
    """ASR 语音识别响应

    对应 openapi.yaml 中的 AsrResponse schema。
    降级语义：Mock 模式下 confidence=0.0、text 为占位提示，
    前端可据此提示用户"语音识别未启用，请使用文本输入"。
    """

    text: str = Field(..., description="ASR 识别出的文本")
    confidence: float = Field(
        ...,
        description="识别置信度（0-1），Mock 模式为 0.0",
        ge=0,
        le=1,
    )


# ========== 反问环节模型 ==========


class CandidateQuestionRequest(BaseModel):
    """候选人反问请求"""

    session_id: int = Field(..., description="面试会话 ID")
    question: str = Field(
        ...,
        description="候选人提出的问题",
        min_length=1,
        max_length=500,
    )


class CandidateAnswerResponse(BaseModel):
    """候选人反问回答响应"""

    answer: str = Field(..., description="AI 面试官的回答")
    question_score: int = Field(..., description="问题质量评分（0-100）")
    question_category: str = Field(..., description="问题分类")
    audio_url: str = Field("", description="回答音频 URL（TTS 降级时为空）")
