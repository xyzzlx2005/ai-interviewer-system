"""运营后台-系统设置服务层

职责：
- 系统设置项 CRUD
- 按分组查询设置
- 单个/批量更新设置值
- 内存缓存机制（减少数据库查询）
- 操作日志记录

设计要点：
- 使用内存字典缓存所有设置，更新时失效缓存
- 系统内置项（is_system=True）不可删除
- 值统一按字符串存储，按 value_type 解析校验
"""

import json

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.exceptions import (
    AppException,
    ErrorCode,
    param_invalid,
)
from app.core.logging import logger
from app.models.operation_log import OperationLog
from app.models.system_setting import SystemSetting

# 内存缓存：key -> SystemSetting 对象
_settings_cache: dict[str, SystemSetting] = {}
_cache_loaded = False


class AdminSettingsService:
    """运营后台系统设置服务"""

    # ========== 缓存管理 ==========

    @staticmethod
    async def _load_cache(db: AsyncSession) -> None:
        """加载所有设置到内存缓存"""
        global _settings_cache, _cache_loaded
        result = await db.execute(select(SystemSetting))
        settings = result.scalars().all()
        _settings_cache = {s.key: s for s in settings}
        _cache_loaded = True

    @staticmethod
    def _invalidate_cache() -> None:
        """失效缓存，下次查询时重新加载"""
        global _cache_loaded
        _cache_loaded = False

    @staticmethod
    async def _get_all_cached(db: AsyncSession) -> dict[str, SystemSetting]:
        """获取所有设置（带缓存）"""
        global _cache_loaded
        if not _cache_loaded:
            await AdminSettingsService._load_cache(db)
        return _settings_cache

    # ========== 查询方法 ==========

    @staticmethod
    async def get_all_settings(
        db: AsyncSession,
    ) -> dict[str, list[SystemSetting]]:
        """获取所有设置，按分组返回

        Returns:
            字典，key 为分组名，value 为该分组的设置项列表
        """
        settings_map = await AdminSettingsService._get_all_cached(db)
        grouped: dict[str, list[SystemSetting]] = {
            "basic": [],
            "interview": [],
            "notification": [],
            "security": [],
        }

        for setting in settings_map.values():
            group = setting.group_name or "basic"
            if group in grouped:
                grouped[group].append(setting)

        # 每组按 id 排序
        for group in grouped:
            grouped[group].sort(key=lambda s: s.id)

        return grouped

    @staticmethod
    async def get_settings_by_group(
        db: AsyncSession, group_name: str
    ) -> list[SystemSetting]:
        """获取指定分组的设置

        Args:
            db: 数据库会话
            group_name: 分组名

        Returns:
            该分组的设置项列表

        Raises:
            AppException(PARAM_002): 分组名无效
        """
        valid_groups = {"basic", "interview", "notification", "security"}
        if group_name not in valid_groups:
            raise param_invalid("group", f"无效的分组: {group_name}")

        settings_map = await AdminSettingsService._get_all_cached(db)
        result = [
            s for s in settings_map.values()
            if (s.group_name or "basic") == group_name
        ]
        result.sort(key=lambda s: s.id)
        return result

    @staticmethod
    async def get_setting_by_key(
        db: AsyncSession, key: str
    ) -> SystemSetting | None:
        """根据 key 获取设置项（内部方法）"""
        settings_map = await AdminSettingsService._get_all_cached(db)
        return settings_map.get(key)

    # ========== 更新方法 ==========

    @staticmethod
    async def update_setting(
        db: AsyncSession,
        key: str,
        value: str,
        admin_id: int = 0,
    ) -> None:
        """更新单个设置项的值

        Args:
            db: 数据库会话
            key: 设置项 key
            value: 新值（字符串形式）
            admin_id: 操作人 ID

        Raises:
            AppException(NOT_FOUND): 设置项不存在
            AppException(PARAM_002): 值格式与 value_type 不匹配
        """
        setting = await AdminSettingsService.get_setting_by_key(db, key)
        if setting is None:
            raise AppException(
                ErrorCode.NOT_FOUND_001,
                message=f"设置项不存在: {key}",
                details={"key": key},
            )

        # 校验值格式
        AdminSettingsService._validate_value(value, setting.value_type or "string")

        setting.value = value
        setting.updated_by = admin_id
        await db.flush()

        # 失效缓存
        AdminSettingsService._invalidate_cache()

        # 记录操作日志
        await AdminSettingsService._log_operation(
            db,
            admin_id=admin_id,
            operation_type="update",
            target_type="setting",
            target_id=setting.id,
            detail={"key": key, "value": value},
        )

    @staticmethod
    async def batch_update_settings(
        db: AsyncSession,
        settings_dict: dict[str, str],
        admin_id: int = 0,
    ) -> None:
        """批量更新设置项

        Args:
            db: 数据库会话
            settings_dict: key-value 字典
            admin_id: 操作人 ID

        Raises:
            AppException(PARAM_002): 某个设置项不存在或值格式错误
        """
        settings_map = await AdminSettingsService._get_all_cached(db)
        updated_keys: list[str] = []

        for key, value in settings_dict.items():
            setting = settings_map.get(key)
            if setting is None:
                raise AppException(
                    ErrorCode.PARAM_002,
                    message=f"设置项不存在: {key}",
                    details={"key": key},
                )

            # 校验值格式
            AdminSettingsService._validate_value(value, setting.value_type or "string")

            setting.value = value
            setting.updated_by = admin_id
            updated_keys.append(key)

        await db.flush()

        # 失效缓存
        AdminSettingsService._invalidate_cache()

        # 记录操作日志
        await AdminSettingsService._log_operation(
            db,
            admin_id=admin_id,
            operation_type="update",
            target_type="setting",
            detail={"keys": updated_keys, "count": len(updated_keys)},
        )

    @staticmethod
    async def create_setting(
        db: AsyncSession,
        key: str,
        value: str,
        value_type: str = "string",
        group_name: str = "basic",
        description: str | None = None,
        is_system: bool = False,
        admin_id: int = 0,
    ) -> SystemSetting:
        """创建设置项（super_admin 使用）

        Args:
            db: 数据库会话
            key: 设置项 key
            value: 设置值
            value_type: 值类型
            group_name: 分组
            description: 说明
            is_system: 是否系统内置
            admin_id: 操作人 ID

        Returns:
            创建的设置项

        Raises:
            AppException(PARAM_004): key 已存在
        """
        # 检查 key 是否已存在
        existing = await AdminSettingsService.get_setting_by_key(db, key)
        if existing is not None:
            raise AppException(
                ErrorCode.PARAM_004,
                message=f"设置项已存在: {key}",
                details={"key": key},
            )

        # 校验值格式
        AdminSettingsService._validate_value(value, value_type)

        setting = SystemSetting(
            key=key,
            value=value,
            value_type=value_type,
            group_name=group_name,
            description=description,
            is_system=is_system,
            updated_by=admin_id,
        )
        db.add(setting)
        await db.flush()

        # 失效缓存
        AdminSettingsService._invalidate_cache()

        # 记录操作日志
        await AdminSettingsService._log_operation(
            db,
            admin_id=admin_id,
            operation_type="create",
            target_type="setting",
            target_id=setting.id,
            detail={"key": key, "group": group_name},
        )

        return setting

    @staticmethod
    async def delete_setting(
        db: AsyncSession,
        key: str,
        admin_id: int = 0,
    ) -> None:
        """删除设置项（非系统项）

        Args:
            db: 数据库会话
            key: 设置项 key
            admin_id: 操作人 ID

        Raises:
            AppException(NOT_FOUND): 设置项不存在
            AppException(PARAM_002): 系统内置项不可删除
        """
        setting = await AdminSettingsService.get_setting_by_key(db, key)
        if setting is None:
            raise AppException(
                ErrorCode.NOT_FOUND_001,
                message=f"设置项不存在: {key}",
                details={"key": key},
            )

        if setting.is_system:
            raise AppException(
                ErrorCode.PARAM_002,
                message="系统内置设置项不可删除",
                details={"key": key},
            )

        setting_id = setting.id
        await db.delete(setting)
        await db.flush()

        # 失效缓存
        AdminSettingsService._invalidate_cache()

        # 记录操作日志
        await AdminSettingsService._log_operation(
            db,
            admin_id=admin_id,
            operation_type="delete",
            target_type="setting",
            target_id=setting_id,
            detail={"key": key},
        )

    # ========== 辅助方法 ==========

    @staticmethod
    def _validate_value(value: str, value_type: str) -> None:
        """校验值格式是否与类型匹配

        Args:
            value: 字符串形式的值
            value_type: 类型（string/number/boolean/json）

        Raises:
            AppException(PARAM_002): 值格式错误
        """
        if value_type == "number":
            try:
                float(value)
            except (ValueError, TypeError):
                raise param_invalid("value", f"必须是数字类型: {value}")
        elif value_type == "boolean":
            if value not in ("true", "false", "1", "0", "True", "False"):
                raise param_invalid("value", f"必须是布尔类型: {value}")
        elif value_type == "json":
            if value:
                try:
                    json.loads(value)
                except (json.JSONDecodeError, TypeError):
                    raise param_invalid("value", "JSON 格式错误")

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
