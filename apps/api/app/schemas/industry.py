"""行业数据模块 Pydantic 请求/响应模型

对应 openapi.yaml 中的 industry 标签端点。
"""

from pydantic import BaseModel, Field

# ========== 通用类型 ==========

class SalaryDataPoint(BaseModel):
    """薪资数据点（单个时间点）"""

    year: int = Field(..., description="年份")
    p25: float = Field(..., description="25分位薪资（K/月）")
    p50: float = Field(..., description="50分位薪资（中位数）")
    p75: float = Field(..., description="75分位薪资")
    p90: float = Field(..., description="90分位薪资")


class DemandDataPoint(BaseModel):
    """需求数据点"""

    period: str = Field(..., description="周期值（如 2025 / 2025-Q1）")
    demand_count: int = Field(..., description="需求量")
    supply_count: int = Field(..., description="供给量")
    demand_ratio: float = Field(..., description="供需比")
    yoy_growth: float = Field(..., description="同比增长率（%）")


class SkillRankItem(BaseModel):
    """技能排行项"""

    rank: int = Field(..., description="排名")
    skill_name: str = Field(..., description="技能名称")
    skill_category: str = Field(..., description="技能分类：technical/soft")
    heat_score: float = Field(..., description="热度指数（0-100）")
    yoy_growth: float = Field(..., description="同比增长（%）")
    mention_count: int = Field(..., description="提及次数")


# ========== 薪资趋势 ==========

class SalaryTrendResponse(BaseModel):
    """薪资趋势响应"""

    industry_code: str = Field(..., description="行业编码")
    position_code: str = Field(..., description="岗位编码")
    city_code: str = Field(..., description="城市编码")
    experience_level: str = Field(..., description="经验等级")
    data: list[SalaryDataPoint] = Field(..., description="薪资时间序列数据")


# ========== 需求趋势 ==========

class DemandTrendResponse(BaseModel):
    """需求趋势响应"""

    industry_code: str = Field(..., description="行业编码")
    position_code: str = Field(..., description="岗位编码")
    city_code: str = Field(..., description="城市编码")
    period_type: str = Field(..., description="周期类型")
    data: list[DemandDataPoint] = Field(..., description="需求时间序列数据")


# ========== 技能排行 ==========

class SkillRankingResponse(BaseModel):
    """技能热度排行响应"""

    industry_code: str = Field(..., description="行业编码")
    technical_skills: list[SkillRankItem] = Field(..., description="技术技能排行")
    soft_skills: list[SkillRankItem] = Field(..., description="软技能排行")
    top_technical_count: int = Field(20, description="技术技能数量")
    top_soft_count: int = Field(10, description="软技能数量")


# ========== 行业概览 ==========

class IndustryOverviewStats(BaseModel):
    """行业概览统计卡片"""

    avg_salary: float = Field(..., description="平均薪资（中位数，K/月）")
    salary_yoy: float = Field(..., description="薪资同比增长（%）")
    total_demand: int = Field(..., description="年度总需求量")
    demand_yoy: float = Field(..., description="需求同比增长（%）")
    demand_ratio: float = Field(..., description="最新供需比")
    hot_position: str = Field(..., description="最热门岗位名称")
    hot_skill: str = Field(..., description="最热门技能名称")


class IndustryOverviewResponse(BaseModel):
    """行业概览响应"""

    industry_code: str = Field(..., description="行业编码")
    industry_name: str = Field(..., description="行业名称")
    stats: IndustryOverviewStats = Field(..., description="概览统计数据")
    salary_trend: list[SalaryDataPoint] = Field(..., description="薪资趋势（精简）")
    demand_trend: list[DemandDataPoint] = Field(..., description="需求趋势（精简）")
    top_skills: list[SkillRankItem] = Field(..., description="TOP 10 技能")
    hot_positions: list[dict] = Field(..., description="热门岗位 TOP 5")


# ========== AI 行业分析 ==========

class IndustryAnalysisContent(BaseModel):
    """AI 分析内容结构"""

    current_situation: str = Field(..., description="行业现状")
    driving_factors: str = Field(..., description="驱动因素")
    future_outlook: str = Field(..., description="未来展望")
    risk_warning: str = Field(..., description="风险提示")


class IndustryAnalysisResponse(BaseModel):
    """AI 行业分析响应"""

    industry_code: str = Field(..., description="行业编码")
    industry_name: str = Field(..., description="行业名称")
    content: IndustryAnalysisContent = Field(..., description="分析内容")
    is_degraded: bool = Field(False, description="是否降级生成")
    generated_at: str = Field(..., description="生成时间（ISO 格式）")
    expires_at: str = Field(..., description="过期时间（ISO 格式）")


# ========== 岗位对比 ==========

class PositionCompareDimension(BaseModel):
    """对比维度数据"""

    salary_level: float = Field(..., description="薪资水平（0-100 标准化）")
    demand_heat: float = Field(..., description="需求热度（0-100）")
    entry_barrier: float = Field(..., description="入门门槛（0-100）")
    growth_potential: float = Field(..., description="发展前景（0-100）")
    work_pressure: float = Field(..., description="工作压力（0-100，越高压力越大）")


class PositionCompareItem(BaseModel):
    """岗位对比项"""

    position_id: int = Field(..., description="岗位 ID")
    position_code: str = Field(..., description="岗位编码")
    position_name: str = Field(..., description="岗位名称")
    avg_salary: float = Field(..., description="平均薪资（K/月）")
    demand_count: int = Field(..., description="年度需求量")
    demand_yoy: float = Field(..., description="需求同比（%）")
    core_skills: list[str] = Field(..., description="核心技能 TOP 5")
    education_requirement: str = Field(..., description="学历要求")
    dimensions: PositionCompareDimension = Field(..., description="5 维对比数据")


class PositionCompareResponse(BaseModel):
    """岗位对比响应"""

    positions: list[PositionCompareItem] = Field(..., description="对比岗位列表")
    summary: str = Field(..., description="对比总结")


# ========== 可对比岗位列表 ==========

class ComparablePositionItem(BaseModel):
    """可对比岗位项"""

    position_id: int = Field(..., description="岗位 ID")
    position_code: str = Field(..., description="岗位编码")
    position_name: str = Field(..., description="岗位名称")
    category: str = Field(..., description="岗位分类")
    avg_salary: float = Field(..., description="平均薪资（K/月）")
    heat_score: float = Field(..., description="热度指数")


class ComparablePositionListResponse(BaseModel):
    """可对比岗位列表响应"""

    items: list[ComparablePositionItem] = Field(..., description="岗位列表")
    total: int = Field(..., description="总数")


# ========== 个性化推荐 ==========

class RecommendedPositionItem(BaseModel):
    """个性化推荐岗位项"""

    position_id: int = Field(..., description="岗位 ID")
    position_name: str = Field(..., description="岗位名称")
    category: str = Field(..., description="岗位分类")
    avg_salary: float = Field(..., description="平均薪资（K/月）")
    match_score: float = Field(..., description="匹配度（0-100）")
    match_reason: str = Field(..., description="匹配原因")
    demand_heat: str = Field(..., description="需求热度：hot/warm/cool")


class RecommendedPositionResponse(BaseModel):
    """个性化岗位推荐响应"""

    recommendations: list[RecommendedPositionItem] = Field(..., description="推荐列表")
    based_on: str = Field(..., description="推荐依据：resume/assessment/both")
