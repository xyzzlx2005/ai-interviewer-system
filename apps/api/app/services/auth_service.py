"""认证服务层

职责（backend-design.md §3.1）：
- 用户注册（用户名+密码，bcrypt 异步哈希）
- 用户登录（用户名+密码 / 后台固定账号识别）
- 微信授权登录（code2session，首次自动创建用户）
- 用户信息查询

分层规范：
- Service 层不直接返回 HTTP 响应，通过 raise AppException 传递错误
- 归属校验在 Service 层做（本模块不涉及，但 get_user_by_id 供其他模块调用）
"""

from dataclasses import dataclass

import httpx
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import settings
from app.core.exceptions import (
    AppException,
    auth_invalid_credentials,
    auth_user_disabled,
    auth_wx_login_failed,
    not_found_user,
    param_duplicate,
)
from app.core.logging import logger
from app.core.security import get_password_hash, verify_password
from app.models.user import User

# 微信 code2session 接口地址
WX_CODE2SESSION_URL = "https://api.weixin.qq.com/sns/jscode2session"


@dataclass
class AuthResult:
    """认证结果（登录成功后返回，统一处理 user/admin 两种角色）

    说明：
    - admin 账号现在存储在 users 表中，role="admin"
    - 保留 .env 虚拟账号作为 fallback（向后兼容）
    """

    user_id: int  # admin 也有真实的 user_id（存在数据库中）
    role: str  # "user" 或 "admin"
    username: str | None
    nickname: str


