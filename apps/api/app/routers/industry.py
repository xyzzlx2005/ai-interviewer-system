"""行业数据路由模块

对应 openapi.yaml 中的 industry 标签：
- GET /api/industry/overview — 行业概览数据
- GET /api/industry/salary-trend — 薪资趋势数据
- GET /api/industry/demand-trend — 需求趋势数据
- GET /api/industry/skill-ranking — 技能热度排行
- GET /api/industry/{industry_code}/analysis — AI 行业分析
- GET /api/industry/compare — 岗位对比
- GET /api/industry/positions — 可对比岗位列表
- GET /api/industry/recommendations — 个性化推荐（需登录）

分层规范：
- 公开数据接口无需登录
- 个性化推荐接口需要 JWT 认证
- Router 层只做参数解析、调用 Service、返回响应
"""

from fastapi import APIRouter, Depends, Query
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.dependencies import CurrentUser, get_current_user
from app.schemas.industry import (
    ComparablePositionListResponse,
    DemandTrendResponse,
    IndustryAnalysisResponse,
    IndustryOverviewResponse,
    PositionCompareResponse,
    RecommendedPositionResponse,
    SalaryTrendResponse,
    SkillRankingResponse,
)
from app.services.industry_ai_service import IndustryAIService
from app.services.industry_data_service import IndustryDataService

router = APIRouter(prefix="/api/industry", tags=["industry"])


# ========== 行业概览 ==========

@router.get("/overview", response_model=IndustryOverviewResponse)
async def get_industry_overview(
    industry_code: str = Query(
        "internet",
        description="行业编码",
        enum=["internet", "ai", "finance"],
    ),
    db: AsyncSession = Depends(get_db),
):
    """获取行业概览数据（薪资+需求+技能+热门岗位）

    - 公开访问，无需登录
    - 返回聚合数据，用于行业洞察首页
    """
    return await IndustryDataService.get_overview(db, industry_code)


# ========== 薪资趋势 ==========

@router.get("/salary-trend", response_model=SalaryTrendResponse)
async def get_salary_trend(
    industry_code: str = Query(
        "internet",
        description="行业编码",
        enum=["internet", "ai", "finance"],
    ),
    position_code: str = Query(
        "frontend",
        description="岗位编码",
    ),
    city_code: str = Query(
        "beijing",
        description="城市编码",
        enum=["beijing", "shanghai", "shenzhen", "hangzhou"],
    ),
    experience_level: str = Query(
        "mid",
        description="经验等级",
        enum=["entry", "mid", "senior", "executive"],
    ),
    db: AsyncSession = Depends(get_db),
):
    """获取薪资趋势数据

    - 公开访问，无需登录
    - 按行业/岗位/城市/经验筛选
    - 返回近 5 年薪资分位数据
    """
    return await IndustryDataService.get_salary_trend(
        db,
        industry_code=industry_code,
        position_code=position_code,
        city_code=city_code,
        experience_level=experience_level,
    )


# ========== 需求趋势 ==========

@router.get("/demand-trend", response_model=DemandTrendResponse)
async def get_demand_trend(
    industry_code: str = Query(
        "internet",
        description="行业编码",
        enum=["internet", "ai", "finance"],
    ),
    position_code: str = Query(
        "frontend",
        description="岗位编码",
    ),
    city_code: str = Query(
        "beijing",
        description="城市编码",
        enum=["beijing", "shanghai", "shenzhen", "hangzhou"],
    ),
    period_type: str = Query(
        "year",
        description="周期类型",
        enum=["month", "quarter", "year"],
    ),
    db: AsyncSession = Depends(get_db),
):
    """获取需求趋势数据

    - 公开访问，无需登录
    - 按行业/岗位/城市/周期筛选
    - 返回需求量、供给量、供需比、增长率
    """
    return await IndustryDataService.get_demand_trend(
        db,
        industry_code=industry_code,
        position_code=position_code,
        city_code=city_code,
        period_type=period_type,
    )


# ========== 技能热度排行 ==========

