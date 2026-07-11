"""职业路径服务单元测试（Task 16 / G-05）

覆盖 PathwayService 的核心方法：
1. get_pathway_list：获取路径列表（含空数据库初始化种子数据降级）
2. get_pathway_detail：获取路径详情（含归属校验、用户进度）
3. get_skill_tree：技能树及用户学习进度
4. trigger_personalize / get_advice：AI 个性化建议的降级策略
5. get_overall_progress：整体进度汇总
6. 内部辅助方法（纯函数）：_flatten_skills / _calculate_skill_summary /
   _merge_skill_progress / _generate_fallback_advice
7. _generate_advice_background：后台 AI 建议生成（成功 + 降级）
"""

from datetime import datetime
from unittest.mock import AsyncMock, MagicMock, patch

import pytest

from app.core.exceptions import AppException, ErrorCode
from app.services.pathway_service import PathwayService

# ========== 测试数据 ==========

MOCK_PHASES = [
    {"index": 0, "name": "入门阶段", "description": "基础阶段"},
    {"index": 1, "name": "进阶阶段", "description": "进阶阶段"},
    {"index": 2, "name": "高级阶段", "description": "高级阶段"},
]

MOCK_NODES = [
    {"id": "fe-0-1", "phase_index": 0, "order": 1, "title": "HTML基础"},
    {"id": "fe-0-2", "phase_index": 0, "order": 2, "title": "CSS基础"},
    {"id": "fe-1-1", "phase_index": 1, "order": 1, "title": "React框架"},
]

MOCK_SKILL_TREE = [
    {
        "id": "html",
        "name": "HTML",
        "status": "not_started",
        "progress": 0,
        "children": [
            {"id": "html5", "name": "HTML5", "status": "not_started", "progress": 0},
        ],
    },
    {
        "id": "css",
        "name": "CSS",
        "status": "not_started",
        "progress": 0,
    },
]


def make_mock_pathway(**overrides):
    """构造模拟 CareerPathway 对象"""
    pathway = MagicMock()
    pathway.id = 1
    pathway.position_id = 1
    pathway.position_title = "前端开发工程师"
    pathway.description = "前端开发完整路径"
    pathway.total_phases = 3
    pathway.total_nodes = 3
    pathway.total_skills = 3
    pathway.difficulty = "入门级"
    pathway.is_active = True
    pathway.phases = MOCK_PHASES
    pathway.nodes = MOCK_NODES
    pathway.skill_tree = MOCK_SKILL_TREE
    pathway.estimated_duration = "6-12 个月"
    for key, value in overrides.items():
        setattr(pathway, key, value)
    return pathway


def make_mock_db():
    """构造模拟 AsyncSession（sync 方法用 MagicMock，async 方法用 AsyncMock）"""
    db = MagicMock()
    db.execute = AsyncMock()
    db.flush = AsyncMock()
    db.commit = AsyncMock()
    db.refresh = AsyncMock()
    db.get = AsyncMock()
    db.add = MagicMock()
    return db


def make_mock_result(items=None, single=None):
    """构造模拟 SQLAlchemy 查询结果"""
    result = MagicMock()
    result.scalars.return_value.all.return_value = items or []
    result.scalar_one_or_none.return_value = single
    return result


# ========== 路径列表测试 ==========