class AuthService:
    """认证服务"""

    @staticmethod
    async def register_user(
        db: AsyncSession,
        username: str,
        password: str,
        nickname: str | None = None,
    ) -> User:
        """用户名+密码注册

        Args:
            db: 数据库会话
            username: 用户名（3-20字符，已由 Schema 校验）
            password: 明文密码（≥6位，已由 Schema 校验）
            nickname: 昵称（可选，默认使用用户名）

        Returns:
            创建的 User 对象

        Raises:
            AppException(PARAM_004): 用户名已存在
        """
        # 检查用户名是否已存在
        result = await db.execute(select(User).where(User.username == username))
        if result.scalar_one_or_none() is not None:
            raise param_duplicate("username")

        # 检查是否与 admin 账号冲突
        if settings.ADMIN_USERNAME and username == settings.ADMIN_USERNAME:
            raise param_duplicate("username")

        # bcrypt 异步哈希（CPU 密集型，丢线程池）
        hashed_password = await get_password_hash(password)

        # 创建用户
        user = User(
            username=username,
            hashed_password=hashed_password,
            nickname=nickname or username,
        )
        db.add(user)
        await db.flush()  # 获取自增 ID
        await db.refresh(user)

        logger.info(f"用户注册成功: user_id={user.id}, username={username}")
        return user

    @staticmethod
    async def update_last_login(
        db: AsyncSession,
        user_id: int,
        ip_address: str | None = None,
    ) -> None:
        """更新用户最后登录时间和 IP

        Args:
            db: 数据库会话
            user_id: 用户 ID
            ip_address: 登录 IP 地址
        """
        if user_id <= 0:
            return

        from datetime import UTC, datetime

        result = await db.execute(select(User).where(User.id == user_id))
        user = result.scalar_one_or_none()
        if user:
            user.last_login_at = datetime.now(UTC)
            user.last_login_ip = ip_address
            await db.flush()

    @staticmethod
    async def authenticate_user(
        db: AsyncSession,
        username: str,
        password: str,
    ) -> AuthResult:
        """用户名密码登录（优先数据库 role 方案，.env 虚拟账号为 fallback）

        逻辑顺序：
        1. 查 users 表，根据 username 查找用户
        2. 如果找到且 role in (admin/super_admin)，返回管理员认证结果
        3. 如果找到且 role == "user" 且 is_active，返回 user 认证结果
        4. 如果没找到，检查是否匹配 .env 中的虚拟 admin 账号（向后兼容）
        5. 都不匹配则返回认证失败

        Args:
            db: 数据库会话
            username: 用户名
            password: 明文密码

        Returns:
            AuthResult 认证结果

        Raises:
            AppException(AUTH_004): 用户名或密码错误
            AppException(AUTH_007): 账号已被禁用
        """
        # 1. 查 users 表
        result = await db.execute(select(User).where(User.username == username))
        user = result.scalar_one_or_none()

        if user is not None and user.hashed_password is not None:
            # 异步验证密码
            is_valid = await verify_password(password, user.hashed_password)
            if not is_valid:
                logger.warning(f"用户登录失败: 密码错误, username={username}")
                raise auth_invalid_credentials()

            # 检查账号是否被禁用
            if not user.is_active:
                logger.warning(f"用户登录失败: 账号已禁用, user_id={user.id}, username={username}")
                raise auth_user_disabled()

            role = user.role or "user"
            logger.info(f"用户登录成功: user_id={user.id}, username={username}, role={role}")
            return AuthResult(
                user_id=user.id,
                role=role,
                username=user.username,
                nickname=user.nickname,
            )

        # 2. Fallback: .env 虚拟 admin 账号（向后兼容，仅当数据库中无 admin 时使用）
        if settings.ADMIN_USERNAME and username == settings.ADMIN_USERNAME:
            if not settings.ADMIN_PASSWORD_HASH:
                logger.error("ADMIN_PASSWORD_HASH 未配置，无法登录后台账号")
                raise auth_invalid_credentials()

            is_valid = await verify_password(password, settings.ADMIN_PASSWORD_HASH)
            if not is_valid:
                logger.warning(f"后台虚拟账号登录失败: 密码错误, username={username}")
                raise auth_invalid_credentials()

            logger.info(f"后台虚拟账号登录成功（fallback）: username={username}")
            return AuthResult(
                user_id=0,
                role="super_admin",
                username=username,
                nickname="超级管理员",
            )

        # 3. 都不匹配
        raise auth_invalid_credentials()

    @staticmethod
    async def wx_login(db: AsyncSession, code: str) -> AuthResult:
        """微信小程序授权登录

        流程：
        1. 调用微信 code2session 接口换取 openid
        2. 根据 openid 查找用户，不存在则自动创建（nickname 默认"微信用户"）
        3. 返回认证结果

        Args:
            db: 数据库会话
            code: 小程序 wx.login() 获取的 code

        Returns:
            AuthResult 认证结果

        Raises:
            AppException(AUTH_006): 微信登录失败（code 无效/接口错误/配置缺失）
        """
        # 检查微信配置
        if not settings.WECHAT_APPID or not settings.WECHAT_SECRET:
            logger.error("微信配置缺失: WECHAT_APPID 或 WECHAT_SECRET 未设置")
            raise auth_wx_login_failed("微信登录未配置")

        # 调用微信 code2session 接口（超时 3 秒，失败重试 1 次）
        openid = await AuthService._call_wx_code2session(code)

        # 根据 openid 查找或创建用户
        result = await db.execute(select(User).where(User.openid == openid))
        user = result.scalar_one_or_none()

        if user is None:
            # 首次登录，自动创建用户
            user = User(
                openid=openid,
                nickname="微信用户",
            )
            db.add(user)
            await db.flush()
            await db.refresh(user)
            logger.info(f"微信用户首次登录，自动创建: user_id={user.id}")
        else:
            logger.info(f"微信用户登录: user_id={user.id}")

        return AuthResult(
            user_id=user.id,
            role="user",
            username=None,
            nickname=user.nickname,
        )

    @staticmethod
    async def _call_wx_code2session(code: str) -> str:
        """调用微信 code2session 接口换取 openid

        超时 3 秒，失败重试 1 次（backend-design.md §9.1）

        Returns:
            openid 字符串

        Raises:
            AppException(AUTH_006): 微信接口调用失败
        """
        params = {
            "appid": settings.WECHAT_APPID,
            "secret": settings.WECHAT_SECRET,
            "js_code": code,
            "grant_type": "authorization_code",
        }

        for attempt in range(2):  # 最多重试 1 次
            try:
                async with httpx.AsyncClient(timeout=3.0) as client:
                    resp = await client.get(WX_CODE2SESSION_URL, params=params)
                    data = resp.json()

                if data.get("errcode", 0) != 0:
                    logger.warning(f"微信 code2session 失败: errcode={data.get('errcode')}, errmsg={data.get('errmsg')}")
                    raise auth_wx_login_failed(data.get("errmsg", ""))

                openid = data.get("openid")
                if not openid:
                    raise auth_wx_login_failed("未获取到 openid")

                return openid

            except httpx.TimeoutException:
                logger.warning(f"微信 code2session 超时, attempt={attempt + 1}")
                if attempt == 0:
                    continue  # 重试 1 次
                raise auth_wx_login_failed("微信接口超时")
            except AppException:
                raise
            except Exception as e:
                logger.error(f"微信 code2session 异常: {type(e).__name__}")
                if attempt == 0:
                    continue
                raise auth_wx_login_failed("微信接口异常")

        raise auth_wx_login_failed("微信登录失败")

    @staticmethod
    async def get_user_by_id(db: AsyncSession, user_id: int) -> User:
        """根据 ID 查询用户

        Raises:
            AppException(NOT_FOUND_001): 用户不存在
        """
        result = await db.execute(select(User).where(User.id == user_id))
        user = result.scalar_one_or_none()
        if user is None:
            raise not_found_user()
        return user
