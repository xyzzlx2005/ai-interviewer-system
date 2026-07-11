"""行业数据服务与 AI 分析服务单元测试（G-05）

覆盖 IndustryDataService 和 IndustryAIService 的核心方法：
1. get_salary_trend：薪资趋势查询（含缓存命中）
2. get_demand_trend：需求趋势查询（含缓存命中）
3. get_skill_ranking：技能排行查询
4. get_comparable_positions：可对比岗位列表
5. get_position_compare：岗位对比
6. get_recommendations：个性化推荐
7. _calculate_skill_match / _build_match_reasons：纯函数辅助方法
8. IndustryAIService.get_analysis：缓存命中 → AI 生成 → 静态降级
9. _parse_content / _get_static_fallback / 熔断器降级
"""

import json
import time
from datetime import datetime, timedelta
from unittest.mock import AsyncMock, MagicMock, patch

import pytest

from app.schemas.industry import (
    DemandDataPoint,
    DemandTrendResponse,
    SalaryDataPoint,
    SalaryTrendResponse,
)
from app.services.industry_ai_service import IndustryAIService
from app.services.industry_data_service import IndustryDataService

# ========== 测试数据 ==========


def make_mock_salary_records():
    """构造模拟薪资数据记录"""
    r1 = MagicMock()
    r1.year = 2024
    r1.p25_salary = 14
    r1.p50_salary = 20
    r1.p75_salary = 28
    r1.p90_salary = 40
    r2 = MagicMock()
    r2.year = 2025
    r2.p25_salary = 15
    r2.p50_salary = 22
    r2.p75_salary = 30
    r2.p90_salary = 42
    return [r1, r2]


def make_mock_demand_records():
    """构造模拟需求数据记录"""
    r1 = MagicMock()
    r1.period_value = "2024"
    r1.demand_count = 125000
    r1.supply_count = 115000
    r1.demand_ratio = 1.09
    r1.yoy_growth = 13.6
    r2 = MagicMock()
    r2.period_value = "2025"
    r2.demand_count = 145000
    r2.supply_count = 120000
    r2.demand_ratio = 1.21
    r2.yoy_growth = 16.0
    return [r1, r2]


def make_mock_skill_records():
    """构造模拟技能排行数据记录"""
    records = []
    skills = [
        ("React", "technical", 95.0, 12.0, 85000),
        ("TypeScript", "technical", 92.0, 25.0, 78000),
        ("Python", "technical", 90.0, 18.0, 92000),
    ]
    for name, category, heat, yoy, mention in skills:
        r = MagicMock()
        r.skill_name = name
        r.skill_category = category
        r.heat_score = heat
        r.yoy_growth = yoy
        r.mention_count = mention
        records.append(r)
    return records


def make_mock_db():
    """构造模拟 AsyncSession"""
    db = MagicMock()
    db.execute = AsyncMock()
    db.flush = AsyncMock()
    db.commit = AsyncMock()
    db.refresh = AsyncMock()
    db.add = MagicMock()
    return db


def make_mock_result(items=None, single=None):
    """构造模拟 SQLAlchemy 查询结果"""
    result = MagicMock()
    result.scalars.return_value.all.return_value = items or []
    result.scalar_one_or_none.return_value = single
    return result


def make_mock_salary_response():
    """构造模拟薪资趋势响应"""
    return SalaryTrendResponse(
        industry_code="internet",
        position_code="frontend",
        city_code="beijing",
        experience_level="mid",
        data=[
            SalaryDataPoint(year=2025, p25=15, p50=22, p75=30, p90=42),
        ],
    )


def make_mock_demand_response(pos_code="frontend"):
    """构造模拟需求趋势响应"""
    return DemandTrendResponse(
        industry_code="internet",
        position_code=pos_code,
        city_code="beijing",
        period_type="year",
        data=[
            DemandDataPoint(
                period="2025",
                demand_count=145000,
                supply_count=120000,
                demand_ratio=1.21,
                yoy_growth=16.0,
            ),
        ],
    )


