"""运营后台-面试记录管理路由

对应 openapi.yaml 中的 admin-interviews 端点：
- GET /api/admin/interviews - 面试列表
- GET /api/admin/interviews/{interview_id} - 面试详情
- GET /api/admin/interviews/{interview_id}/report - 面试报告
- GET /api/admin/interviews/export - 导出 CSV
- GET /api/admin/interviews/stats/overview - 总览统计
- GET /api/admin/interviews/stats/trend - 趋势统计
- GET /api/admin/interviews/stats/by-position - 按岗位统计
- GET /api/admin/interviews/stats/score-distribution - 得分分布

分层规范：
- 所有后台接口需校验 admin 角色
- Router 层只做参数解析、调用 Service、返回响应
- 导出操作记录操作日志
"""

from datetime import date

from fastapi import APIRouter, Depends, Query, Request
from fastapi.responses import StreamingResponse
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.dependencies import CurrentUser, get_current_admin
from app.schemas.admin.interview import (
    AdminDimensionScores,
    AdminInterviewDailyStat,
    AdminInterviewDetailResponse,
    AdminInterviewListItem,
    AdminInterviewListResponse,
    AdminInterviewPositionStat,
    AdminInterviewReportResponse,
    AdminInterviewScoreDistributionResponse,
    AdminInterviewStatsByPositionResponse,
    AdminInterviewStatsOverviewResponse,
    AdminInterviewStatsTrendResponse,
    AdminPositionBrief,
    AdminQuestionReview,
    AdminScoreBucket,
    AdminUserBrief,
)
from app.services.admin.interview_service import AdminInterviewService

router = APIRouter(prefix="/api/admin/interviews", tags=["admin-interviews"])


# ========== 转换辅助函数 ==========


def _to_list_item(item: dict) -> AdminInterviewListItem:
    """将字典转换为列表项响应模型"""
    return AdminInterviewListItem(
        id=item["id"],
        user_id=item["user_id"],
        user_nickname=item["user_nickname"],
        user_avatar=item.get("user_avatar"),
        position_id=item["position_id"],
        position_title=item["position_title"],
        status=item["status"],
        total_score=item.get("total_score"),
        question_count=item.get("question_count", 0),
        duration_seconds=item.get("duration_seconds"),
        report_status=item["report_status"],
        created_at=item["created_at"],
        completed_at=item.get("completed_at"),
    )


def _to_detail_response(detail: dict) -> AdminInterviewDetailResponse:
    """将字典转换为详情响应模型"""
    return AdminInterviewDetailResponse(
        id=detail["id"],
        user=AdminUserBrief(
            id=detail["user"]["id"],
            nickname=detail["user"]["nickname"],
            avatar_url=detail["user"].get("avatar_url"),
        ),
        position=AdminPositionBrief(
            id=detail["position"]["id"],
            title=detail["position"]["title"],
        ),
        status=detail["status"],
        difficulty=detail.get("difficulty", 3),
        total_score=detail.get("total_score"),
        duration_seconds=detail.get("duration_seconds"),
        question_count=detail.get("question_count", 0),
        answered_count=detail.get("answered_count", 0),
        messages=detail.get("messages", []),
        created_at=detail["created_at"],
        completed_at=detail.get("completed_at"),
    )


def _to_report_response(report: dict) -> AdminInterviewReportResponse:
    """将字典转换为报告响应模型"""
    dim_scores = report.get("dimension_scores", {})
    question_reviews = [
        AdminQuestionReview(**qr) for qr in report.get("question_reviews", [])
    ]

    return AdminInterviewReportResponse(
        id=report["id"],
        interview_id=report["interview_id"],
        total_score=report["total_score"],
        dimension_scores=AdminDimensionScores(
            professional=dim_scores.get("professional", 0),
            logic=dim_scores.get("logic", 0),
            communication=dim_scores.get("communication", 0),
            matching=dim_scores.get("matching", 0),
            stress_resistance=dim_scores.get("stress_resistance", 0),
        ),
        overall_evaluation=report.get("overall_evaluation", ""),
        question_reviews=question_reviews,
        improvement_suggestions=report.get("improvement_suggestions", []),
        strengths=report.get("strengths", []),
        generated_at=report["generated_at"],
        is_ai_generated=report.get("is_ai_generated", False),
    )


# ========== 面试列表路由 ==========


