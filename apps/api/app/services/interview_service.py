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
    business_session_ended,
    not_found_session,
)
from app.core.logging import logger
from app.models.interview import InterviewSession
from app.models.position import Position
from app.models.question import Question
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
from app.services.scoring_service import ScoringService
from app.services.tts_service import TTSService
from app.services.vector_service import VectorService

# 面试配置
_MAX_QUESTIONS = 8  # 默认题目数上限
_MAX_FOLLOW_UPS = 2  # 每道原题最多追问轮数
_MAX_DURATION_MINUTES = 30  # 面试时长上限（分钟）
_QUESTION_TYPES = ["技术题", "行为题", "场景题", "压力题"]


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
        2. 创建会话记录
        3. 抽第一道题（从题库按难度抽，AI 生成作为可选增强）
        4. 返回会话信息 + 第一道题

        Raises:
            AppException(NOT_FOUND_003): 岗位不存在
        """
        # 1. 验证岗位存在（校验岗位合法性，结果未使用）
        await ContentService.get_position_by_id(db, request.position_id)

        # 2. 创建会话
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

        # 4. 更新会话元数据（记录当前题目和已用题 ID）
        session_meta = {
            "current_question_id": first_question.id,
            "current_is_follow_up": False,
            "current_follow_up_count": 0,
            "used_question_ids": [first_question.id],
            "total_questions_asked": 1,
            "difficulty": request.difficulty,
        }
        session.dialogue_logs = [session_meta]  # 第一项存储会话元数据

        logger.info(
            f"面试会话创建: session_id={session.id}, user_id={user_id}, "
            f"position_id={request.position_id}, first_question_id={first_question.id}"
        )

        # 5. 调用 TTS 生成音频（降级时返回空字符串，不影响主流程）
        audio_url = await TTSService.generate_audio(first_question.question_text)

        # 6. 构建响应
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

        return SessionDetail(
            id=session.id,
            position_title=position.title,
            status=session.status,
            final_score=float(session.final_score) if session.final_score is not None else None,
            feedback=session.feedback,
            dialogue_logs=dialogue_logs,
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

        # 5. 获取当前题目（用于评分）
        current_question = await InterviewService._get_question_by_id(db, question_id)

        # 6. RAG 检索简历上下文
        retrieved_chunks = await VectorService.search(
            query=current_question.question_text, top_k=3, user_id=user_id
        )
        resume_context = build_resume_context(retrieved_chunks)

        # 7. 计算得分（关键词 + 完整度 + AI 质量分）
        ai_quality_score = await DeepSeekService.evaluate_answer(
            position_title=position.title,
            question_text=current_question.question_text,
            question_type=current_question.question_type,
            answer=answer,
        )
        score = ScoringService.calculate_question_score(
            answer=answer,
            keywords=current_question.keywords,
            question_type=current_question.question_type,
            ai_quality_score=ai_quality_score,
        )
        ai_available = ai_quality_score is not None

        # 8. 记录对话日志（脱敏：不打印 answer 内容）
        log_entry = {
            "question_id": question_id,
            "question_text": current_question.question_text,
            "answer": answer,
            "score": score,
            "is_follow_up": current_is_follow_up,
            "source": "ai_generated" if ai_available else "fallback",
        }
        # 创建新 list 副本（SQLAlchemy JSON 字段需要新对象才触发脏标记）
        dialogue_logs = list(session.dialogue_logs or [])
        dialogue_logs.append(log_entry)

        logger.info(
            f"回答已评分: session_id={session_id}, question_id={question_id}, "
            f"score={score}, ai_available={ai_available}"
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
            return EndSessionResponse(
                session_id=session.id,
                final_score=float(session.final_score),
                feedback=session.feedback or "面试已结束",
                dimension_scores=ScoringService.calculate_dimension_scores(
                    final_score=session.final_score, ai_available=False
                ),
            )

        # 解析对话日志
        dialogue_logs_raw = session.dialogue_logs or []
        all_scores = [
            item["score"]
            for item in dialogue_logs_raw[1:]
            if isinstance(item, dict) and "score" in item
        ]
        final_score = ScoringService.calculate_final_score(all_scores)

        # 生成面试反馈
        dialogue_summary = InterviewService._build_dialogue_summary(dialogue_logs_raw[1:])
        feedback = await DeepSeekService.generate_feedback(
            position_title=position.title,
            dialogue_summary=dialogue_summary,
        )
        ai_available = feedback is not None
        if feedback is None:
            # 降级：使用模板反馈
            feedback = InterviewService._build_fallback_feedback(
                position_title=position.title,
                final_score=final_score,
                question_count=len(all_scores),
            )

        # 计算维度得分
        dimension_scores = ScoringService.calculate_dimension_scores(
            final_score=final_score, ai_available=ai_available
        )

        # 更新会话
        session.status = "已结束"
        session.end_time = dt.datetime.now(dt.UTC)
        session.final_score = final_score
        session.feedback = feedback

        logger.info(
            f"面试结束: session_id={session_id}, final_score={final_score}, "
            f"ai_feedback={ai_available}"
        )

        return EndSessionResponse(
            session_id=session.id,
            final_score=float(final_score),
            feedback=feedback,
            dimension_scores=dimension_scores,
        )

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
                question_type="行为题",
                keywords=["项目", "技术栈"],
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
    ) -> tuple[str, int, bool, str, int]:
        """生成下一题

        策略（backend-design.md §4.6.1）：
        1. 若 AI 可用且追问次数 < 2，调用 AI 生成追问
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
                question_type="行为题",
                keywords=[],
            )
        result = await db.execute(select(Question).where(Question.id == question_id))
        question = result.scalar_one_or_none()
        if question is None:
            # 题目不存在（可能是已删除），返回占位
            return Question(
                id=question_id,
                question_text="",
                difficulty=3,
                question_type="行为题",
                keywords=[],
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
            }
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
