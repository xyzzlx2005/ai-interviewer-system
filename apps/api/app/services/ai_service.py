"""DeepSeek AI 服务封装（含熔断器）

设计依据（backend-design.md §9.2 / §6.3）：
- 熔断器：连续 3 次失败 → 熔断 60 秒，半开放 1 个探测请求
- 超时：5 秒（httpx timeout=5.0）
- Mock 测试：DEEPSEEK_MOCK_FAILURE=true 时直接返回失败
- Prompt 模板：从 app.services.prompts 导入（A-01 验收项）
- 降级标识：调用方根据返回值 None 判断降级

DeepSeek API 使用 OpenAI 兼容格式：
- base_url: https://api.deepseek.com
- 模型名: deepseek-chat
"""

import asyncio
import time
from dataclasses import dataclass

from openai import AsyncOpenAI

from app.core.config import settings
from app.core.logging import logger
from app.services.prompts import (
    PROMPT_EVALUATE_ANSWER,
    PROMPT_GENERATE_FEEDBACK,
    PROMPT_GENERATE_FOLLOW_UP,
    PROMPT_GENERATE_QUESTION,
    SYSTEM_PROMPT_INTERVIEWER,
)

# 熔断器参数
_FAILURE_THRESHOLD = 3  # 连续失败次数阈值
_OPEN_DURATION = 60  # 熔断时长（秒）


@dataclass
class CircuitState:
    """熔断器状态"""

    failure_count: int = 0
    state: str = "CLOSED"  # CLOSED / OPEN / HALF_OPEN
    opened_at: float = 0.0  # 熔断打开的时间戳


class _CircuitBreaker:
    """熔断器（内部类）

    状态机（backend-design.md §9.2）：
    - CLOSED: 正常状态，所有请求走外部服务
    - OPEN: 熔断状态，所有请求直接降级，不调用外部服务
    - HALF_OPEN: 半开状态，放 1 个探测请求，成功则关闭，失败则继续熔断
    """

    def __init__(self, failure_threshold: int = _FAILURE_THRESHOLD, open_duration: int = _OPEN_DURATION):
        self.failure_threshold = failure_threshold
        self.open_duration = open_duration
        self._state = CircuitState()

    @property
    def is_open(self) -> bool:
        """是否处于熔断状态（调用方据此判断是否降级）"""
        if self._state.state == "OPEN":
            # 检查是否已过熔断时长
            if time.time() - self._state.opened_at >= self.open_duration:
                # 转为半开，放一个探测请求
                self._state.state = "HALF_OPEN"
                logger.info("熔断器转为 HALF_OPEN，放探测请求")
                return False
            return True
        return False

    def record_success(self) -> None:
        """记录成功（HALF_OPEN 时关闭熔断）"""
        if self._state.state == "HALF_OPEN":
            logger.info("熔断器探测成功，关闭熔断")
        self._state.failure_count = 0
        self._state.state = "CLOSED"

    def record_failure(self) -> None:
        """记录失败"""
        self._state.failure_count += 1
        if self._state.state == "HALF_OPEN":
            # 半开状态失败，重新熔断
            self._open()
            logger.warning("熔断器探测失败，重新熔断 60s")
        elif self._state.failure_count >= self.failure_threshold:
            self._open()
            logger.warning(
                f"熔断器打开: 连续 {self._state.failure_count} 次失败，熔断 {self.open_duration}s"
            )

    def _open(self) -> None:
        self._state.state = "OPEN"
        self._state.opened_at = time.time()

    def reset(self) -> None:
        """重置熔断器（测试用）"""
        self._state = CircuitState()


