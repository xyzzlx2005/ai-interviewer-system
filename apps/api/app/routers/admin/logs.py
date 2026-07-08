"""运营后台操作日志路由

对应 openapi.yaml 中的 admin-logs 端点：
- GET /api/admin/logs — 操作日志列表
"""

from fastapi import APIRouter, Depends, Query
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.dependencies import get_current_admin
from app.models.operation_log import OperationLog
from app.models.user import User
from app.schemas.admin import OperationLogItem, OperationLogListResponse

router = APIRouter(prefix="/api/admin/logs", tags=["admin-logs"])


@router.get("", response_model=OperationLogListResponse)
async def get_operation_logs(
    page: int = Query(1, ge=1, description="页码"),
    page_size: int = Query(20, ge=1, le=100, description="每页数量"),
    operation_type: str | None = Query(None, description="操作类型筛选"),
    target_type: str | None = Query(None, description="操作对象类型筛选"),
    admin_id: int | None = Query(None, description="操作人 ID 筛选"),
    current_user=Depends(get_current_admin),
    db: AsyncSession = Depends(get_db),
):
    """操作日志列表

    - 需要 admin 权限
    - 支持分页、操作类型筛选、对象类型筛选、操作人筛选
    - 按时间倒序排列
    """
    query = select(OperationLog)
    count_query = select(func.count(OperationLog.id))

    if operation_type:
        query = query.where(OperationLog.operation_type == operation_type)
        count_query = count_query.where(OperationLog.operation_type == operation_type)

    if target_type:
        query = query.where(OperationLog.target_type == target_type)
        count_query = count_query.where(OperationLog.target_type == target_type)

    if admin_id:
        query = query.where(OperationLog.admin_id == admin_id)
        count_query = count_query.where(OperationLog.admin_id == admin_id)

    total_result = await db.execute(count_query)
    total = total_result.scalar() or 0

    query = query.order_by(OperationLog.created_at.desc())
    query = query.offset((page - 1) * page_size).limit(page_size)
    result = await db.execute(query)
    logs = result.scalars().all()

    admin_ids = {log.admin_id for log in logs}
    admin_usernames: dict[int, str] = {}
    if admin_ids:
        user_result = await db.execute(
            select(User.id, User.username).where(User.id.in_(admin_ids))
        )
        for uid, uname in user_result.all():
            admin_usernames[uid] = uname or ""

    items = []
    for log in logs:
        item = OperationLogItem.model_validate(log)
        item.admin_username = admin_usernames.get(log.admin_id)
        items.append(item)

    return OperationLogListResponse(
        items=items,
        total=total,
        page=page,
        page_size=page_size,
    )
