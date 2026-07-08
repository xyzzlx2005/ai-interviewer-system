"""面试路由

对应 openapi.yaml 中的 6 个端点：
- POST /api/interview/sessions — 创建面试会话
- GET /api/interview/sessions — 获取面试记录列表
- GET /api/interview/sessions/{session_id} — 获取面试详情
- POST /api/interview/next_question — 提交回答并获取下一题/追问
- POST /api/interview/sessions/{session_id}/end — 结束面试并生成评分
- POST /api/interview/asr — 语音识别（ASR）

分层规范：
- Router 层只做参数解析、调用 Service、返回响应
- 不直接操作数据库（通过 Service 层）
- 不编写业务规则（业务规则在 Service 层）
- 所有端点通过 JWT 认证保护
"""

from fastapi import APIRouter, Depends, File, Query, Request, UploadFile, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import settings
from app.core.database import get_db
from app.core.dependencies import CurrentUser, get_current_user
from app.core.exceptions import invalid_audio
from app.core.logging import logger
from app.schemas.interview import (
    AsrResponse,
    CandidateAnswerResponse,
    CandidateQuestionRequest,
    CreateSessionRequest,
    EndSessionResponse,
    InterviewReportResponse,
    NextQuestionRequest,
    NextQuestionResponse,
    ReportGeneratingResponse,
    SessionDetail,
    SessionListItem,
    SessionResponse,
)
from app.services.asr_service import AsrService
from app.services.interview_service import InterviewService
from app.services.report_service import ReportService
from app.services.user_operation_log_service import UserOperationLogService

router = APIRouter(prefix="/api/interview", tags=["interview"])