class TestPathwayList:
    """get_pathway_list 方法测试"""

    @pytest.mark.asyncio
    async def test_get_pathway_list_with_data(self):
        """数据库有路径数据时直接返回列表"""
        mock_pathway = make_mock_pathway()
        mock_db = make_mock_db()
        mock_db.execute.return_value = make_mock_result(items=[mock_pathway])

        result = await PathwayService.get_pathway_list(mock_db)

        assert len(result) == 1
        assert result[0]["pathway_id"] == 1
        assert result[0]["position_title"] == "前端开发工程师"
        assert result[0]["total_phases"] == 3
        assert result[0]["difficulty"] == "入门级"

    @pytest.mark.asyncio
    async def test_get_pathway_list_empty_initializes_seed(self):
        """数据库为空时自动初始化种子数据后返回"""
        mock_pathway = make_mock_pathway()
        empty_result = make_mock_result(items=[])
        filled_result = make_mock_result(items=[mock_pathway])

        mock_db = make_mock_db()
        mock_db.execute.side_effect = [empty_result, filled_result]

        with patch.object(
            PathwayService, "_init_seed_data", new_callable=AsyncMock
        ) as mock_init:
            result = await PathwayService.get_pathway_list(mock_db)
            mock_init.assert_called_once()

        assert len(result) == 1
        assert result[0]["pathway_id"] == 1

    @pytest.mark.asyncio
    async def test_get_pathway_list_multiple_pathways(self):
        """多个路径数据时全部返回"""
        p1 = make_mock_pathway(id=1, position_id=1, position_title="前端开发")
        p2 = make_mock_pathway(id=2, position_id=2, position_title="后端开发")
        mock_db = make_mock_db()
        mock_db.execute.return_value = make_mock_result(items=[p1, p2])

        result = await PathwayService.get_pathway_list(mock_db)

        assert len(result) == 2
        assert result[0]["pathway_id"] == 1
        assert result[1]["pathway_id"] == 2

    @pytest.mark.asyncio
    async def test_get_pathway_list_description_none(self):
        """description 为 None 时返回空字符串"""
        mock_pathway = make_mock_pathway(description=None, difficulty=None)
        mock_db = make_mock_db()
        mock_db.execute.return_value = make_mock_result(items=[mock_pathway])

        result = await PathwayService.get_pathway_list(mock_db)

        assert result[0]["description"] == ""
        assert result[0]["difficulty"] == ""


# ========== 路径详情测试 ==========


class TestPathwayDetail:
    """get_pathway_detail 方法测试"""

    @pytest.mark.asyncio
    async def test_get_pathway_detail_not_found(self):
        """路径不存在时抛出 NOT_FOUND_003 异常"""
        mock_db = make_mock_db()
        with patch.object(
            PathwayService,
            "_get_pathway_by_position",
            new_callable=AsyncMock,
            return_value=None,
        ):
            with pytest.raises(AppException) as exc_info:
                await PathwayService.get_pathway_detail(mock_db, user_id=1, position_id=999)
            assert exc_info.value.error_code == ErrorCode.NOT_FOUND_003

    @pytest.mark.asyncio
    async def test_get_pathway_detail_with_progress(self):
        """有用户进度时返回带进度信息的详情"""
        mock_pathway = make_mock_pathway()
        mock_progress = MagicMock()
        mock_progress.completed_nodes = ["fe-0-1"]
        mock_progress.current_phase = 1
        mock_progress.is_degraded = False
        mock_progress.ai_advice_status = "none"

        mock_db = make_mock_db()
        with patch.object(
            PathwayService,
            "_get_pathway_by_position",
            new_callable=AsyncMock,
            return_value=mock_pathway,
        ):
            with patch.object(
                PathwayService,
                "_get_user_progress",
                new_callable=AsyncMock,
                return_value=mock_progress,
            ):
                result = await PathwayService.get_pathway_detail(
                    mock_db, user_id=1, position_id=1
                )

        assert result["pathway_id"] == 1
        assert result["ai_advice_status"] == "none"
        assert result["is_degraded"] is False
        assert len(result["nodes"]) == 3
        # fe-0-1 已完成
        assert result["nodes"][0]["is_completed"] is True
        assert result["nodes"][0]["is_current"] is False
        # fe-0-2 未完成但不在当前阶段(phase_index=0, current_phase=1)
        assert result["nodes"][1]["is_completed"] is False
        assert result["nodes"][1]["is_current"] is False
        # fe-1-1 未完成且在当前阶段(1)，标记为 current
        assert result["nodes"][2]["is_completed"] is False
        assert result["nodes"][2]["is_current"] is True

    @pytest.mark.asyncio
    async def test_get_pathway_detail_no_progress(self):
        """无用户进度记录时返回默认状态"""
        mock_pathway = make_mock_pathway()
        mock_db = make_mock_db()
        with patch.object(
            PathwayService,
            "_get_pathway_by_position",
            new_callable=AsyncMock,
            return_value=mock_pathway,
        ):
            with patch.object(
                PathwayService,
                "_get_user_progress",
                new_callable=AsyncMock,
                return_value=None,
            ):
                result = await PathwayService.get_pathway_detail(
                    mock_db, user_id=1, position_id=1
                )

        assert result["ai_advice_status"] == "none"
        assert result["is_degraded"] is False
        # 当前阶段为 0，第一个节点应标记为 current
        assert result["nodes"][0]["is_current"] is True
        assert result["nodes"][0]["is_completed"] is False


# ========== 技能树测试 ==========


