"""认证模块 Pydantic 模型

对应 openapi.yaml 中的 schemas:
- RegisterRequest / LoginRequest / WxLoginRequest
- AuthResponse / UserResponse / UserInfo

校验规则（backend-design.md §4.1）：
- username: 3-20 字符，字母数字下划线
- password: 最少 6 位
- nickname: 可选，默认使用用户名
"""

import re
from datetime import datetime

from pydantic import BaseModel, Field, field_validator

# 用户名规则：3-20 字符，字母数字下划线
USERNAME_PATTERN = re.compile(r"^[a-zA-Z0-9_]{3,20}$")


class RegisterRequest(BaseModel):
    """注册请求"""

    username: str = Field(..., description="用户名（3-20字符，字母数字下划线）", min_length=3, max_length=20)
    password: str = Field(..., description="密码（至少 6 位）", min_length=6)
    nickname: str | None = Field(None, description="昵称（可选，默认使用用户名）", max_length=50)

    @field_validator("username")
    @classmethod
    def validate_username(cls, v: str) -> str:
        if not USERNAME_PATTERN.match(v):
            raise ValueError("用户名只能包含字母、数字、下划线，长度 3-20 字符")
        return v


class LoginRequest(BaseModel):
    """登录请求"""

    username: str = Field(..., description="用户名")
    password: str = Field(..., description="密码")


class WxLoginRequest(BaseModel):
    """微信登录请求"""

    code: str = Field(..., description="小程序 wx.login() 获取的 code", min_length=1)


class UserInfo(BaseModel):
    """用户基本信息（嵌套在 AuthResponse 中）"""

    id: int
    username: str | None = None
    email: str | None = None
    nickname: str
    avatar_url: str | None = None


class AuthResponse(BaseModel):
    """认证响应（注册/登录成功返回）"""

    access_token: str = Field(..., description="JWT Token")
    token_type: str = Field("bearer", description="Token 类型")
    user: UserInfo


class UserResponse(BaseModel):
    """当前用户信息响应"""

    id: int
    username: str | None = None
    email: str | None = None
    nickname: str
    avatar_url: str | None = None
    created_at: datetime

    class Config:
        from_attributes = True
