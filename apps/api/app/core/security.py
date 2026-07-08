"""安全工具：JWT + bcrypt（异步版本）

设计要点（backend-design.md §8.3 / §8.4）：
- bcrypt 是 CPU 密集型操作，用 asyncio.to_thread() 包装，避免阻塞事件循环
- JWT 有效期 7 天，payload 含 sub(user_id) + role(user/admin/super_admin)
- 滑动窗口续期：剩余有效期 < 3 天时，自动生成新 Token
- salt rounds=12（passlib 默认值，显式声明）
"""

import asyncio
from datetime import UTC, datetime, timedelta

from jose import jwt
from passlib.context import CryptContext

from app.core.config import settings

# 密码哈希上下文（bcrypt，salt rounds=12）
pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto", bcrypt__rounds=12)


async def get_password_hash(password: str) -> str:
    """异步生成密码哈希（线程池执行，不阻塞事件循环）"""
    return await asyncio.to_thread(pwd_context.hash, password)


async def verify_password(plain_password: str, hashed_password: str) -> bool:
    """异步验证密码（线程池执行，不阻塞事件循环）"""
    return await asyncio.to_thread(pwd_context.verify, plain_password, hashed_password)


def create_access_token(
    user_id: int,
    role: str = "user",
    expires_delta: timedelta | None = None,
) -> str:
    """创建 JWT Token

    Args:
        user_id: 用户 ID
        role: 角色（user/admin/super_admin）
        expires_delta: 自定义过期时间（可选，默认 7 天）

    Returns:
        JWT Token 字符串
    """
    if expires_delta:
        expire = datetime.now(UTC) + expires_delta
    else:
        expire = datetime.now(UTC) + timedelta(days=settings.ACCESS_TOKEN_EXPIRE_DAYS)

    payload = {
        "sub": str(user_id),
        "role": role,
        "exp": expire,
    }
    return jwt.encode(payload, settings.SECRET_KEY, algorithm=settings.ALGORITHM)


def decode_token(token: str) -> dict:
    """解码 JWT Token

    Returns:
        payload 字典

    Raises:
        ExpiredSignatureError: Token 已过期
        JWTError: Token 无效（签名错误/格式错误等）
    """
    return jwt.decode(token, settings.SECRET_KEY, algorithms=[settings.ALGORITHM])


def check_token_renewal(payload: dict) -> str | None:
    """检查 Token 是否需要续期（滑动窗口）

    如果 Token 剩余有效期 < TOKEN_RENEW_THRESHOLD_DAYS 天，生成新 Token。

    Args:
        payload: JWT payload 字典

    Returns:
        新的 JWT Token（需要续期时），或 None（不需要续期）
    """
    exp = payload.get("exp")
    if exp is None:
        return None

    now = datetime.now(UTC)
    expire_time = datetime.fromtimestamp(exp, tz=UTC)
    remaining = expire_time - now

    if remaining < timedelta(days=settings.TOKEN_RENEW_THRESHOLD_DAYS):
        # 需要续期：从 payload 中提取 user_id 和 role，生成新 Token
        user_id_str = payload.get("sub")
        role = payload.get("role", "user")
        if user_id_str:
            try:
                user_id = int(user_id_str)
                return create_access_token(user_id, role)
            except (ValueError, TypeError):
                return None
    return None
