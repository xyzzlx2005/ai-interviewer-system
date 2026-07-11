"""降级策略单元测试

覆盖宪法 A-03 验收标准：降级逻辑有单元测试覆盖。

测试范围：
1. DeepSeek 熔断器状态流转（CLOSED → OPEN → HALF_OPEN → CLOSED）
2. DeepSeek Mock 失败开关降级
3. TTS Mock 失败开关降级
4. TTS 空文本/超长文本降级
5. 面试题库降级链（AI → 题库 → fallback）
"""

import asyncio
import time
from unittest.mock import AsyncMock, MagicMock, patch

import pytest

from app.core.config import settings
from app.services.ai_service import DeepSeekService, _CircuitBreaker
from app.services.tts_service import TTSService


# ========== 熔断器测试 ==========


class TestCircuitBreaker:
    """熔断器状态流转测试"""

    def test_initial_state_is_closed(self):
        """初始状态为 CLOSED"""
        breaker = _CircuitBreaker(failure_threshold=3, open_duration=60)
        assert breaker.is_open is False
        assert breaker._state.state == "CLOSED"

    def test_open_after_threshold_failures(self):
        """连续达到失败阈值后进入 OPEN 状态"""
        breaker = _CircuitBreaker(failure_threshold=3, open_duration=60)
        breaker.record_failure()
        assert breaker.is_open is False
        breaker.record_failure()
        assert breaker.is_open is False
        breaker.record_failure()
        assert breaker.is_open is True
        assert breaker._state.state == "OPEN"

    def test_half_open_after_duration(self):
        """熔断超时后进入 HALF_OPEN 状态"""
        breaker = _CircuitBreaker(failure_threshold=1, open_duration=0.1)
        breaker.record_failure()
        assert breaker.is_open is True

        time.sleep(0.15)
        # 超时后第一次检查应返回 False（HALF_OPEN 放行探测请求）
        assert breaker.is_open is False
        assert breaker._state.state == "HALF_OPEN"

    def test_half_open_success_closes_breaker(self):
        """HALF_OPEN 状态下探测成功 → CLOSED"""
        breaker = _CircuitBreaker(failure_threshold=1, open_duration=0.1)
        breaker.record_failure()

        time.sleep(0.15)
        breaker.is_open  # 触发 HALF_OPEN
        breaker.record_success()
        assert breaker._state.state == "CLOSED"
        assert breaker.is_open is False

    def test_half_open_failure_reopens_breaker(self):
        """HALF_OPEN 状态下探测失败 → 重新 OPEN"""
        breaker = _CircuitBreaker(failure_threshold=1, open_duration=0.1)
        breaker.record_failure()

        time.sleep(0.15)
        breaker.is_open  # 触发 HALF_OPEN
        breaker.record_failure()
        assert breaker._state.state == "OPEN"
        assert breaker.is_open is True

    def test_record_success_resets_failure_count(self):
        """成功调用重置连续失败计数"""
        breaker = _CircuitBreaker(failure_threshold=3, open_duration=60)
        breaker.record_failure()
        breaker.record_failure()
        breaker.record_success()
        breaker.record_failure()
        breaker.record_failure()
        # 成功后失败计数重置，2 次失败不触发熔断
        assert breaker.is_open is False


# ========== DeepSeek 降级测试 ==========