@pytest.fixture(autouse=True)
def clear_caches():
    """每个测试前清空所有缓存，避免跨测试数据污染"""
    IndustryDataService._salary_cache.clear()
    IndustryDataService._demand_cache.clear()
    IndustryDataService._skill_cache.clear()
    IndustryDataService._overview_cache.clear()
    IndustryDataService._compare_cache.clear()
    yield
    IndustryDataService._salary_cache.clear()
    IndustryDataService._demand_cache.clear()
    IndustryDataService._skill_cache.clear()
    IndustryDataService._overview_cache.clear()
    IndustryDataService._compare_cache.clear()


# ========== 薪资趋势测试 ==========


class TestSalaryTrend:
    """get_salary_trend 方法测试"""

    @pytest.mark.asyncio
    async def test_get_salary_trend_with_data(self):
        """数据库有薪资数据时返回趋势"""
        mock_records = make_mock_salary_records()
        # ensure_seed_data 返回已有数据（跳过初始化），salary 查询返回记录
        seed_result = make_mock_result(single=MagicMock())
        salary_result = make_mock_result(items=mock_records)

        mock_db = make_mock_db()
        mock_db.execute.side_effect = [seed_result, salary_result]

        result = await IndustryDataService.get_salary_trend(mock_db)

        assert result.industry_code == "internet"
        assert result.position_code == "frontend"
        assert len(result.data) == 2
        assert result.data[0].year == 2024
        assert result.data[1].p50 == 22

    @pytest.mark.asyncio
    async def test_get_salary_trend_cache_hit(self):
        """缓存命中时不查询数据库（仅 ensure_seed_data 查询一次）"""
        cached = make_mock_salary_response()
        IndustryDataService._salary_cache.set(
            "internet:frontend:beijing:mid", cached
        )

        mock_db = make_mock_db()
        # ensure_seed_data 查询返回已有数据
        mock_db.execute.return_value = make_mock_result(single=MagicMock())

        result = await IndustryDataService.get_salary_trend(mock_db)

        assert result is cached
        # 仅 ensure_seed_data 调用一次 db.execute
        assert mock_db.execute.call_count == 1

    @pytest.mark.asyncio
    async def test_get_salary_trend_empty_data(self):
        """数据库无薪资数据时返回空列表"""
        seed_result = make_mock_result(single=MagicMock())
        empty_result = make_mock_result(items=[])

        mock_db = make_mock_db()
        mock_db.execute.side_effect = [seed_result, empty_result]

        result = await IndustryDataService.get_salary_trend(mock_db)

        assert result.data == []


# ========== 需求趋势测试 ==========


class TestDemandTrend:
    """get_demand_trend 方法测试"""

    @pytest.mark.asyncio
    async def test_get_demand_trend_with_data(self):
        """数据库有需求数据时返回趋势"""
        mock_records = make_mock_demand_records()
        seed_result = make_mock_result(single=MagicMock())
        demand_result = make_mock_result(items=mock_records)

        mock_db = make_mock_db()
        mock_db.execute.side_effect = [seed_result, demand_result]

        result = await IndustryDataService.get_demand_trend(mock_db)

        assert result.industry_code == "internet"
        assert len(result.data) == 2
        assert result.data[1].demand_count == 145000
        assert result.data[1].yoy_growth == 16.0

    @pytest.mark.asyncio
    async def test_get_demand_trend_cache_hit(self):
        """缓存命中时跳过数据库查询"""
        cached = make_mock_demand_response()
        IndustryDataService._demand_cache.set(
            "internet:frontend:beijing:year", cached
        )

        mock_db = make_mock_db()
        mock_db.execute.return_value = make_mock_result(single=MagicMock())

        result = await IndustryDataService.get_demand_trend(mock_db)

        assert result is cached
        assert mock_db.execute.call_count == 1


# ========== 技能排行测试 ==========


