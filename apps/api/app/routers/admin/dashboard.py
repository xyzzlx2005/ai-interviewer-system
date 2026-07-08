"""运营后台数据看板路由

对应 openapi.yaml 中的 admin-dashboard 端点：
- GET /api/admin/dashboard/summary — 数据看板概览
- GET /api/admin/dashboard/user-growth — 用户增长趋势
- GET /api/admin/dashboard/position-distribution — 岗位分布
- GET /api/admin/dashboard/score-distribution — 面试得分分布
"""

from datetime import datetime, timedelta

from fastapi import APIRouter, Depends
from sqlalchemy import and_, func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.dependencies import get_current_admin
from app.models.article import Article
from app.models.interview import InterviewSession
from app.models.position import Position
from app.models.resume import Resume
from app.models.user import User
from app.schemas.admin.dashboard import (
    DashboardSummaryResponse,
    PositionDistributionItem,
    PositionDistributionResponse,
    ScoreDistributionResponse,
    ScoreDistributionSeries,
    UserGrowthResponse,
    UserGrowthSeries,
)

router = APIRouter(prefix="/api/admin/dashboard", tags=["admin-dashboard"])


@router.get("/summary", response_model=DashboardSummaryResponse)
async def get_dashboard_summary(
    current_user=Depends(get_current_admin),
    db: AsyncSession = Depends(get_db),
):
    """数据看板概览

    - 需要 admin 权限
    - 返回核心指标统计（用户数、面试数、简历数、文章数等）
    """
    today = datetime.utcnow().date()
    week_ago = today - timedelta(days=7)

    total_users = (await db.execute(select(func.count(User.id)))).scalar() or 0
    total_interviews = (await db.execute(select(func.count(InterviewSession.id)))).scalar() or 0
    total_resumes = (await db.execute(select(func.count(Resume.id)))).scalar() or 0
    total_articles = (await db.execute(select(func.count(Article.id)))).scalar() or 0

    today_start = datetime.combine(today, datetime.min.time())
    today_new_users = (
        await db.execute(
            select(func.count(User.id)).where(User.created_at >= today_start)
        )
    ).scalar() or 0
    today_interviews = (
        await db.execute(
            select(func.count(InterviewSession.id)).where(
                InterviewSession.start_time >= today_start
            )
        )
    ).scalar() or 0

    week_start = datetime.combine(week_ago, datetime.min.time())
    week_users = (
        await db.execute(
            select(func.count(User.id)).where(User.created_at >= week_start)
        )
    ).scalar() or 0
    week_interviews = (
        await db.execute(
            select(func.count(InterviewSession.id)).where(
                InterviewSession.start_time >= week_start
            )
        )
    ).scalar() or 0

    week_growth_users = round((week_users / max(total_users - week_users, 1)) * 100, 1)
    week_growth_interviews = round(
        (week_interviews / max(total_interviews - week_interviews, 1)) * 100, 1
    )

    active_users_7d = (
        await db.execute(
            select(func.count(func.distinct(InterviewSession.user_id))).where(
                InterviewSession.start_time >= week_start
            )
        )
    ).scalar() or 0

    duration_result = await db.execute(
        select(InterviewSession.start_time, InterviewSession.end_time).where(
            and_(
                InterviewSession.end_time.isnot(None),
                InterviewSession.status == "已结束",
            )
        )
    )
    duration_rows = duration_result.all()
    if duration_rows:
        total_seconds = sum(
            (row.end_time - row.start_time).total_seconds()
            for row in duration_rows
        )
        avg_interview_duration = round(total_seconds / len(duration_rows) / 60, 1)
    else:
        avg_interview_duration = 0.0

    return DashboardSummaryResponse(
        total_users=total_users,
        total_interviews=total_interviews,
        total_resumes=total_resumes,
        total_articles=total_articles,
        today_active_users=today_new_users,
        today_interviews=today_interviews,
        week_growth_users=week_growth_users,
        week_growth_interviews=week_growth_interviews,
        today_new_users=today_new_users,
        active_users_7d=active_users_7d,
        avg_interview_duration=avg_interview_duration,
    )


@router.get("/user-growth", response_model=UserGrowthResponse)
async def get_user_growth(
    days: int = 7,
    current_user=Depends(get_current_admin),
    db: AsyncSession = Depends(get_db),
):
    """用户增长趋势

    - 需要 admin 权限
    - 返回最近 N 天的新增用户和活跃用户数据
    """
    days = min(max(days, 1), 30)
    today = datetime.utcnow().date()

    x_axis = []
    new_user_data = []
    active_user_data = []

    for i in range(days - 1, -1, -1):
        date = today - timedelta(days=i)
        x_axis.append(date.strftime("%m-%d"))

        day_start = datetime.combine(date, datetime.min.time())
        day_end = datetime.combine(date + timedelta(days=1), datetime.min.time())

        new_users = (
            await db.execute(
                select(func.count(User.id)).where(
                    and_(
                        User.created_at >= day_start,
                        User.created_at < day_end,
                    )
                )
            )
        ).scalar() or 0
        new_user_data.append(new_users)

        active_users = (
            await db.execute(
                select(func.count(func.distinct(InterviewSession.user_id))).where(
                    and_(
                        InterviewSession.start_time >= day_start,
                        InterviewSession.start_time < day_end,
                    )
                )
            )
        ).scalar() or 0
        active_user_data.append(active_users)

    return UserGrowthResponse(
        x_axis=x_axis,
        series=[
            UserGrowthSeries(name="新增用户", data=new_user_data),
            UserGrowthSeries(name="活跃用户", data=active_user_data),
        ],
    )


@router.get("/position-distribution", response_model=PositionDistributionResponse)
async def get_position_distribution(
    current_user=Depends(get_current_admin),
    db: AsyncSession = Depends(get_db),
):
    """岗位分布

    - 需要 admin 权限
    - 返回各岗位的面试次数统计（Top 10）
    """
    result = await db.execute(
        select(
            Position.title,
            func.count(InterviewSession.id).label("count"),
        )
        .join(InterviewSession, InterviewSession.position_id == Position.id)
        .group_by(Position.id, Position.title)
        .order_by(func.count(InterviewSession.id).desc())
        .limit(10)
    )
    rows = result.all()

    items = [
        PositionDistributionItem(name=row[0], value=row[1])
        for row in rows
    ]

    return PositionDistributionResponse(items=items)


@router.get("/score-distribution", response_model=ScoreDistributionResponse)
async def get_score_distribution(
    current_user=Depends(get_current_admin),
    db: AsyncSession = Depends(get_db),
):
    """面试得分分布

    - 需要 admin 权限
    - 返回各分数段的面试人数统计
    """
    score_ranges = [
        ("0-60", 0, 60),
        ("60-70", 60, 70),
        ("70-80", 70, 80),
        ("80-90", 80, 90),
        ("90-100", 90, 101),
    ]

    x_axis = []
    data = []

    for label, min_score, max_score in score_ranges:
        x_axis.append(label)
        count = (
            await db.execute(
                select(func.count(InterviewSession.id)).where(
                    and_(
                        InterviewSession.final_score.isnot(None),
                        InterviewSession.final_score >= min_score,
                        InterviewSession.final_score < max_score,
                    )
                )
            )
        ).scalar() or 0
        data.append(count)

    return ScoreDistributionResponse(
        x_axis=x_axis,
        series=[
            ScoreDistributionSeries(name="面试人数", data=data),
        ],
    )
