"""行业 AI 分析服务

调用 DeepSeek API 生成行业发展趋势分析文本。
包含 24 小时缓存机制和降级策略。
"""

import asyncio
import json
import time
from datetime import datetime, timedelta

from sqlalchemy import and_, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import settings
from app.core.logging import logger
from app.models.industry import IndustryAnalysisCache
from app.schemas.industry import (
    IndustryAnalysisContent,
    IndustryAnalysisResponse,
)
from app.services.industry_seed_data import (
    STATIC_ANALYSIS,
    get_city_name,
    get_industry_name,
    get_position_name,
)
from app.services.prompts import (
    PROMPT_GENERATE_INDUSTRY_ANALYSIS,
    SYSTEM_PROMPT_INDUSTRY_ANALYST,
)

# 缓存 TTL（24 小时）
CACHE_TTL_HOURS = 24

# 熔断器（与 ai_service.py 模式一致）
_failure_count = 0
_circuit_open = False
_circuit_opened_at = 0.0
_FAILURE_THRESHOLD = 3
_OPEN_DURATION = 60  # 熔断时长（秒）


def _is_circuit_open() -> bool:
    """检查熔断器是否打开"""
    global _circuit_open, _circuit_opened_at
    if _circuit_open:
        if time.time() - _circuit_opened_at >= _OPEN_DURATION:
            _circuit_open = False
            logger.info("[IndustryAI] 熔断器关闭，恢复服务")
        return _circuit_open
    return False


def _record_success():
    """记录成功调用"""
    global _failure_count, _circuit_open
    _failure_count = 0
    _circuit_open = False


def _record_failure():
    """记录失败调用"""
    global _failure_count, _circuit_open, _circuit_opened_at
    _failure_count += 1
    if _failure_count >= _FAILURE_THRESHOLD:
        _circuit_open = True
        _circuit_opened_at = time.time()
        logger.warning(f"[IndustryAI] 连续失败 {_failure_count} 次，熔断器打开 {_OPEN_DURATION}s")


