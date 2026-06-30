"""评估报告服务（Task 19）

设计依据（spec.md §4 数据流设计）：
- 报告生成：面试结束后异步触发，AI 生成完整报告
- 状态管理：generating / completed / failed
- 降级策略：AI 不可用时使用模板化报告
- 归属校验：Service 层校验 user_id 匹配，失败返回 404

报告内容（5 维评分 + 逐题点评 + 改进建议）：
1. 5 维度得分（专业/逻辑/沟通/抗压/匹配）
2. 优势分析（2-3 条）
3. 不足分析（2-3 条）
4. 总体评价（100-200 字）
5. 逐题点评（亮点 + 改进建议）
6. 改进建议（3-5 条，含练习方法）
"""

import asyncio
from datetime import datetime

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.exceptions import not_found_session, server_error
from app.core.logging import logger
from app.models.interview import InterviewReport, InterviewSession
from app.models.position import Position
from app.schemas.interview import (
    DimensionScores,
    ImprovementTip,
    InterviewReportResponse,
    QuestionReview,
    ReportGeneratingResponse,
)
from app.services.ai_service import DeepSeekService
from app.services.scoring_service import ScoringService

# 报告生成预计时间（秒）
_ESTIMATED_GENERATION_TIME = 10

# 降级报告的通用改进建议模板
_FALLBACK_IMPROVEMENT_TIPS = [
    {
        "title": "夯实专业基础",
        "content": "系统梳理岗位核心技术栈的基础知识，补齐薄弱环节，建立完整的知识体系。",
        "practice_method": "每日 1 小时专项练习 + 每周知识总结复盘",
        "expected_effect": "专业能力提升 15-20 分",
    },
    {
        "title": "强化逻辑表达",
        "content": "学习 STAR 法则和结构化表达，答题前先理清思路框架，再逐步展开论述。",
        "practice_method": "每题先列 3 个要点，再围绕要点展开回答",
        "expected_effect": "逻辑清晰度显著提升",
    },
    {
        "title": "增加模拟练习",
        "content": "多进行模拟面试训练，熟悉面试节奏，减少紧张感，提升临场发挥能力。",
        "practice_method": "每周 2-3 次完整模拟面试，录音复盘",
        "expected_effect": "面试表现更加稳定自信",
    },
    {
        "title": "优化沟通表达",
        "content": "注意语速和停顿，使用连接词让表达更连贯，避免口头禅和重复表述。",
        "practice_method": "对着镜子练习 + 录音回听改进",
        "expected_effect": "表达流畅度明显提升",
    },
    {
        "title": "提升抗压能力",
        "content": "正视压力面试，保持冷静，思考后再作答，不熟悉的问题坦诚说明并给出思路。",
        "practice_method": "刻意练习压力题，训练快速反应能力",
        "expected_effect": "压力下表现更加从容",
    },
]


