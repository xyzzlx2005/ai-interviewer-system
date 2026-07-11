"""运营后台-数据看板 Pydantic 模型"""

from pydantic import BaseModel, Field


class DashboardSummaryResponse(BaseModel):
    """数据看板概览响应"""

    total_users: int = Field(..., description="用户总数")
    total_interviews: int = Field(..., description="面试总次数")
    total_resumes: int = Field(..., description="简历总数")
    total_articles: int = Field(..., description="文章总数")
    today_active_users: int = Field(..., description="今日活跃用户数")
    today_interviews: int = Field(..., description="今日面试次数")
    week_growth_users: float = Field(..., description="本周用户增长率（%）")
    week_growth_interviews: float = Field(..., description="本周面试增长率（%）")
    today_new_users: int = Field(..., description="今日新增用户数")
    active_users_7d: int = Field(..., description="7日活跃用户数")
    avg_interview_duration: float = Field(..., description="平均面试时长（分钟）")


class UserGrowthSeries(BaseModel):
    """用户增长系列数据"""

    name: str = Field(..., description="系列名称")
    data: list[int] = Field(..., description="数据点数组")


class UserGrowthResponse(BaseModel):
    """用户增长趋势响应"""

    x_axis: list[str] = Field(..., description="X轴日期标签", alias="xAxis")
    series: list[UserGrowthSeries] = Field(..., description="数据系列")

    class Config:
        populate_by_name = True


class PositionDistributionItem(BaseModel):
    """岗位分布项"""

    name: str = Field(..., description="岗位名称")
    value: int = Field(..., description="面试次数")


class PositionDistributionResponse(BaseModel):
    """岗位分布响应"""

    items: list[PositionDistributionItem] = Field(..., description="岗位分布列表")


class ScoreDistributionSeries(BaseModel):
    """得分分布系列数据"""

    name: str = Field(..., description="系列名称")
    data: list[int] = Field(..., description="数据点数组")


class ScoreDistributionResponse(BaseModel):
    """面试得分分布响应"""

    x_axis: list[str] = Field(..., description="X轴分数区间", alias="xAxis")
    series: list[ScoreDistributionSeries] = Field(..., description="数据系列")

    class Config:
        populate_by_name = True
