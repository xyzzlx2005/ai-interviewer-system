"""运营后台模块 Pydantic 模型

包含：
- auth: 认证相关模型
- dashboard: 数据看板模型
- content: 内容管理模型
- users: 用户管理模型
- logs: 操作日志模型
- question_bank: 题库管理模型
- settings: 系统设置模型
- admins: 管理员管理模型
- profile: 个人中心模型
"""

from app.schemas.admin.admins import (
    AdminCreateRequest,
    AdminCreateResponse,
    AdminListItem,
    AdminListResponse,
    AdminResetPasswordResponse,
    AdminUpdateRoleRequest,
    AdminUpdateStatusRequest,
)
from app.schemas.admin.auth import (
    AdminAuthResponse,
    AdminLoginRequest,
    AdminUserInfo,
)
from app.schemas.admin.content import (
    AdminArticleCreateRequest,
    AdminArticleDetailResponse,
    AdminArticleListItem,
    AdminArticleListResponse,
    AdminArticleUpdateRequest,
    AdminCategoryBrief,
    AdminCategoryCreateRequest,
    AdminCategoryItem,
    AdminCategoryListResponse,
    AdminCategorySortRequest,
    AdminCategoryUpdateRequest,
    AdminTagBrief,
    AdminTagCreateRequest,
    AdminTagItem,
    AdminTagListResponse,
    AdminTagUpdateRequest,
)
from app.schemas.admin.dashboard import DashboardSummaryResponse
from app.schemas.admin.logs import OperationLogItem, OperationLogListResponse
from app.schemas.admin.profile import (
    AdminChangePasswordRequest,
    AdminProfileResponse,
    AdminProfileUpdateRequest,
)
from app.schemas.admin.question_bank import (
    AdminBatchOperationResponse,
    AdminQuestionBatchCategoryRequest,
    AdminQuestionBatchDeleteRequest,
    AdminQuestionCategoryBrief,
    AdminQuestionCategoryCreateRequest,
    AdminQuestionCategoryItem,
    AdminQuestionCategoryListResponse,
    AdminQuestionCategoryUpdateRequest,
    AdminQuestionCreateRequest,
    AdminQuestionDetailResponse,
    AdminQuestionImportResponse,
    AdminQuestionListItem,
    AdminQuestionListResponse,
    AdminQuestionOption,
    AdminQuestionOptionInput,
    AdminQuestionUpdateRequest,
)
from app.schemas.admin.settings import (
    AdminSettingCreateRequest,
    AdminSettingItem,
    AdminSettingsAllResponse,
    AdminSettingsBatchUpdateRequest,
    AdminSettingsGroupResponse,
    AdminSettingUpdateRequest,
)
from app.schemas.admin.users import (
    AdminUserItem,
    UserDetailResponse,
    UserListResponse,
    UserStatusUpdateRequest,
)

__all__ = [
    # Auth
    "AdminLoginRequest",
    "AdminAuthResponse",
    "AdminUserInfo",
    # Dashboard
    "DashboardSummaryResponse",
    # Users
    "AdminUserItem",
    "UserListResponse",
    "UserDetailResponse",
    "UserStatusUpdateRequest",
    # Logs
    "OperationLogItem",
    "OperationLogListResponse",
    # Content - Article
    "AdminArticleListResponse",
    "AdminArticleListItem",
    "AdminArticleDetailResponse",
    "AdminArticleCreateRequest",
    "AdminArticleUpdateRequest",
    # Content - Category
    "AdminCategoryListResponse",
    "AdminCategoryItem",
    "AdminCategoryBrief",
    "AdminCategoryCreateRequest",
    "AdminCategoryUpdateRequest",
    "AdminCategorySortRequest",
    # Content - Tag
    "AdminTagListResponse",
    "AdminTagItem",
    "AdminTagBrief",
    "AdminTagCreateRequest",
    "AdminTagUpdateRequest",
    # Question Bank - Category
    "AdminQuestionCategoryListResponse",
    "AdminQuestionCategoryItem",
    "AdminQuestionCategoryBrief",
    "AdminQuestionCategoryCreateRequest",
    "AdminQuestionCategoryUpdateRequest",
    # Question Bank - Question
    "AdminQuestionListResponse",
    "AdminQuestionListItem",
    "AdminQuestionDetailResponse",
    "AdminQuestionCreateRequest",
    "AdminQuestionUpdateRequest",
    "AdminQuestionOption",
    "AdminQuestionOptionInput",
    # Question Bank - Batch & Import
    "AdminQuestionBatchDeleteRequest",
    "AdminQuestionBatchCategoryRequest",
    "AdminBatchOperationResponse",
    "AdminQuestionImportResponse",
    # Settings
    "AdminSettingItem",
    "AdminSettingsAllResponse",
    "AdminSettingsGroupResponse",
    "AdminSettingUpdateRequest",
    "AdminSettingsBatchUpdateRequest",
    "AdminSettingCreateRequest",
    # Admins
    "AdminListItem",
    "AdminListResponse",
    "AdminCreateRequest",
    "AdminCreateResponse",
    "AdminUpdateRoleRequest",
    "AdminUpdateStatusRequest",
    "AdminResetPasswordResponse",
    # Profile
    "AdminProfileResponse",
    "AdminProfileUpdateRequest",
    "AdminChangePasswordRequest",
]
