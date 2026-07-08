"""运营后台用户操作日志路由

对应 openapi.yaml 中的 admin-user-logs 端点：
- GET /api/admin/user-logs — 用户操作日志列表
"""

from fastapi import APIRouter, Depends, Query
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.dependencies import get_current_admin
from app.models.user_operation_log import UserOperationLog
from app.models.user import User
from app.schemas.user_logs import UserOperationLogItem, UserOperationLogListResponse

router = APIRouter(prefix="/api/admin/user-logs", tags=["admin-user-logs"])


@router.get("", response_model=UserOperationLogListResponse)
async def get_user_operation_logs(
    page: int = Query(1, ge=1, description="页码"),
    page_size: int = Query(20, ge=1, le=100, description="每页数量"),
    operation_type: str | None = Query(None, description="操作类型筛选"),
    target_type: str | None = Query(None, description="操作对象类型筛选"),
    user_id: int | None = Query(None, description="用户 ID 筛选"),
    current_user=Depends(get_current_admin),
    db: AsyncSession = Depends(get_db),
):
    """用户操作日志列表

    - 需要 admin 权限
    - 支持分页、操作类型筛选、对象类型筛选、用户筛选
    - 按时间倒序排列
    """
    query = select(UserOperationLog)
    count_query = select(func.count(UserOperationLog.id))

    if operation_type:
        query = query.where(UserOperationLog.operation_type == operation_type)
        count_query = count_query.where(UserOperationLog.operation_type == operation_type)

    if target_type:
        query = query.where(UserOperationLog.target_type == target_type)
        count_query = count_query.where(UserOperationLog.target_type == target_type)

    if user_id:
        query = query.where(UserOperationLog.user_id == user_id)
        count_query = count_query.where(UserOperationLog.user_id == user_id)

    total_result = await db.execute(count_query)
    total = total_result.scalar() or 0

    query = query.order_by(UserOperationLog.created_at.desc())
    query = query.offset((page - 1) * page_size).limit(page_size)
    result = await db.execute(query)
    logs = result.scalars().all()

    user_ids = {log.user_id for log in logs}
    usernames: dict[int, str] = {}
    if user_ids:
        user_result = await db.execute(
            select(User.id, User.username).where(User.id.in_(user_ids))
        )
        for uid, uname in user_result.all():
            usernames[uid] = uname or ""

    items = []
    for log in logs:
        item = UserOperationLogItem.model_validate(log)
        item.username = usernames.get(log.user_id)
        items.append(item)

    return UserOperationLogListResponse(
        items=items,
        total=total,
        page=page,
        page_size=page_size,
    )
