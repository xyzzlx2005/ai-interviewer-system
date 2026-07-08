"""用户操作日志 Pydantic 模型"""

from datetime import datetime

from pydantic import BaseModel


class UserOperationLogItem(BaseModel):
    """用户操作日志项"""

    id: int
    user_id: int
    username: str | None = None
    operation_type: str
    target_type: str | None = None
    target_id: int | None = None
    detail: str | None = None
    ip_address: str | None = None
    created_at: datetime

    class Config:
        from_attributes = True


class UserOperationLogListResponse(BaseModel):
    """用户操作日志列表响应"""

    items: list[UserOperationLogItem]
    total: int
    page: int
    page_size: int
