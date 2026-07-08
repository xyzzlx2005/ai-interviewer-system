"""运营后台-管理员管理服务层

职责：
- 管理员账号 CRUD
- 角色管理（super_admin/admin/editor）
- 账号启用/禁用
- 密码重置
- 操作日志记录

设计要点：
- 管理员存储在 users 表中，role 字段标识角色
- 超级管理员拥有最高权限
- 不能修改/禁用自己的账号
- 密码重置生成随机密码并返回
"""

import json
import secrets
import string

from sqlalchemy import desc, func, or_, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.exceptions import (
    AppException,
    ErrorCode,
    auth_forbidden,
    not_found_user,
    param_duplicate,
    param_invalid,
)
from app.core.logging import logger
from app.core.security import get_password_hash
from app.models.operation_log import OperationLog
from app.models.user import User

VALID_ROLES = {"super_admin", "admin", "editor"}


class AdminManagementService:
    """运营后台管理员管理服务"""

    # ========== 查询方法 ==========

    @staticmethod
    async def get_admin_list(
        db: AsyncSession,
        page: int = 1,
        page_size: int = 20,
        keyword: str | None = None,
        role: str | None = None,
        status: str | None = None,
    ) -> tuple[list[User], int]:
        """获取管理员列表（分页 + 筛选）

        Args:
            db: 数据库会话
            page: 页码
            page_size: 每页数量
            keyword: 搜索关键词（用户名/昵称）
            role: 按角色筛选
            status: 按状态筛选（active/disabled）

        Returns:
            (管理员列表, 总数)
        """
        stmt = select(User).where(User.role.in_(["super_admin", "admin", "editor"]))

        # 关键词搜索
        if keyword:
            keyword_pattern = f"%{keyword}%"
            stmt = stmt.where(
                or_(
                    User.username.ilike(keyword_pattern),
                    User.nickname.ilike(keyword_pattern),
                )
            )

        # 角色筛选
        if role:
            if role not in VALID_ROLES:
                raise param_invalid("role", f"无效的角色: {role}")
            stmt = stmt.where(User.role == role)

        # 状态筛选
        if status:
            if status == "active":
                stmt = stmt.where(User.is_active.is_(True))
            elif status == "disabled":
                stmt = stmt.where(User.is_active.is_(False))
            else:
                raise param_invalid("status", f"无效的状态: {status}")

        # 统计总数
        count_stmt = select(func.count()).select_from(stmt.subquery())
        total_result = await db.execute(count_stmt)
        total = total_result.scalar() or 0

        # 排序 + 分页
        stmt = stmt.order_by(desc(User.created_at), desc(User.id)).offset(
            (page - 1) * page_size
        ).limit(page_size)

        result = await db.execute(stmt)
        admins = list(result.scalars().all())

        return admins, total

    @staticmethod
    async def get_admin_by_id(db: AsyncSession, admin_id: int) -> User | None:
        """根据 ID 获取管理员（内部方法）"""
        result = await db.execute(
            select(User).where(
                User.id == admin_id,
                User.role.in_(["super_admin", "admin", "editor"]),
            )
        )
        return result.scalar_one_or_none()

    # ========== 创建方法 ==========

    @staticmethod
    async def create_admin(
        db: AsyncSession,
        username: str,
        nickname: str,
        email: str | None = None,
        role: str = "admin",
        admin_id: int = 0,
    ) -> tuple[User, str]:
        """创建管理员账号

        Args:
            db: 数据库会话
            username: 用户名
            nickname: 昵称
            email: 邮箱
            role: 角色
            admin_id: 操作人 ID

        Returns:
            (创建的管理员对象, 初始密码)

        Raises:
            AppException(PARAM_004): 用户名已存在
            AppException(PARAM_002): 角色无效
        """
        if role not in VALID_ROLES:
            raise param_invalid("role", f"无效的角色: {role}")

        # 检查用户名是否已存在
        existing = await db.execute(
            select(User).where(User.username == username)
        )
        if existing.scalar_one_or_none():
            raise param_duplicate("username")

        # 生成随机初始密码（12位，含大小写字母和数字）
        initial_password = AdminManagementService._generate_password(12)
        hashed_password = await get_password_hash(initial_password)

        admin = User(
            username=username,
            nickname=nickname,
            email=email,
            hashed_password=hashed_password,
            role=role,
            is_active=True,
        )
        db.add(admin)
        await db.flush()
        await db.refresh(admin)

        # 记录操作日志
        await AdminManagementService._log_operation(
            db,
            admin_id=admin_id,
            operation_type="create",
            target_type="admin",
            target_id=admin.id,
            detail={"username": username, "role": role},
        )

        return admin, initial_password

    # ========== 更新方法 ==========

    @staticmethod
    async def update_admin_role(
        db: AsyncSession,
        target_admin_id: int,
        new_role: str,
        current_admin_id: int = 0,
    ) -> None:
        """修改管理员角色

        Args:
            db: 数据库会话
            target_admin_id: 目标管理员 ID
            new_role: 新角色
            current_admin_id: 当前操作人 ID

        Raises:
            AppException(NOT_FOUND_001): 管理员不存在
            AppException(PARAM_002): 不能修改自己的角色 / 角色无效
        """
        if new_role not in VALID_ROLES:
            raise param_invalid("role", f"无效的角色: {new_role}")

        if target_admin_id == current_admin_id:
            raise AppException(
                ErrorCode.PARAM_002,
                message="不能修改自己的角色",
                details={"admin_id": target_admin_id},
            )

        admin = await AdminManagementService.get_admin_by_id(db, target_admin_id)
        if admin is None:
            raise not_found_user()

        old_role = admin.role
        admin.role = new_role
        await db.flush()

        # 记录操作日志
        await AdminManagementService._log_operation(
            db,
            admin_id=current_admin_id,
            operation_type="update",
            target_type="admin",
            target_id=target_admin_id,
            detail={"field": "role", "old": old_role, "new": new_role},
        )

    @staticmethod
    async def update_admin_status(
        db: AsyncSession,
        target_admin_id: int,
        is_active: bool,
        current_admin_id: int = 0,
    ) -> None:
        """启用/禁用管理员账号

        Args:
            db: 数据库会话
            target_admin_id: 目标管理员 ID
            is_active: 是否启用
            current_admin_id: 当前操作人 ID

        Raises:
            AppException(NOT_FOUND_001): 管理员不存在
            AppException(PARAM_002): 不能禁用自己
        """
        if target_admin_id == current_admin_id:
            raise AppException(
                ErrorCode.PARAM_002,
                message="不能禁用自己的账号",
                details={"admin_id": target_admin_id},
            )

        admin = await AdminManagementService.get_admin_by_id(db, target_admin_id)
        if admin is None:
            raise not_found_user()

        old_status = "active" if admin.is_active else "disabled"
        admin.is_active = is_active
        await db.flush()

        new_status = "active" if is_active else "disabled"

        # 记录操作日志
        await AdminManagementService._log_operation(
            db,
            admin_id=current_admin_id,
            operation_type="update",
            target_type="admin",
            target_id=target_admin_id,
            detail={"field": "status", "old": old_status, "new": new_status},
        )

    @staticmethod
    async def reset_admin_password(
        db: AsyncSession,
        target_admin_id: int,
        current_admin_id: int = 0,
    ) -> str:
        """重置管理员密码

        Args:
            db: 数据库会话
            target_admin_id: 目标管理员 ID
            current_admin_id: 当前操作人 ID

        Returns:
            新生成的随机密码

        Raises:
            AppException(NOT_FOUND_001): 管理员不存在
            AppException(PARAM_002): 不能重置自己的密码
        """
        if target_admin_id == current_admin_id:
            raise AppException(
                ErrorCode.PARAM_002,
                message="不能重置自己的密码",
                details={"admin_id": target_admin_id},
            )

        admin = await AdminManagementService.get_admin_by_id(db, target_admin_id)
        if admin is None:
            raise not_found_user()

        # 生成新的随机密码
        new_password = AdminManagementService._generate_password(12)
        hashed_password = await get_password_hash(new_password)
        admin.hashed_password = hashed_password
        await db.flush()

        # 记录操作日志
        await AdminManagementService._log_operation(
            db,
            admin_id=current_admin_id,
            operation_type="reset_password",
            target_type="admin",
            target_id=target_admin_id,
            detail={"username": admin.username},
        )

        return new_password

    # ========== 辅助方法 ==========

    @staticmethod
    def _generate_password(length: int = 12) -> str:
        """生成随机密码

        包含大小写字母和数字，确保至少有一个大写、小写和数字。
        """
        if length < 8:
            length = 8

        alphabet = string.ascii_letters + string.digits
        while True:
            password = "".join(secrets.choice(alphabet) for _ in range(length))
            # 确保至少有一个大写、一个小写、一个数字
            if (
                any(c.isupper() for c in password)
                and any(c.islower() for c in password)
                and any(c.isdigit() for c in password)
            ):
                return password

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

    @staticmethod
    def require_super_admin(role: str) -> None:
        """验证是否为超级管理员

        Raises:
            AppException(AUTH_005): 权限不足
        """
        if role != "super_admin":
            raise auth_forbidden()