class TestSkillTree:
    """get_skill_tree 方法测试"""

    @pytest.mark.asyncio
    async def test_get_skill_tree_not_found(self):
        """路径不存在时抛出 NOT_FOUND_003"""
        mock_db = make_mock_db()
        with patch.object(
            PathwayService,
            "_get_pathway_by_position",
            new_callable=AsyncMock,
            return_value=None,
        ):
            with pytest.raises(AppException) as exc_info:
                await PathwayService.get_skill_tree(mock_db, user_id=1, position_id=999)
            assert exc_info.value.error_code == ErrorCode.NOT_FOUND_003

    @pytest.mark.asyncio
    async def test_get_skill_tree_success(self):
        """成功获取技能树及进度"""
        mock_pathway = make_mock_pathway()
        mock_db = make_mock_db()

        skill_progress = MagicMock()
        skill_progress.status = "mastered"
        skill_progress.progress = 100
        progress_map = {"html": skill_progress}

        with patch.object(
            PathwayService,
            "_get_pathway_by_position",
            new_callable=AsyncMock,
            return_value=mock_pathway,
        ):
            with patch.object(
                PathwayService,
                "_get_skill_progress_map",
                new_callable=AsyncMock,
                return_value=progress_map,
            ):
                result = await PathwayService.get_skill_tree(
                    mock_db, user_id=1, position_id=1
                )

        assert "skill_tree" in result
        assert "summary" in result
        assert result["summary"]["total_skills"] == 3
        assert result["summary"]["mastered"] == 1


# ========== AI 个性化建议测试 ==========


