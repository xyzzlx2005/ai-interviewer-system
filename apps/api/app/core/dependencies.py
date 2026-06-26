"""FastAPI 依赖注入：认证与权限

设计要点（backend-design.md §8.4 / §8.7）：
- get_current_user: JWT 认证依赖，返回 CurrentUser 对象
- get_current_admin: 管理员权限依赖，验证 role == "admin"
- JWT 滑动续期：剩余 <3 天时在 X-New-Token 响应头返回新 Token
- admin 账号不存数据库，通过 .env 配置识别
"""

from dataclasses import dataclass
from datetime import datetime

from fastapi import Depends, Response
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import settings
from app.core.database import get_db
from app.core.exceptions import (
    auth_forbidden,
    auth_token_expired,
    auth_token_invalid,
    auth_token_missing,
)
from app.core.logging import logger
from app.core.security import check_token_renewal, decode_token
from app.models.user import User
from app.services.auth_service import AuthService

# Bearer Token 认证方案（auto_error=False 以便自定义错误响应）
bearer_scheme = HTTPBearer(auto_error=False)


@dataclass
class CurrentUser:
    """当前用户信息（统一处理 user/admin 两种角色）

    admin 账号不存数据库，通过 .env 配置填充虚拟信息。
    """

    user_id: int  # admin 用 0
    role: str  # "user" 或 "admin"
    username: str | None = None
    email: str | None = None
    nickname: str | None = None
    avatar_url: str | None = None
    created_at: datetime | None = None

    @property
    def is_admin(self) -> bool:
        return self.role == "admin"


async def get_current_user(
    response: Response,
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer_scheme),
    db: AsyncSession = Depends(get_db),
) -> CurrentUser:
    """JWT 认证依赖：校验 Token 并返回当前用户

    流程：
    1. 从 Authorization header 提取 Bearer Token
    2. 解码 JWT，获取 user_id 和 role
    3. 如果 role == "admin"，返回 .env 配置的 admin 信息
    4. 如果 role == "user"，从数据库查询用户信息
    5. 检查 Token 续期：剩余 <3 天时设置 X-New-Token 响应头

    Raises:
        AppException(AUTH_001): Token 缺失
        AppException(AUTH_002): Token 无效
        AppException(AUTH_003): Token 已过期
        AppException(NOT_FOUND_001): 用户不存在
    """
    # 1. 检查 Token 是否存在
    if credentials is None or not credentials.credentials:
        raise auth_token_missing()

    token = credentials.credentials

    # 2. 解码 JWT
    try:
        payload = decode_token(token)
    except Exception as e:
        # 区分过期和无效
        from jose.exceptions import ExpiredSignatureError

        if isinstance(e, ExpiredSignatureError):
            raise auth_token_expired()
        raise auth_token_invalid()

    user_id_str = payload.get("sub")
    role = payload.get("role", "user")

    if not user_id_str:
        raise auth_token_invalid()

    try:
        user_id = int(user_id_str)
    except (ValueError, TypeError):
        raise auth_token_invalid()

    # 3. 检查 Token 续期（滑动窗口）
    new_token = check_token_renewal(payload)
    if new_token:
        response.headers["X-New-Token"] = new_token
        logger.debug(f"Token 续期: user_id={user_id}, role={role}")

    # 4. 返回用户信息
    if role == "admin":
        # admin 账号不查数据库，从 .env 配置返回
        return CurrentUser(
            user_id=0,
            role="admin",
            username=settings.ADMIN_USERNAME,
            nickname="管理员",
        )

    # 5. 普通用户：从数据库查询
    user: User = await AuthService.get_user_by_id(db, user_id)
    return CurrentUser(
        user_id=user.id,
        role="user",
        username=user.username,
        email=user.email,
        nickname=user.nickname,
        avatar_url=user.avatar_url,
        created_at=user.created_at,
    )


async def get_current_admin(
    current_user: CurrentUser = Depends(get_current_user),
) -> CurrentUser:
    """管理员权限依赖：验证当前用户是否为 admin

    Raises:
        AppException(AUTH_005): 权限不足
    """
    if not current_user.is_admin:
        raise auth_forbidden()
    return current_user
