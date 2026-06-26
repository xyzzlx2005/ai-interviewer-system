"""面试路由

对应 openapi.yaml 中的 5 个端点：
- POST /api/interview/sessions — 创建面试会话
- GET /api/interview/sessions — 获取面试记录列表
- GET /api/interview/sessions/{session_id} — 获取面试详情
- POST /api/interview/next_question — 提交回答并获取下一题/追问
- POST /api/interview/sessions/{session_id}/end — 结束面试并生成评分

分层规范：
- Router 层只做参数解析、调用 Service、返回响应
- 不直接操作数据库（通过 Service 层）
- 不编写业务规则（业务规则在 Service 层）
- 所有端点通过 JWT 认证保护
"""

from fastapi import APIRouter, Depends, Query, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.dependencies import CurrentUser, get_current_user
from app.schemas.interview import (
    CreateSessionRequest,
    EndSessionResponse,
    NextQuestionRequest,
    NextQuestionResponse,
    SessionDetail,
    SessionListItem,
    SessionResponse,
)
from app.services.interview_service import InterviewService

router = APIRouter(prefix="/api/interview", tags=["interview"])


@router.post(
    "/sessions",
    response_model=SessionResponse,
    status_code=status.HTTP_201_CREATED,
)
async def create_session(
    request: CreateSessionRequest,
    current_user: CurrentUser = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> SessionResponse:
    """创建面试会话

    用户选择岗位后创建面试会话，返回第一道题目。
    - 岗位必须存在
    - 难度等级 1-5（默认 3）
    - 第一题从题库按难度抽取
    """
    return await InterviewService.create_session(
        db=db,
        user_id=current_user.user_id,
        request=request,
    )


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
    return await InterviewService.end_session(
        db=db,
        user_id=current_user.user_id,
        session_id=session_id,
    )