class ReportService:
    """评估报告服务"""

    # ========== 报告获取 ==========

    @staticmethod
    async def get_report(
        db: AsyncSession,
        user_id: int,
        session_id: int,
    ) -> InterviewReportResponse | ReportGeneratingResponse:
        """获取面试评估报告

        状态：
        - generating → 返回 202 + 预计时间
        - completed → 返回完整报告数据
        - failed → 返回 500 错误

        Raises:
            AppException(NOT_FOUND_004): 会话不存在或不属于当前用户
            AppException(SERVER_001): 报告生成失败
        """
        from app.services.interview_service import InterviewService

        # 1. 归属校验：先验证会话存在且属于当前用户
        session, position = await InterviewService._get_session_with_ownership(
            db, user_id, session_id
        )

        # 2. 查找报告
        report = await ReportService._get_report_by_session_id(db, session_id)

        if report is None:
            # 报告不存在，触发异步生成（面试已结束才生成）
            if session.status == "已结束":
                await ReportService._trigger_generation(db, user_id, session_id)
                return ReportGeneratingResponse(
                    status="generating",
                    estimated_time=_ESTIMATED_GENERATION_TIME,
                    message="报告正在生成中，请稍后重试",
                )
            else:
                raise not_found_session()

        if report.status == "generating":
            return ReportGeneratingResponse(
                status="generating",
                estimated_time=_ESTIMATED_GENERATION_TIME,
                message="报告正在生成中，请稍后重试",
            )

        if report.status == "failed":
            raise server_error()

        # completed 状态
        return ReportService._build_report_response(report, position.title)

    # ========== 重新生成 ==========

    @staticmethod
    async def regenerate_report(
        db: AsyncSession,
        user_id: int,
        session_id: int,
    ) -> ReportGeneratingResponse:
        """重新生成评估报告

        Raises:
            AppException(NOT_FOUND_004): 会话不存在或不属于当前用户
        """
        from app.services.interview_service import InterviewService

        # 归属校验
        session, _ = await InterviewService._get_session_with_ownership(
            db, user_id, session_id
        )

        if session.status != "已结束":
            raise not_found_session()

        # 检查是否正在生成中
        report = await ReportService._get_report_by_session_id(db, session_id)
        if report and report.status == "generating":
            from app.core.exceptions import AppException, ErrorCode
            raise AppException(
                ErrorCode.PARAM_002,
                message="报告正在生成中，请勿重复请求",
            )

        # 触发生成
        await ReportService._trigger_generation(db, user_id, session_id, force=True)

        return ReportGeneratingResponse(
            status="generating",
            estimated_time=_ESTIMATED_GENERATION_TIME,
            message="已接受重新生成请求，报告正在生成中",
        )

    # ========== 触发生成（内部方法）==========

    @staticmethod
    async def _trigger_generation(
        db: AsyncSession,
        user_id: int,
        session_id: int,
        force: bool = False,
    ) -> None:
        """触发报告生成（异步任务，放后台执行）

        Args:
            force: 是否强制重新生成（忽略已存在的报告）
        """
        # 检查是否已有报告
        existing_report = await ReportService._get_report_by_session_id(db, session_id)

        if existing_report and not force:
            if existing_report.status == "completed":
                return  # 已有完成的报告，无需重新生成
            if existing_report.status == "generating":
                return  # 正在生成中，无需重复触发

        # 创建或更新报告记录为 generating 状态
        if existing_report:
            existing_report.status = "generating"
            existing_report.error_message = None
            report = existing_report
        else:
            report = InterviewReport(
                session_id=session_id,
                user_id=user_id,
                status="generating",
            )
            db.add(report)

        await db.flush()
        await db.refresh(report)

        # 异步后台生成（fire and forget）
        # 注意：这里不等待完成，让请求快速返回
        asyncio.create_task(
            ReportService._generate_report_background(session_id, user_id)
        )

        logger.info(f"报告生成已触发: session_id={session_id}, report_id={report.id}")

    @staticmethod
    async def _generate_report_background(session_id: int, user_id: int) -> None:
        """后台生成报告任务

        独立数据库会话，不影响请求线程。
        """
        from app.core.database import async_session
        from app.services.interview_service import InterviewService

        async with async_session() as db:
            try:
                # 重新获取会话和岗位信息
                result = await db.execute(
                    select(InterviewSession, Position)
                    .join(Position, InterviewSession.position_id == Position.id)
                    .where(InterviewSession.id == session_id)
                    .where(InterviewSession.user_id == user_id)
                )
                row = result.first()
                if row is None:
                    logger.error(f"后台生成报告失败: 会话不存在 session_id={session_id}")
                    return

                session, position = row

                # 构建对话摘要
                dialogue_logs_raw = session.dialogue_logs or []
                dialogue_summary = InterviewService._build_dialogue_summary(
                    dialogue_logs_raw[1:]
                )

                # 计算基础维度得分（用于降级）
                meta = InterviewService._get_session_meta(session)
                resilience_scores = meta.get("pressure_resilience_scores", [])
                base_dimension = ScoringService.calculate_dimension_scores(
                    final_score=session.final_score or 0,
                    ai_available=False,
                    resilience_scores=resilience_scores,
                )

                # 尝试 AI 生成完整报告
                ai_report = await DeepSeekService.generate_full_report(
                    position_title=position.title,
                    dialogue_summary=dialogue_summary,
                )

                # 构建逐题点评（降级时使用模板）
                question_reviews = ReportService._build_question_reviews(
                    dialogue_logs_raw[1:],
                    ai_report.get("question_reviews") if ai_report else None,
                )

                # 构建改进建议
                improvement_tips = ReportService._build_improvement_tips(
                    base_dimension,
                    ai_report.get("improvement_tips") if ai_report else None,
                )

                # 确定维度得分
                if ai_report and "dimension_scores" in ai_report:
                    ai_dimension = ai_report["dimension_scores"]
                    # 确保字段名正确映射
                    dimension_scores = {
                        "professional": int(ai_dimension.get("professional", base_dimension["professional"])),
                        "logical": int(ai_dimension.get("logical", base_dimension["logical"])),
                        "communication": int(ai_dimension.get("communication", base_dimension["communication"])),
                        "resilience": int(ai_dimension.get("resilience", base_dimension["resilience"])),
                        "fit": int(ai_dimension.get("fit", base_dimension["fit"])),
                    }
                else:
                    dimension_scores = base_dimension

                # 获取报告记录并更新
                report = await ReportService._get_report_by_session_id(db, session_id)
                if report is None:
                    logger.error(f"后台生成报告失败: 报告记录不存在 session_id={session_id}")
                    return

                report.total_score = session.final_score
                report.dimension_scores = dimension_scores
                report.strengths = (
                    ai_report.get("strengths")
                    if ai_report
                    else ReportService._build_fallback_strengths(dimension_scores)
                )
                report.weaknesses = (
                    ai_report.get("weaknesses")
                    if ai_report
                    else ReportService._build_fallback_weaknesses(dimension_scores)
                )
                report.summary = (
                    ai_report.get("summary")
                    if ai_report
                    else ReportService._build_fallback_summary(
                        position.title, session.final_score or 0, dimension_scores
                    )
                )
                report.question_reviews = question_reviews
                report.improvement_tips = improvement_tips
                report.is_degraded = ai_report is None
                report.status = "completed"

                await db.commit()

                logger.info(
                    f"报告生成完成: session_id={session_id}, "
                    f"is_degraded={report.is_degraded}"
                )

            except Exception as e:
                logger.error(f"后台生成报告异常: {type(e).__name__}: {e}")
                try:
                    # 更新为失败状态
                    report = await ReportService._get_report_by_session_id(db, session_id)
                    if report:
                        report.status = "failed"
                        report.error_message = str(e)[:500]
                        await db.commit()
                except Exception as inner_e:
                    logger.error(f"更新报告失败状态异常: {inner_e}")

    # ========== 内部辅助方法 ==========

    @staticmethod
    async def _get_report_by_session_id(
        db: AsyncSession, session_id: int
    ) -> InterviewReport | None:
        """根据会话 ID 获取报告"""
        result = await db.execute(
            select(InterviewReport).where(InterviewReport.session_id == session_id)
        )
        return result.scalar_one_or_none()

    @staticmethod
    def _build_report_response(
        report: InterviewReport, position_title: str
    ) -> InterviewReportResponse:
        """构建报告响应"""
        dim_scores = report.dimension_scores or {}
        dimension_scores = DimensionScores(
            professional=int(dim_scores.get("professional", 0)),
            logical=int(dim_scores.get("logical", 0)),
            communication=int(dim_scores.get("communication", 0)),
            resilience=int(dim_scores.get("resilience", 0)),
            fit=int(dim_scores.get("fit", 0)),
        )

        question_reviews = [
            QuestionReview(**item) for item in (report.question_reviews or [])
        ]

        improvement_tips = [
            ImprovementTip(**item) for item in (report.improvement_tips or [])
        ]

        return InterviewReportResponse(
            report_id=report.id,
            session_id=report.session_id,
            total_score=float(report.total_score or 0),
            dimension_scores=dimension_scores,
            strengths=report.strengths or [],
            weaknesses=report.weaknesses or [],
            summary=report.summary or "",
            question_reviews=question_reviews,
            improvement_tips=improvement_tips,
            is_degraded=report.is_degraded,
            created_at=report.created_at or datetime.now(),
        )

    @staticmethod
    def _build_question_reviews(
        dialogue_logs: list,
        ai_reviews: list | None = None,
    ) -> list[dict]:
        """构建逐题点评

        Args:
            dialogue_logs: 对话日志列表
            ai_reviews: AI 生成的点评（可选）
        """
        result = []
        ai_review_map = {}

        if ai_reviews:
            for item in ai_reviews:
                qid = item.get("question_id")
                if qid is not None:
                    ai_review_map[int(qid)] = item

        for i, log_item in enumerate(dialogue_logs):
            if not isinstance(log_item, dict):
                continue
            qid = log_item.get("question_id", 0)
            q_text = log_item.get("question_text", "")
            answer = log_item.get("answer", "")
            score = log_item.get("score", 0)
            is_follow_up = log_item.get("is_follow_up", False)
            q_type = "追问" if is_follow_up else log_item.get("question_type", "综合题")

            # 优先使用 AI 生成的点评
            ai_item = ai_review_map.get(qid)
            if ai_item:
                highlights = ai_item.get("highlights", [])
                improvements = ai_item.get("improvements", [])
            else:
                # 降级：基于得分生成简单点评
                if score >= 80:
                    highlights = [f"第{i+1}题回答较好，得分{score}分"]
                    improvements = ["可进一步深入展开，增加更多细节"]
                elif score >= 60:
                    highlights = ["回答基本符合要求"]
                    improvements = [f"本题得分{score}分，建议补充更多知识点和实际案例"]
                else:
                    highlights = []
                    improvements = [f"本题得分{score}分，需加强相关知识学习，完善答题思路"]

            result.append(
                {
                    "question_id": qid,
                    "question_text": q_text,
                    "question_type": q_type,
                    "user_answer": answer,
                    "score": score,
                    "highlights": highlights,
                    "improvements": improvements,
                }
            )

        return result

    @staticmethod
    def _build_improvement_tips(
        dimension_scores: dict,
        ai_tips: list | None = None,
    ) -> list[dict]:
        """构建改进建议

        优先使用 AI 生成的建议，降级时基于薄弱维度选择模板建议。
        """
        if ai_tips and len(ai_tips) >= 3:
            result = []
            for item in ai_tips[:5]:
                result.append(
                    {
                        "title": item.get("title", "改进建议"),
                        "content": item.get("content", ""),
                        "practice_method": item.get("practice_method", ""),
                        "expected_effect": item.get("expected_effect", ""),
                        "related_article_id": item.get("related_article_id"),
                    }
                )
            return result

        # 降级：找出得分最低的 3 个维度，推荐对应建议
        sorted_dims = sorted(dimension_scores.items(), key=lambda x: x[1])
        weak_dims = [d[0] for d in sorted_dims[:3]]

        tip_mapping = {
            "professional": 0,
            "logical": 1,
            "communication": 3,
            "resilience": 4,
            "fit": 2,
        }

        selected_indices = set()
        for dim in weak_dims:
            if dim in tip_mapping:
                selected_indices.add(tip_mapping[dim])

        # 确保至少 3 条建议
        i = 0
        while len(selected_indices) < 3 and i < len(_FALLBACK_IMPROVEMENT_TIPS):
            selected_indices.add(i)
            i += 1

        return [_FALLBACK_IMPROVEMENT_TIPS[idx] for idx in sorted(selected_indices)[:5]]

    @staticmethod
    def _build_fallback_strengths(dimension_scores: dict) -> list[str]:
        """生成降级版优势分析"""
        sorted_dims = sorted(dimension_scores.items(), key=lambda x: x[1], reverse=True)
        dim_names = {
            "professional": "专业能力",
            "logical": "逻辑思维",
            "communication": "沟通表达",
            "resilience": "抗压能力",
            "fit": "岗位匹配度",
        }
        strengths = []
        for dim_key, score in sorted_dims[:2]:
            if score >= 70:
                dim_name = dim_names.get(dim_key, dim_key)
                strengths.append(f"{dim_name}表现较好，得分{score}分，具备一定基础")
        if not strengths:
            strengths.append("整体表现中规中矩，有较大提升空间")
        return strengths

    @staticmethod
    def _build_fallback_weaknesses(dimension_scores: dict) -> list[str]:
        """生成降级版不足分析"""
        sorted_dims = sorted(dimension_scores.items(), key=lambda x: x[1])
        dim_names = {
            "professional": "专业能力",
            "logical": "逻辑思维",
            "communication": "沟通表达",
            "resilience": "抗压能力",
            "fit": "岗位匹配度",
        }
        weaknesses = []
        for dim_key, score in sorted_dims[:2]:
            if score < 75:
                dim_name = dim_names.get(dim_key, dim_key)
                weaknesses.append(f"{dim_name}相对薄弱，得分{score}分，需重点加强")
        if not weaknesses:
            weaknesses.append("各维度较为均衡，但仍有提升空间")
        return weaknesses

    @staticmethod
    def _build_fallback_summary(
        position_title: str,
        final_score: int,
        dimension_scores: dict,
    ) -> str:
        """生成降级版总体评价"""
        if final_score >= 85:
            level = "优秀"
            comment = "整体表现出色，具备较强的综合能力"
        elif final_score >= 70:
            level = "良好"
            comment = "整体表现良好，有一定的竞争力"
        elif final_score >= 60:
            level = "合格"
            comment = "基本达到岗位要求，但仍有提升空间"
        else:
            level = "需加强"
            comment = "距离岗位要求还有一定差距，需要系统学习和练习"

        avg_dim = sum(dimension_scores.values()) / len(dimension_scores)

        return (
            f"本次{position_title}岗位模拟面试综合得分为{final_score}分（{level}）。"
            f"{comment}。"
            f"各维度平均得分约{int(avg_dim)}分，建议针对薄弱环节制定学习计划，"
            f"通过持续练习不断提升面试能力。"
            f"建议多进行模拟面试训练，熟悉面试节奏，积累实战经验。"
        )
