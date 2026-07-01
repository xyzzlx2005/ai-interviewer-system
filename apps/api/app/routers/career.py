"""职业规划路由

对应 openapi.yaml 中的 6 个端点：
- GET /api/career/assessments - 获取列表
- POST /api/career/assessments/start - 开始测评
- GET /api/career/assessments/{id} - 获取详情
- PUT /api/career/assessments/{id}/progress - 保存进度
- POST /api/career/assessments/{id}/submit - 提交测评
- POST /api/career/assessments/{id}/report/regenerate - 重新生成报告

分层规范：
- Router 层只做参数解析、调用 Service、返回响应
- 不直接操作数据库（通过 Service 层）
- 所有端点通过 JWT 认证保护
"""

from fastapi import APIRouter, Depends, Query, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.dependencies import CurrentUser, get_current_user
from app.schemas.career import (
    AssessmentDetailResponse,
    AssessmentListItem,
    SaveProgressRequest,
    SaveProgressResponse,
    StartAssessmentRequest,
    StartAssessmentResponse,
    SubmitAssessmentResponse,
)
from app.services.assessment_service import AssessmentService

router = APIRouter(prefix="/api/career", tags=["career"])


@router.get("/assessments", response_model=list[AssessmentListItem])
async def get_assessments(
    limit: int = Query(20, ge=1, le=100, description="返回数量限制"),
    current_user: CurrentUser = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> list[AssessmentListItem]:
    """获取用户测评列表

    普通用户只能看自己的测评记录。
    - 默认返回最近 20 条
    """
    return await AssessmentService.list_user_assessments(
        db=db,
        user_id=current_user.user_id,
        limit=limit,
    )


@router.post(
    "/assessments/start",
    response_model=StartAssessmentResponse,
    status_code=status.HTTP_201_CREATED,
)
async def start_assessment(
    request: StartAssessmentRequest,
    current_user: CurrentUser = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> StartAssessmentResponse:
    """开始新的测评

    创建测评记录并返回题目列表。
    - 支持霍兰德职业兴趣测试（holland）
    - 支持 MBTI 性格类型测试（mbti）
    """
    return await AssessmentService.start_assessment(
        db=db,
        user_id=current_user.user_id,
        assessment_type=request.assessment_type,
    )


@router.get("/assessments/{assessment_id}", response_model=AssessmentDetailResponse)
async def get_assessment_detail(
    assessment_id: int,
    current_user: CurrentUser = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> AssessmentDetailResponse:
    """获取测评详情

    返回测评完整信息，包括答题记录、得分和报告。
    - 归属校验：只能查看自己的测评
    """
    return await AssessmentService.get_assessment(
        db=db,
        user_id=current_user.user_id,
        assessment_id=assessment_id,
    )


@router.put("/assessments/{assessment_id}/progress", response_model=SaveProgressResponse)
async def save_progress(
    assessment_id: int,
    request: SaveProgressRequest,
    current_user: CurrentUser = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> SaveProgressResponse:
    """保存答题进度

    保存当前题目索引和答题记录，支持断点续做。
    - 只能保存进行中的测评
    """
    return await AssessmentService.save_progress(
        db=db,
        user_id=current_user.user_id,
        assessment_id=assessment_id,
        current_question=request.current_question,
        answers=request.answers,
    )


@router.post(
    "/assessments/{assessment_id}/submit",
    response_model=SubmitAssessmentResponse,
)
async def submit_assessment(
    assessment_id: int,
    current_user: CurrentUser = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> SubmitAssessmentResponse:
    """提交测评

    计算测评结果并异步生成AI报告。
    - 计算各维度得分
    - 生成类型代码
    - 后台异步生成报告（AI 或降级模板）
    """
    return await AssessmentService.submit_assessment(
        db=db,
        user_id=current_user.user_id,
        assessment_id=assessment_id,
    )


@router.post("/assessments/{assessment_id}/report/regenerate")
async def regenerate_report(
    assessment_id: int,
    current_user: CurrentUser = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> dict:
    """重新生成测评报告

    触发报告重新生成，返回生成中状态。
    - 报告正在生成中时不可重复触发
    """
    return await AssessmentService.regenerate_report(
        db=db,
        user_id=current_user.user_id,
        assessment_id=assessment_id,
    )
