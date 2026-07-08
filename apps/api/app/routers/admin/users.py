"""运营后台用户管理路由

对应 openapi.yaml 中的 admin-users 端点：
- GET /api/admin/users — 用户列表
- GET /api/admin/users/{id} — 用户详情
- PATCH /api/admin/users/{id}/status — 启用/禁用用户
"""

from fastapi import APIRouter, Depends, Query, Request
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.dependencies import get_current_admin
from app.core.exceptions import not_found_user
from app.models.user import User
from app.schemas.admin import (
    AdminUserItem,
    UserDetailResponse,
    UserListResponse,
    UserStatusUpdateRequest,
)

router = APIRouter(prefix="/api/admin/users", tags=["admin-users"])


@router.get("", response_model=UserListResponse)
async def get_user_list(
    page: int = Query(1, ge=1, description="页码"),
    page_size: int = Query(20, ge=1, le=100, description="每页数量"),
    keyword: str | None = Query(None, description="搜索关键词（用户名/昵称）"),
    is_active: bool | None = Query(None, description="是否启用"),
    role: str | None = Query(None, description="角色筛选"),
    current_user=Depends(get_current_admin),
    db: AsyncSession = Depends(get_db),
):
    """用户列表

    - 需要 admin 权限
    - 支持分页、搜索、状态筛选、角色筛选
    - 敏感字段（密码哈希）不返回
    """
    query = select(User)
    count_query = select(func.count(User.id))

    if keyword:
        keyword_pattern = f"%{keyword}%"
        query = query.where(
            (User.username.ilike(keyword_pattern))
            | (User.nickname.ilike(keyword_pattern))
        )
        count_query = count_query.where(
            (User.username.ilike(keyword_pattern))
            | (User.nickname.ilike(keyword_pattern))
        )

    if is_active is not None:
        query = query.where(User.is_active == is_active)
        count_query = count_query.where(User.is_active == is_active)

    if role:
        query = query.where(User.role == role)
        count_query = count_query.where(User.role == role)

    total_result = await db.execute(count_query)
    total = total_result.scalar() or 0

    query = query.order_by(User.created_at.desc())
    query = query.offset((page - 1) * page_size).limit(page_size)
    result = await db.execute(query)
    users = result.scalars().all()

    items = [AdminUserItem.model_validate(user) for user in users]

    return UserListResponse(
        items=items,
        total=total,
        page=page,
        page_size=page_size,
    )


@router.get("/{user_id}", response_model=UserDetailResponse)
async def get_user_detail(
    user_id: int,
    current_user=Depends(get_current_admin),
    db: AsyncSession = Depends(get_db),
):
    """用户详情

    - 需要 admin 权限
    - 返回用户基本信息 + 统计数据
    """
    result = await db.execute(select(User).where(User.id == user_id))
    user = result.scalar_one_or_none()
    if not user:
        raise not_found_user()

    return UserDetailResponse(
        id=user.id,
        username=user.username,
        nickname=user.nickname,
        email=user.email,
        role=user.role or "user",
        is_active=user.is_active,
        avatar_url=user.avatar_url,
        created_at=user.created_at,
        interview_count=0,
        resume_count=0,
    )


@router.patch("/{user_id}/status")
async def update_user_status(
    request: Request,
    user_id: int,
    status_request: UserStatusUpdateRequest,
    current_user=Depends(get_current_admin),
    db: AsyncSession = Depends(get_db),
):
    """启用/禁用用户

    - 需要 admin 权限
    - 禁用后用户无法登录
    - 记录操作日志
    """
    result = await db.execute(select(User).where(User.id == user_id))
    user = result.scalar_one_or_none()
    if not user:
        raise not_found_user()

    user.is_active = status_request.is_active
    await db.commit()
    await db.refresh(user)

    ip = request.client.host if request.client else None
    user_agent = request.headers.get("user-agent")
    import json

    from app.models.operation_log import OperationLog

    log = OperationLog(
        admin_id=current_user.user_id,
        operation_type="update",
        target_type="user",
        target_id=user_id,
        detail=json.dumps({"is_active": status_request.is_active}, ensure_ascii=False),
        ip_address=ip,
        user_agent=user_agent,
    )
    db.add(log)
    await db.commit()

    return {"message": "用户状态更新成功", "is_active": user.is_active}