class TestSkillRanking:
    """get_skill_ranking 方法测试"""

    @pytest.mark.asyncio
    async def test_get_skill_ranking_with_data(self):
        """数据库有技能数据时返回排行"""
        mock_skills = make_mock_skill_records()
        seed_result = make_mock_result(single=MagicMock())
        tech_result = make_mock_result(items=mock_skills)
        soft_result = make_mock_result(items=[])

        mock_db = make_mock_db()
        mock_db.execute.side_effect = [seed_result, tech_result, soft_result]

        result = await IndustryDataService.get_skill_ranking(
            mock_db, top_technical=20, top_soft=10
        )

        assert result.industry_code == "internet"
        assert len(result.technical_skills) == 3
        assert result.technical_skills[0].rank == 1
        assert result.technical_skills[0].skill_name == "React"
        assert result.technical_skills[1].rank == 2
        assert len(result.soft_skills) == 0

    @pytest.mark.asyncio
    async def test_get_skill_ranking_cache_hit(self):
        """缓存命中时跳过数据库查询"""
        from app.schemas.industry import SkillRankingResponse

        cached = SkillRankingResponse(
            industry_code="internet",
            technical_skills=[],
            soft_skills=[],
            top_technical_count=0,
            top_soft_count=0,
        )
        IndustryDataService._skill_cache.set("internet:20:10", cached)

        mock_db = make_mock_db()
        mock_db.execute.return_value = make_mock_result(single=MagicMock())

        result = await IndustryDataService.get_skill_ranking(mock_db)

        assert result is cached
        assert mock_db.execute.call_count == 1


# ========== 可对比岗位列表测试 ==========


class TestComparablePositions:
    """get_comparable_positions 方法测试"""

    @pytest.mark.asyncio
    async def test_get_comparable_positions_success(self):
        """成功获取可对比岗位列表"""
        mock_salary = make_mock_salary_response()

        mock_db = make_mock_db()
        with patch.object(IndustryDataService, "ensure_seed_data", new_callable=AsyncMock):
            with patch.object(
                IndustryDataService,
                "get_demand_trend_batch",
                new_callable=AsyncMock,
                return_value={code: make_mock_demand_response(code) for code in ["frontend", "backend"]},
            ):
                with patch.object(
                    IndustryDataService,
                    "get_salary_trend",
                    new_callable=AsyncMock,
                    return_value=mock_salary,
                ):
                    result = await IndustryDataService.get_comparable_positions(mock_db)

        assert result.total >= 1
        assert len(result.items) >= 1
        # 列表按热度排序
        assert result.items[0].heat_score >= result.items[-1].heat_score


# ========== 岗位对比测试 ==========


class TestPositionCompare:
    """get_position_compare 方法测试"""

    @pytest.mark.asyncio
    async def test_get_position_compare_success(self):
        """成功对比多个岗位"""
        mock_salary = make_mock_salary_response()
        demand_map = {
            "frontend": make_mock_demand_response("frontend"),
            "backend": make_mock_demand_response("backend"),
        }

        mock_db = make_mock_db()
        with patch.object(IndustryDataService, "ensure_seed_data", new_callable=AsyncMock):
            with patch.object(
                IndustryDataService,
                "get_demand_trend_batch",
                new_callable=AsyncMock,
                return_value=demand_map,
            ):
                with patch.object(
                    IndustryDataService,
                    "get_salary_trend",
                    new_callable=AsyncMock,
                    return_value=mock_salary,
                ):
                    result = await IndustryDataService.get_position_compare(
                        mock_db, ["frontend", "backend"]
                    )

        assert len(result.positions) == 2
        assert result.positions[0].position_code == "frontend"
        assert result.positions[1].position_code == "backend"
        assert result.positions[0].dimensions.salary_level > 0
        assert "对比" in result.summary

    @pytest.mark.asyncio
    async def test_get_position_compare_cache_hit(self):
        """缓存命中时跳过查询"""
        from app.schemas.industry import PositionCompareResponse

        cached = PositionCompareResponse(positions=[], summary="cached")
        IndustryDataService._compare_cache.set("internet:frontend,backend:beijing", cached)

        mock_db = make_mock_db()
        with patch.object(IndustryDataService, "ensure_seed_data", new_callable=AsyncMock):
            result = await IndustryDataService.get_position_compare(
                mock_db, ["frontend", "backend"]
            )

        assert result is cached


