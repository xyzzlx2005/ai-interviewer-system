"""职业规划路由

对应 openapi.yaml 中的端点：
- 测评相关（6 个）
- 路径相关（7 个，Task 16）

分层规范：
- Router 层只做参数解析、调用 Service、返回响应
- 不直接操作数据库（通过 Service 层）
- 所有端点通过 JWT 认证保护
"""

from fastapi import APIRouter, Depends, Query, Response, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.dependencies import CurrentUser, get_current_user
from app.schemas.career import (
    AssessmentDetailResponse,
    AssessmentListItem,
    PathwayDetailResponse,
    PathwayListResponse,
    PathwayProgressResponse,
    PersonalizeRequest,
    ReportGeneratingResponse,
    SaveProgressRequest,
    SaveProgressResponse,
    SkillProgressRequest,
    SkillProgressResponse,
    SkillTreeResponse,
    StartAssessmentRequest,
    StartAssessmentResponse,
    SubmitAssessmentResponse,
)
from app.services.assessment_service import AssessmentService
from app.services.pathway_service import PathwayService

router = APIRouter(prefix="/api/career", tags=["career"])


# ========== 测评相关端点 ==========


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


# ========== 路径相关端点（Task 16）==========


@router.get("/pathways", response_model=PathwayListResponse)
async def get_pathway_list(
    current_user: CurrentUser = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> PathwayListResponse:
    """获取职业路径列表

    获取所有可用的职业路径模板（按岗位分类）。
    首次访问时自动初始化种子数据。
    """
    pathways = await PathwayService.get_pathway_list(db=db)
    return PathwayListResponse(pathways=pathways)


@router.get("/pathways/{position_id}", response_model=PathwayDetailResponse)
async def get_pathway_detail(
    position_id: int,
    current_user: CurrentUser = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> PathwayDetailResponse:
    """获取职业路径详情

    获取指定岗位的职业路径详情，包括阶段定义和路径节点数据，
    以及用户的学习进度信息。
    - 归属校验：Service 层已处理
    """
    return await PathwayService.get_pathway_detail(
        db=db,
        user_id=current_user.user_id,
        position_id=position_id,
    )


@router.get("/pathways/{position_id}/skills", response_model=SkillTreeResponse)
async def get_skill_tree(
    position_id: int,
    current_user: CurrentUser = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> SkillTreeResponse:
    """获取技能树数据

    获取指定岗位的技能树数据及用户学习进度。
    - 递归合并用户进度信息
    - 返回进度汇总统计
    """
    return await PathwayService.get_skill_tree(
        db=db,
        user_id=current_user.user_id,
        position_id=position_id,
    )


@router.post(
    "/pathways/{position_id}/personalize",
    response_model=ReportGeneratingResponse,
    status_code=status.HTTP_202_ACCEPTED,
)
async def trigger_personalize(
    position_id: int,
    request: PersonalizeRequest | None = None,
    current_user: CurrentUser = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> ReportGeneratingResponse:
    """生成个性化路径建议

    异步触发生成个性化路径建议。收集用户画像+面试评估+测评结果，
    生成个性化发展建议。
    - 正在生成中时不可重复触发
    - 降级策略：AI 不可用时自动降级为标准路径
    """
    preferences = request.model_dump() if request else {}
    result = await PathwayService.trigger_personalize(
        db=db,
        user_id=current_user.user_id,
        position_id=position_id,
        preferences=preferences,
    )
    return ReportGeneratingResponse(**result)


@router.get("/pathways/{position_id}/advice")
async def get_pathway_advice(
    position_id: int,
    response: Response,
    current_user: CurrentUser = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """获取 AI 建议状态与内容

    获取个性化建议的生成状态与内容。
    - 未触发过时自动触发第一次生成（返回 202）
    - 生成中返回 202 状态码
    - 生成完成返回 200 状态码及建议内容
    """
    result = await PathwayService.get_advice(
        db=db,
        user_id=current_user.user_id,
        position_id=position_id,
    )
    if result.get("status") == "generating":
        response.status_code = status.HTTP_202_ACCEPTED
    return result


@router.put(
    "/pathways/{position_id}/skill-progress",
    response_model=SkillProgressResponse,
)
async def update_skill_progress(
    position_id: int,
    request: SkillProgressRequest,
    current_user: CurrentUser = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> SkillProgressResponse:
    """保存技能学习进度

    更新单个技能的学习状态和进度。
    - 自动更新进度汇总统计
    - 状态 mastered 时记录完成时间
    """
    return await PathwayService.update_skill_progress(
        db=db,
        user_id=current_user.user_id,
        position_id=position_id,
        skill_id=request.skill_id,
        status=request.status,
        progress=request.progress,
    )


@router.get(
    "/pathways/{position_id}/progress",
    response_model=PathwayProgressResponse,
)
async def get_overall_progress(
    position_id: int,
    current_user: CurrentUser = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> PathwayProgressResponse:
    """获取整体路径进度

    获取用户在该路径上的整体学习进度统计。
    - 路径进度：当前阶段、已完成节点、完成率
    - 技能进度：已掌握/学习中/未开始数量、整体进度
    """
    return await PathwayService.get_overall_progress(
        db=db,
        user_id=current_user.user_id,
        position_id=position_id,
    )
