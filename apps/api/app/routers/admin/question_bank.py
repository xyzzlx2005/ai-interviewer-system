"""运营后台-题库管理路由

对应 openapi.yaml 中的 admin-questions 端点：
- GET /api/admin/questions - 题目列表
- GET /api/admin/questions/{id} - 题目详情
- POST /api/admin/questions - 创建题目
- PUT /api/admin/questions/{id} - 更新题目
- DELETE /api/admin/questions/{id} - 删除题目
- POST /api/admin/questions/import - 批量导入
- POST /api/admin/questions/batch-delete - 批量删除
- POST /api/admin/questions/batch-update-category - 批量移动分类
- GET /api/admin/questions/categories - 分类列表
- POST /api/admin/questions/categories - 创建分类
- PUT /api/admin/questions/categories/{id} - 更新分类
- DELETE /api/admin/questions/categories/{id} - 删除分类

分层规范：
- 所有后台接口需校验 admin 角色
- Router 层只做参数解析、调用 Service、返回响应
- 关键操作记录操作日志
"""

from fastapi import APIRouter, Depends, File, Form, Query, Request, UploadFile, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.dependencies import CurrentUser, get_current_admin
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
    AdminQuestionUpdateRequest,
    QuestionImportError,
)
from app.services.admin.question_bank_service import AdminQuestionBankService

router = APIRouter(prefix="/api/admin/questions", tags=["admin-questions"])


# ========== 题目相关路由 ==========


DIFFICULTY_MAP = {1: "easy", 2: "easy", 3: "medium", 4: "hard", 5: "hard"}


def _map_difficulty(level: int) -> str:
    return DIFFICULTY_MAP.get(level, "medium")


def _question_to_list_item(question) -> AdminQuestionListItem:
    return AdminQuestionListItem(
        id=question.id,
        question_text=question.question_text,
        question_type=question.question_type,
        difficulty=_map_difficulty(question.difficulty),
        category=AdminQuestionCategoryBrief(
            id=question.category.id if question.category else 0,
            name=question.category.name if question.category else "",
        ),
        is_active=question.is_active,
        created_at=question.created_at,
        updated_at=question.updated_at,
    )


def _question_to_detail(question) -> AdminQuestionDetailResponse:
    """将 InterviewQuestion ORM 对象转换为详情响应模型"""
    # 解析 options JSON
    options_list = []
    if question.options and isinstance(question.options, list):
        for opt in question.options:
            if isinstance(opt, dict):
                options_list.append(
                    AdminQuestionOption(
                        id=opt.get("id", ""),
                        text=opt.get("text", ""),
                        is_correct=opt.get("is_correct", False),
                    )
                )

    # 解析 keywords JSON
    keywords_list = []
    if question.keywords and isinstance(question.keywords, list):
        keywords_list = [str(k) for k in question.keywords]

    return AdminQuestionDetailResponse(
        id=question.id,
        question_text=question.question_text,
        question_type=question.question_type,
        difficulty=_map_difficulty(question.difficulty),
        category_id=question.category_id,
        category=AdminQuestionCategoryBrief(
            id=question.category.id if question.category else 0,
            name=question.category.name if question.category else "",
        ),
        options=options_list,
        correct_answer=question.correct_answer,
        explanation=question.explanation,
        reference_answer=question.reference_answer,
        keywords=keywords_list,
        is_active=question.is_active,
        created_at=question.created_at,
        updated_at=question.updated_at,
    )


@router.get("", response_model=AdminQuestionListResponse)
async def get_questions(
    page: int = Query(1, ge=1, description="页码（从 1 开始）"),
    page_size: int = Query(20, ge=1, le=100, description="每页数量"),
    keyword: str | None = Query(None, description="搜索关键词（题干模糊匹配）"),
    category_id: int | None = Query(None, description="按分类 ID 筛选"),
    question_type: str | None = Query(
        None,
        description="按题型筛选",
        regex="^(single_choice|multiple_choice|true_false|short_answer|essay|coding)$",
    ),
    difficulty: str | None = Query(
        None,
        description="按难度筛选",
        regex="^(easy|medium|hard)$",
    ),
    is_active: bool | None = Query(None, description="按启用状态筛选"),
    sort_by: str = Query("created_at", description="排序字段"),
    sort_order: str = Query("desc", description="排序方向"),
    current_user: CurrentUser = Depends(get_current_admin),
    db: AsyncSession = Depends(get_db),
):
    """获取题目列表（分页/搜索/筛选）

    - 需要 admin 权限
    - 支持关键词搜索、分类筛选、题型筛选、难度筛选
    - 默认按创建时间倒序排列
    """
    questions, total = await AdminQuestionBankService.get_questions(
        db,
        page=page,
        page_size=page_size,
        keyword=keyword,
        category_id=category_id,
        question_type=question_type,
        difficulty=difficulty,
        is_active=is_active,
        sort_by=sort_by,
        sort_order=sort_order,
    )

    items = [_question_to_list_item(q) for q in questions]

    return AdminQuestionListResponse(
        items=items,
        total=total,
        page=page,
        page_size=page_size,
    )