@router.post(
    "/sessions",
    response_model=SessionResponse,
    status_code=status.HTTP_201_CREATED,
)
async def create_session(
    request: Request,
    session_request: CreateSessionRequest,
    current_user: CurrentUser = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> SessionResponse:
    """创建面试会话

    用户选择岗位后创建面试会话，返回第一道题目。
    - 岗位必须存在
    - 难度等级 1-5（默认 3）
    - 第一题从题库按难度抽取
    """
    result = await InterviewService.create_session(
        db=db,
        user_id=current_user.user_id,
        request=session_request,
    )

    ip = request.client.host if request.client else None
    user_agent = request.headers.get("user-agent")
    await UserOperationLogService.log_operation(
        db,
        user_id=current_user.user_id,
        operation_type="interview_start",
        target_type="interview",
        target_id=result.session_id,
        detail={
            "position_id": session_request.position_id,
            "difficulty": session_request.difficulty,
        },
        ip_address=ip,
        user_agent=user_agent,
    )
    await db.commit()

    return result


@router.get("/sessions", response_model=list[SessionListItem])
async def get_sessions(
    status_filter: str | None = Query(None, alias="status", description="按状态筛选"),
    limit: int = Query(20, ge=1, le=100, description="返回数量限制"),
    current_user: CurrentUser = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> list[SessionListItem]:
    """获取面试记录列表

    普通用户只能看自己的会话记录。
    - 可按状态筛选（进行中/已结束）
    - 默认返回最近 20 条
    """
    return await InterviewService.get_sessions(
        db=db,
        user_id=current_user.user_id,
        status=status_filter,
        limit=limit,
    )


@router.get("/sessions/{session_id}", response_model=SessionDetail)
async def get_session_detail(
    session_id: int,
    current_user: CurrentUser = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> SessionDetail:
    """获取面试详情（含对话回放）

    返回会话完整对话日志和评分。
    - 归属校验：无法访问他人的会话
    - 校验失败返回 404（不暴露存在性）
    """
    return await InterviewService.get_session_detail(
        db=db,
        user_id=current_user.user_id,
        session_id=session_id,
    )


@router.post("/next_question", response_model=NextQuestionResponse)
async def next_question(
    request: NextQuestionRequest,
    current_user: CurrentUser = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> NextQuestionResponse:
    """提交回答并获取下一题/追问

    用户提交当前题目的回答，系统调用 DeepSeek 生成下一题或追问。
    - 降级策略：DeepSeek 超时（>5s）时，从内存题库随机抽取关联题目
    - 回答不能为空
    - 会话必须处于"进行中"状态
    """
    return await InterviewService.next_question(
        db=db,
        user_id=current_user.user_id,
        session_id=request.session_id,
        question_id=request.question_id,
        answer=request.answer,
    )


@router.post(
    "/sessions/{session_id}/end",
    response_model=EndSessionResponse,
)
async def end_session(
    request: Request,
    session_id: int,
    current_user: CurrentUser = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> EndSessionResponse:
    """结束面试并生成评分

    用户主动结束面试或题目用完后，系统计算总分并生成反馈。
    - 归属校验：无法结束他人的会话
    - 幂等：已结束的会话重复调用返回相同结果
    - 降级策略：DeepSeek 不可用时使用模板反馈
    """
    result = await InterviewService.end_session(
        db=db,
        user_id=current_user.user_id,
        session_id=session_id,
    )

    ip = request.client.host if request.client else None
    user_agent = request.headers.get("user-agent")
    await UserOperationLogService.log_operation(
        db,
        user_id=current_user.user_id,
        operation_type="interview_end",
        target_type="interview",
        target_id=session_id,
        detail={
            "final_score": result.final_score,
            "report_id": result.report_id,
        },
        ip_address=ip,
        user_agent=user_agent,
    )
    await db.commit()

    return result


@router.post(
    "/candidate_question",
    response_model=CandidateAnswerResponse,
)
async def candidate_question(
    request: CandidateQuestionRequest,
    current_user: CurrentUser = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> CandidateAnswerResponse:
    """候选人反问

    候选人向面试官提问，AI 生成回答并评估问题质量。
    - 归属校验：只能在自己的会话中提问
    - 会话必须处于"进行中"状态
    - 最多 3 次反问会计入评分
    - 降级策略：AI 不可用时使用模板回答
    """
    answer, question_score, category, audio_url = (
        await InterviewService.candidate_question(
            db=db,
            user_id=current_user.user_id,
            session_id=request.session_id,
            question=request.question,
        )
    )
    return CandidateAnswerResponse(
        answer=answer,
        question_score=question_score,
        question_category=category,
        audio_url=audio_url,
    )


@router.post("/asr", response_model=AsrResponse)
async def transcribe_audio(
    audio: UploadFile = File(..., description="音频文件（webm/wav，最大 5MB）"),
    current_user: CurrentUser = Depends(get_current_user),
) -> AsrResponse:
    """语音识别（ASR）

    接收前端上传的音频片段（webm/wav），返回识别后的文本。
    - 零预算约束：当前为 Mock 实现，返回固定文本和置信度 0.0
    - 隐私约束（P-08）：不存储原始录音，仅内存处理后返回文本
    - 错误响应：
      - 400 INVALID_AUDIO_001：音频格式不支持/文件过大/无音频字段
      - 500 ASR_001：ASR 服务内部异常
      - 503 ASR_002：ASR 服务不可用/额度耗尽
    """
    # 1. 文件字段存在性校验（File(...) 已保证，二次防御 content_type）
    if not audio.content_type:
        raise invalid_audio("缺少音频文件或 content_type 为空")

    # 2. 文件类型校验（白名单）
    if audio.content_type not in settings.ASR_ALLOWED_CONTENT_TYPES:
        logger.warning(
            "ASR 音频格式不支持: content_type=%s, user_id=%d",
            audio.content_type,
            current_user.user_id,
        )
        raise invalid_audio(
            f"不支持的音频格式: {audio.content_type}，"
            f"仅支持 {', '.join(settings.ASR_ALLOWED_CONTENT_TYPES)}"
        )

    # 3. 读取音频内容并校验大小（P-08：内存处理，不落盘）
    audio_data = await audio.read()
    if len(audio_data) == 0:
        raise invalid_audio("音频文件为空")
    if len(audio_data) > settings.ASR_MAX_AUDIO_SIZE:
        logger.warning(
            "ASR 音频过大: size=%d, limit=%d, user_id=%d",
            len(audio_data),
            settings.ASR_MAX_AUDIO_SIZE,
            current_user.user_id,
        )
        raise invalid_audio(
            f"音频文件过大: {len(audio_data)} 字节，"
            f"上限 {settings.ASR_MAX_AUDIO_SIZE} 字节"
        )

    # 4. 调用 ASR Service（Mock 优先，预留真实集成）
    # 日志策略（P-07）：仅记录大小和 content_type，不记录音频内容
    logger.info(
        "ASR 请求: user_id=%d, content_type=%s, size=%d",
        current_user.user_id,
        audio.content_type,
        len(audio_data),
    )
    result = await AsrService.transcribe(audio_data, audio.content_type)

    # 5. 返回响应（与 openapi.yaml AsrResponse 一致）
    return AsrResponse(text=result.text, confidence=result.confidence)


@router.get(
    "/sessions/{session_id}/report",
    response_model=InterviewReportResponse,
    responses={
        202: {"model": ReportGeneratingResponse},
    },
)
async def get_interview_report(
    session_id: int,
    current_user: CurrentUser = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> InterviewReportResponse:
    """获取面试评估报告

    获取指定面试会话的多维度 AI 评估报告。
    - 归属校验：无法访问他人的报告
    - 报告生成中返回 202 状态
    - AI 不可用时返回降级报告

    **二期功能（Task 19）**：5 维评分 + 逐题点评 + 改进建议
    """
    result = await ReportService.get_report(
        db=db,
        user_id=current_user.user_id,
        session_id=session_id,
    )
    if isinstance(result, ReportGeneratingResponse):
        from fastapi.responses import JSONResponse

        return JSONResponse(
            status_code=202,
            content=result.model_dump(),
        )
    return result


@router.post(
    "/sessions/{session_id}/report/regenerate",
    response_model=ReportGeneratingResponse,
    status_code=202,
)
async def regenerate_interview_report(
    session_id: int,
    current_user: CurrentUser = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> ReportGeneratingResponse:
    """重新生成评估报告

    手动触发重新生成面试评估报告。
    - 归属校验：只能重新生成自己的报告
    - 正在生成中时返回 400 错误
    - AI 恢复后可手动重试

    **二期功能（Task 19）**
    """
    return await ReportService.regenerate_report(
        db=db,
        user_id=current_user.user_id,
        session_id=session_id,
    )