class TestPersonalizeAdvice:
    """trigger_personalize / get_advice 方法测试"""

    @pytest.mark.asyncio
    async def test_trigger_personalize_not_found(self):
        """路径不存在时抛出 NOT_FOUND_003"""
        mock_db = make_mock_db()
        with patch.object(
            PathwayService,
            "_get_pathway_by_position",
            new_callable=AsyncMock,
            return_value=None,
        ):
            with pytest.raises(AppException) as exc_info:
                await PathwayService.trigger_personalize(
                    mock_db, user_id=1, position_id=999
                )
            assert exc_info.value.error_code == ErrorCode.NOT_FOUND_003

    @pytest.mark.asyncio
    async def test_trigger_personalize_already_generating(self):
        """正在生成时重复触发抛出 PARAM_002"""
        mock_pathway = make_mock_pathway()
        mock_progress = MagicMock()
        mock_progress.ai_advice_status = "generating"

        mock_db = make_mock_db()
        with patch.object(
            PathwayService,
            "_get_pathway_by_position",
            new_callable=AsyncMock,
            return_value=mock_pathway,
        ):
            with patch.object(
                PathwayService,
                "_get_or_create_progress",
                new_callable=AsyncMock,
                return_value=mock_progress,
            ):
                with pytest.raises(AppException) as exc_info:
                    await PathwayService.trigger_personalize(
                        mock_db, user_id=1, position_id=1
                    )
                assert exc_info.value.error_code == ErrorCode.PARAM_002

    @pytest.mark.asyncio
    async def test_trigger_personalize_success(self):
        """成功触发 AI 建议生成"""
        mock_pathway = make_mock_pathway()
        mock_progress = MagicMock()
        mock_progress.ai_advice_status = "none"

        mock_db = make_mock_db()

        def close_coro(coro):
            coro.close()
            return MagicMock()

        with patch.object(
            PathwayService,
            "_get_pathway_by_position",
            new_callable=AsyncMock,
            return_value=mock_pathway,
        ):
            with patch.object(
                PathwayService,
                "_get_or_create_progress",
                new_callable=AsyncMock,
                return_value=mock_progress,
            ):
                with patch(
                    "app.services.pathway_service.asyncio.create_task",
                    side_effect=close_coro,
                ):
                    result = await PathwayService.trigger_personalize(
                        mock_db, user_id=1, position_id=1
                    )

        assert result["status"] == "generating"
        assert "estimated_time" in result
        assert mock_progress.ai_advice_status == "generating"

    @pytest.mark.asyncio
    async def test_get_advice_none_triggers_personalize(self):
        """未触发过建议时自动触发"""
        mock_pathway = make_mock_pathway()
        mock_db = make_mock_db()

        def close_coro(coro):
            coro.close()
            return MagicMock()

        with patch.object(
            PathwayService,
            "_get_pathway_by_position",
            new_callable=AsyncMock,
            return_value=mock_pathway,
        ):
            with patch.object(
                PathwayService,
                "_get_user_progress",
                new_callable=AsyncMock,
                return_value=None,
            ):
                with patch.object(
                    PathwayService,
                    "_get_or_create_progress",
                    new_callable=AsyncMock,
                    return_value=MagicMock(ai_advice_status="none"),
                ):
                    with patch(
                        "app.services.pathway_service.asyncio.create_task",
                        side_effect=close_coro,
                    ):
                        result = await PathwayService.get_advice(
                            mock_db, user_id=1, position_id=1
                        )

        assert result["status"] == "generating"

    @pytest.mark.asyncio
    async def test_get_advice_generating(self):
        """正在生成中返回 generating 状态"""
        mock_pathway = make_mock_pathway()
        mock_progress = MagicMock()
        mock_progress.ai_advice_status = "generating"

        mock_db = make_mock_db()
        with patch.object(
            PathwayService,
            "_get_pathway_by_position",
            new_callable=AsyncMock,
            return_value=mock_pathway,
        ):
            with patch.object(
                PathwayService,
                "_get_user_progress",
                new_callable=AsyncMock,
                return_value=mock_progress,
            ):
                result = await PathwayService.get_advice(
                    mock_db, user_id=1, position_id=1
                )

        assert result["status"] == "generating"
        assert "estimated_time" in result

    @pytest.mark.asyncio
    async def test_get_advice_failed_raises_server_error(self):
        """建议生成失败时抛出 SERVER_001"""
        mock_pathway = make_mock_pathway()
        mock_progress = MagicMock()
        mock_progress.ai_advice_status = "failed"

        mock_db = make_mock_db()
        with patch.object(
            PathwayService,
            "_get_pathway_by_position",
            new_callable=AsyncMock,
            return_value=mock_pathway,
        ):
            with patch.object(
                PathwayService,
                "_get_user_progress",
                new_callable=AsyncMock,
                return_value=mock_progress,
            ):
                with pytest.raises(AppException) as exc_info:
                    await PathwayService.get_advice(mock_db, user_id=1, position_id=1)
                assert exc_info.value.error_code == ErrorCode.SERVER_001

    @pytest.mark.asyncio
    async def test_get_advice_completed(self):
        """建议已完成时返回完整建议"""
        mock_pathway = make_mock_pathway()
        mock_progress = MagicMock()
        mock_progress.ai_advice_status = "completed"
        mock_progress.is_degraded = False
        mock_progress.ai_advice = {
            "node_adjustments": [{"node_id": "fe-0-1", "tag": "priority"}],
            "skill_priorities": [{"skill_id": "html", "priority": "high"}],
            "advice_list": [{"id": 1, "title": "制定学习计划"}],
        }

        mock_db = make_mock_db()
        with patch.object(
            PathwayService,
            "_get_pathway_by_position",
            new_callable=AsyncMock,
            return_value=mock_pathway,
        ):
            with patch.object(
                PathwayService,
                "_get_user_progress",
                new_callable=AsyncMock,
                return_value=mock_progress,
            ):
                result = await PathwayService.get_advice(
                    mock_db, user_id=1, position_id=1
                )

        assert result["status"] == "completed"
        assert result["is_degraded"] is False
        assert len(result["node_adjustments"]) == 1
        assert len(result["skill_priorities"]) == 1
        assert len(result["advice_list"]) == 1


# ========== 整体进度测试 ==========