# ========== 分类相关路由 ==========


def _category_to_item(cat_dict: dict) -> AdminQuestionCategoryItem:
    """将分类字典（树形）转换为响应模型"""
    children = [
        _category_to_item(child) for child in cat_dict.get("children", [])
    ]
    return AdminQuestionCategoryItem(
        id=cat_dict["id"],
        name=cat_dict["name"],
        parent_id=cat_dict.get("parent_id"),
        sort_order=cat_dict.get("sort_order", 0),
        question_count=cat_dict.get("question_count", 0),
        children=children,
        created_at=cat_dict["created_at"],
    )


@router.get("/categories", response_model=AdminQuestionCategoryListResponse)
async def get_categories(
    current_user: CurrentUser = Depends(get_current_admin),
    db: AsyncSession = Depends(get_db),
):
    """获取题目分类列表（树形结构）

    - 需要 admin 权限
    - 返回树形结构，支持多级分类
    """
    tree = await AdminQuestionBankService.get_category_tree(db)
    items = [_category_to_item(node) for node in tree]
    return AdminQuestionCategoryListResponse(items=items)


@router.post(
    "/categories",
    response_model=AdminQuestionCategoryItem,
    status_code=status.HTTP_201_CREATED,
)
async def create_category(
    request: Request,
    category_data: AdminQuestionCategoryCreateRequest,
    current_user: CurrentUser = Depends(get_current_admin),
    db: AsyncSession = Depends(get_db),
):
    """创建题目分类

    - 需要 admin 权限
    - 支持创建多级分类
    - 记录操作日志
    """
    category = await AdminQuestionBankService.create_category(
        db,
        name=category_data.name,
        parent_id=category_data.parent_id,
        sort_order=category_data.sort_order,
    )

    # 记录操作日志
    ip = request.client.host if request.client else None
    user_agent = request.headers.get("user-agent")
    await AdminQuestionBankService.log_operation(
        db,
        admin_id=current_user.user_id,
        operation_type="create",
        target_type="question_category",
        target_id=category.id,
        detail={"name": category_data.name},
        ip_address=ip,
        user_agent=user_agent,
    )

    await db.commit()

    return AdminQuestionCategoryItem(
        id=category.id,
        name=category.name,
        parent_id=category.parent_id,
        sort_order=category.sort_order,
        question_count=category.question_count or 0,
        children=[],
        created_at=category.created_at,
    )


@router.put(
    "/categories/{category_id}", response_model=AdminQuestionCategoryItem
)
async def update_category(
    request: Request,
    category_id: int,
    category_data: AdminQuestionCategoryUpdateRequest,
    current_user: CurrentUser = Depends(get_current_admin),
    db: AsyncSession = Depends(get_db),
):
    """更新题目分类

    - 需要 admin 权限
    - 支持部分更新
    - 记录操作日志
    """
    category = await AdminQuestionBankService.update_category(
        db,
        category_id=category_id,
        name=category_data.name,
        parent_id=category_data.parent_id,
        sort_order=category_data.sort_order,
    )

    # 记录操作日志
    ip = request.client.host if request.client else None
    user_agent = request.headers.get("user-agent")
    updated_fields = list(category_data.model_dump(exclude_none=True).keys())
    await AdminQuestionBankService.log_operation(
        db,
        admin_id=current_user.user_id,
        operation_type="update",
        target_type="question_category",
        target_id=category_id,
        detail={"fields_updated": updated_fields},
        ip_address=ip,
        user_agent=user_agent,
    )

    await db.commit()

    return AdminQuestionCategoryItem(
        id=category.id,
        name=category.name,
        parent_id=category.parent_id,
        sort_order=category.sort_order,
        question_count=category.question_count or 0,
        children=[],
        created_at=category.created_at,
    )


@router.delete("/categories/{category_id}")
async def delete_category(
    request: Request,
    category_id: int,
    current_user: CurrentUser = Depends(get_current_admin),
    db: AsyncSession = Depends(get_db),
):
    """删除题目分类

    - 需要 admin 权限
    - 若分类下存在题目或子分类，需先处理
    - 记录操作日志
    """
    await AdminQuestionBankService.delete_category(db, category_id)

    # 记录操作日志
    ip = request.client.host if request.client else None
    user_agent = request.headers.get("user-agent")
    await AdminQuestionBankService.log_operation(
        db,
        admin_id=current_user.user_id,
        operation_type="delete",
        target_type="question_category",
        target_id=category_id,
        ip_address=ip,
        user_agent=user_agent,
    )

    await db.commit()
    return {"message": "分类删除成功", "success": True}


