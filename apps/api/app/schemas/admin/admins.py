"""运营后台-管理员管理 Pydantic 模型

对应 openapi.yaml 中的 admin-admins schemas：
- AdminListItem
- AdminListResponse
- AdminCreateRequest
- AdminCreateResponse
- AdminUpdateRoleRequest
- AdminUpdateStatusRequest
- AdminResetPasswordResponse
"""

from datetime import datetime

from pydantic import BaseModel, EmailStr, Field


class AdminListItem(BaseModel):
    """管理员列表项"""

    id: int
    username: str
    nickname: str
    email: EmailStr | None = None
    role: str = Field("admin", description="角色：super_admin/admin/editor")
    is_active: bool = True
    last_login_at: datetime | None = None
    created_at: datetime

    class Config:
        from_attributes = True


class AdminListResponse(BaseModel):
    """管理员列表响应"""

    items: list[AdminListItem]
    total: int
    page: int
    page_size: int


class AdminCreateRequest(BaseModel):
    """创建管理员请求"""

    username: str = Field(..., description="用户名（3-20字符）", min_length=3, max_length=20)
    nickname: str = Field(..., description="昵称", max_length=50)
    email: EmailStr | None = Field(None, description="邮箱")
    role: str = Field("admin", description="角色：super_admin/admin/editor")


class AdminCreateResponse(BaseModel):
    """创建管理员响应"""

    id: int
    username: str
    nickname: str
    role: str
    initial_password: str = Field(..., description="初始密码")


class AdminUpdateRoleRequest(BaseModel):
    """修改角色请求"""

    role: str = Field(..., description="角色：super_admin/admin/editor")


class AdminUpdateStatusRequest(BaseModel):
    """启用/禁用请求"""

    is_active: bool = Field(..., description="是否启用")


class AdminResetPasswordResponse(BaseModel):
    """重置密码响应"""

    success: bool = True
    new_password: str = Field(..., description="新生成的随机密码")
    message: str = "密码重置成功"
