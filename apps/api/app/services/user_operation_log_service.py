"""用户操作日志服务"""

import json
import logging

from sqlalchemy.ext.asyncio import AsyncSession

from app.models.user_operation_log import UserOperationLog

logger = logging.getLogger(__name__)


class UserOperationLogService:
    """用户操作日志服务"""

    @staticmethod
    async def log_operation(
        db: AsyncSession,
        user_id: int,
        operation_type: str,
        target_type: str | None = None,
        target_id: int | None = None,
        detail: dict | None = None,
        ip_address: str | None = None,
        user_agent: str | None = None,
    ) -> None:
        """记录用户操作日志

        Args:
            db: 数据库会话
            user_id: 用户 ID
            operation_type: 操作类型
            target_type: 操作对象类型
            target_id: 操作对象 ID
            detail: 操作详情（字典，会序列化为 JSON）
            ip_address: IP 地址
            user_agent: 浏览器 User-Agent
        """
        try:
            detail_str = json.dumps(detail, ensure_ascii=False) if detail else None
            log = UserOperationLog(
                user_id=user_id,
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
            logger.warning(f"记录用户操作日志失败: {e}")