@router.get("/{question_id}", response_model=AdminQuestionDetailResponse)
async def get_question_detail(
    question_id: int,
    current_user: CurrentUser = Depends(get_current_admin),
    db: AsyncSession = Depends(get_db),
):
    """获取题目详情

    - 需要 admin 权限
    - 题目不存在时返回 404（NOT_FOUND_009）
    """
    question = await AdminQuestionBankService.get_question_by_id(db, question_id)
    return _question_to_detail(question)


@router.post(
    "",
    response_model=AdminQuestionDetailResponse,
    status_code=status.HTTP_201_CREATED,
)
async def create_question(
    request: Request,
    question_data: AdminQuestionCreateRequest,
    current_user: CurrentUser = Depends(get_current_admin),
    db: AsyncSession = Depends(get_db),
):
    """创建新题目

    - 需要 admin 权限
    - 记录操作日志
    """
    # 将 options 转换为 dict 列表
    options_dict = None
    if question_data.options:
        options_dict = [opt.model_dump() for opt in question_data.options]

    question = await AdminQuestionBankService.create_question(
        db,
        question_text=question_data.question_text,
        question_type=question_data.question_type,
        difficulty=question_data.difficulty,
        category_id=question_data.category_id,
        options=options_dict,
        correct_answer=question_data.correct_answer,
        explanation=question_data.explanation,
        reference_answer=question_data.reference_answer,
        keywords=question_data.keywords,
        is_active=question_data.is_active,
        admin_id=current_user.user_id,
    )

    # 记录操作日志
    ip = request.client.host if request.client else None
    user_agent = request.headers.get("user-agent")
    await AdminQuestionBankService.log_operation(
        db,
        admin_id=current_user.user_id,
        operation_type="create",
        target_type="question",
        target_id=question.id,
        detail={"question_text_preview": question_data.question_text[:50]},
        ip_address=ip,
        user_agent=user_agent,
    )

    await db.commit()
    return _question_to_detail(question)


@router.put("/{question_id}", response_model=AdminQuestionDetailResponse)
async def update_question(
    request: Request,
    question_id: int,
    question_data: AdminQuestionUpdateRequest,
    current_user: CurrentUser = Depends(get_current_admin),
    db: AsyncSession = Depends(get_db),
):
    """更新题目

    - 需要 admin 权限
    - 支持部分更新（只更新传入的字段）
    - 记录操作日志
    """
    # 将 options 转换为 dict 列表
    options_dict = None
    if question_data.options is not None:
        options_dict = [opt.model_dump() for opt in question_data.options]

    question = await AdminQuestionBankService.update_question(
        db,
        question_id=question_id,
        question_text=question_data.question_text,
        question_type=question_data.question_type,
        difficulty=question_data.difficulty,
        category_id=question_data.category_id,
        options=options_dict,
        correct_answer=question_data.correct_answer,
        explanation=question_data.explanation,
        reference_answer=question_data.reference_answer,
        keywords=question_data.keywords,
        is_active=question_data.is_active,
        admin_id=current_user.user_id,
    )

    # 记录操作日志
    ip = request.client.host if request.client else None
    user_agent = request.headers.get("user-agent")
    updated_fields = list(question_data.model_dump(exclude_none=True).keys())
    await AdminQuestionBankService.log_operation(
        db,
        admin_id=current_user.user_id,
        operation_type="update",
        target_type="question",
        target_id=question_id,
        detail={"fields_updated": updated_fields},
        ip_address=ip,
        user_agent=user_agent,
    )

    await db.commit()
    return _question_to_detail(question)


@router.delete("/{question_id}")
async def delete_question(
    request: Request,
    question_id: int,
    current_user: CurrentUser = Depends(get_current_admin),
    db: AsyncSession = Depends(get_db),
):
    """删除题目（软删除）

    - 需要 admin 权限
    - 软删除，保留记录
    - 记录操作日志
    """
    await AdminQuestionBankService.delete_question(
        db, question_id, admin_id=current_user.user_id
    )

    # 记录操作日志
    ip = request.client.host if request.client else None
    user_agent = request.headers.get("user-agent")
    await AdminQuestionBankService.log_operation(
        db,
        admin_id=current_user.user_id,
        operation_type="delete",
        target_type="question",
        target_id=question_id,
        ip_address=ip,
        user_agent=user_agent,
    )

    await db.commit()
    return {"message": "题目删除成功", "success": True}