@router.get("", response_model=AdminInterviewListResponse)
async def get_interviews(
    page: int = Query(1, ge=1, description="页码（从 1 开始）"),
    page_size: int = Query(20, ge=1, le=100, description="每页数量"),
    keyword: str | None = Query(None, description="搜索关键词（用户名/岗位名模糊匹配）"),
    position_id: int | None = Query(None, description="按岗位 ID 筛选"),
    status: str | None = Query(
        None,
        description="按面试状态筛选",
        regex="^(in_progress|completed|cancelled|timeout)$",
    ),
    min_score: float | None = Query(None, ge=0, le=100, description="最低得分"),
    max_score: float | None = Query(None, ge=0, le=100, description="最高得分"),
    start_date: date | None = Query(None, description="开始日期（YYYY-MM-DD）"),
    end_date: date | None = Query(None, description="结束日期（YYYY-MM-DD）"),
    report_status: str | None = Query(
        None,
        description="按报告状态筛选",
        regex="^(not_generated|generating|generated|failed)$",
    ),
    sort_by: str = Query(
        "created_at",
        description="排序字段",
        regex="^(created_at|completed_at|total_score)$",
    ),
    sort_order: str = Query(
        "desc",
        description="排序方向",
        regex="^(asc|desc)$",
    ),
    current_user: CurrentUser = Depends(get_current_admin),
    db: AsyncSession = Depends(get_db),
):
    """获取面试记录列表（分页/筛选）

    - 需要 admin 权限
    - 支持关键词搜索、岗位筛选、状态筛选、分数范围、日期范围、报告状态筛选
    - 默认按创建时间倒序排列
    """
    items, total = await AdminInterviewService.get_interviews(
        db,
        page=page,
        page_size=page_size,
        keyword=keyword,
        position_id=position_id,
        status=status,
        min_score=min_score,
        max_score=max_score,
        start_date=start_date,
        end_date=end_date,
        report_status=report_status,
        sort_by=sort_by,
        sort_order=sort_order,
    )

    list_items = [_to_list_item(item) for item in items]

    return AdminInterviewListResponse(
        items=list_items,
        total=total,
        page=page,
        page_size=page_size,
    )


# ========== 面试详情路由 ==========


@router.get("/{interview_id}", response_model=AdminInterviewDetailResponse)
async def get_interview_detail(
    interview_id: int,
    current_user: CurrentUser = Depends(get_current_admin),
    db: AsyncSession = Depends(get_db),
):
    """获取面试详情（含对话日志）

    - 需要 admin 权限
    - 面试不存在时返回 404（NOT_FOUND_004）
    """
    detail = await AdminInterviewService.get_interview_detail(db, interview_id)
    return _to_detail_response(detail)


# ========== 面试报告路由 ==========


@router.get("/{interview_id}/report", response_model=AdminInterviewReportResponse)
async def get_interview_report(
    interview_id: int,
    current_user: CurrentUser = Depends(get_current_admin),
    db: AsyncSession = Depends(get_db),
):
    """获取面试报告详情

    - 需要 admin 权限
    - 面试不存在时返回 404（NOT_FOUND_004）
    - 若报告未生成，返回基础信息（is_ai_generated=false）
    """
    report = await AdminInterviewService.get_interview_report(db, interview_id)
    return _to_report_response(report)


# ========== CSV 导出路由 ==========


@router.get("/export")
async def export_interviews(
    request: Request,
    keyword: str | None = Query(None, description="搜索关键词"),
    position_id: int | None = Query(None, description="按岗位 ID 筛选"),
    status: str | None = Query(
        None,
        description="按状态筛选",
        regex="^(in_progress|completed|cancelled|timeout)$",
    ),
    start_date: date | None = Query(None, description="开始日期"),
    end_date: date | None = Query(None, description="结束日期"),
    current_user: CurrentUser = Depends(get_current_admin),
    db: AsyncSession = Depends(get_db),
):
    """导出面试记录 CSV

    - 需要 admin 权限
    - 按筛选条件导出全部符合条件的记录
    - 记录操作日志
    """
    csv_content = await AdminInterviewService.export_interviews_csv(
        db,
        keyword=keyword,
        position_id=position_id,
        status=status,
        start_date=start_date,
        end_date=end_date,
    )

    # 记录操作日志
    ip = request.client.host if request.client else None
    user_agent = request.headers.get("user-agent")
    await AdminInterviewService.log_operation(
        db,
        admin_id=current_user.user_id,
        operation_type="export",
        target_type="interview",
        detail={
            "keyword": keyword,
            "position_id": position_id,
            "status": status,
            "start_date": start_date.isoformat() if start_date else None,
            "end_date": end_date.isoformat() if end_date else None,
        },
        ip_address=ip,
        user_agent=user_agent,
    )
    await db.commit()

    # 流式响应
    filename = f"interviews_{date.today().isoformat()}.csv"

    def iter_csv():
        yield csv_content.encode("utf-8-sig")  # 带 BOM，Excel 兼容

    return StreamingResponse(
        iter_csv(),
        media_type="text/csv; charset=utf-8",
        headers={
            "Content-Disposition": f"attachment; filename={filename}",
        },
    )