class TestDeepSeekDegradation:
    """DeepSeek API 降级策略测试"""

    def test_mock_failure_returns_none(self):
        """DEEPSEEK_MOCK_FAILURE=true 时返回 None（降级）"""
        with patch.object(settings, "DEEPSEEK_MOCK_FAILURE", True):
            result = asyncio.run(
                DeepSeekService.chat(system_prompt="系统提示", user_prompt="用户消息")
            )
            assert result is None

    def test_mock_failure_records_circuit_failure(self):
        """Mock 失败应记录到熔断器"""
        with patch.object(settings, "DEEPSEEK_MOCK_FAILURE", True):
            asyncio.run(
                DeepSeekService.chat(system_prompt="系统提示", user_prompt="用户消息")
            )
            # 重置熔断器状态（避免影响其他测试）
            DeepSeekService._breaker = _CircuitBreaker()

    def test_breaker_open_returns_none(self):
        """熔断器 OPEN 时直接返回 None"""
        # 手动触发熔断
        breaker = _CircuitBreaker(failure_threshold=1, open_duration=60)
        breaker.record_failure()
        assert breaker.is_open

        original_breaker = DeepSeekService._breaker
        DeepSeekService._breaker = breaker
        try:
            with patch.object(settings, "DEEPSEEK_MOCK_FAILURE", False):
                result = asyncio.run(
                    DeepSeekService.chat(system_prompt="系统提示", user_prompt="用户消息")
                )
                assert result is None
        finally:
            DeepSeekService._breaker = original_breaker

    @pytest.mark.asyncio
    async def test_generate_question_returns_none_on_degradation(self):
        """generate_question 降级时返回 None"""
        with patch.object(settings, "DEEPSEEK_MOCK_FAILURE", True):
            result = await DeepSeekService.generate_question(
                position_title="前端开发",
                position_description="前端开发工程师",
                difficulty=3,
                question_type="技术题",
            )
            assert result is None

    @pytest.mark.asyncio
    async def test_generate_follow_up_returns_none_on_degradation(self):
        """generate_follow_up 降级时返回 None"""
        with patch.object(settings, "DEEPSEEK_MOCK_FAILURE", True):
            result = await DeepSeekService.generate_follow_up(
                question_text="请做自我介绍",
                answer="我是前端开发工程师",
                follow_up_count=0,
                resume_context="",
            )
            assert result is None

    @pytest.mark.asyncio
    async def test_evaluate_answer_returns_none_on_degradation(self):
        """evaluate_answer 降级时返回 None"""
        with patch.object(settings, "DEEPSEEK_MOCK_FAILURE", True):
            result = await DeepSeekService.evaluate_answer(
                position_title="前端开发",
                question_text="请做自我介绍",
                question_type="技术题",
                answer="我是前端开发工程师",
            )
            assert result is None


# ========== TTS 降级测试 ==========


class TestTTSDegradation:
    """TTS 降级策略测试"""

    @pytest.mark.asyncio
    async def test_mock_failure_returns_empty(self):
        """TTS_MOCK_FAILURE=true 时返回空字符串（降级）"""
        with patch.object(settings, "TTS_MOCK_FAILURE", True):
            result = await TTSService.generate_audio("测试文本")
            assert result == ""

    @pytest.mark.asyncio
    async def test_empty_text_returns_empty(self):
        """空文本返回空字符串"""
        with patch.object(settings, "TTS_MOCK_FAILURE", False):
            result = await TTSService.generate_audio("")
            assert result == ""

    @pytest.mark.asyncio
    async def test_whitespace_text_returns_empty(self):
        """纯空白文本返回空字符串"""
        with patch.object(settings, "TTS_MOCK_FAILURE", False):
            result = await TTSService.generate_audio("   \n\t  ")
            assert result == ""

    @pytest.mark.asyncio
    async def test_none_text_returns_empty(self):
        """None 文本返回空字符串"""
        with patch.object(settings, "TTS_MOCK_FAILURE", False):
            result = await TTSService.generate_audio(None)
            assert result == ""


# ========== 面试题库降级链测试 ==========


