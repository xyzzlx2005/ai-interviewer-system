"""运营后台认证路由

对应 openapi.yaml 中的 admin-auth 端点：
- POST /api/admin/auth/login — 后台登录
- POST /api/admin/auth/logout — 后台登出
- GET /api/admin/auth/me — 获取当前管理员信息
"""

from fastapi import APIRouter, Depends, Request, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.dependencies import CurrentUser, get_current_admin
from app.core.security import create_access_token
from app.schemas.admin import AdminAuthResponse, AdminLoginRequest, AdminUserInfo
from app.services.auth_service import AuthService

router = APIRouter(prefix="/api/admin/auth", tags=["admin-auth"])


@router.post("/login", response_model=AdminAuthResponse)
async def admin_login(
    request: Request,
    login_request: AdminLoginRequest,
    db: AsyncSession = Depends(get_db),
):
    """后台管理员登录

    - 验证用户名密码（优先数据库 role=admin/super_admin，.env 虚拟账号为 fallback）
    - 登录成功返回 JWT（payload 含 role: admin/super_admin）
    - 记录操作日志（登录行为）
    """
    auth_result = await AuthService.authenticate_user(
        db=db,
        username=login_request.username,
        password=login_request.password,
    )

    if auth_result.role not in ("admin", "super_admin"):
        from app.core.exceptions import auth_forbidden
        raise auth_forbidden()

    token = create_access_token(user_id=auth_result.user_id, role=auth_result.role)

    ip = request.client.host if request.client else None
    user_agent = request.headers.get("user-agent")

    await AuthService.update_last_login(
        db=db,
        user_id=auth_result.user_id,
        ip_address=ip,
    )

    await _log_operation(
        db=db,
        admin_id=auth_result.user_id,
        operation_type="login",
        ip_address=ip,
        user_agent=user_agent,
    )

    await db.commit()

    return AdminAuthResponse(
        access_token=token,
        token_type="bearer",
        user=AdminUserInfo(
            id=auth_result.user_id,
            username=auth_result.username or "",
            nickname=auth_result.nickname,
            role=auth_result.role,
        ),
    )


@router.post("/logout", status_code=status.HTTP_200_OK)
async def admin_logout(
    request: Request,
    current_user: CurrentUser = Depends(get_current_admin),
    db: AsyncSession = Depends(get_db),
):
    """后台管理员登出

    - JWT 无状态，前端清除 Token 即可
    - 记录登出操作日志
    """
    ip = request.client.host if request.client else None
    user_agent = request.headers.get("user-agent")
    await _log_operation(
        db=db,
        admin_id=current_user.user_id,
        operation_type="logout",
        ip_address=ip,
        user_agent=user_agent,
    )
    return {"message": "登出成功"}


@router.get("/me", response_model=AdminUserInfo)
async def get_admin_me(current_user: CurrentUser = Depends(get_current_admin)):
    """获取当前管理员信息

    - 需要 admin 权限
    - Token 剩余有效期 <3 天时，响应头自动包含 X-New-Token（滑动续期）
    """
    return AdminUserInfo(
        id=current_user.user_id,
        username=current_user.username or "",
        nickname=current_user.nickname or "",
        role=current_user.role,
        avatar_url=current_user.avatar_url,
    )


async def _log_operation(
    db: AsyncSession,
    admin_id: int,
    operation_type: str,
    target_type: str | None = None,
    target_id: int | None = None,
    detail: str | None = None,
    ip_address: str | None = None,
    user_agent: str | None = None,
):
    """记录操作日志（辅助函数）"""
    from app.models.operation_log import OperationLog

    log = OperationLog(
        admin_id=admin_id,
        operation_type=operation_type,
        target_type=target_type,
        target_id=target_id,
        detail=detail,
        ip_address=ip_address,
        user_agent=user_agent,
    )
    db.add(log)
    await db.commit()
