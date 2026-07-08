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
import json
import time
from dataclasses import dataclass

from openai import AsyncOpenAI

from app.core.config import settings
from app.core.logging import logger
from app.services.prompts import (
    PROMPT_ANSWER_CANDIDATE_QUESTION,
    PROMPT_EVALUATE_ANSWER,
    PROMPT_EVALUATE_CANDIDATE_QUESTION,
    PROMPT_EVALUATE_PRESSURE_RESILIENCE,
    PROMPT_GENERATE_ASSESSMENT_REPORT,
    PROMPT_GENERATE_DIMENSION_SCORES,
    PROMPT_GENERATE_FEEDBACK,
    PROMPT_GENERATE_FOLLOW_UP,
    PROMPT_GENERATE_FULL_REPORT,
    PROMPT_GENERATE_PRESSURE_FOLLOW_UP,
    PROMPT_GENERATE_PRESSURE_QUESTION,
    PROMPT_GENERATE_QUESTION,
    SYSTEM_PROMPT_CAREER_COUNSELOR,
    SYSTEM_PROMPT_INTERVIEWER,
    SYSTEM_PROMPT_PRESSURE_INTERVIEWER,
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
    async def chat(cls, system_prompt: str, user_prompt: str, max_tokens: int = 500) -> str | None:
        """通用对话接口

        Args:
            system_prompt: 系统角色提示词
            user_prompt: 用户消息
            max_tokens: 最大生成 token 数，默认 500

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
                    max_tokens=max_tokens,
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
        pressure_level: str = "L2",
    ) -> str | None:
        """生成追问

        Args:
            question_text: 当前题目
            answer: 候选人回答
            follow_up_count: 已追问次数
            resume_context: 简历上下文
            pressure_level: 压力等级 L1/L2/L3

        Returns:
            追问题目文本（不需要追问时返回 "NEXT"），降级时返回 None
        """
        if pressure_level == "L1":
            prompt = PROMPT_GENERATE_FOLLOW_UP.format(
                question_text=question_text,
                answer=answer,
                follow_up_count=follow_up_count,
                resume_context=resume_context,
            )
            return await cls.chat(SYSTEM_PROMPT_INTERVIEWER, prompt)
        else:
            prompt = PROMPT_GENERATE_PRESSURE_FOLLOW_UP.format(
                question_text=question_text,
                answer=answer,
                pressure_level=pressure_level,
                follow_up_count=follow_up_count,
                resume_context=resume_context,
            )
            return await cls.chat(SYSTEM_PROMPT_PRESSURE_INTERVIEWER, prompt)

    @classmethod
    async def generate_pressure_question(
        cls,
        position_title: str,
        question_text: str,
        answer: str,
        follow_up_count: int,
        pressure_level: str,
        resume_context: str = "",
    ) -> str | None:
        """生成压力面试题

        Returns:
            压力题目文本，降级时返回 None
        """
        prompt = PROMPT_GENERATE_PRESSURE_QUESTION.format(
            position_title=position_title,
            pressure_level=pressure_level,
            question_text=question_text,
            answer=answer,
            follow_up_count=follow_up_count,
            resume_context=resume_context,
        )
        return await cls.chat(SYSTEM_PROMPT_PRESSURE_INTERVIEWER, prompt)

    @classmethod
    async def evaluate_pressure_resilience(
        cls,
        question_text: str,
        answer: str,
        pressure_level: str,
        is_pressure_question: bool = False,
    ) -> int | None:
        """评估抗压能力

        Returns:
            抗压能力分（0-100），降级时返回 None
        """
        prompt = PROMPT_EVALUATE_PRESSURE_RESILIENCE.format(
            question_text=question_text,
            answer=answer,
            pressure_level=pressure_level,
            is_pressure_question=is_pressure_question,
        )
        result = await cls.chat(SYSTEM_PROMPT_PRESSURE_INTERVIEWER, prompt)
        if result is None:
            return None
        try:
            score = int("".join(c for c in result if c.isdigit()))
            return max(0, min(100, score))
        except (ValueError, TypeError):
            logger.warning(f"抗压能力评分解析失败: {result[:50]}")
            return None

    @classmethod
    async def answer_candidate_question(
        cls,
        position_title: str,
        candidate_question: str,
        question_category: str,
    ) -> str | None:
        """回答候选人的反问

        Returns:
            回答文本，降级时返回 None
        """
        prompt = PROMPT_ANSWER_CANDIDATE_QUESTION.format(
            position_title=position_title,
            candidate_question=candidate_question,
            question_category=question_category,
        )
        return await cls.chat(SYSTEM_PROMPT_INTERVIEWER, prompt)

    @classmethod
    async def evaluate_candidate_question(
        cls,
        position_title: str,
        candidate_question: str,
        question_category: str,
    ) -> int | None:
        """评估候选人反问的质量

        Returns:
            问题质量分（0-100），降级时返回 None
        """
        prompt = PROMPT_EVALUATE_CANDIDATE_QUESTION.format(
            position_title=position_title,
            candidate_question=candidate_question,
            question_category=question_category,
        )
        result = await cls.chat(SYSTEM_PROMPT_INTERVIEWER, prompt)
        if result is None:
            return None
        try:
            score = int("".join(c for c in result if c.isdigit()))
            return max(0, min(100, score))
        except (ValueError, TypeError):
            logger.warning(f"反问质量评分解析失败: {result[:50]}")
            return None

    @classmethod
    async def generate_dimension_scores(
        cls,
        position_title: str,
        dialogue_summary: str,
    ) -> dict[str, int] | None:
        """生成结构化维度评分

        Returns:
            各维度评分字典，降级时返回 None
            keys: professional, logic, communication, resilience, match
        """
        prompt = PROMPT_GENERATE_DIMENSION_SCORES.format(
            position_title=position_title,
            dialogue_summary=dialogue_summary,
        )
        result = await cls.chat(SYSTEM_PROMPT_INTERVIEWER, prompt)
        if result is None:
            return None
        try:
            scores: dict[str, int] = {}
            lines = result.strip().split("\n")
            key_mapping = {
                "专业能力": "professional",
                "逻辑思维": "logic",
                "沟通表达": "communication",
                "抗压能力": "resilience",
                "岗位匹配": "match",
            }
            for line in lines:
                line = line.strip()
                if not line or ":" not in line:
                    continue
                label, rest = line.split(":", 1)
                label = label.strip()
                if "|" in rest:
                    score_str = rest.split("|", 1)[0].strip()
                else:
                    score_str = rest.strip()
                score = int("".join(c for c in score_str if c.isdigit()))
                if label in key_mapping:
                    scores[key_mapping[label]] = max(0, min(100, score))
            # 确保5个维度都有值
            if len(scores) >= 3:
                for k in ["professional", "logic", "communication", "resilience", "match"]:
                    if k not in scores:
                        scores[k] = 70  # 缺省值
                return scores
            return None
        except (ValueError, TypeError) as e:
            logger.warning(f"维度评分解析失败: {e}")
            return None

    @classmethod
    async def generate_full_report(
        cls,
        position_title: str,
        dialogue_summary: str,
    ) -> dict | None:
        """生成完整的多维度评估报告

        Returns:
            完整报告数据字典，降级时返回 None
            包含: dimension_scores, strengths, weaknesses, summary,
                  question_reviews, improvement_tips
        """
        prompt = PROMPT_GENERATE_FULL_REPORT.format(
            position_title=position_title,
            dialogue_summary=dialogue_summary,
        )
        result = await cls.chat(SYSTEM_PROMPT_INTERVIEWER, prompt)
        if result is None:
            return None
        try:
            # 尝试解析 JSON
            # 清理可能的 markdown 代码块标记
            cleaned = result.strip()
            if cleaned.startswith("```json"):
                cleaned = cleaned[7:]
            if cleaned.startswith("```"):
                cleaned = cleaned[3:]
            if cleaned.endswith("```"):
                cleaned = cleaned[:-3]
            cleaned = cleaned.strip()

            report_data = json.loads(cleaned)

            # 验证必要字段
            required_fields = [
                "dimension_scores",
                "strengths",
                "weaknesses",
                "summary",
                "question_reviews",
                "improvement_tips",
            ]
            for field in required_fields:
                if field not in report_data:
                    logger.warning(f"报告缺少字段: {field}")
                    return None

            return report_data
        except json.JSONDecodeError as e:
            logger.warning(f"报告 JSON 解析失败: {e}")
            logger.debug(f"原始响应: {result[:200]}")
            return None
        except Exception as e:
            logger.warning(f"报告生成异常: {type(e).__name__}")
            return None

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
    async def generate_assessment_report(
        cls,
        assessment_type: str,
        type_code: str,
        scores: dict,
        resume_context: str = "",
    ) -> str | None:
        """生成职业测评个性化报告

        Args:
            assessment_type: 测评类型（holland/mbti）
            type_code: 类型代码
            scores: 各维度得分字典
            resume_context: 简历画像上下文（可选）

        Returns:
            报告文本，降级时返回 None
        """
        type_name_map = {
            "holland": "霍兰德职业兴趣",
            "mbti": "MBTI 性格类型",
        }
        type_name = type_name_map.get(assessment_type, "职业")

        scores_summary = cls._format_scores_summary(assessment_type, scores)

        if not resume_context:
            resume_context = "（候选人未提供简历，请生成通用建议）"

        prompt = PROMPT_GENERATE_ASSESSMENT_REPORT.format(
            assessment_type=type_name,
            type_code=type_code,
            scores_summary=scores_summary,
            resume_context=resume_context,
        )
        return await cls.chat(SYSTEM_PROMPT_CAREER_COUNSELOR, prompt)

    @classmethod
    async def generate_pathway_advice(
        cls,
        position_title: str,
        phases: list,
        nodes: list,
        skill_tree: list,
        preferences: dict | None = None,
    ) -> dict | None:
        """生成职业路径个性化建议

        Args:
            position_title: 岗位名称
            phases: 阶段定义
            nodes: 路径节点
            skill_tree: 技能树数据
            preferences: 用户偏好设置

        Returns:
            建议数据字典，降级时返回 None
            包含: node_adjustments, skill_priorities, advice_list
        """
        # 构建节点摘要
        node_summary = "\n".join(
            [f"- 阶段{n.get('phase_index', 0)}: {n.get('title', '')}" for n in nodes[:6]]
        )

        # 构建偏好摘要
        if preferences:
            pref_text = (
                f"每日学习时间: {preferences.get('daily_study_time', '1h')}\n"
                f"学习风格: {preferences.get('learning_style', 'reading')}\n"
                f"目标水平: {preferences.get('target_level', 'senior')}"
            )
        else:
            pref_text = "（用户未提供偏好，生成通用建议）"

        prompt = (
            f"你是一位资深职业规划顾问。请为{position_title}岗位的学习者提供个性化发展建议。\n\n"
            f"## 路径结构\n"
            f"共 {len(phases)} 个阶段，{len(nodes)} 个核心节点。\n"
            f"核心节点:\n{node_summary}\n\n"
            f"## 用户偏好\n"
            f"{pref_text}\n\n"
            f"请输出严格的 JSON 格式，包含以下字段：\n"
            f"- node_adjustments: 数组，每个元素包含 node_id, tag(priority/accelerate/skip), reason\n"
            f"- skill_priorities: 数组，每个元素包含 skill_id, priority(high/medium/low), reason\n"
            f"- advice_list: 数组，每个元素包含 id, title, content, action_plan，共5条建议\n\n"
            f"要求：\n"
            f"1. 建议要具体、可执行\n"
            f"2. 结合岗位特点和学习路径\n"
            f"3. 输出纯 JSON，不要 markdown 标记\n"
            f"4. JSON 内容要简洁，每个字段控制在 50 字以内\n"
            f"5. 必须输出完整的 JSON，不要截断"
        )

        result = await cls.chat(SYSTEM_PROMPT_CAREER_COUNSELOR, prompt, max_tokens=2000)
        if result is None:
            logger.warning("路径建议生成失败: AI 服务返回 None")
            return None

        try:
            cleaned = result.strip()
            # 移除 markdown 代码块标记
            if cleaned.startswith("```json"):
                cleaned = cleaned[7:]
            if cleaned.startswith("```"):
                cleaned = cleaned[3:]
            if cleaned.endswith("```"):
                cleaned = cleaned[:-3]
            cleaned = cleaned.strip()

            # 尝试修复不完整的 JSON
            if not cleaned.endswith("}"):
                # 找到最后一个完整的对象
                last_brace = cleaned.rfind("}")
                if last_brace > 0:
                    cleaned = cleaned[:last_brace + 1]
                    logger.info(f"尝试修复不完整的 JSON，截断到位置 {last_brace}")

            advice_data = json.loads(cleaned)

            # 验证必要字段
            if "advice_list" not in advice_data:
                logger.warning("路径建议缺少 advice_list 字段")
                return None

            logger.info(f"路径建议生成成功: {len(advice_data.get('advice_list', []))} 条建议")
            return advice_data
        except json.JSONDecodeError as e:
            logger.warning(f"路径建议 JSON 解析失败: {e}")
            logger.warning(f"原始响应长度: {len(result)} 字符")
            logger.warning(f"原始响应前 500 字符: {result[:500]}")
            return None
        except Exception as e:
            logger.warning(f"路径建议生成异常: {type(e).__name__}: {e}")
            return None

    @staticmethod
    def _format_scores_summary(assessment_type: str, scores: dict) -> str:
        """格式化得分摘要"""
        if assessment_type == "holland":
            dim_names = {
                "realistic": "现实型（R）",
                "investigative": "研究型（I）",
                "artistic": "艺术型（A）",
                "social": "社会型（S）",
                "enterprising": "企业型（E）",
                "conventional": "常规型（C）",
            }
            lines = []
            for key, name in dim_names.items():
                score = scores.get(key, 0)
                lines.append(f"- {name}: {score}分")
            return "\n".join(lines)
        elif assessment_type == "mbti":
            lines = []
            dim_configs = [
                ("ei", "外向（E）", "内向（I）"),
                ("sn", "感觉（S）", "直觉（N）"),
                ("tf", "思考（T）", "情感（F）"),
                ("jp", "判断（J）", "知觉（P）"),
            ]
            for dim_key, left_label, right_label in dim_configs:
                dim = scores.get(dim_key, {})
                dominant = dim.get("dominant", "")
                percentage = dim.get("percentage", 50)
                left_score = dim.get("left_score", 0)
                right_score = dim.get("right_score", 0)
                lines.append(
                    f"- {left_label} vs {right_label}: {dominant}倾向 ({percentage}%)"
                    f" [左={left_score}, 右={right_score}]"
                )
            return "\n".join(lines)
        else:
            return str(scores)

    @classmethod
    def reset_breaker(cls) -> None:
        """重置熔断器（测试用）"""
        cls._breaker.reset()

    @classmethod
    def is_available(cls) -> bool:
        """DeepSeek 是否可用（熔断器未打开）"""
        return not cls._breaker.is_open