class TestOverallProgress:
    """get_overall_progress 方法测试"""

    @pytest.mark.asyncio
    async def test_get_overall_progress_not_found(self):
        """路径不存在时抛出 NOT_FOUND_003"""
        mock_db = make_mock_db()
        with patch.object(
            PathwayService,
            "_get_pathway_by_position",
            new_callable=AsyncMock,
            return_value=None,
        ):
            with pytest.raises(AppException) as exc_info:
                await PathwayService.get_overall_progress(
                    mock_db, user_id=1, position_id=999
                )
            assert exc_info.value.error_code == ErrorCode.NOT_FOUND_003

    @pytest.mark.asyncio
    async def test_get_overall_progress_with_data(self):
        """有进度数据时返回完整进度汇总"""
        mock_pathway = make_mock_pathway()
        mock_progress = MagicMock()
        mock_progress.completed_nodes = ["fe-0-1", "fe-0-2"]
        mock_progress.current_phase = 1
        mock_progress.updated_at = datetime(2026, 7, 1, 12, 0, 0)

        mock_db = make_mock_db()
        with patch.object(
            PathwayService,
            "_get_pathway_by_position",
            new_callable=AsyncMock,
            return_value=mock_pathway,
        ):
            with patch.object(
                PathwayService,
                "_get_user_progress",
                new_callable=AsyncMock,
                return_value=mock_progress,
            ):
                with patch.object(
                    PathwayService,
                    "_get_skill_progress_map",
                    new_callable=AsyncMock,
                    return_value={},
                ):
                    result = await PathwayService.get_overall_progress(
                        mock_db, user_id=1, position_id=1
                    )

        assert result["pathway_progress"]["completed_nodes"] == ["fe-0-1", "fe-0-2"]
        assert result["pathway_progress"]["total_nodes"] == 3
        assert result["pathway_progress"]["node_completion_rate"] == 66.7
        assert result["pathway_progress"]["current_phase"] == 1

    @pytest.mark.asyncio
    async def test_get_overall_progress_no_progress(self):
        """无进度记录时返回零进度"""
        mock_pathway = make_mock_pathway()
        mock_db = make_mock_db()
        with patch.object(
            PathwayService,
            "_get_pathway_by_position",
            new_callable=AsyncMock,
            return_value=mock_pathway,
        ):
            with patch.object(
                PathwayService,
                "_get_user_progress",
                new_callable=AsyncMock,
                return_value=None,
            ):
                with patch.object(
                    PathwayService,
                    "_get_skill_progress_map",
                    new_callable=AsyncMock,
                    return_value={},
                ):
                    result = await PathwayService.get_overall_progress(
                        mock_db, user_id=1, position_id=1
                    )

        assert result["pathway_progress"]["completed_nodes"] == []
        assert result["pathway_progress"]["node_completion_rate"] == 0
        assert result["pathway_progress"]["current_phase"] == 0


# ========== 内部辅助方法测试（纯函数）==========


class TestPathwayHelpers:
    """内部纯函数方法测试"""

    def test_flatten_skills_nested(self):
        """扁平化嵌套技能树"""
        result = PathwayService._flatten_skills(MOCK_SKILL_TREE)
        assert len(result) == 3
        assert result[0]["id"] == "html"
        assert result[1]["id"] == "html5"
        assert result[2]["id"] == "css"

    def test_flatten_skills_empty(self):
        """空技能树返回空列表"""
        result = PathwayService._flatten_skills([])
        assert result == []

    def test_calculate_skill_summary(self):
        """计算技能进度汇总"""
        skill_tree = [
            {"id": "html", "children": [{"id": "html5"}]},
            {"id": "css"},
        ]
        progress_map = {
            "html": MagicMock(status="mastered", progress=100),
            "css": MagicMock(status="learning", progress=50),
        }

        result = PathwayService._calculate_skill_summary(skill_tree, progress_map)

        assert result["total_skills"] == 3
        assert result["mastered"] == 1
        assert result["learning"] == 1
        assert result["not_started"] == 1
        assert result["overall_progress"] == 50.0

    def test_calculate_skill_summary_empty(self):
        """空技能树汇总为零值"""
        result = PathwayService._calculate_skill_summary([], {})
        assert result["total_skills"] == 0
        assert result["overall_progress"] == 0

    def test_merge_skill_progress(self):
        """递归合并技能进度信息"""
        progress_map = {
            "html": MagicMock(status="mastered", progress=100),
            "html5": MagicMock(status="learning", progress=60),
        }

        result = PathwayService._merge_skill_progress(MOCK_SKILL_TREE, progress_map)

        assert result[0]["status"] == "mastered"
        assert result[0]["progress"] == 100
        assert result[0]["children"][0]["status"] == "learning"
        assert result[0]["children"][0]["progress"] == 60
        # css 无进度记录，使用默认值
        assert result[1]["status"] == "not_started"
        assert result[1]["progress"] == 0

    def test_generate_fallback_advice(self):
        """生成降级版模板化建议"""
        mock_pathway = make_mock_pathway()
        preferences = {"daily_study_time": "2-3h"}

        result = PathwayService._generate_fallback_advice(mock_pathway, preferences)

        assert "node_adjustments" in result
        assert "skill_priorities" in result
        assert "advice_list" in result
        assert len(result["node_adjustments"]) == 3
        assert result["node_adjustments"][0]["tag"] == "priority"
        assert len(result["skill_priorities"]) == 3
        assert len(result["advice_list"]) == 5
        assert "2-3h" in result["advice_list"][0]["content"]

    def test_generate_fallback_advice_default_preferences(self):
        """无偏好设置时使用默认值"""
        mock_pathway = make_mock_pathway()
        result = PathwayService._generate_fallback_advice(mock_pathway, {})

        assert "1-2h" in result["advice_list"][0]["content"]


