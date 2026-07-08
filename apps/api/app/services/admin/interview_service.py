"""运营后台-面试记录管理服务层

职责：
- 面试记录列表查询（多条件筛选 + 分页 + 排序）
- 面试详情查询（含对话日志）
- 面试报告详情查询
- 面试记录 CSV 导出
- 面试统计（总览/趋势/按岗位/得分分布）
- 操作日志记录（导出操作）

设计要点：
- 状态映射：数据库状态（进行中/已结束）与 API 状态（in_progress/completed/cancelled/timeout）转换
- 报告状态：通过 InterviewReport 表关联获取
- 对话日志：从 dialogue_logs JSON 字段解析并转换为消息列表
- 使用 join 查询关联 users、positions、interview_reports 表
- 统计查询使用 SQL 聚合函数，避免 Python 层计算
"""

import csv
import io
import json
from datetime import date, datetime, timedelta

from sqlalchemy import case, desc, func, or_, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.exceptions import not_found_session
from app.core.logging import logger
from app.models.interview import InterviewReport, InterviewSession
from app.models.operation_log import OperationLog
from app.models.position import Position
from app.models.user import User

# 状态映射：数据库状态 -> API 状态
STATUS_MAP = {
    "进行中": "in_progress",
    "已结束": "completed",
}

# 反向映射：API 状态 -> 数据库状态
STATUS_REVERSE_MAP = {v: k for k, v in STATUS_MAP.items()}


def _map_status(db_status: str) -> str:
    """将数据库状态映射为 API 状态"""
    return STATUS_MAP.get(db_status, db_status)


def _map_report_status(report: InterviewReport | None) -> str:
    """根据报告对象映射报告状态"""
    if report is None:
        return "not_generated"
    status_map = {
        "generating": "generating",
        "completed": "generated",
        "failed": "failed",
    }
    return status_map.get(report.status, "not_generated")


def _calculate_duration(start: datetime | None, end: datetime | None) -> int | None:
    """计算面试时长（秒）"""
    if start and end:
        return int((end - start).total_seconds())
    return None


def _count_questions(dialogue_logs: list | None) -> int:
    """从对话日志中统计题目数量"""
    if not dialogue_logs:
        return 0
    # 统计非追问的题目数
    count = 0
    for log in dialogue_logs:
        if isinstance(log, dict) and not log.get("is_follow_up", False):
            if log.get("question_text") or log.get("question_id"):
                count += 1
    return count


def _count_answered(dialogue_logs: list | None) -> int:
    """从对话日志中统计已回答题目数量"""
    if not dialogue_logs:
        return 0
    count = 0
    for log in dialogue_logs:
        if isinstance(log, dict) and log.get("answer"):
            if not log.get("is_follow_up", False):
                count += 1
    return count


def _dialogue_to_messages(dialogue_logs: list | None) -> list[dict]:
    """将对话日志转换为消息列表格式"""
    messages = []
    if not dialogue_logs:
        return messages

    msg_id = 1
    for log in dialogue_logs:
        if not isinstance(log, dict):
            continue

        # 面试官提问
        if log.get("question_text"):
            messages.append({
                "id": msg_id,
                "role": "interviewer",
                "content": log.get("question_text", ""),
                "question_id": log.get("question_id"),
                "score": None,
                "is_follow_up": log.get("is_follow_up", False),
                "timestamp": log.get("timestamp") or datetime.utcnow().isoformat(),
            })
            msg_id += 1

        # 候选人回答
        if log.get("answer"):
            messages.append({
                "id": msg_id,
                "role": "candidate",
                "content": log.get("answer", ""),
                "question_id": log.get("question_id"),
                "score": log.get("score"),
                "is_follow_up": log.get("is_follow_up", False),
                "timestamp": log.get("timestamp") or datetime.utcnow().isoformat(),
            })
            msg_id += 1

    return messages