# ========== 统计：总览 ==========


@router.get("/stats/overview", response_model=AdminInterviewStatsOverviewResponse)
async def get_stats_overview(
    start_date: date | None = Query(None, description="统计开始日期（默认近30天）"),
    end_date: date | None = Query(None, description="统计结束日期"),
    current_user: CurrentUser = Depends(get_current_admin),
    db: AsyncSession = Depends(get_db),
):
    """面试总览统计

    - 需要 admin 权限
    - 返回总面试数、完成数、完成率、平均得分、平均时长、通过率
    """
    stats = await AdminInterviewService.get_stats_overview(
        db,
        start_date=start_date,
        end_date=end_date,
    )

    return AdminInterviewStatsOverviewResponse(
        total_interviews=stats["total_interviews"],
        completed_count=stats["completed_count"],
        completion_rate=stats["completion_rate"],
        avg_score=stats.get("avg_score"),
        avg_duration=stats.get("avg_duration"),
        pass_rate=stats.get("pass_rate"),
    )


# ========== 统计：趋势 ==========


@router.get("/stats/trend", response_model=AdminInterviewStatsTrendResponse)
async def get_stats_trend(
    days: int = Query(30, ge=7, le=90, description="统计天数"),
    current_user: CurrentUser = Depends(get_current_admin),
    db: AsyncSession = Depends(get_db),
):
    """面试趋势统计

    - 需要 admin 权限
    - 返回每日面试次数和平均得分的趋势数据
    """
    daily_stats = await AdminInterviewService.get_stats_trend(db, days=days)

    items = [
        AdminInterviewDailyStat(
            date=item["date"],
            count=item["count"],
            avg_score=item.get("avg_score"),
            completion_rate=item["completion_rate"],
        )
        for item in daily_stats
    ]

    return AdminInterviewStatsTrendResponse(daily_stats=items)


# ========== 统计：按岗位 ==========


@router.get("/stats/by-position", response_model=AdminInterviewStatsByPositionResponse)
async def get_stats_by_position(
    start_date: date | None = Query(None, description="统计开始日期"),
    end_date: date | None = Query(None, description="统计结束日期"),
    top_n: int = Query(10, ge=5, le=50, description="返回前 N 个岗位"),
    current_user: CurrentUser = Depends(get_current_admin),
    db: AsyncSession = Depends(get_db),
):
    """按岗位统计面试

    - 需要 admin 权限
    - 按岗位分组统计面试次数、完成率、平均得分
    """
    items_data = await AdminInterviewService.get_stats_by_position(
        db,
        start_date=start_date,
        end_date=end_date,
        top_n=top_n,
    )

    items = [
        AdminInterviewPositionStat(
            position_id=item["position_id"],
            position_title=item["position_title"],
            interview_count=item["interview_count"],
            completion_rate=item["completion_rate"],
            avg_score=item.get("avg_score"),
        )
        for item in items_data
    ]

    return AdminInterviewStatsByPositionResponse(items=items)


# ========== 统计：得分分布 ==========


@router.get("/stats/score-distribution", response_model=AdminInterviewScoreDistributionResponse)
async def get_score_distribution(
    start_date: date | None = Query(None, description="统计开始日期"),
    end_date: date | None = Query(None, description="统计结束日期"),
    position_id: int | None = Query(None, description="按岗位筛选（可选）"),
    current_user: CurrentUser = Depends(get_current_admin),
    db: AsyncSession = Depends(get_db),
):
    """面试得分分布统计

    - 需要 admin 权限
    - 获取得分区间分布统计（0-59, 60-69, 70-79, 80-89, 90-100）
    """
    distribution = await AdminInterviewService.get_score_distribution(
        db,
        start_date=start_date,
        end_date=end_date,
        position_id=position_id,
    )

    buckets = [
        AdminScoreBucket(
            range=b["range"],
            count=b["count"],
            percentage=b["percentage"],
        )
        for b in distribution["buckets"]
    ]

    return AdminInterviewScoreDistributionResponse(
        total_count=distribution["total_count"],
        buckets=buckets,
    )
