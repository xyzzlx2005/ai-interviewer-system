"""认证路由

对应 openapi.yaml 中的 4 个端点：
- POST /api/auth/register — 用户名+密码注册
- POST /api/auth/login — 用户名密码登录（含后台固定账号识别）
- POST /api/auth/wx-login — 小程序微信授权登录
- GET /api/auth/me — 获取当前用户信息（JWT 滑动续期）

分层规范：
- Router 层只做参数解析、调用 Service、返回响应
- 不直接操作数据库（通过 Service 层）
- 不编写业务规则（业务规则在 Service 层）
"""

from datetime import UTC, datetime

from fastapi import APIRouter, Depends, Request, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.dependencies import CurrentUser, get_current_user
from app.core.security import create_access_token
from app.schemas.auth import (
    AuthResponse,
    LoginRequest,
    RegisterRequest,
    UserInfo,
    UserResponse,
    WxLoginRequest,
)
from app.services.auth_service import AuthService
from app.services.user_operation_log_service import UserOperationLogService

router = APIRouter(prefix="/api/auth", tags=["auth"])


@router.post("/register", response_model=AuthResponse, status_code=status.HTTP_201_CREATED)
async def register(
    request: Request,
    register_request: RegisterRequest,
    db: AsyncSession = Depends(get_db),
):
    """Web 端用户名注册

    - 用户名规则：3-20 字符，字母数字下划线
    - 密码规则：最少 6 位
    - 密码使用 bcrypt 异步哈希（salt rounds=12）
    """
    user = await AuthService.register_user(
        db=db,
        username=register_request.username,
        password=register_request.password,
        nickname=register_request.nickname,
    )

    ip = request.client.host if request.client else None
    user_agent = request.headers.get("user-agent")
    await UserOperationLogService.log_operation(
        db,
        user_id=user.id,
        operation_type="register",
        ip_address=ip,
        user_agent=user_agent,
    )
    await db.commit()

    token = create_access_token(user_id=user.id, role="user")

    return AuthResponse(
        access_token=token,
        token_type="bearer",
        user=UserInfo(
            id=user.id,
            username=user.username,
            email=user.email,
            nickname=user.nickname,
            avatar_url=user.avatar_url,
        ),
    )


@router.post("/login", response_model=AuthResponse)
async def login(
    request: Request,
    login_request: LoginRequest,
    db: AsyncSession = Depends(get_db),
):
    """Web 端用户名密码登录

    - 普通用户：查 users 表验证密码
    - 后台固定账号：匹配 ADMIN_USERNAME，走 .env 配置验证
    - 登录成功返回 JWT（payload 含 role: user/admin）
    """
    auth_result = await AuthService.authenticate_user(
        db=db,
        username=login_request.username,
        password=login_request.password,
    )

    ip = request.client.host if request.client else None
    user_agent = request.headers.get("user-agent")
    if auth_result.role == "user":
        await UserOperationLogService.log_operation(
            db,
            user_id=auth_result.user_id,
            operation_type="login",
            ip_address=ip,
            user_agent=user_agent,
        )
        await db.commit()

    token = create_access_token(user_id=auth_result.user_id, role=auth_result.role)

    return AuthResponse(
        access_token=token,
        token_type="bearer",
        user=UserInfo(
            id=auth_result.user_id,
            username=auth_result.username,
            email=None,
            nickname=auth_result.nickname,
            avatar_url=None,
        ),
    )


@router.post("/wx-login", response_model=AuthResponse)
async def wx_login(request: WxLoginRequest, db: AsyncSession = Depends(get_db)):
    """小程序微信授权登录

    - 通过 wx.login() 获取 code，后端调用 code2session 换取 openid
    - 首次登录自动创建用户，nickname 默认"微信用户"
    - 微信登录仅生成 user 角色
    """
    auth_result = await AuthService.wx_login(db=db, code=request.code)

    # 生成 JWT
    token = create_access_token(user_id=auth_result.user_id, role=auth_result.role)

    return AuthResponse(
        access_token=token,
        token_type="bearer",
        user=UserInfo(
            id=auth_result.user_id,
            username=auth_result.username,
            email=None,
            nickname=auth_result.nickname,
            avatar_url=None,
        ),
    )


@router.get("/me", response_model=UserResponse)
async def get_me(current_user: CurrentUser = Depends(get_current_user)):
    """获取当前用户信息

    - 需要 JWT 认证
    - Token 剩余有效期 <3 天时，响应头自动包含 X-New-Token（滑动续期）
    - admin 账号返回 .env 配置的信息
    """
    return UserResponse(
        id=current_user.user_id,
        username=current_user.username,
        email=current_user.email,
        nickname=current_user.nickname or "",
        avatar_url=current_user.avatar_url,
        created_at=current_user.created_at or datetime.now(UTC),
    )
