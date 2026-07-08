"""运营后台-系统设置路由

对应 openapi.yaml 中的 admin-settings 端点：
- GET /api/admin/settings - 获取所有设置
- GET /api/admin/settings/{group} - 获取指定分组设置
- PUT /api/admin/settings - 批量更新设置
- PUT /api/admin/settings/keys/{key} - 更新单个设置

权限：仅 super_admin
"""

from fastapi import APIRouter, Depends, Request, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.dependencies import CurrentUser, get_current_admin
from app.schemas.admin import (
    AdminSettingItem,
    AdminSettingsAllResponse,
    AdminSettingsBatchUpdateRequest,
    AdminSettingsGroupResponse,
    AdminSettingUpdateRequest,
)
from app.services.admin.admin_service import AdminManagementService
from app.services.admin.settings_service import AdminSettingsService

router = APIRouter(prefix="/api/admin/settings", tags=["admin-settings"])


def _setting_to_item(setting) -> AdminSettingItem:
    """将 SystemSetting ORM 对象转换为响应模型"""
    return AdminSettingItem(
        key=setting.key,
        value=setting.value or "",
        value_type=setting.value_type or "string",
        description=setting.description,
        group=setting.group_name or "basic",
    )


@router.get("", response_model=AdminSettingsAllResponse)
async def get_all_settings(
    current_user: CurrentUser = Depends(get_current_admin),
    db: AsyncSession = Depends(get_db),
):
    """获取所有系统设置（按分组返回）

    - 需要 super_admin 权限
    - 按 basic/interview/notification/security 分组返回
    """
    AdminManagementService.require_super_admin(current_user.role)

    grouped = await AdminSettingsService.get_all_settings(db)

    return AdminSettingsAllResponse(
        basic=[_setting_to_item(s) for s in grouped.get("basic", [])],
        interview=[_setting_to_item(s) for s in grouped.get("interview", [])],
        notification=[_setting_to_item(s) for s in grouped.get("notification", [])],
        security=[_setting_to_item(s) for s in grouped.get("security", [])],
    )


@router.get("/{group}", response_model=AdminSettingsGroupResponse)
async def get_settings_by_group(
    group: str,
    current_user: CurrentUser = Depends(get_current_admin),
    db: AsyncSession = Depends(get_db),
):
    """获取指定分组的系统设置

    - 需要 super_admin 权限
    - 分组必须是有效值之一
    """
    AdminManagementService.require_super_admin(current_user.role)

    settings = await AdminSettingsService.get_settings_by_group(db, group)

    return AdminSettingsGroupResponse(
        group=group,
        items=[_setting_to_item(s) for s in settings],
    )


@router.put("", status_code=status.HTTP_200_OK)
async def batch_update_settings(
    request: Request,
    settings_data: AdminSettingsBatchUpdateRequest,
    current_user: CurrentUser = Depends(get_current_admin),
    db: AsyncSession = Depends(get_db),
):
    """批量更新系统设置

    - 需要 super_admin 权限
    - 按 key-value 形式批量更新
    - 记录操作日志
    """
    AdminManagementService.require_super_admin(current_user.role)

    # 从 model_dump 获取额外字段（key-value 字典）
    settings_dict = settings_data.model_dump()

    await AdminSettingsService.batch_update_settings(
        db,
        settings_dict=settings_dict,
        admin_id=current_user.user_id,
    )

    await db.commit()
    return {"success": True, "message": "设置更新成功"}


@router.put("/keys/{key}", status_code=status.HTTP_200_OK)
async def update_setting(
    key: str,
    setting_data: AdminSettingUpdateRequest,
    request: Request,
    current_user: CurrentUser = Depends(get_current_admin),
    db: AsyncSession = Depends(get_db),
):
    """更新单个设置项

    - 需要 super_admin 权限
    - 设置项不存在返回 404
    - 值格式与类型不匹配返回 400
    - 记录操作日志
    """
    AdminManagementService.require_super_admin(current_user.role)

    await AdminSettingsService.update_setting(
        db,
        key=key,
        value=setting_data.value,
        admin_id=current_user.user_id,
    )

    await db.commit()
    return {"success": True, "message": "设置更新成功"}
