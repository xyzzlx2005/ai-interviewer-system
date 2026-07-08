"""运营后台-认证相关 Pydantic 模型"""

from pydantic import BaseModel, Field


class AdminLoginRequest(BaseModel):
    """后台登录请求"""

    username: str = Field(..., description="管理员用户名")
    password: str = Field(..., description="管理员密码")


class AdminUserInfo(BaseModel):
    """管理员用户基本信息"""

    id: int
    username: str
    nickname: str
    role: str = "admin"
    avatar_url: str | None = None


class AdminAuthResponse(BaseModel):
    """后台登录响应"""

    access_token: str = Field(..., description="JWT Token")
    token_type: str = Field("bearer", description="Token 类型")
    user: AdminUserInfo