@router.get("/skill-ranking", response_model=SkillRankingResponse)
async def get_skill_ranking(
    industry_code: str = Query(
        "internet",
        description="行业编码",
        enum=["internet", "ai", "finance"],
    ),
    top_technical: int = Query(20, description="技术技能数量", ge=1, le=50),
    top_soft: int = Query(10, description="软技能数量", ge=1, le=20),
    db: AsyncSession = Depends(get_db),
):
    """获取技能热度排行

    - 公开访问，无需登录
    - 返回技术技能 TOP N 和软技能 TOP N
    - 含热度指数、同比增长、提及次数
    """
    return await IndustryDataService.get_skill_ranking(
        db,
        industry_code=industry_code,
        top_technical=top_technical,
        top_soft=top_soft,
    )


# ========== AI 行业分析 ==========

@router.get("/{industry_code}/analysis", response_model=IndustryAnalysisResponse)
async def get_industry_analysis(
    industry_code: str,
    position_code: str | None = Query(None, description="岗位编码（可选）"),
    city_code: str = Query(
        "beijing",
        description="城市编码",
        enum=["beijing", "shanghai", "shenzhen", "hangzhou"],
    ),
    db: AsyncSession = Depends(get_db),
):
    """获取 AI 行业分析文本

    - 公开访问，无需登录
    - 包含 4 段结构：行业现状/驱动因素/未来展望/风险提示
    - 有 24 小时缓存，避免重复调用 AI
    - AI 不可用时返回静态降级内容
    """
    return await IndustryAIService.get_analysis(
        db,
        industry_code=industry_code,
        position_code=position_code,
        city_code=city_code,
    )


# ========== 岗位对比 ==========

@router.get("/compare", response_model=PositionCompareResponse)
async def compare_positions(
    position_codes: str = Query(
        ...,
        description="岗位编码列表（逗号分隔，2-3个）",
    ),
    industry_code: str = Query(
        "internet",
        description="行业编码",
        enum=["internet", "ai", "finance"],
    ),
    city_code: str = Query(
        "beijing",
        description="城市编码",
        enum=["beijing", "shanghai", "shenzhen", "hangzhou"],
    ),
    db: AsyncSession = Depends(get_db),
):
    """多岗位对比分析

    - 公开访问，无需登录
    - 支持 2-3 个岗位对比
    - 5 维度雷达图 + 详细对比表格
    """
    codes = [c.strip() for c in position_codes.split(",") if c.strip()]
    return await IndustryDataService.get_position_compare(
        db,
        position_codes=codes,
        industry_code=industry_code,
        city_code=city_code,
    )


# ========== 可对比岗位列表 ==========

@router.get("/positions", response_model=ComparablePositionListResponse)
async def get_comparable_positions(
    industry_code: str = Query(
        "internet",
        description="行业编码",
        enum=["internet", "ai", "finance"],
    ),
    city_code: str = Query(
        "beijing",
        description="城市编码",
        enum=["beijing", "shanghai", "shenzhen", "hangzhou"],
    ),
    db: AsyncSession = Depends(get_db),
):
    """获取可对比的岗位列表

    - 公开访问，无需登录
    - 返回所有可对比岗位及其热度/薪资
    - 用于岗位对比页的选择器
    """
    return await IndustryDataService.get_comparable_positions(
        db,
        industry_code=industry_code,
        city_code=city_code,
    )


# ========== 个性化推荐（需登录）==========

@router.get("/recommendations", response_model=RecommendedPositionResponse)
async def get_personalized_recommendations(
    industry_code: str = Query(
        "internet",
        description="行业编码",
        enum=["internet", "ai", "finance"],
    ),
    current_user: CurrentUser = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """获取个性化岗位推荐

    - 需要登录（JWT 认证）
    - 基于用户画像（简历+测评）生成推荐
    - 返回推荐岗位列表和匹配度
    """
    return await IndustryDataService.get_recommendations(
        db,
        user_id=current_user.user_id,
        industry_code=industry_code,
    )
