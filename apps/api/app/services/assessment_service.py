"""职业测评服务

设计依据：
- 测评流程：开始测评 → 答题 → 保存进度 → 提交 → 计算结果 → 生成AI报告
- 状态管理：in_progress / completed
- 报告状态：none / generating / completed / failed
- 降级策略：AI 不可用时使用模板化报告
- 归属校验：Service 层校验 user_id 匹配，失败返回 404
"""

import asyncio
from datetime import datetime

from sqlalchemy import desc, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.exceptions import not_found_session, param_invalid
from app.core.logging import logger
from app.models.career import CareerAssessment
from app.schemas.career import (
    AssessmentDetailResponse,
    AssessmentListItem,
    AssessmentQuestion,
    SaveProgressResponse,
    StartAssessmentResponse,
    SubmitAssessmentResponse,
)
from app.services.ai_service import DeepSeekService
from app.services.assessment_questions import HOLLAND_QUESTIONS, MBTI_QUESTIONS, get_questions
from app.services.assessment_templates import get_report_template
from app.services.career_scoring import (
    calculate_holland_consistency,
    calculate_holland_scores,
    calculate_mbti_consistency,
    calculate_mbti_scores,
    get_holland_type_code,
    get_mbti_type_code,
)

# 报告生成预计时间（秒）
_ESTIMATED_REPORT_TIME = 8

# 支持的测评类型
VALID_ASSESSMENT_TYPES = {"holland", "mbti"}