class TestInterviewFallback:
    """面试引擎题库降级链测试"""

    @pytest.mark.asyncio
    async def test_ai_failure_falls_back_to_question_bank(self):
        """AI 生成追问失败 → 从题库抽下一题"""
        from app.models.question import Question
        from app.services.interview_service import InterviewService

        # Mock：AI 返回 None（降级）
        with patch.object(DeepSeekService, "generate_follow_up", return_value=None):
            # Mock：题库返回一道题
            mock_question = MagicMock(spec=Question)
            mock_question.id = 42
            mock_question.question_text = "请描述你的项目经验"

            with patch(
                "app.services.interview_service.QuestionBankCache.pick_random_question",
                return_value=mock_question,
            ):
                # Mock session
                mock_session = MagicMock()
                mock_session.dialogue_logs = [{"difficulty": 3}]

                # Mock position
                mock_position = MagicMock()
                mock_position.id = 1
                mock_position.title = "前端开发"
                mock_position.description = "前端开发工程师"

                # Mock current_question
                mock_current = MagicMock(spec=Question)
                mock_current.id = 10
                mock_current.question_text = "请做自我介绍"

                result = await InterviewService._generate_next(
                    db=MagicMock(),
                    position=mock_position,
                    session=mock_session,
                    current_question=mock_current,
                    answer="我是前端开发",
                    follow_up_count=0,
                    used_ids={10},
                    resume_context="",
                    ai_available=True,
                )

                # 验证：从题库抽取，source="question_bank"
                assert result[1] == 42  # question_id
                assert result[2] is False  # is_follow_up
                assert result[3] == "question_bank"  # source
                assert result[4] == 0  # follow_up_count reset

    @pytest.mark.asyncio
    async def test_ai_success_returns_follow_up(self):
        """AI 生成追问成功 → 返回追问"""
        from app.models.question import Question
        from app.services.interview_service import InterviewService

        with patch.object(
            DeepSeekService, "generate_follow_up", return_value="你提到的前端框架是什么？"
        ):
            mock_session = MagicMock()
            mock_session.dialogue_logs = [{"difficulty": 3}]

            mock_position = MagicMock()
            mock_position.title = "前端开发"
            mock_position.description = "前端开发工程师"

            mock_current = MagicMock(spec=Question)
            mock_current.id = 10
            mock_current.question_text = "请做自我介绍"

            result = await InterviewService._generate_next(
                db=MagicMock(),
                position=mock_position,
                session=mock_session,
                current_question=mock_current,
                answer="我是前端开发",
                follow_up_count=0,
                used_ids={10},
                resume_context="",
                ai_available=True,
            )

            assert result[0] == "你提到的前端框架是什么？"
            assert result[1] == 10  # 追问复用原题 ID
            assert result[2] is True  # is_follow_up
            assert result[3] == "ai_generated"
            assert result[4] == 1  # follow_up_count + 1

    @pytest.mark.asyncio
    async def test_all_failures_return_fallback(self):
        """AI 失败 + 题库用完 → 返回 fallback 结束提示"""
        from app.models.question import Question
        from app.services.interview_service import InterviewService

        with patch.object(DeepSeekService, "generate_follow_up", return_value=None):
            with patch(
                "app.services.interview_service.QuestionBankCache.pick_random_question",
                return_value=None,
            ):
                with patch.object(
                    DeepSeekService, "generate_question", return_value=None
                ):
                    mock_session = MagicMock()
                    mock_session.dialogue_logs = [{"difficulty": 3}]

                    mock_position = MagicMock()
                    mock_position.title = "前端开发"
                    mock_position.description = "前端开发工程师"

                    mock_current = MagicMock(spec=Question)
                    mock_current.id = 10
                    mock_current.question_text = "请做自我介绍"

                    result = await InterviewService._generate_next(
                        db=MagicMock(),
                        position=mock_position,
                        session=mock_session,
                        current_question=mock_current,
                        answer="我是前端开发",
                        follow_up_count=2,  # 追问次数已达上限
                        used_ids={10},
                        resume_context="",
                        ai_available=True,
                    )

                    # 验证：返回 fallback 结束提示
                    assert "面试题已用完" in result[0]
                    assert result[3] == "fallback"

    @pytest.mark.asyncio
    async def test_follow_up_limit_bypasses_ai(self):
        """追问次数达上限 → 不调用 AI，直接从题库抽"""
        from app.models.question import Question
        from app.services.interview_service import InterviewService

        mock_question = MagicMock(spec=Question)
        mock_question.id = 42
        mock_question.question_text = "题库题目"

        with patch(
            "app.services.interview_service.QuestionBankCache.pick_random_question",
            return_value=mock_question,
        ):
            # Mock AI 不应被调用
            with patch.object(
                DeepSeekService,
                "generate_follow_up",
                new_callable=AsyncMock,
                side_effect=AssertionError("AI 不应被调用"),
            ):
                mock_session = MagicMock()
                mock_session.dialogue_logs = [{"difficulty": 3}]

                mock_position = MagicMock()
                mock_position.title = "前端开发"
                mock_position.description = "前端开发工程师"

                mock_current = MagicMock(spec=Question)
                mock_current.id = 10
                mock_current.question_text = "请做自我介绍"

                result = await InterviewService._generate_next(
                    db=MagicMock(),
                    position=mock_position,
                    session=mock_session,
                    current_question=mock_current,
                    answer="我是前端开发",
                    follow_up_count=2,  # 已达上限
                    used_ids={10},
                    resume_context="",
                    ai_available=True,
                )

                assert result[3] == "question_bank"