class DeepSeekService:
    """DeepSeek API 调用封装

    所有方法返回 None 表示降级（调用方走降级逻辑）。
    熔断器打开时，所有请求直接返回 None，不调用 API。
    """

    _client: AsyncOpenAI | None = None
    _breaker = _CircuitBreaker()

    @classmethod
    def _get_client(cls) -> AsyncOpenAI:
        """懒加载 OpenAI 客户端（DeepSeek 兼容）"""
        if cls._client is None:
            cls._client = AsyncOpenAI(
                api_key=settings.DEEPSEEK_API_KEY or "dummy-key",
                base_url=settings.DEEPSEEK_BASE_URL,
                timeout=settings.DEEPSEEK_TIMEOUT,
            )
        return cls._client

    @classmethod
    async def chat(cls, system_prompt: str, user_prompt: str) -> str | None:
        """通用对话接口

        Args:
            system_prompt: 系统角色提示词
            user_prompt: 用户消息

        Returns:
            AI 回复文本，降级时返回 None
        """
        # 1. Mock 测试开关
        if settings.DEEPSEEK_MOCK_FAILURE:
            logger.debug("DeepSeek Mock 失败开关已开启")
            cls._breaker.record_failure()
            return None

        # 2. 熔断器检查
        if cls._breaker.is_open:
            logger.warning("DeepSeek 熔断中，直接降级")
            return None

        # 3. 调用 API
        try:
            client = cls._get_client()
            response = await asyncio.wait_for(
                client.chat.completions.create(
                    model="deepseek-chat",
                    messages=[
                        {"role": "system", "content": system_prompt},
                        {"role": "user", "content": user_prompt},
                    ],
                    max_tokens=500,
                    temperature=0.7,
                ),
                timeout=settings.DEEPSEEK_TIMEOUT,
            )
            content = response.choices[0].message.content or ""
            cls._breaker.record_success()
            logger.debug(f"DeepSeek 调用成功: {len(content)} 字符")
            return content.strip()
        except TimeoutError:
            logger.warning("DeepSeek 调用超时")
            cls._breaker.record_failure()
            return None
        except Exception as e:
            logger.warning(f"DeepSeek 调用失败: {type(e).__name__}")
            cls._breaker.record_failure()
            return None

    @classmethod
    async def generate_question(
        cls,
        position_title: str,
        position_description: str,
        difficulty: int,
        question_type: str,
        resume_context: str = "",
    ) -> str | None:
        """生成面试题目

        Returns:
            题目文本，降级时返回 None
        """
        prompt = PROMPT_GENERATE_QUESTION.format(
            position_title=position_title,
            position_description=position_description,
            difficulty=difficulty,
            question_type=question_type,
            resume_context=resume_context,
        )
        return await cls.chat(SYSTEM_PROMPT_INTERVIEWER, prompt)

    @classmethod
    async def generate_follow_up(
        cls,
        question_text: str,
        answer: str,
        follow_up_count: int,
        resume_context: str = "",
    ) -> str | None:
        """生成追问

        Returns:
            追问题目文本（不需要追问时返回 "NEXT"），降级时返回 None
        """
        prompt = PROMPT_GENERATE_FOLLOW_UP.format(
            question_text=question_text,
            answer=answer,
            follow_up_count=follow_up_count,
            resume_context=resume_context,
        )
        return await cls.chat(SYSTEM_PROMPT_INTERVIEWER, prompt)

    @classmethod
    async def evaluate_answer(
        cls,
        position_title: str,
        question_text: str,
        question_type: str,
        answer: str,
    ) -> int | None:
        """评估回答质量

        Returns:
            AI 质量分（0-100），降级时返回 None
        """
        prompt = PROMPT_EVALUATE_ANSWER.format(
            position_title=position_title,
            question_text=question_text,
            question_type=question_type,
            answer=answer,
        )
        result = await cls.chat(SYSTEM_PROMPT_INTERVIEWER, prompt)
        if result is None:
            return None
        # 解析整数分数
        try:
            score = int("".join(c for c in result if c.isdigit()))
            return max(0, min(100, score))
        except (ValueError, TypeError):
            logger.warning(f"DeepSeek 评分解析失败: {result[:50]}")
            return None

    @classmethod
    async def generate_feedback(
        cls,
        position_title: str,
        dialogue_summary: str,
    ) -> str | None:
        """生成面试反馈报告

        Returns:
            反馈文本，降级时返回 None
        """
        prompt = PROMPT_GENERATE_FEEDBACK.format(
            position_title=position_title,
            dialogue_summary=dialogue_summary,
        )
        return await cls.chat(SYSTEM_PROMPT_INTERVIEWER, prompt)

    @classmethod
    def reset_breaker(cls) -> None:
        """重置熔断器（测试用）"""
        cls._breaker.reset()

    @classmethod
    def is_available(cls) -> bool:
        """DeepSeek 是否可用（熔断器未打开）"""
        return not cls._breaker.is_open
