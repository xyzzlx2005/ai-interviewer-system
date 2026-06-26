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

设计说明：
- audio_url 字段：Task7 中 TTS 未实现，降级返回空字符串（TTS 降级语义）
- avatar_state 字段：返回"说话"（Task8 实现真正的数字人动效）
- source 字段：标记题目来源（ai_generated/fallback/question_bank），不在 openapi 中但前端用于降级提示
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
    """创建会话响应（含第一道题）"""

    session_id: int = Field(..., description="会话 ID")
    status: str = Field("进行中", description="会话状态（进行中/已结束）")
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
    start_time: datetime = Field(..., description="开始时间")
    end_time: datetime | None = Field(None, description="结束时间")


class NextQuestionResponse(BaseModel):
    """提交回答响应（含下一题或追问）"""

    next_question: QuestionWithAudio = Field(..., description="下一题或追问")
    current_score: int = Field(..., description="当前累计得分")
    is_finished: bool = Field(False, description="是否题目用完")
    is_follow_up: bool = Field(False, description="next_question 是否为追问")


class DimensionScores(BaseModel):
    """维度得分"""

    professional: int = Field(..., description="专业能力得分")
    logic: int = Field(..., description="逻辑思维得分")
    communication: int = Field(..., description="沟通表达得分")
    match: int = Field(..., description="岗位匹配度得分")


class EndSessionResponse(BaseModel):
    """结束面试响应"""

    session_id: int = Field(..., description="会话 ID")
    final_score: float = Field(..., description="最终总分（0-100）")
    feedback: str = Field(..., description="面试反馈与建议")
    dimension_scores: DimensionScores | None = Field(None, description="维度得分")
