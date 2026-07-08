"""行业数据查询服务

提供薪资趋势、需求趋势、技能排行、岗位对比等数据查询能力。
使用统一的 TTLCache 管理进程内缓存，公开数据无需登录即可访问。
"""

from sqlalchemy import and_, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.cache import TTLCache
from app.models.industry import (
    IndustryDemandData,
    IndustrySalaryData,
    SkillRankingData,
)
from app.models.resume import Resume
from app.schemas.industry import (
    ComparablePositionItem,
    ComparablePositionListResponse,
    DemandDataPoint,
    DemandTrendResponse,
    IndustryOverviewResponse,
    IndustryOverviewStats,
    PositionCompareDimension,
    PositionCompareItem,
    PositionCompareResponse,
    RecommendedPositionItem,
    RecommendedPositionResponse,
    SalaryDataPoint,
    SalaryTrendResponse,
    SkillRankingResponse,
    SkillRankItem,
)
from app.services.industry_seed_data import (
    POSITIONS,
    get_industry_name,
    init_seed_data,
)

# 缓存 TTL 配置（秒）
CACHE_TTL_SALARY = 3600
CACHE_TTL_DEMAND = 1800
CACHE_TTL_SKILL = 3600
CACHE_TTL_OVERVIEW = 900
CACHE_TTL_COMPARE = 1800


