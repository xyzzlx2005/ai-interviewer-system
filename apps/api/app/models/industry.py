"""行业数据模块数据模型

包含 4 张表：
- industry_salary_data: 行业薪资分位数据
- industry_demand_data: 行业需求与供需数据
- skill_ranking_data: 技能热度排行数据
- industry_analysis_cache: AI 行业分析缓存
"""

from sqlalchemy import (
    Boolean,
    Column,
    Date,
    DateTime,
    Index,
    Integer,
    Numeric,
    String,
    Text,
)
from sqlalchemy.sql import func

from app.core.database import Base


class IndustrySalaryData(Base):
    """行业薪资数据表

    按行业+岗位+城市+年份存储薪资分位数据"""

    __tablename__ = "industry_salary_data"

    id = Column(Integer, primary_key=True, index=True)
    industry_code = Column(String(50), nullable=False, index=True, comment="行业编码")
    position_code = Column(String(50), nullable=False, index=True, comment="岗位编码")
    city_code = Column(String(50), nullable=False, index=True, comment="城市编码")
    year = Column(Integer, nullable=False, comment="年份")
    experience_level = Column(
        String(20),
        nullable=False,
        default="mid",
        comment="经验等级：entry/mid/senior/executive",
    )
    p25_salary = Column(Numeric(10, 2), nullable=False, comment="25分位薪资（K/月）")
    p50_salary = Column(Numeric(10, 2), nullable=False, comment="50分位薪资（中位数）")
    p75_salary = Column(Numeric(10, 2), nullable=False, comment="75分位薪资")
    p90_salary = Column(Numeric(10, 2), nullable=False, comment="90分位薪资")
    sample_size = Column(Integer, default=0, comment="样本量")
    data_source = Column(String(50), default="static", comment="数据来源")
    created_at = Column(DateTime, server_default=func.now(), comment="创建时间")

    __table_args__ = (
        Index(
            "idx_salary_composite",
            "industry_code",
            "position_code",
            "city_code",
            "year",
            "experience_level",
            unique=True,
        ),
    )

    def __repr__(self):
        return f"<IndustrySalaryData(id={self.id}, position={self.position_code}, year={self.year})>"


class IndustryDemandData(Base):
    """行业需求数据表

    按行业+岗位+城市+周期存储需求量与供需比"""

    __tablename__ = "industry_demand_data"

    id = Column(Integer, primary_key=True, index=True)
    industry_code = Column(String(50), nullable=False, index=True, comment="行业编码")
    position_code = Column(String(50), nullable=False, index=True, comment="岗位编码")
    city_code = Column(String(50), nullable=False, index=True, comment="城市编码")
    period_type = Column(
        String(20),
        nullable=False,
        default="year",
        comment="周期类型：month/quarter/year",
    )
    period_value = Column(String(20), nullable=False, comment="周期值（如 2025 / 2025-Q1）")
    demand_count = Column(Integer, default=0, comment="岗位需求量")
    supply_count = Column(Integer, default=0, comment="人才供给量（估算）")
    demand_ratio = Column(Numeric(5, 2), default=1.0, comment="供需比")
    yoy_growth = Column(Numeric(5, 2), default=0.0, comment="同比增长率（%）")
    qoq_growth = Column(Numeric(5, 2), default=0.0, comment="环比增长率（%）")
    created_at = Column(DateTime, server_default=func.now(), comment="创建时间")

    __table_args__ = (
        Index(
            "idx_demand_composite",
            "industry_code",
            "position_code",
            "city_code",
            "period_type",
            "period_value",
            unique=True,
        ),
    )

    def __repr__(self):
        return f"<IndustryDemandData(id={self.id}, position={self.position_code}, period={self.period_value})>"


class SkillRankingData(Base):
    """技能热度排行数据表

    按行业存储技能热度排名与增长数据"""

    __tablename__ = "skill_ranking_data"

    id = Column(Integer, primary_key=True, index=True)
    industry_code = Column(String(50), nullable=False, index=True, comment="行业编码")
    skill_name = Column(String(100), nullable=False, comment="技能名称")
    skill_category = Column(
        String(20), nullable=False, default="technical", comment="技能分类：technical/soft")
    heat_score = Column(Numeric(5, 2), default=0.0, comment="热度指数（0-100）")
    rank = Column(Integer, default=0, comment="排名")
    yoy_growth = Column(Numeric(5, 2), default=0.0, comment="同比增长（%）")
    mention_count = Column(Integer, default=0, comment="提及次数（估算）")
    stat_date = Column(Date, nullable=True, comment="统计日期")
    created_at = Column(DateTime, server_default=func.now(), comment="创建时间")

    __table_args__ = (
        Index(
            "idx_skill_composite",
            "industry_code",
            "skill_name",
            unique=True,
        ),
    )

    def __repr__(self):
        return f"<SkillRankingData(id={self.id}, skill={self.skill_name}, rank={self.rank})>"


class IndustryAnalysisCache(Base):
    """AI 行业分析缓存表

    缓存 DeepSeek 生成的行业分析文本，TTL 24小时"""

    __tablename__ = "industry_analysis_cache"

    id = Column(Integer, primary_key=True, index=True)
    cache_key = Column(String(100), nullable=False, unique=True, index=True, comment="缓存键")
    industry_code = Column(String(50), nullable=False, comment="行业编码")
    position_code = Column(String(50), nullable=True, comment="岗位编码（可选）")
    content = Column(Text, nullable=False, comment="分析内容（JSON 结构，含 4 段）")
    is_degraded = Column(Boolean, default=False, comment="是否降级生成")
    expires_at = Column(DateTime, nullable=False, comment="过期时间（24h）")
    created_at = Column(DateTime, server_default=func.now(), comment="创建时间")

    def __repr__(self):
        return f"<IndustryAnalysisCache(id={self.id}, key={self.cache_key}, degraded={self.is_degraded})>"