# ========== 个性化推荐测试 ==========


class TestRecommendations:
    """get_recommendations 方法测试"""

    @pytest.mark.asyncio
    async def test_get_recommendations_with_resume(self):
        """有简历技能时基于简历推荐"""
        user_skills = ["React", "TypeScript", "JavaScript"]
        demand_map = {
            code: make_mock_demand_response(code)
            for code in ["frontend", "backend", "product", "test", "devops"]
        }

        mock_db = make_mock_db()
        with patch.object(IndustryDataService, "ensure_seed_data", new_callable=AsyncMock):
            with patch.object(
                IndustryDataService,
                "_get_user_skills",
                new_callable=AsyncMock,
                return_value=user_skills,
            ):
                with patch.object(
                    IndustryDataService,
                    "get_demand_trend_batch",
                    new_callable=AsyncMock,
                    return_value=demand_map,
                ):
                    result = await IndustryDataService.get_recommendations(
                        mock_db, user_id=1
                    )

        assert result.based_on == "resume"
        assert len(result.recommendations) <= 5
        assert len(result.recommendations) > 0
        # 第一个推荐匹配度应最高
        assert result.recommendations[0].match_score >= result.recommendations[-1].match_score

    @pytest.mark.asyncio
    async def test_get_recommendations_without_resume(self):
        """无简历技能时基于热度推荐"""
        demand_map = {
            code: make_mock_demand_response(code)
            for code in ["frontend", "backend", "product", "test", "devops"]
        }

        mock_db = make_mock_db()
        with patch.object(IndustryDataService, "ensure_seed_data", new_callable=AsyncMock):
            with patch.object(
                IndustryDataService,
                "_get_user_skills",
                new_callable=AsyncMock,
                return_value=[],
            ):
                with patch.object(
                    IndustryDataService,
                    "get_demand_trend_batch",
                    new_callable=AsyncMock,
                    return_value=demand_map,
                ):
                    result = await IndustryDataService.get_recommendations(
                        mock_db, user_id=1
                    )

        assert result.based_on == "popularity"
        assert len(result.recommendations) > 0


# ========== 纯函数辅助方法测试 ==========


class TestIndustryHelpers:
    """_calculate_skill_match / _build_match_reasons 纯函数测试"""

    def test_calculate_skill_match_full(self):
        """全部技能匹配时得分最高"""
        user_skills = ["React", "Vue", "TypeScript", "CSS", "JavaScript"]
        position_skills = ["React", "Vue", "TypeScript", "CSS", "JavaScript"]

        score, matched = IndustryDataService._calculate_skill_match(
            user_skills, position_skills
        )

        assert len(matched) == 5
        assert score == 100.0

    def test_calculate_skill_match_partial(self):
        """部分技能匹配时得分介于 50-100"""
        user_skills = ["React", "Vue"]
        position_skills = ["React", "Vue", "TypeScript", "CSS", "JavaScript"]

        score, matched = IndustryDataService._calculate_skill_match(
            user_skills, position_skills
        )

        assert len(matched) == 2
        assert 50 < score < 100
        assert score == 70.0

    def test_calculate_skill_match_no_match(self):
        """无技能匹配时返回基础分 50"""
        score, matched = IndustryDataService._calculate_skill_match(
            ["Python"], ["React", "Vue"]
        )

        assert score == 50.0
        assert len(matched) == 0

    def test_calculate_skill_match_empty_user(self):
        """用户无技能时返回基础分"""
        score, matched = IndustryDataService._calculate_skill_match(
            [], ["React", "Vue"]
        )
        assert score == 50.0
        assert matched == []

    def test_calculate_skill_match_empty_position(self):
        """岗位无技能要求时返回基础分"""
        score, matched = IndustryDataService._calculate_skill_match(
            ["React"], []
        )
        assert score == 50.0
        assert matched == []

    def test_build_match_reasons_with_skills_hot(self):
        """有匹配技能且需求旺盛时构建理由"""
        reasons = IndustryDataService._build_match_reasons(["React", "Vue"], "hot")

        assert "React" in reasons
        assert "Vue" in reasons
        assert "需求旺盛" in reasons

    def test_build_match_reasons_no_skills_cool(self):
        """无匹配技能且需求一般时构建理由"""
        reasons = IndustryDataService._build_match_reasons([], "cool")

        assert "技能匹配" not in reasons
        assert "竞争相对较小" in reasons

    def test_build_match_reasons_warm(self):
        """需求稳定时包含对应描述"""
        reasons = IndustryDataService._build_match_reasons(["Python"], "warm")
        assert "需求稳定" in reasons


