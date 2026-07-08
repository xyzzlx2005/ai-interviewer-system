"""运营后台-操作日志 Pydantic 模型"""

from datetime import datetime

from pydantic import BaseModel


class OperationLogItem(BaseModel):
    """操作日志项"""

    id: int
    admin_id: int
    admin_username: str | None = None
    operation_type: str
    target_type: str | None = None
    target_id: int | None = None
    detail: str | None = None
    ip_address: str | None = None
    created_at: datetime

    class Config:
        from_attributes = True


class OperationLogListResponse(BaseModel):
    """操作日志列表响应"""

    items: list[OperationLogItem]
    total: int
    page: int
    page_size: int
