"""运营后台-个人中心路由

对应 openapi.yaml 中的 admin-profile 端点：
- GET /api/admin/profile - 获取个人信息
- PUT /api/admin/profile - 更新个人信息
- POST /api/admin/profile/password - 修改密码
- GET /api/admin/profile/operation-logs - 我的操作日志

权限：所有 admin
"""

from fastapi import APIRouter, Depends, Query, Request, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.dependencies import CurrentUser, get_current_admin
from app.schemas.admin import (
    AdminChangePasswordRequest,
    AdminProfileResponse,
    AdminProfileUpdateRequest,
    OperationLogItem,
    OperationLogListResponse,
)
from app.services.admin.profile_service import AdminProfileService

router = APIRouter(prefix="/api/admin/profile", tags=["admin-profile"])


def _user_to_profile(user) -> AdminProfileResponse:
    """将 User ORM 对象转换为个人信息响应模型"""
    return AdminProfileResponse(
        id=user.id,
        username=user.username or "",
        nickname=user.nickname,
        email=user.email,
        avatar_url=user.avatar_url,
        role=user.role or "admin",
        last_login_at=user.last_login_at,
        last_login_ip=user.last_login_ip,
        created_at=user.created_at,
    )


@router.get("", response_model=AdminProfileResponse)
async def get_profile(
    current_user: CurrentUser = Depends(get_current_admin),
    db: AsyncSession = Depends(get_db),
):
    """获取当前管理员个人信息

    - 需要 admin 权限
    - 返回当前登录管理员的详细信息
    """
    user = await AdminProfileService.get_current_admin_profile(
        db, admin_id=current_user.user_id
    )
    return _user_to_profile(user)


@router.put("", response_model=AdminProfileResponse)
async def update_profile(
    request: Request,
    profile_data: AdminProfileUpdateRequest,
    current_user: CurrentUser = Depends(get_current_admin),
    db: AsyncSession = Depends(get_db),
):
    """更新个人信息

    - 需要 admin 权限
    - 可更新昵称、邮箱、头像
    - 记录操作日志
    """
    user = await AdminProfileService.update_admin_profile(
        db,
        admin_id=current_user.user_id,
        nickname=profile_data.nickname,
        email=profile_data.email,
        avatar_url=profile_data.avatar_url,
    )

    await db.commit()
    return _user_to_profile(user)


@router.post("/password", status_code=status.HTTP_200_OK)
async def change_password(
    request: Request,
    password_data: AdminChangePasswordRequest,
    current_user: CurrentUser = Depends(get_current_admin),
    db: AsyncSession = Depends(get_db),
):
    """修改个人密码

    - 需要 admin 权限
    - 需验证原密码
    - 新密码至少 8 位
    - 记录操作日志
    """
    await AdminProfileService.change_password(
        db,
        admin_id=current_user.user_id,
        old_password=password_data.old_password,
        new_password=password_data.new_password,
    )

    await db.commit()
    return {"success": True, "message": "密码修改成功"}


@router.get("/operation-logs", response_model=OperationLogListResponse)
async def get_my_operation_logs(
    page: int = Query(1, ge=1, description="页码"),
    page_size: int = Query(20, ge=1, le=100, description="每页数量"),
    operation_type: str | None = Query(
        None, description="按操作类型筛选：login/create/update/delete/reset_password"
    ),
    current_user: CurrentUser = Depends(get_current_admin),
    db: AsyncSession = Depends(get_db),
):
    """获取我的操作日志

    - 需要 admin 权限
    - 只返回当前管理员的操作记录
    - 支持按操作类型筛选
    - 按时间倒序排列
    """
    logs, total = await AdminProfileService.get_my_operation_logs(
        db,
        admin_id=current_user.user_id,
        page=page,
        page_size=page_size,
        operation_type=operation_type,
    )

    items = [
        OperationLogItem(
            id=log.id,
            admin_id=log.admin_id,
            admin_username=current_user.username,
            operation_type=log.operation_type,
            target_type=log.target_type,
            target_id=log.target_id,
            detail=log.detail,
            ip_address=log.ip_address,
            created_at=log.created_at,
        )
        for log in logs
    ]

    return OperationLogListResponse(
        items=items,
        total=total,
        page=page,
        page_size=page_size,
    )