class AssessmentService:
    """职业测评服务"""

    # ========== 获取测评列表 ==========

    @staticmethod
    async def list_user_assessments(
        db: AsyncSession,
        user_id: int,
        limit: int = 20,
    ) -> list[AssessmentListItem]:
        """获取用户的测评列表

        Args:
            db: 数据库会话
            user_id: 用户 ID
            limit: 返回数量限制

        Returns:
            测评列表
        """
        result = await db.execute(
            select(CareerAssessment)
            .where(CareerAssessment.user_id == user_id)
            .order_by(desc(CareerAssessment.created_at))
            .limit(limit)
        )
        assessments = result.scalars().all()

        return [
            AssessmentListItem(
                id=a.id,
                assessment_type=a.assessment_type,
                status=a.status,
                type_code=a.type_code,
                report_status=a.report_status,
                is_degraded=a.is_degraded,
                created_at=a.created_at or datetime.now(),
                completed_at=a.completed_at,
            )
            for a in assessments
        ]

    # ========== 开始测评 ==========

    @staticmethod
    async def start_assessment(
        db: AsyncSession,
        user_id: int,
        assessment_type: str,
    ) -> StartAssessmentResponse:
        """开始新的测评

        Args:
            db: 数据库会话
            user_id: 用户 ID
            assessment_type: 测评类型（holland/mbti）

        Returns:
            开始测评响应

        Raises:
            AppException(PARAM_002): 测评类型无效
        """
        if assessment_type not in VALID_ASSESSMENT_TYPES:
            raise param_invalid("assessment_type", f"不支持的测评类型: {assessment_type}")

        # 检查是否已有同类型的进行中测评（取最新的一个）
        existing_result = await db.execute(
            select(CareerAssessment)
            .where(
                CareerAssessment.user_id == user_id,
                CareerAssessment.assessment_type == assessment_type,
                CareerAssessment.status == "in_progress",
            )
            .order_by(desc(CareerAssessment.created_at))
        )
        existing_assessment = existing_result.scalars().first()
        if existing_assessment:
            # 返回已有的进行中测评，避免重复创建
            questions_data = get_questions(assessment_type)
            questions = [AssessmentQuestion(**q) for q in questions_data]
            logger.info(
                f"测评已存在，继续使用: user_id={user_id}, type={assessment_type}, id={existing_assessment.id}"
            )
            return StartAssessmentResponse(
                assessment_id=existing_assessment.id,
                assessment_type=assessment_type,
                total_questions=len(questions),
                questions=questions,
                current_question=existing_assessment.current_question or 0,
                answers=existing_assessment.answers or {},
            )

        # 创建测评记录
        assessment = CareerAssessment(
            user_id=user_id,
            assessment_type=assessment_type,
            status="in_progress",
            current_question=0,
            answers={},
            report_status="none",
        )
        db.add(assessment)
        await db.flush()
        await db.refresh(assessment)

        # 获取题目列表
        questions_data = get_questions(assessment_type)
        questions = [AssessmentQuestion(**q) for q in questions_data]

        logger.info(f"测评已开始: user_id={user_id}, type={assessment_type}, id={assessment.id}")

        return StartAssessmentResponse(
            assessment_id=assessment.id,
            assessment_type=assessment_type,
            total_questions=len(questions),
            questions=questions,
        )

    # ========== 获取测评详情 ==========

    @staticmethod
    async def get_assessment(
        db: AsyncSession,
        user_id: int,
        assessment_id: int,
    ) -> AssessmentDetailResponse:
        """获取测评详情

        Args:
            db: 数据库会话
            user_id: 用户 ID
            assessment_id: 测评 ID

        Returns:
            测评详情

        Raises:
            AppException(NOT_FOUND_004): 测评不存在或不属于当前用户
        """
        assessment = await AssessmentService._get_assessment_with_ownership(
            db, user_id, assessment_id
        )

        return AssessmentDetailResponse(
            id=assessment.id,
            assessment_type=assessment.assessment_type,
            status=assessment.status,
            current_question=assessment.current_question,
            answers=assessment.answers or {},
            scores=assessment.scores or {},
            type_code=assessment.type_code,
            report_content=assessment.report_content,
            is_degraded=assessment.is_degraded,
            report_status=assessment.report_status,
            created_at=assessment.created_at or datetime.now(),
            completed_at=assessment.completed_at,
        )

    # ========== 保存答题进度 ==========

    @staticmethod
    async def save_progress(
        db: AsyncSession,
        user_id: int,
        assessment_id: int,
        current_question: int,
        answers: dict,
    ) -> SaveProgressResponse:
        """保存答题进度

        Args:
            db: 数据库会话
            user_id: 用户 ID
            assessment_id: 测评 ID
            current_question: 当前题目索引
            answers: 答题记录

        Returns:
            保存进度响应

        Raises:
            AppException(NOT_FOUND_004): 测评不存在或不属于当前用户
        """
        assessment = await AssessmentService._get_assessment_with_ownership(
            db, user_id, assessment_id
        )

        if assessment.status != "in_progress":
            raise param_invalid("assessment_id", "测评已完成，无法保存进度")

        old_answers = assessment.answers or {}
        new_answers = answers or {}
        old_answer_count = len(old_answers)
        new_answer_count = len(new_answers)

        merged_answers = {**old_answers, **new_answers}
        merged_answer_count = len(merged_answers)

        old_current_question = assessment.current_question or 0
        new_current_question = max(current_question, old_current_question)

        assessment.current_question = new_current_question
        assessment.answers = merged_answers

        await db.flush()

        logger.info(
            f"测评进度已保存: id={assessment_id}, "
            f"current_question: {old_current_question} -> {new_current_question}, "
            f"answers: {old_answer_count} + {new_answer_count} = {merged_answer_count}"
        )

        return SaveProgressResponse(
            assessment_id=assessment.id,
            current_question=assessment.current_question,
            saved=True,
            version=1,
        )

    # ========== 提交测评 ==========

    @staticmethod
    async def submit_assessment(
        db: AsyncSession,
        user_id: int,
        assessment_id: int,
    ) -> SubmitAssessmentResponse:
        """提交测评，计算结果并异步生成AI报告

        Args:
            db: 数据库会话
            user_id: 用户 ID
            assessment_id: 测评 ID

        Returns:
            提交测评响应

        Raises:
            AppException(NOT_FOUND_004): 测评不存在或不属于当前用户
        """
        assessment = await AssessmentService._get_assessment_with_ownership(
            db, user_id, assessment_id
        )

        if assessment.status == "completed":
            answers = assessment.answers or {}
            if assessment.assessment_type == "holland":
                consistency = calculate_holland_consistency(answers, HOLLAND_QUESTIONS)
            else:
                consistency = calculate_mbti_consistency(answers, MBTI_QUESTIONS)
            return SubmitAssessmentResponse(
                assessment_id=assessment.id,
                status=assessment.status,
                type_code=assessment.type_code or "",
                scores=assessment.scores or {},
                report_status=assessment.report_status,
                report_content=assessment.report_content,
                is_degraded=assessment.is_degraded,
                consistency_score=consistency["consistency_score"],
                is_reliable=consistency["is_reliable"],
                warnings=consistency["warning_flags"],
            )

        # 计算得分
        answers = assessment.answers or {}
        if assessment.assessment_type == "holland":
            scores = calculate_holland_scores(answers)
            type_code = get_holland_type_code(scores)
            consistency = calculate_holland_consistency(answers, HOLLAND_QUESTIONS)
        else:
            scores = calculate_mbti_scores(answers)
            type_code = get_mbti_type_code(scores)
            consistency = calculate_mbti_consistency(answers, MBTI_QUESTIONS)

        # 更新测评状态
        assessment.status = "completed"
        assessment.scores = scores
        assessment.type_code = type_code
        assessment.completed_at = datetime.utcnow()
        assessment.report_status = "generating"

        await db.flush()
        await db.refresh(assessment)

        # 异步生成报告（放后台执行）
        asyncio.create_task(
            AssessmentService._generate_report_background(assessment.id, user_id)
        )

        logger.info(
            f"测评已提交: id={assessment_id}, type={assessment.assessment_type}, "
            f"type_code={type_code}"
        )

        # 立即返回结果，报告后台生成
        return SubmitAssessmentResponse(
            assessment_id=assessment.id,
            status=assessment.status,
            type_code=type_code,
            scores=scores,
            report_status="generating",
            report_content=None,
            is_degraded=False,
            consistency_score=consistency["consistency_score"],
            is_reliable=consistency["is_reliable"],
            warnings=consistency["warning_flags"],
        )

    # ========== 重新生成报告 ==========

    @staticmethod
    async def regenerate_report(
        db: AsyncSession,
        user_id: int,
        assessment_id: int,
    ) -> dict:
        """重新生成AI报告

        Args:
            db: 数据库会话
            user_id: 用户 ID
            assessment_id: 测评 ID

        Returns:
            包含状态信息的字典

        Raises:
            AppException(NOT_FOUND_004): 测评不存在或不属于当前用户
        """
        assessment = await AssessmentService._get_assessment_with_ownership(
            db, user_id, assessment_id
        )

        if assessment.status != "completed":
            raise param_invalid("assessment_id", "测评未完成，无法生成报告")

        if assessment.report_status == "generating":
            raise param_invalid("assessment_id", "报告正在生成中，请勿重复请求")

        # 更新为生成中状态
        assessment.report_status = "generating"
        await db.flush()

        # 异步重新生成
        asyncio.create_task(
            AssessmentService._generate_report_background(assessment.id, user_id)
        )

        logger.info(f"报告重新生成已触发: assessment_id={assessment_id}")

        return {
            "assessment_id": assessment.id,
            "report_status": "generating",
            "estimated_time": _ESTIMATED_REPORT_TIME,
            "message": "报告正在生成中，请稍后重试",
        }

    # ========== 后台生成报告 ==========

    @staticmethod
    async def _generate_report_background(assessment_id: int, user_id: int) -> None:
        """后台生成报告任务

        独立数据库会话，不阻塞请求线程。
        """
        from app.core.database import async_session

        async with async_session() as db:
            try:
                # 重新获取测评记录
                assessment = await AssessmentService._get_assessment_by_id(db, assessment_id)
                if assessment is None or assessment.user_id != user_id:
                    logger.error(f"后台生成报告失败: 测评不存在 assessment_id={assessment_id}")
                    return

                scores = assessment.scores or {}
                type_code = assessment.type_code or ""

                # 尝试 AI 生成报告
                ai_report = await DeepSeekService.generate_assessment_report(
                    assessment_type=assessment.assessment_type,
                    type_code=type_code,
                    scores=scores,
                )

                if ai_report:
                    # AI 生成成功
                    assessment.report_content = ai_report
                    assessment.is_degraded = False
                    assessment.report_status = "completed"
                else:
                    # AI 不可用，使用降级模板
                    fallback_report = get_report_template(
                        assessment.assessment_type, type_code, scores
                    )
                    assessment.report_content = fallback_report
                    assessment.is_degraded = True
                    assessment.report_status = "completed"

                await db.commit()

                logger.info(
                    f"测评报告生成完成: assessment_id={assessment_id}, "
                    f"is_degraded={assessment.is_degraded}"
                )

            except Exception as e:
                logger.error(f"后台生成测评报告异常: {type(e).__name__}: {e}")
                try:
                    # 更新为失败状态
                    assessment = await AssessmentService._get_assessment_by_id(
                        db, assessment_id
                    )
                    if assessment:
                        assessment.report_status = "failed"
                        await db.commit()
                except Exception as inner_e:
                    logger.error(f"更新报告失败状态异常: {inner_e}")

    # ========== 内部辅助方法 ==========

    @staticmethod
    async def _get_assessment_with_ownership(
        db: AsyncSession,
        user_id: int,
        assessment_id: int,
    ) -> CareerAssessment:
        """获取测评并校验归属

        Raises:
            AppException(NOT_FOUND_004): 测评不存在或不属于当前用户
        """
        result = await db.execute(
            select(CareerAssessment).where(
                CareerAssessment.id == assessment_id,
                CareerAssessment.user_id == user_id,
            )
        )
        assessment = result.scalar_one_or_none()
        if assessment is None:
            raise not_found_session()
        return assessment

    @staticmethod
    async def _get_assessment_by_id(
        db: AsyncSession,
        assessment_id: int,
    ) -> CareerAssessment | None:
        """根据 ID 获取测评记录"""
        result = await db.execute(
            select(CareerAssessment).where(CareerAssessment.id == assessment_id)
        )
        return result.scalar_one_or_none()
