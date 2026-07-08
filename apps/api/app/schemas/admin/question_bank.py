"""运营后台-题库管理 Pydantic 模型

对应 openapi.yaml 中的 admin-questions schemas:
- AdminQuestionListResponse / AdminQuestionListItem / AdminQuestionDetailResponse
- AdminQuestionCreateRequest / AdminQuestionUpdateRequest
- AdminQuestionOption / AdminQuestionOptionInput
- AdminQuestionImportResponse
- AdminQuestionBatchDeleteRequest / AdminQuestionBatchCategoryRequest
- AdminBatchOperationResponse
- AdminQuestionCategoryListResponse / AdminQuestionCategoryItem / AdminQuestionCategoryBrief
- AdminQuestionCategoryCreateRequest / AdminQuestionCategoryUpdateRequest
"""

from datetime import datetime

from pydantic import BaseModel, Field

# ========== 分类相关模型 ==========


class AdminQuestionCategoryBrief(BaseModel):
    """分类精简信息"""

    id: int
    name: str

    class Config:
        from_attributes = True


class AdminQuestionCategoryItem(BaseModel):
    """分类列表项（支持树形递归）"""

    id: int
    name: str = Field(..., description="分类名称")
    parent_id: int | None = Field(None, description="父分类 ID（顶级为 null）")
    sort_order: int = Field(0, description="排序权重")
    question_count: int = Field(0, description="题目数量")
    children: list["AdminQuestionCategoryItem"] = Field(
        default_factory=list, description="子分类（树形结构时返回）"
    )
    created_at: datetime

    class Config:
        from_attributes = True


class AdminQuestionCategoryListResponse(BaseModel):
    """分类列表响应"""

    items: list[AdminQuestionCategoryItem]


class AdminQuestionCategoryCreateRequest(BaseModel):
    """创建分类请求"""

    name: str = Field(..., description="分类名称", min_length=1, max_length=50)
    parent_id: int | None = Field(None, description="父分类 ID")
    sort_order: int = Field(0, description="排序权重")


class AdminQuestionCategoryUpdateRequest(BaseModel):
    """更新分类请求"""

    name: str | None = Field(None, description="分类名称", min_length=1, max_length=50)
    parent_id: int | None = Field(None, description="父分类 ID")
    sort_order: int | None = Field(None, description="排序权重")


# ========== 题目选项模型 ==========


class AdminQuestionOption(BaseModel):
    """题目选项"""

    id: str = Field(..., description="选项标识（A/B/C/D 等）")
    text: str = Field(..., description="选项内容")
    is_correct: bool = Field(False, description="是否正确答案")


class AdminQuestionOptionInput(BaseModel):
    """题目选项输入"""

    id: str = Field(..., description="选项标识")
    text: str = Field(..., description="选项内容")
    is_correct: bool = Field(False, description="是否正确答案")


# ========== 题目相关模型 ==========


class AdminQuestionListItem(BaseModel):
    """题目列表项"""

    id: int
    question_text: str = Field(..., description="题干")
    question_type: str = Field(..., description="题型")
    difficulty: str = Field(..., description="难度")
    category: AdminQuestionCategoryBrief
    is_active: bool = Field(..., description="是否启用")
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True


class AdminQuestionDetailResponse(BaseModel):
    """题目详情响应"""

    id: int
    question_text: str
    question_type: str
    difficulty: str
    category_id: int
    category: AdminQuestionCategoryBrief
    options: list[AdminQuestionOption] = Field(
        default_factory=list, description="选项列表（选择题使用）"
    )
    correct_answer: str | None = Field(None, description="正确答案")
    explanation: str | None = Field(None, description="答案解析")
    reference_answer: str | None = Field(None, description="参考答案要点（主观题）")
    keywords: list[str] = Field(default_factory=list, description="评分关键词")
    is_active: bool
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True


class AdminQuestionListResponse(BaseModel):
    """题目列表响应"""

    items: list[AdminQuestionListItem]
    total: int
    page: int
    page_size: int


class AdminQuestionCreateRequest(BaseModel):
    """创建题目请求"""

    question_text: str = Field(..., description="题干", min_length=1)
    question_type: str = Field(..., description="题型")
    difficulty: str = Field("medium", description="难度")
    category_id: int = Field(..., description="分类 ID")
    options: list[AdminQuestionOptionInput] = Field(
        default_factory=list, description="选项列表"
    )
    correct_answer: str | None = Field(None, description="正确答案")
    explanation: str | None = Field(None, description="答案解析")
    reference_answer: str | None = Field(None, description="参考答案要点")
    keywords: list[str] = Field(default_factory=list, description="评分关键词")
    is_active: bool = Field(True, description="是否启用")


class AdminQuestionUpdateRequest(BaseModel):
    """更新题目请求"""

    question_text: str | None = Field(None, description="题干", min_length=1)
    question_type: str | None = Field(None, description="题型")
    difficulty: str | None = Field(None, description="难度")
    category_id: int | None = Field(None, description="分类 ID")
    options: list[AdminQuestionOptionInput] | None = Field(None, description="选项列表")
    correct_answer: str | None = Field(None, description="正确答案")
    explanation: str | None = Field(None, description="答案解析")
    reference_answer: str | None = Field(None, description="参考答案要点")
    keywords: list[str] | None = Field(None, description="评分关键词")
    is_active: bool | None = Field(None, description="是否启用")


# ========== 批量操作模型 ==========


class AdminQuestionBatchDeleteRequest(BaseModel):
    """批量删除请求"""

    ids: list[int] = Field(..., description="题目 ID 列表", min_length=1, max_length=100)


class AdminQuestionBatchCategoryRequest(BaseModel):
    """批量修改分类请求"""

    ids: list[int] = Field(..., description="题目 ID 列表", min_length=1, max_length=100)
    category_id: int = Field(..., description="目标分类 ID")


class AdminBatchOperationResponse(BaseModel):
    """批量操作响应"""

    success: bool = True
    total_count: int
    success_count: int
    fail_count: int


# ========== 导入相关模型 ==========


class QuestionImportError(BaseModel):
    """导入错误详情"""

    row: int = Field(..., description="行号")
    error: str = Field(..., description="错误原因")


class AdminQuestionImportResponse(BaseModel):
    """题目导入响应"""

    success: bool = True
    total_count: int = Field(..., description="总记录数")
    success_count: int = Field(..., description="成功导入数")
    skip_count: int = Field(..., description="跳过数（重复等）")
    fail_count: int = Field(..., description="失败数")
    errors: list[QuestionImportError] = Field(
        default_factory=list, description="失败详情"
    )


# ========== 统计模型 ==========


class QuestionTypeStats(BaseModel):
    """题型统计"""

    question_type: str
    count: int


class QuestionDifficultyStats(BaseModel):
    """难度统计"""

    difficulty: str
    count: int