# ========== 批量操作路由 ==========


@router.post("/batch-delete", response_model=AdminBatchOperationResponse)
async def batch_delete_questions(
    request: Request,
    batch_data: AdminQuestionBatchDeleteRequest,
    current_user: CurrentUser = Depends(get_current_admin),
    db: AsyncSession = Depends(get_db),
):
    """批量删除题目

    - 需要 admin 权限
    - 软删除，最多 100 条
    - 记录操作日志
    """
    success_count, fail_count = await AdminQuestionBankService.batch_delete_questions(
        db, batch_data.ids, admin_id=current_user.user_id
    )

    # 记录操作日志
    ip = request.client.host if request.client else None
    user_agent = request.headers.get("user-agent")
    await AdminQuestionBankService.log_operation(
        db,
        admin_id=current_user.user_id,
        operation_type="batch_delete",
        target_type="question",
        detail={
            "total_count": len(batch_data.ids),
            "success_count": success_count,
            "fail_count": fail_count,
        },
        ip_address=ip,
        user_agent=user_agent,
    )

    await db.commit()
    return AdminBatchOperationResponse(
        success=True,
        total_count=len(batch_data.ids),
        success_count=success_count,
        fail_count=fail_count,
    )


@router.post(
    "/batch-update-category", response_model=AdminBatchOperationResponse
)
async def batch_move_category(
    request: Request,
    batch_data: AdminQuestionBatchCategoryRequest,
    current_user: CurrentUser = Depends(get_current_admin),
    db: AsyncSession = Depends(get_db),
):
    """批量修改题目分类

    - 需要 admin 权限
    - 最多 100 条
    - 记录操作日志
    """
    success_count, fail_count = await AdminQuestionBankService.batch_move_category(
        db,
        question_ids=batch_data.ids,
        target_category_id=batch_data.category_id,
        admin_id=current_user.user_id,
    )

    # 记录操作日志
    ip = request.client.host if request.client else None
    user_agent = request.headers.get("user-agent")
    await AdminQuestionBankService.log_operation(
        db,
        admin_id=current_user.user_id,
        operation_type="batch_move",
        target_type="question",
        detail={
            "total_count": len(batch_data.ids),
            "success_count": success_count,
            "fail_count": fail_count,
            "target_category_id": batch_data.category_id,
        },
        ip_address=ip,
        user_agent=user_agent,
    )

    await db.commit()
    return AdminBatchOperationResponse(
        success=True,
        total_count=len(batch_data.ids),
        success_count=success_count,
        fail_count=fail_count,
    )


@router.post("/import", response_model=AdminQuestionImportResponse)
async def import_questions(
    request: Request,
    file: UploadFile = File(..., description="CSV 文件（UTF-8 编码）"),
    category_id: int | None = Form(None, description="目标分类 ID（可选）"),
    current_user: CurrentUser = Depends(get_current_admin),
    db: AsyncSession = Depends(get_db),
):
    """批量导入题目（CSV 文件）

    - 需要 admin 权限
    - 支持 CSV 格式，UTF-8 编码
    - 记录操作日志
    """
    # 验证文件类型
    filename = file.filename or ""
    if not filename.lower().endswith(".csv"):
        return AdminQuestionImportResponse(
            success=False,
            total_count=0,
            success_count=0,
            skip_count=0,
            fail_count=1,
            errors=[QuestionImportError(row=0, error="文件格式错误，仅支持 CSV 文件")],
        )

    # 读取文件内容
    content = await file.read()

    result = await AdminQuestionBankService.import_questions_from_csv(
        db,
        file_content=content,
        category_id=category_id,
        admin_id=current_user.user_id,
    )

    # 记录操作日志
    ip = request.client.host if request.client else None
    user_agent = request.headers.get("user-agent")
    await AdminQuestionBankService.log_operation(
        db,
        admin_id=current_user.user_id,
        operation_type="import",
        target_type="question",
        detail={
            "filename": filename,
            "total_count": result["total_count"],
            "success_count": result["success_count"],
            "skip_count": result["skip_count"],
            "fail_count": result["fail_count"],
        },
        ip_address=ip,
        user_agent=user_agent,
    )

    await db.commit()
    return AdminQuestionImportResponse(
        success=result["success"],
        total_count=result["total_count"],
        success_count=result["success_count"],
        skip_count=result["skip_count"],
        fail_count=result["fail_count"],
        errors=[
            QuestionImportError(row=e["row"], error=e["error"])
            for e in result["errors"]
        ],
    )