# ========== IndustryAIService 测试 ==========


class TestIndustryAIAnalysis:
    """IndustryAIService 行业 AI 分析测试"""

    @pytest.mark.asyncio
    async def test_get_analysis_cache_hit(self):
        """数据库缓存命中时直接返回缓存内容"""
        content_dict = {
            "current_situation": "行业现状内容",
            "driving_factors": "驱动因素内容",
            "future_outlook": "未来展望内容",
            "risk_warning": "风险提示内容",
        }
        mock_cache = MagicMock()
        mock_cache.content = json.dumps(content_dict, ensure_ascii=False)
        mock_cache.is_degraded = False
        mock_cache.created_at = datetime.now()
        mock_cache.expires_at = datetime.now() + timedelta(hours=24)

        mock_db = make_mock_db()
        mock_db.execute.return_value = make_mock_result(single=mock_cache)

        result = await IndustryAIService.get_analysis(
            mock_db, industry_code="internet"
        )

        assert result.is_degraded is False
        assert result.industry_code == "internet"
        assert result.industry_name == "互联网"
        assert result.content.current_situation == "行业现状内容"

    @pytest.mark.asyncio
    async def test_get_analysis_ai_success(self):
        """无缓存时调用 AI 生成成功"""
        ai_text = (
            "行业现状内容\n\n驱动因素内容\n\n未来展望内容\n\n风险提示内容"
        )

        mock_db = make_mock_db()
        mock_db.execute.return_value = make_mock_result(single=None)

        with patch.object(
            IndustryAIService,
            "_call_deepseek",
            new_callable=AsyncMock,
            return_value=ai_text,
        ):
            result = await IndustryAIService.get_analysis(
                mock_db, industry_code="internet"
            )

        assert result.is_degraded is False
        assert result.content.current_situation == "行业现状内容"
        assert result.content.driving_factors == "驱动因素内容"
        mock_db.add.assert_called_once()
        mock_db.commit.assert_called_once()

    @pytest.mark.asyncio
    async def test_get_analysis_ai_failure_degrades(self):
        """AI 返回 None 时降级为静态内容"""
        mock_db = make_mock_db()
        mock_db.execute.return_value = make_mock_result(single=None)

        with patch.object(
            IndustryAIService,
            "_call_deepseek",
            new_callable=AsyncMock,
            return_value=None,
        ):
            result = await IndustryAIService.get_analysis(
                mock_db, industry_code="internet"
            )

        assert result.is_degraded is True
        assert result.industry_name == "互联网"
        assert len(result.content.current_situation) > 0

    @pytest.mark.asyncio
    async def test_get_analysis_ai_failure_unknown_industry(self):
        """未知行业降级时返回默认降级内容"""
        mock_db = make_mock_db()
        mock_db.execute.return_value = make_mock_result(single=None)

        with patch.object(
            IndustryAIService,
            "_call_deepseek",
            new_callable=AsyncMock,
            return_value=None,
        ):
            result = await IndustryAIService.get_analysis(
                mock_db, industry_code="unknown_industry"
            )

        assert result.is_degraded is True
        assert "数据正在整理" in result.content.current_situation