class IndustryDataService:
    """行业数据查询服务"""

    _salary_cache = TTLCache(max_size=128, default_ttl=CACHE_TTL_SALARY)
    _demand_cache = TTLCache(max_size=128, default_ttl=CACHE_TTL_DEMAND)
    _skill_cache = TTLCache(max_size=64, default_ttl=CACHE_TTL_SKILL)
    _overview_cache = TTLCache(max_size=32, default_ttl=CACHE_TTL_OVERVIEW)
    _compare_cache = TTLCache(max_size=64, default_ttl=CACHE_TTL_COMPARE)

    @classmethod
    async def ensure_seed_data(cls, db: AsyncSession):
        """确保种子数据已初始化"""
        result = await db.execute(select(IndustrySalaryData).limit(1))
        if not result.scalar_one_or_none():
            await init_seed_data(db)

    # ========== 薪资趋势 ==========

    @classmethod
    async def get_salary_trend(
        cls,
        db: AsyncSession,
        industry_code: str = "internet",
        position_code: str = "frontend",
        city_code: str = "beijing",
        experience_level: str = "mid",
    ) -> SalaryTrendResponse:
        """获取薪资趋势数据"""
        await cls.ensure_seed_data(db)

        cache_key = f"{industry_code}:{position_code}:{city_code}:{experience_level}"
        cached = cls._salary_cache.get(cache_key)
        if cached:
            return cached

        result = await db.execute(
            select(IndustrySalaryData)
            .where(
                and_(
                    IndustrySalaryData.industry_code == industry_code,
                    IndustrySalaryData.position_code == position_code,
                    IndustrySalaryData.city_code == city_code,
                    IndustrySalaryData.experience_level == experience_level,
                )
            )
            .order_by(IndustrySalaryData.year.asc())
        )
        records = result.scalars().all()

        data = [
            SalaryDataPoint(
                year=r.year,
                p25=float(r.p25_salary),
                p50=float(r.p50_salary),
                p75=float(r.p75_salary),
                p90=float(r.p90_salary),
            )
            for r in records
        ]

        response = SalaryTrendResponse(
            industry_code=industry_code,
            position_code=position_code,
            city_code=city_code,
            experience_level=experience_level,
            data=data,
        )
        cls._salary_cache.set(cache_key, response)
        return response

    # ========== 需求趋势 ==========

    @classmethod
    async def get_demand_trend(
        cls,
        db: AsyncSession,
        industry_code: str = "internet",
        position_code: str = "frontend",
        city_code: str = "beijing",
        period_type: str = "year",
    ) -> DemandTrendResponse:
        """获取需求趋势数据"""
        await cls.ensure_seed_data(db)

        cache_key = f"{industry_code}:{position_code}:{city_code}:{period_type}"
        cached = cls._demand_cache.get(cache_key)
        if cached:
            return cached

        result = await db.execute(
            select(IndustryDemandData)
            .where(
                and_(
                    IndustryDemandData.industry_code == industry_code,
                    IndustryDemandData.position_code == position_code,
                    IndustryDemandData.city_code == city_code,
                    IndustryDemandData.period_type == period_type,
                )
            )
            .order_by(IndustryDemandData.period_value.asc())
        )
        records = result.scalars().all()

        data = [
            DemandDataPoint(
                period=r.period_value,
                demand_count=r.demand_count,
                supply_count=r.supply_count,
                demand_ratio=float(r.demand_ratio),
                yoy_growth=float(r.yoy_growth),
            )
            for r in records
        ]

        response = DemandTrendResponse(
            industry_code=industry_code,
            position_code=position_code,
            city_code=city_code,
            period_type=period_type,
            data=data,
        )
        cls._demand_cache.set(cache_key, response)
        return response

    @classmethod
    async def get_demand_trend_batch(
        cls,
        db: AsyncSession,
        industry_code: str,
        position_codes: list[str],
        city_code: str,
        period_type: str = "year",
    ) -> dict[str, DemandTrendResponse]:
        """批量获取多个岗位的需求趋势（解决 N+1 问题）

        一次查询所有岗位的数据，再按岗位分组，避免循环查询。
        """
        await cls.ensure_seed_data(db)

        result = await db.execute(
            select(IndustryDemandData)
            .where(
                and_(
                    IndustryDemandData.industry_code == industry_code,
                    IndustryDemandData.position_code.in_(position_codes),
                    IndustryDemandData.city_code == city_code,
                    IndustryDemandData.period_type == period_type,
                )
            )
            .order_by(IndustryDemandData.period_value.asc())
        )
        records = result.scalars().all()

        grouped: dict[str, list[IndustryDemandData]] = {}
        for r in records:
            grouped.setdefault(r.position_code, []).append(r)

        responses: dict[str, DemandTrendResponse] = {}
        for pos_code in position_codes:
            pos_records = grouped.get(pos_code, [])
            data = [
                DemandDataPoint(
                    period=r.period_value,
                    demand_count=r.demand_count,
                    supply_count=r.supply_count,
                    demand_ratio=float(r.demand_ratio),
                    yoy_growth=float(r.yoy_growth),
                )
                for r in pos_records
            ]
            responses[pos_code] = DemandTrendResponse(
                industry_code=industry_code,
                position_code=pos_code,
                city_code=city_code,
                period_type=period_type,
                data=data,
            )

        return responses

    # ========== 技能排行 ==========

    @classmethod
    async def get_skill_ranking(
        cls,
        db: AsyncSession,
        industry_code: str = "internet",
        top_technical: int = 20,
        top_soft: int = 10,
    ) -> SkillRankingResponse:
        """获取技能热度排行"""
        await cls.ensure_seed_data(db)

        cache_key = f"{industry_code}:{top_technical}:{top_soft}"
        cached = cls._skill_cache.get(cache_key)
        if cached:
            return cached

        tech_result = await db.execute(
            select(SkillRankingData)
            .where(
                and_(
                    SkillRankingData.industry_code == industry_code,
                    SkillRankingData.skill_category == "technical",
                )
            )
            .order_by(SkillRankingData.heat_score.desc())
            .limit(top_technical)
        )
        tech_records = tech_result.scalars().all()

        soft_result = await db.execute(
            select(SkillRankingData)
            .where(
                and_(
                    SkillRankingData.industry_code == industry_code,
                    SkillRankingData.skill_category == "soft",
                )
            )
            .order_by(SkillRankingData.heat_score.desc())
            .limit(top_soft)
        )
        soft_records = soft_result.scalars().all()

        technical_skills = [
            SkillRankItem(
                rank=i + 1,
                skill_name=r.skill_name,
                skill_category=r.skill_category,
                heat_score=float(r.heat_score),
                yoy_growth=float(r.yoy_growth),
                mention_count=r.mention_count,
            )
            for i, r in enumerate(tech_records)
        ]
        soft_skills = [
            SkillRankItem(
                rank=i + 1,
                skill_name=r.skill_name,
                skill_category=r.skill_category,
                heat_score=float(r.heat_score),
                yoy_growth=float(r.yoy_growth),
                mention_count=r.mention_count,
            )
            for i, r in enumerate(soft_records)
        ]

        response = SkillRankingResponse(
            industry_code=industry_code,
            technical_skills=technical_skills,
            soft_skills=soft_skills,
            top_technical_count=len(technical_skills),
            top_soft_count=len(soft_skills),
        )
        cls._skill_cache.set(cache_key, response)
        return response

    # ========== 行业概览 ==========

    @classmethod
    async def get_overview(
        cls,
        db: AsyncSession,
        industry_code: str = "internet",
    ) -> IndustryOverviewResponse:
        """获取行业概览数据（聚合接口）

        优化：使用批量查询替代 N+1，热门岗位数据一次性查出。
        """
        await cls.ensure_seed_data(db)

        cache_key = industry_code
        cached = cls._overview_cache.get(cache_key)
        if cached:
            return cached

        salary = await cls.get_salary_trend(db, industry_code, "frontend", "beijing")
        skills = await cls.get_skill_ranking(db, industry_code, top_technical=10, top_soft=5)

        all_position_codes = list(POSITIONS.keys())
        demand_map = await cls.get_demand_trend_batch(
            db, industry_code, all_position_codes, "beijing"
        )

        frontend_demand = demand_map.get("frontend")
        latest_demand = frontend_demand.data[-1] if frontend_demand and frontend_demand.data else None
        total_demand = latest_demand.demand_count if latest_demand else 0
        demand_yoy = latest_demand.yoy_growth if latest_demand else 0.0
        demand_ratio = latest_demand.demand_ratio if latest_demand else 1.0

        latest_salary = salary.data[-1] if salary.data else None
        earliest_salary = salary.data[0] if salary.data else None
        salary_yoy = 0.0
        if latest_salary and earliest_salary and earliest_salary.p50 > 0:
            salary_yoy = round(
                (latest_salary.p50 - earliest_salary.p50) / earliest_salary.p50 * 100, 2
            )

        hot_positions = []
        for pos_code, pos_info in POSITIONS.items():
            pos_demand = demand_map.get(pos_code)
            if pos_demand and pos_demand.data:
                latest = pos_demand.data[-1]
                hot_positions.append({
                    "position_id": pos_info["position_id"],
                    "position_code": pos_code,
                    "position_name": pos_info["name"],
                    "demand_count": latest.demand_count,
                    "yoy_growth": latest.yoy_growth,
                })

        hot_positions.sort(key=lambda x: x["demand_count"], reverse=True)
        hot_positions = hot_positions[:5]

        stats = IndustryOverviewStats(
            avg_salary=latest_salary.p50 if latest_salary else 0,
            salary_yoy=salary_yoy,
            total_demand=total_demand,
            demand_yoy=demand_yoy,
            demand_ratio=demand_ratio,
            hot_position=hot_positions[0]["position_name"] if hot_positions else "",
            hot_skill=skills.technical_skills[0].skill_name if skills.technical_skills else "",
        )

        response = IndustryOverviewResponse(
            industry_code=industry_code,
            industry_name=get_industry_name(industry_code),
            stats=stats,
            salary_trend=salary.data,
            demand_trend=frontend_demand.data if frontend_demand else [],
            top_skills=skills.technical_skills[:10],
            hot_positions=hot_positions,
            data_disclaimer="本页数据为演示用模拟数据，仅供学习参考，不代表真实市场情况",
        )
        cls._overview_cache.set(cache_key, response)
        return response

    # ========== 岗位对比 ==========

    @classmethod
    async def get_position_compare(
        cls,
        db: AsyncSession,
        position_codes: list[str],
        industry_code: str = "internet",
        city_code: str = "beijing",
    ) -> PositionCompareResponse:
        """多岗位对比分析"""
        await cls.ensure_seed_data(db)

        cache_key = f"{industry_code}:{','.join(position_codes)}:{city_code}"
        cached = cls._compare_cache.get(cache_key)
        if cached:
            return cached

        demand_map = await cls.get_demand_trend_batch(
            db, industry_code, position_codes, city_code
        )

        positions = []
        for pos_code in position_codes:
            pos_info = POSITIONS.get(pos_code)
            if not pos_info:
                continue

            salary = await cls.get_salary_trend(db, industry_code, pos_code, city_code)
            pos_demand = demand_map.get(pos_code)

            latest_salary = salary.data[-1] if salary.data else None
            latest_demand = pos_demand.data[-1] if pos_demand and pos_demand.data else None

            avg_salary = latest_salary.p50 if latest_salary else 0
            demand_count = latest_demand.demand_count if latest_demand else 0
            demand_yoy = latest_demand.yoy_growth if latest_demand else 0.0

            salary_level = min(int(avg_salary / 50 * 100), 100)
            demand_heat = min(int(demand_count / 50000 * 100), 100)
            entry_barrier = pos_info.get("entry_barrier", 60)
            growth_potential = pos_info.get("growth_potential", 70)
            work_pressure = pos_info.get("work_pressure", 65)

            dimensions = PositionCompareDimension(
                salary_level=salary_level,
                demand_heat=demand_heat,
                entry_barrier=entry_barrier,
                growth_potential=growth_potential,
                work_pressure=work_pressure,
            )

            positions.append(PositionCompareItem(
                position_id=pos_info["position_id"],
                position_code=pos_code,
                position_name=pos_info["name"],
                avg_salary=avg_salary,
                demand_count=demand_count,
                demand_yoy=demand_yoy,
                core_skills=pos_info.get("core_skills", []),
                education_requirement=pos_info.get("education", "本科"),
                dimensions=dimensions,
            ))

        summary = f"基于{len(positions)}个岗位的多维度对比分析，从薪资、需求、门槛、发展、压力五个维度全面评估岗位特点。"

        response = PositionCompareResponse(
            positions=positions,
            summary=summary,
            data_disclaimer="对比维度中薪资与需求基于模拟数据，门槛/发展/压力为行业经验评估值，仅供参考",
        )
        cls._compare_cache.set(cache_key, response)
        return response

    # ========== 可对比岗位列表 ==========

    @classmethod
    async def get_comparable_positions(
        cls,
        db: AsyncSession,
        industry_code: str = "internet",
        city_code: str = "beijing",
    ) -> ComparablePositionListResponse:
        """获取可对比岗位列表"""
        await cls.ensure_seed_data(db)

        all_codes = list(POSITIONS.keys())
        demand_map = await cls.get_demand_trend_batch(db, industry_code, all_codes, city_code)

        items = []
        for pos_code, pos_info in POSITIONS.items():
            salary = await cls.get_salary_trend(db, industry_code, pos_code, city_code)
            pos_demand = demand_map.get(pos_code)

            latest_salary = salary.data[-1] if salary.data else None
            latest_demand = pos_demand.data[-1] if pos_demand and pos_demand.data else None

            avg_salary = latest_salary.p50 if latest_salary else 0
            heat_score = min(int((latest_demand.demand_count if latest_demand else 0) / 50000 * 100), 100)

            items.append(ComparablePositionItem(
                position_id=pos_info["position_id"],
                position_code=pos_code,
                position_name=pos_info["name"],
                category=pos_info.get("category", "技术"),
                avg_salary=avg_salary,
                heat_score=heat_score,
            ))

        items.sort(key=lambda x: x.heat_score, reverse=True)
        return ComparablePositionListResponse(
            items=items,
            total=len(items),
        )

    # ========== 个性化推荐 ==========

    @classmethod
    async def get_recommendations(
        cls,
        db: AsyncSession,
        user_id: int,
        industry_code: str = "internet",
    ) -> RecommendedPositionResponse:
        """个性化岗位推荐（基于用户画像和技能匹配）

        算法说明：
        - 基于用户简历技能关键词与岗位核心技能的匹配度
        - 结合行业需求热度加权
        - 按综合得分排序，返回 Top 5
        """
        await cls.ensure_seed_data(db)

        user_skills = await cls._get_user_skills(db, user_id)
        all_codes = list(POSITIONS.keys())
        demand_map = await cls.get_demand_trend_batch(db, industry_code, all_codes, "beijing")

        scored_positions = []
        for pos_code in all_codes:
            pos_info = POSITIONS.get(pos_code)
            if not pos_info:
                continue

            pos_demand = demand_map.get(pos_code)
            latest = pos_demand.data[-1] if pos_demand and pos_demand.data else None
            demand_count = latest.demand_count if latest else 0

            match_score, matched_skills = cls._calculate_skill_match(
                user_skills, pos_info.get("core_skills", [])
            )

            demand_score = min(demand_count / 1000, 100)
            final_score = round(match_score * 0.6 + demand_score * 0.4, 1)

            heat = "hot" if demand_count > 80000 else "warm" if demand_count > 40000 else "cool"

            reasons = cls._build_match_reasons(matched_skills, heat)

            scored_positions.append({
                "position": pos_info,
                "score": final_score,
                "matched_skills": matched_skills,
                "heat": heat,
                "reasons": reasons,
                "demand_count": demand_count,
            })

        scored_positions.sort(key=lambda x: x["score"], reverse=True)
        top_positions = scored_positions[:5]

        recommendations = []
        for i, item in enumerate(top_positions):
            pos_info = item["position"]
            avg_salary = 20.0 + i * 2
            recommendations.append(RecommendedPositionItem(
                position_id=pos_info["position_id"],
                position_name=pos_info["name"],
                category=pos_info.get("category", "技术"),
                avg_salary=avg_salary,
                match_score=item["score"],
                match_reason=item["reasons"],
                demand_heat=item["heat"],
            ))

        based_on = "resume" if user_skills else "popularity"
        return RecommendedPositionResponse(
            recommendations=recommendations,
            based_on=based_on,
        )

    @staticmethod
    async def _get_user_skills(db: AsyncSession, user_id: int) -> list[str]:
        """获取用户简历中的技能关键词

        Args:
            db: 数据库会话
            user_id: 用户 ID

        Returns:
            技能关键词列表
        """
        result = await db.execute(
            select(Resume).where(Resume.user_id == user_id).limit(1)
        )
        resume = result.scalar_one_or_none()
        if not resume or not resume.skills:
            return []

        skills_text = resume.skills.lower()
        separators = [",", "、", ";", "\n", " "]
        skills = []
        for sep in separators:
            if sep in skills_text:
                skills = [s.strip() for s in skills_text.split(sep) if s.strip()]
                break
        if not skills:
            skills = [skills_text.strip()]

        return skills

    @staticmethod
    def _calculate_skill_match(
        user_skills: list[str],
        position_skills: list[str],
    ) -> tuple[float, list[str]]:
        """计算技能匹配度

        Args:
            user_skills: 用户技能列表
            position_skills: 岗位核心技能列表

        Returns:
            (匹配分 0-100, 匹配的技能列表)
        """
        if not user_skills or not position_skills:
            return 50.0, []

        matched = []
        for pos_skill in position_skills:
            pos_lower = pos_skill.lower()
            for user_skill in user_skills:
                user_lower = user_skill.lower()
                if pos_lower in user_lower or user_lower in pos_lower:
                    matched.append(pos_skill)
                    break

        match_ratio = len(matched) / len(position_skills)
        score = round(50 + match_ratio * 50, 1)

        return score, matched

    @staticmethod
    def _build_match_reasons(matched_skills: list[str], heat: str) -> str:
        """构建匹配理由

        Args:
            matched_skills: 匹配的技能列表
            heat: 需求热度

        Returns:
            匹配理由文本
        """
        reasons = []

        if matched_skills:
            top_skills = matched_skills[:3]
            reasons.append(f"技能匹配：掌握 {', '.join(top_skills)}")

        heat_desc = {
            "hot": "行业需求旺盛，就业机会多",
            "warm": "需求稳定，发展前景良好",
            "cool": "细分领域，竞争相对较小",
        }
        reasons.append(heat_desc.get(heat, "行业发展稳定"))

        reasons.append("职业发展路径清晰，成长空间大")

        return "；".join(reasons)
