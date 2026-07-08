"""面试引擎（核心编排服务）

设计依据（backend-design.md §4.6 / §7.4 / §9）：
- 会话管理：创建/查询/结束
- 抽题策略：第一题从题库抽（按难度），后续 AI 生成追问优先 → 题库抽下一题
- 追问逻辑：每道原题最多追问 2 轮（§4.6.1）
- 评分计算：关键词匹配分 × 0.4 + 完整度分 × 0.3 + AI 质量分 × 0.3（§4.6.2）
- 终止条件：用户主动结束 / 题目用完（默认 8 题）/ 时长上限（30 分钟）
- 归属校验：Service 层校验 user_id 匹配，失败返回 404（§7.4，不暴露存在性）
- 降级策略：DeepSeek 超时 → 内存题库兜底，source 字段标记

分层规范：
- Service 层做归属校验（user_id 匹配）
- Service 层不直接返回 HTTP 响应，通过 raise AppException 传递错误
- 日志脱敏：不打印简历文本、对话内容（P-07）
"""

import datetime as dt
import random

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.exceptions import (
    business_answer_empty,
    business_invalid_question_id,
    business_session_ended,
    not_found_session,
)
from app.core.logging import logger
from app.models.interview import InterviewSession
from app.models.position import Position
from app.models.question import InterviewQuestion as Question
from app.schemas.interview import (
    CreateSessionRequest,
    DialogueLog,
    EndSessionResponse,
    NextQuestionResponse,
    QuestionWithAudio,
    SessionDetail,
    SessionListItem,
    SessionResponse,
)
from app.services.ai_service import DeepSeekService
from app.services.content_service import ContentService, QuestionBankCache
from app.services.prompts import build_resume_context
from app.services.report_service import ReportService
from app.services.scoring_service import ScoringService
from app.services.tts_service import TTSService
from app.services.vector_service import VectorService

# 面试配置
_MAX_QUESTIONS = 8  # 默认题目数上限
_MAX_FOLLOW_UPS = 2  # 每道原题最多追问轮数
_MAX_DURATION_MINUTES = 30  # 面试时长上限（分钟）
_MAX_ACTIVE_SESSIONS = 2  # 进行中会话上限（FIFO 淘汰）
_QUESTION_TYPES = ["技术题", "行为题", "场景题", "压力题"]
# 压力等级：L1 温和 / L2 普通 / L3 高压
_PRESSURE_LEVELS = ["L1", "L2", "L3"]
_DEFAULT_PRESSURE = "L2"
# 动态调压阈值（连续高分/低分触发调压）
_PRESSURE_ADJUST_HIGH_THRESHOLD = 85  # 连续 ≥ 2 题得分超此值 → 升压
_PRESSURE_ADJUST_LOW_THRESHOLD = 55  # 连续 ≥ 2 题得分低于此值 → 降压
_PRESSURE_ADJUST_CONSECUTIVE = 2  # 连续几题触发调压
# 反问质量权重（占总分的比例上限）
_CANDIDATE_QUESTION_WEIGHT = 0.05