class TestIndustryAIParseContent:
    """_parse_content 方法测试"""

    def test_parse_content_4_paragraphs(self):
        """标准 4 段文本正确解析"""
        text = "第一段内容\n\n第二段内容\n\n第三段内容\n\n第四段内容"
        content = IndustryAIService._parse_content(text)

        assert content.current_situation == "第一段内容"
        assert content.driving_factors == "第二段内容"
        assert content.future_outlook == "第三段内容"
        assert content.risk_warning == "第四段内容"

    def test_parse_content_less_than_4(self):
        """不足 4 段时用原文补齐"""
        text = "只有一段内容"
        content = IndustryAIService._parse_content(text)

        assert content.current_situation == "只有一段内容"
        # 不足的段落用原文补齐
        assert content.driving_factors == text

    def test_parse_content_with_numbered_prefix(self):
        """带编号前缀的文本正确解析（每段用空行分隔）"""
        text = "1. 行业现状\n\n2. 驱动因素\n\n3. 未来展望\n\n4. 风险提示"
        content = IndustryAIService._parse_content(text)

        assert "行业现状" in content.current_situation
        assert "驱动因素" in content.driving_factors
        assert "未来展望" in content.future_outlook
        assert "风险提示" in content.risk_warning


class TestIndustryAIStaticFallback:
    """_get_static_fallback 方法测试"""

    @pytest.mark.asyncio
    async def test_get_static_fallback_known_industry(self):
        """已知行业返回静态分析内容"""
        content = await IndustryAIService._get_static_fallback("internet")

        assert "互联网" in content.current_situation or "调整期" in content.current_situation
        assert len(content.driving_factors) > 0
        assert len(content.future_outlook) > 0
        assert len(content.risk_warning) > 0

    @pytest.mark.asyncio
    async def test_get_static_fallback_unknown_industry(self):
        """未知行业返回默认降级内容"""
        content = await IndustryAIService._get_static_fallback("unknown_code")

        assert "数据正在整理" in content.current_situation
        assert "风险" in content.risk_warning


class TestIndustryAICircuitBreaker:
    """行业 AI 服务熔断器测试"""

    @pytest.mark.asyncio
    async def test_circuit_open_skips_api_call(self):
        """熔断器打开时跳过 API 调用返回 None"""
        import app.services.industry_ai_service as ias

        # 保存原始状态
        original_open = ias._circuit_open
        original_opened_at = ias._circuit_opened_at
        original_count = ias._failure_count

        try:
            # 设置熔断器为打开状态
            ias._circuit_open = True
            ias._circuit_opened_at = time.time()

            result = await IndustryAIService._call_deepseek(
                "互联网", "前端开发", "北京"
            )

            assert result is None
        finally:
            # 恢复原始状态
            ias._circuit_open = original_open
            ias._circuit_opened_at = original_opened_at
            ias._failure_count = original_count

    def test_record_success_resets_circuit(self):
        """记录成功重置熔断器"""
        import app.services.industry_ai_service as ias

        original_count = ias._failure_count
        original_open = ias._circuit_open

        try:
            ias._failure_count = 2
            ias._circuit_open = False
            ias._record_success()

            assert ias._failure_count == 0
            assert ias._circuit_open is False
        finally:
            ias._failure_count = original_count
            ias._circuit_open = original_open

    def test_record_failure_opens_circuit_after_threshold(self):
        """连续失败达到阈值后打开熔断器"""
        import app.services.industry_ai_service as ias

        original_count = ias._failure_count
        original_open = ias._circuit_open
        original_opened_at = ias._circuit_opened_at

        try:
            ias._failure_count = 0
            ias._circuit_open = False

            ias._record_failure()
            assert ias._circuit_open is False

            ias._record_failure()
            assert ias._circuit_open is False

            ias._record_failure()
            assert ias._circuit_open is True
        finally:
            ias._failure_count = original_count
            ias._circuit_open = original_open
            ias._circuit_opened_at = original_opened_at