class IndustryAIService:
    """行业 AI 分析服务"""

    @classmethod
    async def _call_deepseek(
        cls,
        industry_name: str,
        position_name: str,
        city_name: str,
    ) -> str | None:
        """调用 DeepSeek API 生成分析文本

        返回：
            - 成功：生成的文本内容
            - 失败：None（调用方据此判断降级）
        """
        if _is_circuit_open():
            logger.warning("[IndustryAI] 熔断器打开，跳过 API 调用")
            return None

        try:
            from openai import AsyncOpenAI

            client = AsyncOpenAI(
                api_key=settings.DEEPSEEK_API_KEY,
                base_url="https://api.deepseek.com",
            )

            prompt = PROMPT_GENERATE_INDUSTRY_ANALYSIS.format(
                industry_name=industry_name,
                position_name=position_name,
                city_name=city_name,
            )

            response = await asyncio.wait_for(
                client.chat.completions.create(
                    model="deepseek-chat",
                    messages=[
                        {"role": "system", "content": SYSTEM_PROMPT_INDUSTRY_ANALYST},
                        {"role": "user", "content": prompt},
                    ],
                    temperature=0.7,
                    max_tokens=800,
                ),
                timeout=30.0,
            )

            content = response.choices[0].message.content
            _record_success()
            return content

        except Exception as e:
            _record_failure()
            logger.warning(f"[IndustryAI] DeepSeek 调用失败: {type(e).__name__}")
            return None

    @classmethod
    def _parse_content(cls, text: str) -> IndustryAnalysisContent:
        """解析 AI 生成的文本为结构化内容

        将文本按 4 段结构拆分，分别对应：
        - 行业现状
        - 驱动因素
        - 未来展望
        - 风险提示
        """
        lines = text.strip().split("\n")
        paragraphs = []
        current = []

        for line in lines:
            line = line.strip()
            if not line:
                if current:
                    paragraphs.append("\n".join(current))
                    current = []
            else:
                # 去掉编号前缀（如 "1. "、"一、" 等）
                current.append(line)

        if current:
            paragraphs.append("\n".join(current))

        # 确保至少有 4 段，不足则用原文补齐
        while len(paragraphs) < 4:
            paragraphs.append(text)

        # 提取有意义的 4 段
        current_situation = paragraphs[0] if len(paragraphs) > 0 else text
        driving_factors = paragraphs[1] if len(paragraphs) > 1 else text
        future_outlook = paragraphs[2] if len(paragraphs) > 2 else text
        risk_warning = paragraphs[3] if len(paragraphs) > 3 else text

        return IndustryAnalysisContent(
            current_situation=current_situation,
            driving_factors=driving_factors,
            future_outlook=future_outlook,
            risk_warning=risk_warning,
        )

    @classmethod
    async def _get_static_fallback(
        cls,
        industry_code: str,
    ) -> IndustryAnalysisContent:
        """获取静态降级分析内容"""
        static_data = STATIC_ANALYSIS.get(industry_code)
        if not static_data:
            # 默认降级内容
            return IndustryAnalysisContent(
                current_situation="该行业数据正在整理中，暂时无法提供详细分析。",
                driving_factors="行业发展受多种因素影响，建议关注权威机构发布的行业报告。",
                future_outlook="行业整体发展趋势向好，但具体情况需结合最新数据分析。",
                risk_warning="投资和职业选择均存在风险，请谨慎决策。",
            )

        return IndustryAnalysisContent(
            current_situation=static_data["current_situation"],
            driving_factors=static_data["driving_factors"],
            future_outlook=static_data["future_outlook"],
            risk_warning=static_data["risk_warning"],
        )

    @classmethod
    async def get_analysis(
        cls,
        db: AsyncSession,
        industry_code: str = "internet",
        position_code: str | None = None,
        city_code: str = "beijing",
    ) -> IndustryAnalysisResponse:
        """获取行业 AI 分析

        优先级：缓存命中 → API 生成 → 静态降级
        """
        # 构建缓存键
        cache_key = f"{industry_code}:{position_code or 'all'}:{city_code}"

        # 1. 检查数据库缓存
        result = await db.execute(
            select(IndustryAnalysisCache).where(
                and_(
                    IndustryAnalysisCache.cache_key == cache_key,
                    IndustryAnalysisCache.expires_at > datetime.now(),
                )
            )
        )
        cached = result.scalar_one_or_none()

        if cached:
            try:
                content_dict = json.loads(cached.content)
                content = IndustryAnalysisContent(**content_dict)
                return IndustryAnalysisResponse(
                    industry_code=industry_code,
                    industry_name=get_industry_name(industry_code),
                    content=content,
                    is_degraded=cached.is_degraded,
                    generated_at=cached.created_at.isoformat(),
                    expires_at=cached.expires_at.isoformat(),
                )
            except Exception as e:
                logger.warning(f"[IndustryAI] 缓存解析失败: {e}")

        # 2. 调用 AI 生成
        industry_name = get_industry_name(industry_code)
        position_name = get_position_name(position_code) if position_code else "全岗位"
        city_name = get_city_name(city_code)

        ai_content_text = await cls._call_deepseek(industry_name, position_name, city_name)

        if ai_content_text:
            # AI 生成成功
            content = cls._parse_content(ai_content_text)
            expires_at = datetime.now() + timedelta(hours=CACHE_TTL_HOURS)

            # 写入缓存
            new_cache = IndustryAnalysisCache(
                cache_key=cache_key,
                industry_code=industry_code,
                position_code=position_code,
                content=json.dumps(content.dict(), ensure_ascii=False),
                is_degraded=False,
                expires_at=expires_at,
            )
            db.add(new_cache)
            await db.commit()

            return IndustryAnalysisResponse(
                industry_code=industry_code,
                industry_name=industry_name,
                content=content,
                is_degraded=False,
                generated_at=datetime.now().isoformat(),
                expires_at=expires_at.isoformat(),
            )

        # 3. 降级：返回静态内容
        content = await cls._get_static_fallback(industry_code)
        expires_at = datetime.now() + timedelta(hours=CACHE_TTL_HOURS)

        # 降级内容也缓存（避免重复触发降级）
        try:
            new_cache = IndustryAnalysisCache(
                cache_key=f"degraded_{cache_key}",
                industry_code=industry_code,
                position_code=position_code,
                content=json.dumps(content.dict(), ensure_ascii=False),
                is_degraded=True,
                expires_at=expires_at,
            )
            db.add(new_cache)
            await db.commit()
        except Exception as e:
            logger.warning(f"[IndustryAI] 降级缓存写入失败: {type(e).__name__}")

        return IndustryAnalysisResponse(
            industry_code=industry_code,
            industry_name=industry_name,
            content=content,
            is_degraded=True,
            generated_at=datetime.now().isoformat(),
            expires_at=expires_at.isoformat(),
        )