class InterviewService:
    """面试引擎服务"""

    # ========== 会话管理 ==========

    @staticmethod
    async def create_session(
        db: AsyncSession,
        user_id: int,
        request: CreateSessionRequest,
    ) -> SessionResponse:
        """创建面试会话

        流程：
        1. 验证岗位存在
        2. 检查进行中会话数量，超过上限则 FIFO 淘汰最早的
        3. 创建会话记录
        4. 抽第一道题（从题库按难度抽，AI 生成作为可选增强）
        5. 返回会话信息 + 第一道题

        Raises:
            AppException(NOT_FOUND_003): 岗位不存在
        """
        # 1. 验证岗位存在（后续用于生成欢迎语）
        position = await ContentService.get_position_by_id(db, request.position_id)

        # 2. FIFO 淘汰：进行中会话超过上限时，自动结束最早的
        await InterviewService._enforce_active_session_limit(db, user_id)

        # 3. 创建会话
        session = InterviewSession(
            user_id=user_id,
            position_id=request.position_id,
            status="进行中",
            dialogue_logs=[],
        )
        db.add(session)
        await db.flush()
        await db.refresh(session)

        # 3. 抽第一道题（从题库按难度抽）
        first_question, source = await InterviewService._pick_first_question(
            db, request.position_id, request.difficulty
        )

        # 4. 验证压力等级合法性
        pressure_level = request.pressure_level
        if pressure_level not in _PRESSURE_LEVELS:
            pressure_level = _DEFAULT_PRESSURE

        # 5. 更新会话元数据（记录当前题目和已用题 ID + 压力等级）
        session_meta = {
            "current_question_id": first_question.id,
            "current_is_follow_up": False,
            "current_follow_up_count": 0,
            "used_question_ids": [first_question.id],
            "total_questions_asked": 1,
            "difficulty": request.difficulty,
            "pressure_level": pressure_level,
            "initial_pressure_level": pressure_level,
            "pressure_resilience_scores": [],  # 抗压能力得分列表
            "consecutive_high_scores": 0,  # 连续高分计数
            "consecutive_low_scores": 0,  # 连续低分计数
            "candidate_question_score": 0,  # 反问质量分
            "candidate_question_count": 0,  # 反问次数
        }
        session.dialogue_logs = [session_meta]  # 第一项存储会话元数据

        logger.info(
            f"面试会话创建: session_id={session.id}, user_id={user_id}, "
            f"position_id={request.position_id}, first_question_id={first_question.id}"
        )

        # 5. 生成开场欢迎语 TTS（降级时返回空字符串，不影响主流程）
        # 欢迎语简短，TTS 合成快，不会显著增加首题响应时间
        greeting_text = (
            f"你好，欢迎参加{position.title}岗位的模拟面试。"
            f"我是你的 AI 面试官，面试即将开始，请认真回答每一道题目。"
        )
        greeting_audio_url = await TTSService.generate_audio(greeting_text)

        # 6. 调用 TTS 生成第一题音频（降级时返回空字符串，不影响主流程）
        audio_url = await TTSService.generate_audio(first_question.question_text)

        # 7. 构建响应
        question_with_audio = QuestionWithAudio(
            question_id=first_question.id,
            question_text=first_question.question_text,
            audio_url=audio_url,
            avatar_state="说话",
            source=source,
        )
        return SessionResponse(
            session_id=session.id,
            status="进行中",
            greeting_audio_url=greeting_audio_url,
            greeting_text=greeting_text,
            current_question=question_with_audio,
        )

    @staticmethod
    async def get_sessions(
        db: AsyncSession,
        user_id: int,
        status: str | None = None,
        limit: int = 20,
    ) -> list[SessionListItem]:
        """获取面试记录列表

        普通用户只能看自己的会话（归属校验在查询条件中）。
        """
        stmt = (
            select(InterviewSession, Position.title)
            .join(Position, InterviewSession.position_id == Position.id)
            .where(InterviewSession.user_id == user_id)
        )
        if status:
            stmt = stmt.where(InterviewSession.status == status)
        stmt = stmt.order_by(InterviewSession.start_time.desc()).limit(limit)

        result = await db.execute(stmt)
        rows = result.all()

        return [
            SessionListItem(
                id=session.id,
                position_title=position_title,
                status=session.status,
                final_score=float(session.final_score) if session.final_score is not None else None,
                start_time=session.start_time,
                end_time=session.end_time,
            )
            for session, position_title in rows
        ]

    @staticmethod
    async def get_session_detail(
        db: AsyncSession,
        user_id: int,
        session_id: int,
    ) -> SessionDetail:
        """获取面试详情（含对话回放）

        归属校验：失败返回 NOT_FOUND_004（404，不暴露存在性）。

        Raises:
            AppException(NOT_FOUND_004): 会话不存在或不属于当前用户
        """
        session, position = await InterviewService._get_session_with_ownership(
            db, user_id, session_id
        )

        # 解析 dialogue_logs：第一项是元数据，后续是对话记录
        dialogue_logs_raw = session.dialogue_logs or []
        dialogue_logs: list[DialogueLog] = []
        for item in dialogue_logs_raw[1:]:  # 跳过元数据项
            if isinstance(item, dict) and "question_id" in item:
                dialogue_logs.append(DialogueLog(**item))

        # 计算当前累计得分（进行中会话使用）
        current_score = 0
        all_scores = [
            item["score"]
            for item in dialogue_logs_raw[1:]
            if isinstance(item, dict) and "score" in item
        ]
        if all_scores:
            current_score = int(sum(all_scores) / len(all_scores))

        # 进行中会话：返回当前题目信息（用于恢复面试）
        current_question = None
        if session.status == "进行中":
            meta = InterviewService._get_session_meta(session)
            current_question_id = meta.get("current_question_id", 0)

            # 优先从对话日志中获取当前题目的文本（兼容 question_id=0 的追问场景）
            current_question_text = ""
            if dialogue_logs_raw and len(dialogue_logs_raw) > 1:
                last_item = dialogue_logs_raw[-1]
                if isinstance(last_item, dict) and "question" in last_item:
                    current_question_text = last_item.get("question", "")

            question = await InterviewService._get_question_by_id(db, current_question_id)

            # 如果 question_text 为空（question_id=0 的追问场景），使用对话日志中的文本
            if not question.question_text and current_question_text:
                question.question_text = current_question_text

            if question.question_text:
                # TTS 音频（降级时返回空字符串，不影响主流程）
                audio_url = await TTSService.generate_audio(question.question_text)
                current_question = QuestionWithAudio(
                    question_id=question.id,
                    question_text=question.question_text,
                    audio_url=audio_url,
                    avatar_state="说话",
                    source=question.id == 0 and "ai_generated" or "question_bank",
                )

        return SessionDetail(
            id=session.id,
            position_title=position.title,
            status=session.status,
            final_score=float(session.final_score) if session.final_score is not None else None,
            feedback=session.feedback,
            dialogue_logs=dialogue_logs,
            current_question=current_question,
            current_score=current_score,
            start_time=session.start_time,
            end_time=session.end_time,
        )

    # ========== 提交回答与获取下一题 ==========

    @staticmethod
    async def next_question(
        db: AsyncSession,
        user_id: int,
        session_id: int,
        question_id: int,
        answer: str,
    ) -> NextQuestionResponse:
        """提交回答并获取下一题或追问

        流程：
        1. 归属校验 + 会话状态校验
        2. 校验 question_id 匹配当前题目
        3. 计算当前题得分（关键词 + 完整度 + AI 质量分）
        4. 记录对话日志
        5. 生成下一题：AI 追问优先 → 题库抽下一题 → 题目用完则结束
        6. 检查终止条件（题目数上限、时长上限）

        Raises:
            AppException(NOT_FOUND_004): 会话不存在或不属于当前用户
            AppException(BUSINESS_001): 会话已结束
            AppException(BUSINESS_002): 回答内容为空
        """
        # 1. 归属校验
        session, position = await InterviewService._get_session_with_ownership(
            db, user_id, session_id
        )

        # 2. 会话状态校验
        if session.status != "进行中":
            raise business_session_ended()

        # 3. 回答非空校验
        if not answer or not answer.strip():
            raise business_answer_empty()

        # 4. 解析会话元数据
        meta = InterviewService._get_session_meta(session)
        used_ids = set(meta.get("used_question_ids", []))
        follow_up_count = meta.get("current_follow_up_count", 0)
        current_is_follow_up = meta.get("current_is_follow_up", False)
        total_asked = meta.get("total_questions_asked", 1)
        pressure_level = meta.get("pressure_level", _DEFAULT_PRESSURE)
        resilience_scores = list(meta.get("pressure_resilience_scores", []))
        consecutive_high = meta.get("consecutive_high_scores", 0)
        consecutive_low = meta.get("consecutive_low_scores", 0)

        # 4.5 校验 question_id 匹配当前题目（防止并发提交或作弊）
        expected_question_id = meta.get("current_question_id", 0)
        if expected_question_id != 0 and question_id != expected_question_id:
            logger.warning(
                f"题目ID不匹配: session_id={session_id}, "
                f"expected={expected_question_id}, got={question_id}"
            )
            raise business_invalid_question_id()

        # 5. 获取当前题目（用于评分）
        current_question = await InterviewService._get_question_by_id(db, question_id)

        # 6. RAG 检索简历上下文
        retrieved_chunks = await VectorService.search(
            query=current_question.question_text, top_k=3, user_id=user_id
        )
        resume_context = build_resume_context(retrieved_chunks)

        # 7. 计算得分（关键词 + 完整度 + 语义流畅度 + AI 质量分）
        ai_quality_score = await DeepSeekService.evaluate_answer(
            position_title=position.title,
            question_text=current_question.question_text,
            question_type=current_question.interview_type,
            answer=answer,
        )
        score = ScoringService.calculate_question_score(
            answer=answer,
            keywords=current_question.keywords,
            question_type=current_question.interview_type,
            ai_quality_score=ai_quality_score,
        )
        ai_available = ai_quality_score is not None

        # 7.5 压力测试：评估抗压能力 + 动态调压
        is_pressure_context = pressure_level in ("L2", "L3") or current_is_follow_up
        resilience_score = None
        if ai_available and is_pressure_context:
            resilience_score = await DeepSeekService.evaluate_pressure_resilience(
                question_text=current_question.question_text,
                answer=answer,
                pressure_level=pressure_level,
                is_pressure_question=current_is_follow_up,
            )
            if resilience_score is not None:
                resilience_scores.append(resilience_score)

        # 7.6 动态调压（基于连续得分趋势）
        if score >= _PRESSURE_ADJUST_HIGH_THRESHOLD:
            consecutive_high += 1
            consecutive_low = 0
        elif score <= _PRESSURE_ADJUST_LOW_THRESHOLD:
            consecutive_low += 1
            consecutive_high = 0
        else:
            consecutive_high = 0
            consecutive_low = 0

        # 连续高分 → 升压（不超过 L3）
        if (
            consecutive_high >= _PRESSURE_ADJUST_CONSECUTIVE
            and pressure_level != "L3"
        ):
            idx = _PRESSURE_LEVELS.index(pressure_level)
            pressure_level = _PRESSURE_LEVELS[min(idx + 1, len(_PRESSURE_LEVELS) - 1)]
            consecutive_high = 0
            logger.info(f"动态调压: 升压至 {pressure_level}")

        # 连续低分 → 降压（不低于 L1）
        if (
            consecutive_low >= _PRESSURE_ADJUST_CONSECUTIVE
            and pressure_level != "L1"
        ):
            idx = _PRESSURE_LEVELS.index(pressure_level)
            pressure_level = _PRESSURE_LEVELS[max(idx - 1, 0)]
            consecutive_low = 0
            logger.info(f"动态调压: 降压至 {pressure_level}")

        # 8. 记录对话日志（脱敏：不打印 answer 内容）
        log_entry = {
            "question_id": question_id,
            "question_text": current_question.question_text,
            "answer": answer,
            "score": score,
            "is_follow_up": current_is_follow_up,
            "source": "ai_generated" if ai_available else "fallback",
            "pressure_level": pressure_level,
            "resilience_score": resilience_score,
        }
        # 创建新 list 副本（SQLAlchemy JSON 字段需要新对象才触发脏标记）
        dialogue_logs = list(session.dialogue_logs or [])
        dialogue_logs.append(log_entry)

        logger.info(
            f"回答已评分: session_id={session_id}, question_id={question_id}, "
            f"score={score}, pressure_level={pressure_level}, ai_available={ai_available}"
        )

        # 9. 计算当前累计得分
        all_scores = [
            item["score"]
            for item in dialogue_logs[1:]
            if isinstance(item, dict) and "score" in item
        ]
        current_score = ScoringService.calculate_final_score(all_scores)

        # 10. 生成下一题：AI 追问优先 → 题库抽下一题
        next_question_text, next_question_id, is_follow_up, next_source, next_follow_up_count = (
            await InterviewService._generate_next(
                db=db,
                position=position,
                session=session,
                current_question=current_question,
                answer=answer,
                follow_up_count=follow_up_count,
                used_ids=used_ids,
                resume_context=resume_context,
                ai_available=ai_available,
                pressure_level=pressure_level,
            )
        )

        # 11. 检查终止条件
        is_finished = False
        if total_asked >= _MAX_QUESTIONS:
            is_finished = True
        elif InterviewService._is_timeout(session):
            is_finished = True

        # 12. 更新会话元数据
        if not is_finished:
            meta["current_question_id"] = next_question_id
            meta["current_is_follow_up"] = is_follow_up
            meta["current_follow_up_count"] = next_follow_up_count
            meta["pressure_level"] = pressure_level
            meta["pressure_resilience_scores"] = resilience_scores
            meta["consecutive_high_scores"] = consecutive_high
            meta["consecutive_low_scores"] = consecutive_low
            if not is_follow_up:
                # 新原题，加入已用列表
                used_ids.add(next_question_id)
                meta["used_question_ids"] = list(used_ids)
            meta["total_questions_asked"] = total_asked + 1
        else:
            # 题目用完，自动结束
            session.status = "已结束"
            session.end_time = dt.datetime.now(dt.UTC)
            session.final_score = current_score
            # 不在此处生成反馈，留给 end_session 接口

        dialogue_logs[0] = meta
        session.dialogue_logs = dialogue_logs

        # 13. 构建响应
        if is_finished:
            # 题目用完，返回一个占位题（前端根据 is_finished 处理）
            next_q = QuestionWithAudio(
                question_id=0,
                question_text="面试已结束，请点击结束按钮查看成绩",
                audio_url="",  # 占位题不生成 TTS
                avatar_state="静止",
                source="fallback",
            )
        else:
            # 调用 TTS 生成下一题音频（降级时返回空字符串）
            next_audio_url = await TTSService.generate_audio(next_question_text)
            next_q = QuestionWithAudio(
                question_id=next_question_id,
                question_text=next_question_text,
                audio_url=next_audio_url,
                avatar_state="说话",
                source=next_source,
            )

        return NextQuestionResponse(
            next_question=next_q,
            current_score=current_score,
            is_finished=is_finished,
            is_follow_up=is_follow_up,
        )

    # ========== 结束面试 ==========

    @staticmethod
    async def end_session(
        db: AsyncSession,
        user_id: int,
        session_id: int,
    ) -> EndSessionResponse:
        """结束面试并生成评分

        流程：
        1. 归属校验
        2. 校验会话未结束（已结束则直接返回结果，幂等）
        3. 计算最终总分
        4. 生成面试反馈（DeepSeek 降级时使用模板）
        5. 计算维度得分
        6. 更新会话状态

        Raises:
            AppException(NOT_FOUND_004): 会话不存在或不属于当前用户
        """
        session, position = await InterviewService._get_session_with_ownership(
            db, user_id, session_id
        )

        # 幂等：已结束的会话直接返回结果
        if session.status == "已结束" and session.final_score is not None:
            meta = InterviewService._get_session_meta(session)
            resilience_scores = meta.get("pressure_resilience_scores", [])
            # 查找已有报告
            from sqlalchemy import select

            from app.models.interview import InterviewReport
            result = await db.execute(
                select(InterviewReport).where(InterviewReport.session_id == session.id)
            )
            report = result.scalar_one_or_none()
            report_id = report.id if report else None
            return EndSessionResponse(
                session_id=session.id,
                final_score=float(session.final_score),
                feedback=session.feedback or "面试已结束",
                dimension_scores=ScoringService.calculate_dimension_scores(
                    final_score=session.final_score,
                    ai_available=False,
                    resilience_scores=resilience_scores,
                ),
                report_id=report_id,
            )

        # 解析对话日志
        dialogue_logs_raw = session.dialogue_logs or []
        meta = InterviewService._get_session_meta(session)
        resilience_scores = meta.get("pressure_resilience_scores", [])
        candidate_question_score = meta.get("candidate_question_score", 0)
        all_scores = [
            item["score"]
            for item in dialogue_logs_raw[1:]
            if isinstance(item, dict) and "score" in item
        ]
        base_score = ScoringService.calculate_final_score(all_scores)

        # 反问质量加分（上限 5%）
        candidate_bonus = int(candidate_question_score * _CANDIDATE_QUESTION_WEIGHT)
        final_score = max(0, min(100, base_score + candidate_bonus))

        # 先构建模板反馈（降级备用）
        fallback_feedback = InterviewService._build_fallback_feedback(
            position_title=position.title,
            final_score=final_score,
            question_count=len(all_scores),
        )

        # 第一步：立即保存基础结果，将会话标记为已结束
        # 这样即使客户端超时断开，数据库中也有完整的结束记录
        session.status = "已结束"
        session.end_time = dt.datetime.now(dt.UTC)
        session.final_score = final_score
        session.feedback = fallback_feedback
        await db.flush()

        logger.info(
            f"面试结束（基础结果已保存）: session_id={session_id}, final_score={final_score}"
        )

        # 第二步：调用 AI 生成更详细的反馈（带超时降级，不阻塞基础结果返回）
        dialogue_summary = InterviewService._build_dialogue_summary(dialogue_logs_raw[1:])
        feedback = fallback_feedback
        ai_available = False
        ai_dimension_scores = None

        try:
            ai_feedback = await DeepSeekService.generate_feedback(
                position_title=position.title,
                dialogue_summary=dialogue_summary,
            )
            if ai_feedback is not None:
                feedback = ai_feedback
                ai_available = True
                session.feedback = ai_feedback

                # AI 可用时，生成维度评分（更准确）
                ai_dimension_scores = await DeepSeekService.generate_dimension_scores(
                    position_title=position.title,
                    dialogue_summary=dialogue_summary,
                )
        except Exception as e:
            logger.warning(f"AI 反馈生成失败，使用模板反馈: {e}")

        # 计算维度得分（公式计算 + AI 可选增强）
        dimension_scores = ScoringService.calculate_dimension_scores(
            final_score=final_score,
            ai_available=ai_available,
            ai_dimension_scores=ai_dimension_scores,
            resilience_scores=resilience_scores,
        )

        # 触发报告生成（异步，不阻塞响应）
        report_id = None
        try:
            await ReportService._trigger_generation(db, user_id, session_id)
            # 获取刚创建的报告 ID
            from sqlalchemy import select as sa_select

            from app.models.interview import InterviewReport
            result = await db.execute(
                sa_select(InterviewReport).where(
                    InterviewReport.session_id == session_id
                )
            )
            report = result.scalar_one_or_none()
            if report:
                report_id = report.id
        except Exception as e:
            logger.warning(f"触发报告生成失败: {e}")

        logger.info(
            f"面试结束完成: session_id={session_id}, final_score={final_score}, "
            f"ai_feedback={ai_available}"
        )

        return EndSessionResponse(
            session_id=session.id,
            final_score=float(final_score),
            feedback=feedback,
            dimension_scores=dimension_scores,
            report_id=report_id,
        )

    # ========== 反问环节 ==========

    @staticmethod
    async def candidate_question(
        db: AsyncSession,
        user_id: int,
        session_id: int,
        question: str,
    ) -> tuple[str, int, str, str]:
        """候选人反问：AI 回答 + 质量评估

        流程：
        1. 归属校验 + 会话状态校验
        2. 问题分类（启发式关键词匹配）
        3. AI 生成回答
        4. AI 评估问题质量（用于主动性加分）
        5. 累计反问质量分到会话元数据
        6. TTS 生成回答音频

        Args:
            db: 数据库会话
            user_id: 用户 ID
            session_id: 会话 ID
            question: 候选人问题

        Returns:
            (answer_text, question_score, question_category, audio_url)

        Raises:
            AppException(NOT_FOUND_004): 会话不存在或不属于当前用户
            AppException(BUSINESS_001): 会话已结束
        """
        # 1. 归属校验
        session, position = await InterviewService._get_session_with_ownership(
            db, user_id, session_id
        )

        # 2. 会话状态校验
        if session.status != "进行中":
            raise business_session_ended()

        # 3. 问题分类（启发式）
        category = InterviewService._classify_candidate_question(question)

        # 4. AI 生成回答
        answer = await DeepSeekService.answer_candidate_question(
            position_title=position.title,
            candidate_question=question,
            question_category=category,
        )
        ai_available = answer is not None
        if answer is None:
            # 降级：模板回答
            answer = InterviewService._build_fallback_candidate_answer(category)

        # 5. AI 评估问题质量
        question_score = None
        if ai_available:
            question_score = await DeepSeekService.evaluate_candidate_question(
                position_title=position.title,
                candidate_question=question,
                question_category=category,
            )
        if question_score is None:
            # 降级：基于长度和关键词的启发式评分
            question_score = InterviewService._heuristic_question_score(question)

        # 6. 累计反问质量分到会话元数据
        meta = InterviewService._get_session_meta(session)
        current_q_score = meta.get("candidate_question_score", 0)
        q_count = meta.get("candidate_question_count", 0)
        # 加权平均（最多 3 次反问有效）
        if q_count < 3:
            new_avg = int(
                (current_q_score * q_count + question_score) / (q_count + 1)
            )
            meta["candidate_question_score"] = new_avg
            meta["candidate_question_count"] = q_count + 1
            dialogue_logs = list(session.dialogue_logs or [])
            dialogue_logs[0] = meta
            session.dialogue_logs = dialogue_logs

        logger.info(
            f"候选人反问: session_id={session_id}, category={category}, "
            f"score={question_score}, ai_available={ai_available}"
        )

        # 7. TTS 生成回答音频（降级时返回空字符串）
        audio_url = await TTSService.generate_audio(answer)

        return answer, question_score, category, audio_url

    @staticmethod
    def _classify_candidate_question(question: str) -> str:
        """候选人问题分类（启发式关键词匹配）

        分类：
        - technology: 技术深度/技术栈/技术挑战
        - team: 团队规模/协作流程/团队文化
        - career: 职业发展/晋升路径/培训机会
        - culture: 公司文化/价值观/工作氛围
        - business: 业务方向/产品规划/市场竞争
        - benefits: 薪资福利/工作时间/假期
        - other: 其他
        """
        q = question.lower()

        # 技术类
        tech_keywords = [
            "技术", "技术栈", "技术架构", "技术挑战", "技术难点",
            "代码", "编程", "开发", "框架", "算法", "数据库",
        ]
        if any(kw in q for kw in tech_keywords):
            return "technology"

        # 团队/流程类
        team_keywords = [
            "团队", "同事", "协作", "流程", "敏捷", "scrum",
            "项目管理", "代码审查", "code review", "部署",
        ]
        if any(kw in q for kw in team_keywords):
            return "team"

        # 职业发展类
        career_keywords = [
            "职业", "发展", "晋升", "成长", "培训", "学习",
            "路径", "规划", "前景",
        ]
        if any(kw in q for kw in career_keywords):
            return "career"

        # 公司文化类
        culture_keywords = [
            "文化", "氛围", "价值观", "加班", "work life balance",
            "工作氛围", "团队氛围",
        ]
        if any(kw in q for kw in culture_keywords):
            return "culture"

        # 业务/产品类
        business_keywords = [
            "业务", "产品", "市场", "用户", "竞品", "规划",
            "方向", "战略", "营收",
        ]
        if any(kw in q for kw in business_keywords):
            return "business"

        # 薪资福利类
        benefits_keywords = [
            "薪资", "工资", "薪酬", "福利", "待遇", "五险一金",
            "假期", "年假", "病假", "工作时间", "上下班",
        ]
        if any(kw in q for kw in benefits_keywords):
            return "benefits"

        return "other"

    @staticmethod
    def _heuristic_question_score(question: str) -> int:
        """启发式问题质量评分（降级用）

        维度：
        - 长度（40%）：合理长度的问题得分高
        - 问号数量（20%）：有明确的问号
        - 具体性（40%）：包含具体关键词的问题得分高
        """
        q = question.strip()
        if not q:
            return 0

        length = len(q)
        # 长度分：10-100 字最佳
        if 10 <= length <= 100:
            length_score = 100
        elif length < 10:
            length_score = length * 10
        else:
            length_score = max(0, 100 - (length - 100) // 5)

        # 问号分
        question_marks = q.count("?") + q.count("？")
        question_score = min(100, question_marks * 50)

        # 具体性分：包含"什么""怎么""为什么""如何"等词
        specific_keywords = ["什么", "怎么", "为什么", "如何", "怎样", "哪些", "多少"]
        specific_count = sum(1 for kw in specific_keywords if kw in q)
        specific_score = min(100, specific_count * 35)

        total = length_score * 0.4 + question_score * 0.2 + specific_score * 0.4
        return max(0, min(100, int(total)))

    @staticmethod
    def _build_fallback_candidate_answer(category: str) -> str:
        """降级候选人回答模板"""
        templates = {
            "technology": (
                "我们的技术栈会根据业务需求持续优化，团队注重技术深度和工程质量。"
                "具体的技术细节会在入职后逐步了解，欢迎加入后一起探讨技术方案。"
            ),
            "team": (
                "团队规模适中，成员之间沟通顺畅。我们推崇协作文化，"
                "有完善的代码评审和知识分享机制，帮助新人快速成长。"
            ),
            "career": (
                "公司有明确的职业发展路径，提供技术和管理双通道。"
                "我们重视员工成长，会提供培训和晋升机会，鼓励持续学习。"
            ),
            "culture": (
                "我们倡导开放、平等的团队文化，尊重每个人的想法。"
                "工作氛围融洽，团队会定期组织技术分享和团建活动。"
            ),
            "business": (
                "业务处于快速发展阶段，有清晰的产品规划和市场策略。"
                "我们关注用户价值，持续优化产品体验，探索新的业务机会。"
            ),
            "benefits": (
                "公司提供有竞争力的薪酬福利体系，包括五险一金、带薪年假等。"
                "具体细节可以和 HR 进一步沟通了解。"
            ),
            "other": (
                "感谢你的提问。关于这个问题，具体情况可以在后续沟通中详细了解，"
                "或者咨询 HR 获取更准确的信息。"
            ),
        }
        return templates.get(category, templates["other"])

    # ========== 内部辅助方法 ==========

    @staticmethod
    async def _pick_first_question(
        db: AsyncSession,
        position_id: int,
        difficulty: int,
    ) -> tuple[Question, str]:
        """抽第一道题（从题库按难度抽）

        第一题从题库抽（确定性），不调用 AI 生成（避免首题延迟）。
        降级：题库无对应难度题时，从该岗位任意难度抽。

        Returns:
            (Question, source) source="question_bank"
        """
        questions = await ContentService.get_questions(
            db, position_id, difficulty=difficulty
        )
        if not questions:
            # 降级：从该岗位任意难度抽
            questions = await ContentService.get_questions(db, position_id)
        if not questions:
            # 题库无题：兜底从内存缓存抽（理论上不会发生，因启动时已加载）
            q = QuestionBankCache.pick_random_question(position_id)
            if q is not None:
                return q, "fallback"
            # 极端情况：返回一个占位题
            placeholder = Question(
                id=0,
                position_id=position_id,
                question_text="请介绍一下你的项目经历和技术栈",
                difficulty=difficulty,
                question_type="short_answer",
                interview_type="行为题",
                keywords=["项目", "技术栈"],
                is_active=True,
                is_deleted=False,
            )
            return placeholder, "fallback"
        # 随机选一题
        return random.choice(questions), "question_bank"

    @staticmethod
    async def _generate_next(
        db: AsyncSession,
        position: Position,
        session: InterviewSession,
        current_question: Question,
        answer: str,
        follow_up_count: int,
        used_ids: set[int],
        resume_context: str,
        ai_available: bool,
        pressure_level: str = "L2",
    ) -> tuple[str, int, bool, str, int]:
        """生成下一题

        策略（backend-design.md §4.6.1）：
        1. 若 AI 可用且追问次数 < 2，调用 AI 生成追问（考虑压力等级）
        2. AI 追问失败或追问次数已达上限，从题库抽下一题
        3. 题库无可用题，返回题目用完标识

        Returns:
            (question_text, question_id, is_follow_up, source, next_follow_up_count)
        """
        # 1. 尝试 AI 生成追问
        if ai_available and follow_up_count < _MAX_FOLLOW_UPS:
            follow_up = await DeepSeekService.generate_follow_up(
                question_text=current_question.question_text,
                answer=answer,
                follow_up_count=follow_up_count,
                resume_context=resume_context,
                pressure_level=pressure_level,
            )
            if follow_up and follow_up.strip().upper() != "NEXT":
                # AI 生成了追问题
                return (
                    follow_up.strip(),
                    current_question.id,  # 追问复用原题 ID
                    True,  # is_follow_up
                    "ai_generated",
                    follow_up_count + 1,
                )

        # 2. 从题库抽下一题（新原题）
        next_question = QuestionBankCache.pick_random_question(
            position_id=position.id, exclude_ids=used_ids
        )
        if next_question is not None:
            return (
                next_question.question_text,
                next_question.id,
                False,  # is_follow_up
                "question_bank",
                0,  # 新原题，追问计数重置
            )

        # 3. 题库用完：尝试 AI 生成新题
        if ai_available:
            q_type = random.choice(_QUESTION_TYPES)
            ai_question = await DeepSeekService.generate_question(
                position_title=position.title,
                position_description=position.description,
                difficulty=session.dialogue_logs[0].get("difficulty", 3) if session.dialogue_logs else 3,
                question_type=q_type,
                resume_context=resume_context,
            )
            if ai_question:
                return (
                    ai_question,
                    0,  # AI 生成的题无真实 ID
                    False,
                    "ai_generated",
                    0,
                )

        # 4. 极端兜底：返回结束提示
        return (
            "面试题已用完，请结束面试",
            0,
            False,
            "fallback",
            0,
        )

    @staticmethod
    async def _get_session_with_ownership(
        db: AsyncSession,
        user_id: int,
        session_id: int,
    ) -> tuple[InterviewSession, Position]:
        """获取会话并校验归属

        归属校验失败返回 NOT_FOUND_004（404，不暴露存在性，§7.4）。

        Returns:
            (session, position)
        """
        result = await db.execute(
            select(InterviewSession, Position)
            .join(Position, InterviewSession.position_id == Position.id)
            .where(InterviewSession.id == session_id)
        )
        row = result.first()
        if row is None:
            raise not_found_session()
        session, position = row
        # 归属校验：失败返回 404（不暴露存在性）
        if session.user_id != user_id:
            raise not_found_session()
        return session, position

    @staticmethod
    async def _enforce_active_session_limit(db: AsyncSession, user_id: int) -> None:
        """强制进行中会话数量上限（FIFO 淘汰）

        当进行中会话数量达到上限时，自动结束最早创建的那个。
        淘汰逻辑：按 start_time 升序排列，结束前 N 个多余的会话。
        """
        # 查询当前用户所有进行中的会话（按开始时间升序）
        stmt = (
            select(InterviewSession)
            .where(
                InterviewSession.user_id == user_id,
                InterviewSession.status == "进行中",
            )
            .order_by(InterviewSession.start_time.asc())
        )
        result = await db.execute(stmt)
        active_sessions = result.scalars().all()

        # 未超过上限，直接返回
        if len(active_sessions) < _MAX_ACTIVE_SESSIONS:
            return

        # 计算需要淘汰的数量（保留最新的 _MAX_ACTIVE_SESSIONS - 1 个，给新会话腾位置）
        need_end_count = len(active_sessions) - (_MAX_ACTIVE_SESSIONS - 1)
        if need_end_count <= 0:
            return

        # 结束最早的 N 个会话
        for session_to_end in active_sessions[:need_end_count]:
            # 计算已答题目的平均分作为最终得分
            dialogue_logs_raw = session_to_end.dialogue_logs or []
            all_scores = [
                item["score"]
                for item in dialogue_logs_raw[1:]
                if isinstance(item, dict) and "score" in item
            ]
            if all_scores:
                final_score = int(sum(all_scores) / len(all_scores))
            else:
                final_score = 0

            # 更新会话状态
            session_to_end.status = "已结束"
            session_to_end.final_score = final_score
            session_to_end.feedback = "（面试未完成，因新面试创建而自动结束）"
            session_to_end.end_time = dt.datetime.now(dt.UTC)

            logger.info(
                f"FIFO 淘汰进行中会话: session_id={session_to_end.id}, "
                f"user_id={user_id}, final_score={final_score}"
            )

        await db.flush()

    @staticmethod
    async def _get_question_by_id(db: AsyncSession, question_id: int) -> Question:
        """根据 ID 获取题目

        Raises:
            AppException(BUSINESS_002): 题目不存在（追问场景下 question_id 可能为 0）
        """
        if question_id == 0:
            # AI 生成的题无真实 ID，返回一个占位 Question
            return Question(
                id=0,
                question_text="",
                difficulty=3,
                question_type="short_answer",
                interview_type="行为题",
                keywords=[],
                position_id=0,
                is_active=True,
                is_deleted=False,
            )
        result = await db.execute(select(Question).where(Question.id == question_id))
        question = result.scalar_one_or_none()
        if question is None:
            # 题目不存在（可能是已删除），返回占位
            return Question(
                id=question_id,
                question_text="",
                difficulty=3,
                question_type="short_answer",
                interview_type="行为题",
                keywords=[],
                position_id=0,
                is_active=True,
                is_deleted=False,
            )
        return question

    @staticmethod
    def _get_session_meta(session: InterviewSession) -> dict:
        """获取会话元数据（dialogue_logs 的第一项）"""
        if not session.dialogue_logs:
            return {
                "current_question_id": 0,
                "current_is_follow_up": False,
                "current_follow_up_count": 0,
                "used_question_ids": [],
                "total_questions_asked": 0,
                "difficulty": 3,
                "pressure_level": _DEFAULT_PRESSURE,
                "initial_pressure_level": _DEFAULT_PRESSURE,
                "pressure_resilience_scores": [],
                "consecutive_high_scores": 0,
                "consecutive_low_scores": 0,
                "candidate_question_score": 0,
                "candidate_question_count": 0,
            }
        meta = session.dialogue_logs[0]
        if not isinstance(meta, dict):
            return {
                "current_question_id": 0,
                "current_is_follow_up": False,
                "current_follow_up_count": 0,
                "used_question_ids": [],
                "total_questions_asked": 0,
                "difficulty": 3,
                "pressure_level": _DEFAULT_PRESSURE,
                "initial_pressure_level": _DEFAULT_PRESSURE,
                "pressure_resilience_scores": [],
                "consecutive_high_scores": 0,
                "consecutive_low_scores": 0,
                "candidate_question_score": 0,
                "candidate_question_count": 0,
            }
        # 兼容旧会话：补充缺失字段
        meta.setdefault("pressure_level", _DEFAULT_PRESSURE)
        meta.setdefault("initial_pressure_level", _DEFAULT_PRESSURE)
        meta.setdefault("pressure_resilience_scores", [])
        meta.setdefault("consecutive_high_scores", 0)
        meta.setdefault("consecutive_low_scores", 0)
        meta.setdefault("candidate_question_score", 0)
        meta.setdefault("candidate_question_count", 0)
        return meta

    @staticmethod
    def _is_timeout(session: InterviewSession) -> bool:
        """检查面试是否超时（30 分钟）"""
        if session.start_time is None:
            return False
        now = dt.datetime.now(dt.UTC)
        # 处理 naive datetime
        start = session.start_time
        if start.tzinfo is None:
            start = start.replace(tzinfo=dt.UTC)
        duration = (now - start).total_seconds() / 60
        return duration > _MAX_DURATION_MINUTES

    @staticmethod
    def _build_dialogue_summary(dialogue_logs: list) -> str:
        """构建对话摘要（用于生成反馈）

        日志脱敏：不打印完整回答，仅打印题目和得分。
        """
        if not dialogue_logs:
            return "（无对话记录）"
        parts = []
        for i, item in enumerate(dialogue_logs, start=1):
            if not isinstance(item, dict):
                continue
            q_text = item.get("question_text", "")
            score = item.get("score", 0)
            is_follow = item.get("is_follow_up", False)
            tag = "追问" if is_follow else "原题"
            parts.append(f"{i}. [{tag}] {q_text} → 得分: {score}")
        return "\n".join(parts)

    @staticmethod
    def _build_fallback_feedback(
        position_title: str,
        final_score: int,
        question_count: int,
    ) -> str:
        """降级反馈模板（DeepSeek 不可用时使用）"""
        if final_score >= 85:
            level = "优秀"
        elif final_score >= 70:
            level = "良好"
        elif final_score >= 60:
            level = "合格"
        else:
            level = "需加强"

        return (
            f"面试评估报告（系统降级模式）\n\n"
            f"应聘岗位：{position_title}\n"
            f"答题数量：{question_count} 题\n"
            f"综合得分：{final_score}/100（{level}）\n\n"
            f"评价：本次面试综合表现{level}。"
            f"建议针对薄弱环节加强练习，多进行模拟面试训练。"
            f"如需详细反馈，请确保 AI 服务可用后重新面试。"
        )
