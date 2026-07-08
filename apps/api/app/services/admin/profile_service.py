"""运营后台-个人中心服务层

职责：
- 获取当前管理员个人信息
- 更新个人信息（昵称、邮箱、头像）
- 修改密码（验证原密码）
- 获取我的操作日志

设计要点：
- 基于当前登录管理员身份操作
- 修改密码需验证原密码
- 操作日志只返回当前管理员的记录
"""

import json

from sqlalchemy import desc, func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.exceptions import (
    AppException,
    ErrorCode,
    auth_invalid_credentials,
    not_found_user,
    param_invalid,
)
from app.core.logging import logger
from app.core.security import get_password_hash, verify_password
from app.models.operation_log import OperationLog
from app.models.user import User


class AdminProfileService:
    """运营后台个人中心服务"""

    # ========== 个人信息 ==========

    @staticmethod
    async def get_current_admin_profile(
        db: AsyncSession, admin_id: int
    ) -> User:
        """获取当前管理员的个人信息

        Args:
            db: 数据库会话
            admin_id: 管理员 ID

        Returns:
            用户对象

        Raises:
            AppException(NOT_FOUND_001): 用户不存在
        """
        result = await db.execute(
            select(User).where(User.id == admin_id)
        )
        user = result.scalar_one_or_none()
        if user is None:
            raise not_found_user()
        return user

    @staticmethod
    async def update_admin_profile(
        db: AsyncSession,
        admin_id: int,
        nickname: str | None = None,
        email: str | None = None,
        avatar_url: str | None = None,
    ) -> User:
        """更新管理员个人信息

        Args:
            db: 数据库会话
            admin_id: 管理员 ID
            nickname: 新昵称
            email: 新邮箱
            avatar_url: 新头像 URL

        Returns:
            更新后的用户对象

        Raises:
            AppException(NOT_FOUND_001): 用户不存在
        """
        user = await AdminProfileService.get_current_admin_profile(db, admin_id)

        updated_fields: list[str] = []

        if nickname is not None and nickname != user.nickname:
            user.nickname = nickname
            updated_fields.append("nickname")

        if email is not None and email != user.email:
            # 检查邮箱是否被其他用户使用
            if email:
                existing = await db.execute(
                    select(User).where(
                        User.email == email,
                        User.id != admin_id,
                    )
                )
                if existing.scalar_one_or_none():
                    raise AppException(
                        ErrorCode.PARAM_004,
                        message="邮箱已被使用",
                        details={"email": email},
                    )
            user.email = email
            updated_fields.append("email")

        if avatar_url is not None and avatar_url != user.avatar_url:
            user.avatar_url = avatar_url
            updated_fields.append("avatar_url")

        if updated_fields:
            await db.flush()
            await db.refresh(user)

            # 记录操作日志
            await AdminProfileService._log_operation(
                db,
                admin_id=admin_id,
                operation_type="update",
                target_type="profile",
                target_id=admin_id,
                detail={"fields": updated_fields},
            )

        return user

    @staticmethod
    async def change_password(
        db: AsyncSession,
        admin_id: int,
        old_password: str,
        new_password: str,
    ) -> None:
        """修改密码

        Args:
            db: 数据库会话
            admin_id: 管理员 ID
            old_password: 原密码
            new_password: 新密码

        Raises:
            AppException(NOT_FOUND_001): 用户不存在
            AppException(AUTH_004): 原密码错误
            AppException(PARAM_002): 新密码不符合要求
        """
        user = await AdminProfileService.get_current_admin_profile(db, admin_id)

        # 验证原密码
        if not user.hashed_password:
            raise auth_invalid_credentials()

        is_valid = await verify_password(old_password, user.hashed_password)
        if not is_valid:
            raise auth_invalid_credentials()

        # 校验新密码长度
        if len(new_password) < 8:
            raise param_invalid("new_password", "密码长度不能少于8位")

        # 更新密码
        hashed_new_password = await get_password_hash(new_password)
        user.hashed_password = hashed_new_password
        await db.flush()

        # 记录操作日志
        await AdminProfileService._log_operation(
            db,
            admin_id=admin_id,
            operation_type="update",
            target_type="password",
            target_id=admin_id,
            detail={"action": "change_password"},
        )

    # ========== 操作日志 ==========

    @staticmethod
    async def get_my_operation_logs(
        db: AsyncSession,
        admin_id: int,
        page: int = 1,
        page_size: int = 20,
        operation_type: str | None = None,
    ) -> tuple[list[OperationLog], int]:
        """获取我的操作日志（分页）

        Args:
            db: 数据库会话
            admin_id: 管理员 ID
            page: 页码
            page_size: 每页数量
            operation_type: 按操作类型筛选

        Returns:
            (日志列表, 总数)
        """
        stmt = select(OperationLog).where(OperationLog.admin_id == admin_id)

        if operation_type:
            stmt = stmt.where(OperationLog.operation_type == operation_type)

        # 统计总数
        count_stmt = select(func.count()).select_from(stmt.subquery())
        total_result = await db.execute(count_stmt)
        total = total_result.scalar() or 0

        # 排序 + 分页
        stmt = stmt.order_by(desc(OperationLog.created_at)).offset(
            (page - 1) * page_size
        ).limit(page_size)

        result = await db.execute(stmt)
        logs = list(result.scalars().all())

        return logs, total

    # ========== 辅助方法 ==========

    @staticmethod
    async def _log_operation(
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

        操作日志记录失败不影响主流程。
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
            logger.warning(f"记录操作日志失败: {e}")
