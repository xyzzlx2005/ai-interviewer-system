"""运营后台-个人中心 Pydantic 模型

对应 openapi.yaml 中的 admin-profile schemas：
- AdminProfileResponse
- AdminProfileUpdateRequest
- AdminChangePasswordRequest
- AdminLoginLogItem（操作日志项，复用 OperationLogItem）
"""

from datetime import datetime

from pydantic import BaseModel, EmailStr, Field


class AdminProfileResponse(BaseModel):
    """管理员个人信息响应"""

    id: int
    username: str
    nickname: str
    email: EmailStr | None = None
    avatar_url: str | None = None
    role: str = Field("admin", description="角色：super_admin/admin/editor")
    last_login_at: datetime | None = None
    last_login_ip: str | None = None
    created_at: datetime

    class Config:
        from_attributes = True


class AdminProfileUpdateRequest(BaseModel):
    """更新个人信息请求"""

    nickname: str | None = Field(None, description="昵称", max_length=50)
    email: EmailStr | None = Field(None, description="邮箱")
    avatar_url: str | None = Field(None, description="头像 URL")


class AdminChangePasswordRequest(BaseModel):
    """修改密码请求"""

    old_password: str = Field(..., description="旧密码")
    new_password: str = Field(..., description="新密码（至少8位）", min_length=8)
