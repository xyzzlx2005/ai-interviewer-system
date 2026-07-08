"""运营后台-系统设置 Pydantic 模型

对应 openapi.yaml 中的 admin-settings schemas：
- AdminSettingItem
- AdminSettingsAllResponse
- AdminSettingsGroupResponse
- AdminSettingUpdateRequest
- AdminSettingsBatchUpdateRequest
- AdminSettingCreateRequest（内部使用，超集）
"""

from pydantic import BaseModel, Field


class AdminSettingItem(BaseModel):
    """设置项"""

    key: str = Field(..., description="设置项 key")
    value: str = Field(..., description="设置值")
    value_type: str = Field(..., description="值类型：string/number/boolean/json")
    description: str | None = Field(None, description="设置项说明")
    group: str = Field(..., description="分组：basic/interview/notification/security")

    class Config:
        from_attributes = True


class AdminSettingsAllResponse(BaseModel):
    """所有设置响应（按分组）"""

    basic: list[AdminSettingItem] = []
    interview: list[AdminSettingItem] = []
    notification: list[AdminSettingItem] = []
    security: list[AdminSettingItem] = []


class AdminSettingsGroupResponse(BaseModel):
    """指定分组设置响应"""

    group: str
    items: list[AdminSettingItem]


class AdminSettingUpdateRequest(BaseModel):
    """更新单个设置项请求"""

    value: str = Field(..., description="设置值")


class AdminSettingsBatchUpdateRequest(BaseModel):
    """批量更新设置请求（key-value 字典）"""

    # additionalProperties 在 Pydantic 中用 model_config 或 dict 形式实现
    # 这里用 dict[str, str] 表示 key-value 形式
    model_config = {"extra": "allow"}


class AdminSettingCreateRequest(BaseModel):
    """创建设置项请求（super_admin 使用）"""

    key: str = Field(..., description="设置项 key", min_length=1, max_length=100)
    value: str = Field("", description="设置值")
    value_type: str = Field("string", description="值类型")
    group_name: str = Field("basic", description="分组")
    description: str | None = Field(None, description="设置项说明", max_length=500)
