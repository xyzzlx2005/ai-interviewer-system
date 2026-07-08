"""运营后台-管理员管理路由

对应 openapi.yaml 中的 admin-admins 端点：
- GET /api/admin/admins - 管理员列表
- POST /api/admin/admins - 新增管理员
- PATCH /api/admin/admins/{admin_id}/role - 修改角色
- PATCH /api/admin/admins/{admin_id}/status - 启用/禁用
- POST /api/admin/admins/{admin_id}/reset-password - 重置密码

权限：仅 super_admin
"""

from fastapi import APIRouter, Depends, Query, Request, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.dependencies import CurrentUser, get_current_admin
from app.schemas.admin import (
    AdminCreateRequest,
    AdminCreateResponse,
    AdminListItem,
    AdminListResponse,
    AdminResetPasswordResponse,
    AdminUpdateRoleRequest,
    AdminUpdateStatusRequest,
)
from app.services.admin.admin_service import AdminManagementService

router = APIRouter(prefix="/api/admin/admins", tags=["admin-admins"])


def _admin_to_list_item(admin) -> AdminListItem:
    """将 User ORM 对象转换为管理员列表项响应模型"""
    return AdminListItem(
        id=admin.id,
        username=admin.username or "",
        nickname=admin.nickname,
        email=admin.email,
        role=admin.role or "admin",
        is_active=admin.is_active if admin.is_active is not None else True,
        last_login_at=admin.last_login_at,
        created_at=admin.created_at,
    )


@router.get("", response_model=AdminListResponse)
async def get_admin_list(
    page: int = Query(1, ge=1, description="页码"),
    page_size: int = Query(20, ge=1, le=100, description="每页数量"),
    keyword: str | None = Query(None, description="搜索关键词（用户名/昵称）"),
    role: str | None = Query(None, description="按角色筛选：super_admin/admin/editor"),
    status: str | None = Query(None, description="按状态筛选：active/disabled"),
    current_user: CurrentUser = Depends(get_current_admin),
    db: AsyncSession = Depends(get_db),
):
    """获取管理员列表

    - 需要 super_admin 权限
    - 支持分页、搜索、角色筛选、状态筛选
    - 按创建时间倒序排列
    """
    AdminManagementService.require_super_admin(current_user.role)

    admins, total = await AdminManagementService.get_admin_list(
        db,
        page=page,
        page_size=page_size,
        keyword=keyword,
        role=role,
        status=status,
    )

    items = [_admin_to_list_item(admin) for admin in admins]

    return AdminListResponse(
        items=items,
        total=total,
        page=page,
        page_size=page_size,
    )


@router.post(
    "",
    response_model=AdminCreateResponse,
    status_code=status.HTTP_201_CREATED,
)
async def create_admin(
    request: Request,
    admin_data: AdminCreateRequest,
    current_user: CurrentUser = Depends(get_current_admin),
    db: AsyncSession = Depends(get_db),
):
    """创建管理员账号

    - 需要 super_admin 权限
    - 生成随机初始密码
    - 用户名不可重复
    - 记录操作日志
    """
    AdminManagementService.require_super_admin(current_user.role)

    admin, initial_password = await AdminManagementService.create_admin(
        db,
        username=admin_data.username,
        nickname=admin_data.nickname,
        email=admin_data.email,
        role=admin_data.role,
        admin_id=current_user.user_id,
    )

    await db.commit()

    return AdminCreateResponse(
        id=admin.id,
        username=admin.username or "",
        nickname=admin.nickname,
        role=admin.role or "admin",
        initial_password=initial_password,
    )


@router.patch("/{admin_id}/role")
async def update_admin_role(
    admin_id: int,
    role_data: AdminUpdateRoleRequest,
    request: Request,
    current_user: CurrentUser = Depends(get_current_admin),
    db: AsyncSession = Depends(get_db),
):
    """修改管理员角色

    - 需要 super_admin 权限
    - 不能修改自己的角色
    - 记录操作日志
    """
    AdminManagementService.require_super_admin(current_user.role)

    await AdminManagementService.update_admin_role(
        db,
        target_admin_id=admin_id,
        new_role=role_data.role,
        current_admin_id=current_user.user_id,
    )

    await db.commit()
    return {"success": True, "message": "角色更新成功"}


@router.patch("/{admin_id}/status")
async def update_admin_status(
    admin_id: int,
    status_data: AdminUpdateStatusRequest,
    request: Request,
    current_user: CurrentUser = Depends(get_current_admin),
    db: AsyncSession = Depends(get_db),
):
    """启用/禁用管理员账号

    - 需要 super_admin 权限
    - 不能禁用自己
    - 禁用后无法登录
    - 记录操作日志
    """
    AdminManagementService.require_super_admin(current_user.role)

    await AdminManagementService.update_admin_status(
        db,
        target_admin_id=admin_id,
        is_active=status_data.is_active,
        current_admin_id=current_user.user_id,
    )

    await db.commit()
    return {"success": True, "message": "状态更新成功"}


@router.post("/{admin_id}/reset-password", response_model=AdminResetPasswordResponse)
async def reset_admin_password(
    admin_id: int,
    request: Request,
    current_user: CurrentUser = Depends(get_current_admin),
    db: AsyncSession = Depends(get_db),
):
    """重置管理员密码

    - 需要 super_admin 权限
    - 不能重置自己的密码
    - 生成新的随机密码并返回
    - 记录操作日志
    """
    AdminManagementService.require_super_admin(current_user.role)

    new_password = await AdminManagementService.reset_admin_password(
        db,
        target_admin_id=admin_id,
        current_admin_id=current_user.user_id,
    )

    await db.commit()

    return AdminResetPasswordResponse(
        success=True,
        new_password=new_password,
        message="密码重置成功",
    )