# ========== 后台 AI 建议生成降级测试 ==========


class TestAdviceBackground:
    """_generate_advice_background 方法测试（AI 成功 + 降级）"""

    @pytest.mark.asyncio
    async def test_generate_advice_background_ai_success(self):
        """AI 生成成功时写入 AI 建议，非降级"""
        mock_pathway = make_mock_pathway()
        mock_progress = MagicMock()
        mock_progress.ai_advice_status = "generating"
        mock_progress.is_degraded = True
        mock_progress.ai_advice = None

        ai_advice = {
            "node_adjustments": [{"node_id": "fe-0-1", "tag": "priority"}],
            "skill_priorities": [{"skill_id": "html", "priority": "high"}],
            "advice_list": [{"id": 1, "title": "AI 建议"}],
        }

        mock_db = make_mock_db()
        mock_db.get.return_value = mock_pathway

        mock_session = AsyncMock()
        mock_session.__aenter__.return_value = mock_db
        mock_session.__aexit__.return_value = None

        with patch("app.core.database.async_session", return_value=mock_session):
            with patch.object(
                PathwayService,
                "_get_user_progress",
                new_callable=AsyncMock,
                return_value=mock_progress,
            ):
                with patch.object(
                    PathwayService,
                    "_generate_fallback_advice",
                ) as mock_fallback:
                    from app.services.ai_service import DeepSeekService

                    with patch.object(
                        DeepSeekService,
                        "generate_pathway_advice",
                        new_callable=AsyncMock,
                        return_value=ai_advice,
                    ):
                        await PathwayService._generate_advice_background(
                            user_id=1, pathway_id=1, preferences={}
                        )

        assert mock_progress.ai_advice == ai_advice
        assert mock_progress.is_degraded is False
        assert mock_progress.ai_advice_status == "completed"
        mock_fallback.assert_not_called()

    @pytest.mark.asyncio
    async def test_generate_advice_background_ai_failure_degrades(self):
        """AI 返回 None 时降级为模板化建议"""
        mock_pathway = make_mock_pathway()
        mock_progress = MagicMock()
        mock_progress.ai_advice_status = "generating"
        mock_progress.is_degraded = False
        mock_progress.ai_advice = None

        mock_db = make_mock_db()
        mock_db.get.return_value = mock_pathway

        mock_session = AsyncMock()
        mock_session.__aenter__.return_value = mock_db
        mock_session.__aexit__.return_value = None

        with patch("app.core.database.async_session", return_value=mock_session):
            with patch.object(
                PathwayService,
                "_get_user_progress",
                new_callable=AsyncMock,
                return_value=mock_progress,
            ):
                from app.services.ai_service import DeepSeekService

                with patch.object(
                    DeepSeekService,
                    "generate_pathway_advice",
                    new_callable=AsyncMock,
                    return_value=None,
                ):
                    await PathwayService._generate_advice_background(
                        user_id=1, pathway_id=1, preferences={"daily_study_time": "2h"}
                    )

        assert mock_progress.is_degraded is True
        assert mock_progress.ai_advice_status == "completed"
        assert mock_progress.ai_advice is not None
        assert "advice_list" in mock_progress.ai_advice
        assert "2h" in mock_progress.ai_advice["advice_list"][0]["content"]

    @pytest.mark.asyncio
    async def test_generate_advice_background_pathway_not_found(self):
        """路径不存在时静默返回"""
        mock_db = make_mock_db()
        mock_db.get.return_value = None

        mock_session = AsyncMock()
        mock_session.__aenter__.return_value = mock_db
        mock_session.__aexit__.return_value = None

        with patch("app.core.database.async_session", return_value=mock_session):
            # 不应抛出异常
            await PathwayService._generate_advice_background(
                user_id=1, pathway_id=999, preferences={}
            )

        mock_db.commit.assert_not_called()