class AdminInterviewService:
    """运营后台面试记录管理服务"""

    # ========== 面试列表 ==========

    @staticmethod
    async def get_interviews(
        db: AsyncSession,
        page: int = 1,
        page_size: int = 20,
        keyword: str | None = None,
        position_id: int | None = None,
        status: str | None = None,
        min_score: float | None = None,
        max_score: float | None = None,
        start_date: date | None = None,
        end_date: date | None = None,
        report_status: str | None = None,
        sort_by: str = "created_at",
        sort_order: str = "desc",
    ) -> tuple[list[dict], int]:
        """获取面试记录列表（分页 + 多条件筛选）

        Args:
            db: 数据库会话
            page: 页码
            page_size: 每页数量
            keyword: 搜索关键词（用户名/昵称/岗位名模糊匹配）
            position_id: 岗位 ID 筛选
            status: 状态筛选（in_progress/completed/cancelled/timeout）
            min_score: 最低得分
            max_score: 最高得分
            start_date: 开始日期
            end_date: 结束日期
            report_status: 报告状态筛选
            sort_by: 排序字段
            sort_order: 排序方向

        Returns:
            (面试记录列表（字典形式）, 总数)
        """
        # 构建查询
        stmt = (
            select(
                InterviewSession,
                User,
                Position,
                InterviewReport,
            )
            .join(User, InterviewSession.user_id == User.id)
            .join(Position, InterviewSession.position_id == Position.id)
            .outerjoin(InterviewReport, InterviewSession.id == InterviewReport.session_id)
        )

        # 关键词搜索（用户名/昵称/岗位名）
        if keyword:
            keyword_pattern = f"%{keyword}%"
            stmt = stmt.where(
                or_(
                    User.username.ilike(keyword_pattern),
                    User.nickname.ilike(keyword_pattern),
                    Position.title.ilike(keyword_pattern),
                )
            )

        # 岗位筛选
        if position_id is not None:
            stmt = stmt.where(InterviewSession.position_id == position_id)

        # 状态筛选
        if status:
            db_status = STATUS_REVERSE_MAP.get(status, status)
            stmt = stmt.where(InterviewSession.status == db_status)

        # 分数范围
        if min_score is not None:
            stmt = stmt.where(InterviewSession.final_score >= min_score)
        if max_score is not None:
            stmt = stmt.where(InterviewSession.final_score <= max_score)

        # 日期范围
        if start_date:
            start_dt = datetime.combine(start_date, datetime.min.time())
            stmt = stmt.where(InterviewSession.start_time >= start_dt)
        if end_date:
            end_dt = datetime.combine(end_date, datetime.max.time())
            stmt = stmt.where(InterviewSession.start_time <= end_dt)

        # 报告状态筛选
        if report_status:
            if report_status == "not_generated":
                stmt = stmt.where(InterviewReport.id.is_(None))
            else:
                report_status_map = {
                    "generating": "generating",
                    "generated": "completed",
                    "failed": "failed",
                }
                db_report_status = report_status_map.get(report_status, report_status)
                stmt = stmt.where(InterviewReport.status == db_report_status)

        # 统计总数（使用子查询避免重复计数问题）
        count_stmt = select(func.count(func.distinct(InterviewSession.id))).select_from(
            stmt.subquery()
        )
        total_result = await db.execute(count_stmt)
        total = total_result.scalar() or 0

        # 排序
        sort_column_map = {
            "created_at": InterviewSession.start_time,
            "completed_at": InterviewSession.end_time,
            "total_score": InterviewSession.final_score,
        }
        sort_column = sort_column_map.get(sort_by, InterviewSession.start_time)
        if sort_order == "desc":
            stmt = stmt.order_by(desc(sort_column), desc(InterviewSession.id))
        else:
            stmt = stmt.order_by(sort_column, InterviewSession.id)

        # 分页
        stmt = stmt.offset((page - 1) * page_size).limit(page_size)

        result = await db.execute(stmt)
        rows = result.all()

        # 转换为列表项格式
        items = []
        for session, user, position, report in rows:
            dialogue_logs = session.dialogue_logs or []
            items.append({
                "id": session.id,
                "user_id": user.id,
                "user_nickname": user.nickname,
                "user_avatar": user.avatar_url,
                "position_id": position.id,
                "position_title": position.title,
                "status": _map_status(session.status),
                "total_score": float(session.final_score) if session.final_score is not None else None,
                "question_count": _count_questions(dialogue_logs),
                "duration_seconds": _calculate_duration(session.start_time, session.end_time),
                "report_status": _map_report_status(report),
                "created_at": session.start_time,
                "completed_at": session.end_time,
            })

        return items, total

    # ========== 面试详情 ==========

    @staticmethod
    async def get_interview_detail(db: AsyncSession, interview_id: int) -> dict:
        """获取面试详情（含对话日志）

        Args:
            db: 数据库会话
            interview_id: 面试会话 ID

        Returns:
            面试详情字典

        Raises:
            AppException(NOT_FOUND_004): 面试记录不存在
        """
        stmt = (
            select(InterviewSession, User, Position)
            .join(User, InterviewSession.user_id == User.id)
            .join(Position, InterviewSession.position_id == Position.id)
            .where(InterviewSession.id == interview_id)
        )

        result = await db.execute(stmt)
        row = result.first()

        if row is None:
            raise not_found_session()

        session, user, position = row
        dialogue_logs = session.dialogue_logs or []
        messages = _dialogue_to_messages(dialogue_logs)

        return {
            "id": session.id,
            "user": {
                "id": user.id,
                "nickname": user.nickname,
                "avatar_url": user.avatar_url,
            },
            "position": {
                "id": position.id,
                "title": position.title,
            },
            "status": _map_status(session.status),
            "difficulty": 3,  # 数据库暂无难度字段，默认返回 3
            "total_score": float(session.final_score) if session.final_score is not None else None,
            "duration_seconds": _calculate_duration(session.start_time, session.end_time),
            "question_count": _count_questions(dialogue_logs),
            "answered_count": _count_answered(dialogue_logs),
            "messages": messages,
            "created_at": session.start_time,
            "completed_at": session.end_time,
        }

    # ========== 面试报告 ==========

    @staticmethod
    async def get_interview_report(db: AsyncSession, interview_id: int) -> dict:
        """获取面试报告详情

        Args:
            db: 数据库会话
            interview_id: 面试会话 ID

        Returns:
            面试报告字典

        Raises:
            AppException(NOT_FOUND_004): 面试记录不存在
        """
        # 先验证面试会话存在
        session_stmt = select(InterviewSession).where(InterviewSession.id == interview_id)
        session_result = await db.execute(session_stmt)
        session = session_result.scalar_one_or_none()
        if session is None:
            raise not_found_session()

        # 查询报告
        report_stmt = select(InterviewReport).where(InterviewReport.session_id == interview_id)
        report_result = await db.execute(report_stmt)
        report = report_result.scalar_one_or_none()

        if report is None:
            # 没有报告时，返回基于会话数据的基础信息
            return {
                "id": 0,
                "interview_id": interview_id,
                "total_score": float(session.final_score) if session.final_score else 0.0,
                "dimension_scores": {
                    "professional": 0.0,
                    "logic": 0.0,
                    "communication": 0.0,
                    "matching": 0.0,
                    "stress_resistance": 0.0,
                },
                "overall_evaluation": session.feedback or "暂无评估报告",
                "question_reviews": [],
                "improvement_suggestions": [],
                "strengths": [],
                "generated_at": session.end_time or session.start_time,
                "is_ai_generated": False,
            }

        # 维度得分处理
        dim_scores = report.dimension_scores or {}
        dimension_scores = {
            "professional": float(dim_scores.get("professional", 0)),
            "logic": float(dim_scores.get("logical", dim_scores.get("logic", 0))),
            "communication": float(dim_scores.get("communication", 0)),
            "matching": float(dim_scores.get("fit", dim_scores.get("matching", 0))),
            "stress_resistance": float(dim_scores.get("resilience", dim_scores.get("stress_resistance", 0))),
        }

        # 逐题点评处理
        question_reviews = []
        for idx, qr in enumerate(report.question_reviews or []):
            if isinstance(qr, dict):
                question_reviews.append({
                    "question_id": qr.get("question_id", idx + 1),
                    "question_text": qr.get("question_text", ""),
                    "score": float(qr.get("score", 0)),
                    "user_answer_summary": qr.get("user_answer", qr.get("answer", ""))[:200],
                    "review_comment": qr.get("review_comment", qr.get("feedback", "")),
                    "is_follow_up": qr.get("is_follow_up", False),
                })

        return {
            "id": report.id,
            "interview_id": interview_id,
            "total_score": float(report.total_score) if report.total_score else 0.0,
            "dimension_scores": dimension_scores,
            "overall_evaluation": report.summary or "",
            "question_reviews": question_reviews,
            "improvement_suggestions": report.improvement_tips or [],
            "strengths": report.strengths or [],
            "generated_at": report.created_at,
            "is_ai_generated": not report.is_degraded,
        }

    # ========== CSV 导出 ==========

    @staticmethod
    async def export_interviews_csv(
        db: AsyncSession,
        keyword: str | None = None,
        position_id: int | None = None,
        status: str | None = None,
        start_date: date | None = None,
        end_date: date | None = None,
    ) -> str:
        """导出面试记录为 CSV 字符串

        Args:
            db: 数据库会话
            keyword: 搜索关键词
            position_id: 岗位 ID 筛选
            status: 状态筛选
            start_date: 开始日期
            end_date: 结束日期

        Returns:
            CSV 格式字符串
        """
        # 获取全部符合条件的记录（不分页）
        items, _ = await AdminInterviewService.get_interviews(
            db,
            page=1,
            page_size=10000,  # 足够大的数量，实际生产环境应分批
            keyword=keyword,
            position_id=position_id,
            status=status,
            start_date=start_date,
            end_date=end_date,
        )

        output = io.StringIO()
        writer = csv.writer(output)

        # 写入表头
        writer.writerow([
            "面试ID",
            "用户ID",
            "用户昵称",
            "用户名",
            "岗位",
            "状态",
            "最终得分",
            "题目数量",
            "时长(分钟)",
            "开始时间",
            "结束时间",
            "报告状态",
        ])

        # 写入数据行
        for item in items:
            duration_minutes = ""
            if item["duration_seconds"] is not None:
                duration_minutes = round(item["duration_seconds"] / 60, 1)

            status_map = {
                "in_progress": "进行中",
                "completed": "已完成",
                "cancelled": "已取消",
                "timeout": "超时",
            }
            report_status_map = {
                "not_generated": "未生成",
                "generating": "生成中",
                "generated": "已生成",
                "failed": "生成失败",
            }

            writer.writerow([
                item["id"],
                item["user_id"],
                item["user_nickname"],
                "",  # 用户名（列表中暂无，留空）
                item["position_title"],
                status_map.get(item["status"], item["status"]),
                item["total_score"] if item["total_score"] is not None else "",
                item["question_count"],
                duration_minutes,
                item["created_at"].strftime("%Y-%m-%d %H:%M:%S") if item["created_at"] else "",
                item["completed_at"].strftime("%Y-%m-%d %H:%M:%S") if item["completed_at"] else "",
                report_status_map.get(item["report_status"], item["report_status"]),
            ])

        return output.getvalue()

    # ========== 统计：总览 ==========

    @staticmethod
    async def get_stats_overview(
        db: AsyncSession,
        start_date: date | None = None,
        end_date: date | None = None,
    ) -> dict:
        """获取面试总览统计

        Args:
            db: 数据库会话
            start_date: 统计开始日期
            end_date: 统计结束日期

        Returns:
            总览统计字典
        """
        stmt = select(InterviewSession)

        # 日期范围
        if start_date:
            start_dt = datetime.combine(start_date, datetime.min.time())
            stmt = stmt.where(InterviewSession.start_time >= start_dt)
        if end_date:
            end_dt = datetime.combine(end_date, datetime.max.time())
            stmt = stmt.where(InterviewSession.start_time <= end_dt)

        # 总面试数
        count_stmt = select(func.count()).select_from(stmt.subquery())
        total_result = await db.execute(count_stmt)
        total_interviews = total_result.scalar() or 0

        # 完成数
        completed_stmt = select(func.count()).select_from(
            stmt.where(InterviewSession.status == "已结束").subquery()
        )
        completed_result = await db.execute(completed_stmt)
        completed_count = completed_result.scalar() or 0

        # 完成率
        completion_rate = (completed_count / total_interviews * 100) if total_interviews > 0 else 0.0

        # 平均得分（仅统计已完成且有得分的）
        avg_score_stmt = select(func.avg(InterviewSession.final_score)).select_from(
            stmt.where(
                InterviewSession.status == "已结束",
                InterviewSession.final_score.isnot(None),
            ).subquery()
        )
        avg_score_result = await db.execute(avg_score_stmt)
        avg_score = avg_score_result.scalar()
        avg_score = float(avg_score) if avg_score is not None else None

        # 平均时长（仅统计已完成的）
        duration_stmt = select(
            func.avg(
                func.extract("epoch", InterviewSession.end_time - InterviewSession.start_time)
            )
        ).select_from(
            stmt.where(
                InterviewSession.status == "已结束",
                InterviewSession.end_time.isnot(None),
            ).subquery()
        )
        duration_result = await db.execute(duration_stmt)
        avg_duration = duration_result.scalar()
        avg_duration = int(avg_duration) if avg_duration is not None else None

        # 通过率（60分以上）
        pass_stmt = select(func.count()).select_from(
            stmt.where(
                InterviewSession.status == "已结束",
                InterviewSession.final_score >= 60,
            ).subquery()
        )
        pass_result = await db.execute(pass_stmt)
        pass_count = pass_result.scalar() or 0
        scored_count_stmt = select(func.count()).select_from(
            stmt.where(
                InterviewSession.status == "已结束",
                InterviewSession.final_score.isnot(None),
            ).subquery()
        )
        scored_result = await db.execute(scored_count_stmt)
        scored_count = scored_result.scalar() or 0
        pass_rate = (pass_count / scored_count * 100) if scored_count > 0 else None

        return {
            "total_interviews": total_interviews,
            "completed_count": completed_count,
            "completion_rate": round(completion_rate, 2),
            "avg_score": round(avg_score, 2) if avg_score is not None else None,
            "avg_duration": avg_duration,
            "pass_rate": round(pass_rate, 2) if pass_rate is not None else None,
        }

    # ========== 统计：趋势 ==========

    @staticmethod
    async def get_stats_trend(
        db: AsyncSession,
        days: int = 30,
    ) -> list[dict]:
        """获取面试趋势统计（按日）

        Args:
            db: 数据库会话
            days: 统计天数

        Returns:
            每日统计列表
        """
        end_date = date.today()
        start_date = end_date - timedelta(days=days - 1)

        # 生成日期列表（确保每天都有数据）
        date_list = [start_date + timedelta(days=i) for i in range(days)]

        # 按日期分组查询
        date_col = func.date(InterviewSession.start_time)
        stmt = (
            select(
                date_col.label("date"),
                func.count().label("count"),
                func.avg(InterviewSession.final_score).label("avg_score"),
                func.sum(
                    case(
                        (InterviewSession.status == "已结束", 1),
                        else_=0,
                    )
                ).label("completed_count"),
            )
            .where(InterviewSession.start_time >= datetime.combine(start_date, datetime.min.time()))
            .group_by(date_col)
            .order_by(date_col)
        )

        result = await db.execute(stmt)
        rows = result.all()

        # 构建日期 -> 数据映射
        data_map = {}
        for row in rows:
            row_date = row.date
            if isinstance(row_date, str):
                row_date = date.fromisoformat(row_date)
            elif hasattr(row_date, "date"):
                row_date = row_date.date()
            count = row.count or 0
            completed = row.completed_count or 0
            completion_rate = (completed / count * 100) if count > 0 else 0.0
            data_map[row_date] = {
                "count": count,
                "avg_score": float(row.avg_score) if row.avg_score is not None else None,
                "completion_rate": round(completion_rate, 2),
            }

        # 填充所有日期
        daily_stats = []
        for d in date_list:
            data = data_map.get(d, {"count": 0, "avg_score": None, "completion_rate": 0.0})
            daily_stats.append({
                "date": d,
                "count": data["count"],
                "avg_score": round(data["avg_score"], 2) if data["avg_score"] is not None else None,
                "completion_rate": data["completion_rate"],
            })

        return daily_stats

    # ========== 统计：按岗位 ==========

    @staticmethod
    async def get_stats_by_position(
        db: AsyncSession,
        start_date: date | None = None,
        end_date: date | None = None,
        top_n: int = 10,
    ) -> list[dict]:
        """按岗位统计面试数据

        Args:
            db: 数据库会话
            start_date: 统计开始日期
            end_date: 统计结束日期
            top_n: 返回前 N 个岗位

        Returns:
            岗位统计列表
        """
        stmt = (
            select(
                Position.id.label("position_id"),
                Position.title.label("position_title"),
                func.count(InterviewSession.id).label("interview_count"),
                func.sum(
                    case(
                        (InterviewSession.status == "已结束", 1),
                        else_=0,
                    )
                ).label("completed_count"),
                func.avg(InterviewSession.final_score).label("avg_score"),
            )
            .join(Position, InterviewSession.position_id == Position.id)
            .group_by(Position.id, Position.title)
        )

        # 日期范围
        if start_date:
            start_dt = datetime.combine(start_date, datetime.min.time())
            stmt = stmt.where(InterviewSession.start_time >= start_dt)
        if end_date:
            end_dt = datetime.combine(end_date, datetime.max.time())
            stmt = stmt.where(InterviewSession.start_time <= end_dt)

        # 按面试次数降序
        stmt = stmt.order_by(desc("interview_count")).limit(top_n)

        result = await db.execute(stmt)
        rows = result.all()

        items = []
        for row in rows:
            count = row.interview_count or 0
            completed = row.completed_count or 0
            completion_rate = (completed / count * 100) if count > 0 else 0.0
            items.append({
                "position_id": row.position_id,
                "position_title": row.position_title,
                "interview_count": count,
                "completion_rate": round(completion_rate, 2),
                "avg_score": round(float(row.avg_score), 2) if row.avg_score is not None else None,
            })

        return items

    # ========== 统计：得分分布 ==========

    @staticmethod
    async def get_score_distribution(
        db: AsyncSession,
        start_date: date | None = None,
        end_date: date | None = None,
        position_id: int | None = None,
    ) -> dict:
        """获取得分分布统计

        Args:
            db: 数据库会话
            start_date: 统计开始日期
            end_date: 统计结束日期
            position_id: 按岗位筛选

        Returns:
            得分分布字典
        """
        # 定义区间
        buckets_def = [
            ("0-59", 0, 59),
            ("60-69", 60, 69),
            ("70-79", 70, 79),
            ("80-89", 80, 89),
            ("90-100", 90, 100),
        ]

        stmt = select(InterviewSession).where(
            InterviewSession.status == "已结束",
            InterviewSession.final_score.isnot(None),
        )

        # 日期范围
        if start_date:
            start_dt = datetime.combine(start_date, datetime.min.time())
            stmt = stmt.where(InterviewSession.start_time >= start_dt)
        if end_date:
            end_dt = datetime.combine(end_date, datetime.max.time())
            stmt = stmt.where(InterviewSession.start_time <= end_dt)

        # 岗位筛选
        if position_id is not None:
            stmt = stmt.where(InterviewSession.position_id == position_id)

        # 总数
        count_stmt = select(func.count()).select_from(stmt.subquery())
        total_result = await db.execute(count_stmt)
        total_count = total_result.scalar() or 0

        # 各区间计数
        buckets = []
        for range_name, min_val, max_val in buckets_def:
            bucket_stmt = select(func.count()).select_from(
                stmt.where(
                    InterviewSession.final_score >= min_val,
                    InterviewSession.final_score <= max_val,
                ).subquery()
            )
            bucket_result = await db.execute(bucket_stmt)
            count = bucket_result.scalar() or 0
            percentage = (count / total_count * 100) if total_count > 0 else 0.0
            buckets.append({
                "range": range_name,
                "count": count,
                "percentage": round(percentage, 2),
            })

        return {
            "total_count": total_count,
            "buckets": buckets,
        }

    # ========== 操作日志 ==========

    @staticmethod
    async def log_operation(
        db: AsyncSession,
        admin_id: int,
        operation_type: str,
        target_type: str,
        target_id: int | None = None,
        detail: dict | None = None,
        ip_address: str | None = None,
        user_agent: str | None = None,
    ) -> None:
        """记录操作日志

        Args:
            db: 数据库会话
            admin_id: 操作人 ID
            operation_type: 操作类型
            target_type: 操作对象类型
            target_id: 操作对象 ID
            detail: 操作详情
            ip_address: 操作 IP
            user_agent: 浏览器 UA
        """
        try:
            detail_str = json.dumps(detail, ensure_ascii=False) if detail else None
            log = OperationLog(
                admin_id=admin_id,
                operation_type=operation_type,
                target_type=target_type,
                target_id=target_id,
                detail=detail_str,
                ip_address=ip_address,
                user_agent=user_agent,
            )
            db.add(log)
            await db.flush()
        except Exception as e:
            # 操作日志记录失败不影响主流程
            logger.warning(f"记录操作日志失败: {e}")
