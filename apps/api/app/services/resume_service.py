"""简历服务层

职责（backend-design.md §3.2 / §4.2）：
- 获取当前用户简历（404 if 不存在）
- Upsert 简历（有则更新，无则创建）
- 简历更新后异步触发 FAISS 向量索引更新
- 日志中禁止打印简历文本（P-07）

分层规范：
- Service 层做归属校验（user_id 匹配）
- Service 层不直接返回 HTTP 响应，通过 raise AppException 传递错误
"""

import asyncio

from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.exceptions import not_found_resume
from app.core.logging import logger
from app.models.resume import Resume
from app.models.user import User


class ResumeService:
    """简历服务"""

    @staticmethod
    async def get_resume_by_user_id(db: AsyncSession, user_id: int) -> Resume:
        """获取用户简历

        Args:
            db: 数据库会话
            user_id: 用户 ID

        Returns:
            Resume 对象

        Raises:
            AppException(NOT_FOUND_002): 简历不存在
        """
        result = await db.execute(select(Resume).where(Resume.user_id == user_id))
        resume = result.scalar_one_or_none()
        if resume is None:
            raise not_found_resume()
        return resume

    @staticmethod
    async def upsert_resume(
        db: AsyncSession,
        user_id: int,
        education: str,
        project_exp: str,
        skills: str,
        awards: str | None = None,
    ) -> Resume:
        """Upsert 简历（有则更新，无则创建）

        使用"先查后写 + 异常兜底"模式处理并发场景：
        1. 先查询是否存在
        2. 不存在则 INSERT，捕获 IntegrityError 作为并发兜底
        3. 存在则 UPDATE

        Args:
            db: 数据库会话
            user_id: 用户 ID
            education: 教育背景
            project_exp: 项目经历
            skills: 技能特长
            awards: 获奖情况（可选）

        Returns:
            创建或更新后的 Resume 对象
        """
        # 1. 先查询是否存在
        result = await db.execute(select(Resume).where(Resume.user_id == user_id))
        resume = result.scalar_one_or_none()

        if resume is None:
            # 2. 不存在，尝试 INSERT
            resume = Resume(
                user_id=user_id,
                education=education,
                project_exp=project_exp,
                skills=skills,
                awards=awards,
            )
            db.add(resume)
            try:
                await db.flush()
                await db.refresh(resume)
                logger.info(f"简历创建成功: resume_id={resume.id}, user_id={user_id}")
            except IntegrityError:
                # 3. 并发场景兜底：另一个请求已创建，回滚后重新查询并更新
                await db.rollback()
                result = await db.execute(select(Resume).where(Resume.user_id == user_id))
                resume = result.scalar_one()
                resume.education = education
                resume.project_exp = project_exp
                resume.skills = skills
                if awards is not None:
                    resume.awards = awards
                await db.flush()
                await db.refresh(resume)
                logger.info(f"简历并发更新完成: resume_id={resume.id}, user_id={user_id}")
        else:
            # 4. 存在，直接 UPDATE
            resume.education = education
            resume.project_exp = project_exp
            resume.skills = skills
            if awards is not None:
                resume.awards = awards
            await db.flush()
            await db.refresh(resume)
            logger.info(f"简历更新成功: resume_id={resume.id}, user_id={user_id}")

        # 异步触发 FAISS 索引更新（不阻塞当前请求）
        task = asyncio.create_task(_trigger_vector_index_update(user_id, resume.id))
        task.add_done_callback(_log_task_exception)

        return resume


def _log_task_exception(task: asyncio.Task) -> None:
    """后台任务异常回调

    捕获 asyncio.create_task 创建的后台任务异常，避免静默丢失。
    """
    if task.exception():
        logger.error(
            f"后台任务异常: {task.exception()}",
            exc_info=task.exception(),
        )


async def _trigger_vector_index_update(user_id: int, resume_id: int) -> None:
    """异步触发 FAISS 向量索引更新

    设计说明（backend-design.md §10.3）：
    - 简历更新后异步执行，不阻塞用户请求
    - 调用 VectorService.update_resume_vector() 重建索引
    - 异常不向上抛出（后台任务），仅记录错误日志
    - 日志脱敏（P-07）：不打印简历内容，仅打印 user_id 和 resume_id
    """
    try:
        logger.info(f"触发 FAISS 索引更新: user_id={user_id}, resume_id={resume_id}")
        from app.core.database import async_session
        from app.services.vector_service import VectorService

        async with async_session() as db:
            await VectorService.update_resume_vector(db, user_id)
    except Exception as e:
        # 后台任务异常不影响用户请求，仅记录错误
        logger.error(
            f"FAISS 索引更新失败: user_id={user_id}, resume_id={resume_id}, "
            f"error={type(e).__name__}"
        )


async def get_user_with_resume(db: AsyncSession, user_id: int) -> User:
    """辅助函数：获取用户（含简历归属校验，供其他模块复用）

    Raises:
        AppException(NOT_FOUND_001): 用户不存在
    """
    from app.services.auth_service import AuthService

    return await AuthService.get_user_by_id(db, user_id)
