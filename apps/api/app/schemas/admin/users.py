"""运营后台-用户管理 Pydantic 模型"""

from datetime import datetime

from pydantic import BaseModel


class AdminUserItem(BaseModel):
    """用户列表项"""

    id: int
    username: str | None = None
    nickname: str
    email: str | None = None
    role: str = "user"
    is_active: bool = True
    avatar_url: str | None = None
    created_at: datetime

    class Config:
        from_attributes = True


class UserListResponse(BaseModel):
    """用户列表响应"""

    items: list[AdminUserItem]
    total: int
    page: int
    page_size: int


class UserDetailResponse(BaseModel):
    """用户详情响应"""

    id: int
    username: str | None = None
    nickname: str
    email: str | None = None
    role: str = "user"
    is_active: bool = True
    avatar_url: str | None = None
    created_at: datetime
    interview_count: int = 0
    resume_count: int = 0

    class Config:
        from_attributes = True


class UserStatusUpdateRequest(BaseModel):
    """用户状态更新请求（启用/禁用）"""

    is_active: bool
