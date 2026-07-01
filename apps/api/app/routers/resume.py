"""简历路由

对应 openapi.yaml 中的端点：
- GET /api/resume — 获取当前用户简历
- PUT /api/resume — 更新简历（upsert 语义，有则更新无则创建）
- POST /api/resume/parse — 解析简历文件（Task 14）
- POST /api/resume/optimize — 发起简历优化（Task 17）
- GET /api/resume/optimize/history — 获取优化历史列表（Task 17）
- GET /api/resume/optimize/{id} — 获取单条优化详情（Task 17）
- POST /api/resume/optimize/{id}/apply — 应用优化结果（Task 17）
- POST /api/resume/cover-letter — 生成求职信（Task 17）
- POST /api/resume/self-intro — 生成自我介绍稿（Task 17）
- GET /api/resume/cover-letter/history — 获取求职信历史（Task 17）

分层规范：
- Router 层只做参数解析、调用 Service、返回响应
- 不直接操作数据库（通过 Service 层）
- 归属校验通过 current_user.user_id 隐式完成（JWT 解析）
"""

from fastapi import APIRouter, Depends, File, Form, Query, UploadFile
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.dependencies import CurrentUser, get_current_user
from app.core.exceptions import param_invalid
from app.core.logging import logger
from app.schemas.resume import (
    CoverLetterHistoryResponse,
    CoverLetterRequest,
    CoverLetterResponse,
    OptimizeHistoryListResponse,
    OptimizeResumeRequest,
    OptimizeResumeResponse,
    ParseResumeResponse,
    ResumeResponse,
    ResumeUpdateRequest,
    SelfIntroRequest,
    SelfIntroResponse,
)
from app.services.resume_optimize_service import ResumeOptimizeService
from app.services.resume_parser.resume_parser_service import ResumeParserService
from app.services.resume_service import ResumeService

router = APIRouter(prefix="/api/resume", tags=["resume"])

MAX_FILE_SIZE = 5 * 1024 * 1024  # 5MB
ALLOWED_EXTENSIONS = {"pdf", "docx"}


@router.get("", response_model=ResumeResponse)
async def get_resume(
    current_user: CurrentUser = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """获取当前用户简历

    - 需要 JWT 认证
    - 简历不存在时返回 404（NOT_FOUND_002），前端引导用户录入
    """
    resume = await ResumeService.get_resume_by_user_id(db, current_user.user_id)
    return ResumeResponse(
        id=resume.id,
        user_id=resume.user_id,
        education=resume.education,
        project_exp=resume.project_exp,
        skills=resume.skills,
        awards=resume.awards,
        updated_at=resume.updated_at,
    )


@router.put("", response_model=ResumeResponse)
async def update_resume(
    request: ResumeUpdateRequest,
    current_user: CurrentUser = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """更新简历（手动录入，upsert 语义）

    - 需要 JWT 认证
    - education/project_exp/skills 必填，awards 可选
    - 更新成功后异步触发 FAISS 向量索引更新
    - 日志中不打印简历文本（P-07）
    """
    resume = await ResumeService.upsert_resume(
        db=db,
        user_id=current_user.user_id,
        education=request.education,
        project_exp=request.project_exp,
        skills=request.skills,
        awards=request.awards,
    )
    return ResumeResponse(
        id=resume.id,
        user_id=resume.user_id,
        education=resume.education,
        project_exp=resume.project_exp,
        skills=resume.skills,
        awards=resume.awards,
        updated_at=resume.updated_at,
    )


# ========== Task 14: 简历文件解析 ==========


def _get_file_extension(filename: str) -> str:
    """获取文件扩展名（小写，不含点）

    Args:
        filename: 文件名

    Returns:
        小写扩展名
    """
    if "." not in filename:
        return ""
    return filename.rsplit(".", 1)[1].lower()


@router.post("/parse", response_model=ParseResumeResponse)
async def parse_resume(
    file: UploadFile = File(..., description="简历文件（.pdf 或 .docx）"),
    extract_mode: str = Form(default="structured", description="提取模式（basic/structured）"),
    current_user: CurrentUser = Depends(get_current_user),
):
    """解析简历文件

    - 需要 JWT 认证
    - 支持 PDF 和 DOCX 格式
    - 文件大小限制 5MB
    - 原始文件不持久化，仅内存处理（P-07 隐私保护）
    - 日志中不打印简历内容

    错误码：
    - PARAM_002: 文件为空 / 格式不支持 / 大小超限
    """
    file_name = file.filename or "unknown"

    if not file_name or file_name == "unknown":
        raise param_invalid("file", "文件名为空")

    ext = _get_file_extension(file_name)
    if ext not in ALLOWED_EXTENSIONS:
        raise param_invalid(
            "file",
            f"不支持的文件格式：{ext}，仅支持 pdf 和 docx",
        )

    file_bytes = await file.read()
    file_size = len(file_bytes)

    if file_size == 0:
        raise param_invalid("file", "文件内容为空")

    if file_size > MAX_FILE_SIZE:
        raise param_invalid(
            "file",
            f"文件大小超过限制：{file_size // 1024}KB > {MAX_FILE_SIZE // 1024}KB",
        )

    logger.info(
        f"简历解析请求, user_id={current_user.user_id}, "
        f"file_name={file_name}, file_type={ext}, size={file_size}"
    )

    parser_service = ResumeParserService()
    result = await parser_service.parse_resume_async(file_bytes, file_name, ext)
    return result


# ========== Task 17: 简历优化相关端点 ==========


@router.post("/optimize", response_model=OptimizeResumeResponse)
async def optimize_resume(
    request: OptimizeResumeRequest,
    current_user: CurrentUser = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """发起简历优化

    - 需要 JWT 认证
    - AI 不可用时自动降级为模板建议
    - 优化结果保存到历史记录
    """
    result = await ResumeOptimizeService.optimize_resume(
        db=db,
        user_id=current_user.user_id,
        target_position_id=request.target_position_id,
        optimize_type=request.optimize_type,
    )
    return OptimizeResumeResponse(**result)


@router.get("/optimize/history", response_model=OptimizeHistoryListResponse)
async def get_optimize_history(
    page: int = Query(1, ge=1),
    page_size: int = Query(10, ge=1, le=20),
    current_user: CurrentUser = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """获取优化历史列表

    - 需要 JWT 认证
    - 按时间倒序排列
    - 支持分页
    """
    result = await ResumeOptimizeService.get_optimize_history(
        db=db,
        user_id=current_user.user_id,
        page=page,
        page_size=page_size,
    )
    return OptimizeHistoryListResponse(**result)


@router.get("/optimize/{optimization_id}", response_model=OptimizeResumeResponse)
async def get_optimize_detail(
    optimization_id: int,
    current_user: CurrentUser = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """获取单条优化详情

    - 需要 JWT 认证
    - 只能查看自己的优化记录
    """
    result = await ResumeOptimizeService.get_optimize_detail(
        db=db,
        user_id=current_user.user_id,
        optimization_id=optimization_id,
    )
    return OptimizeResumeResponse(**result)


@router.post("/optimize/{optimization_id}/apply", response_model=ResumeResponse)
async def apply_optimization(
    optimization_id: int,
    current_user: CurrentUser = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """应用优化结果到简历

    - 需要 JWT 认证
    - 只能应用自己的优化记录
    - 应用后标记为已应用
    """
    resume = await ResumeOptimizeService.apply_optimization(
        db=db,
        user_id=current_user.user_id,
        optimization_id=optimization_id,
    )
    return ResumeResponse(
        id=resume.id,
        user_id=resume.user_id,
        education=resume.education,
        project_exp=resume.project_exp,
        skills=resume.skills,
        awards=resume.awards,
        updated_at=resume.updated_at,
    )


@router.post("/cover-letter", response_model=CoverLetterResponse)
async def generate_cover_letter(
    request: CoverLetterRequest,
    current_user: CurrentUser = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """生成求职信

    - 需要 JWT 认证
    - 支持 professional/passionate/concise 三种风格
    - AI 不可用时自动降级为模板
    """
    result = await ResumeOptimizeService.generate_cover_letter(
        db=db,
        user_id=current_user.user_id,
        position_id=request.position_id,
        job_description=request.job_description,
        style=request.style,
    )
    return CoverLetterResponse(**result)


@router.post("/self-intro", response_model=SelfIntroResponse)
async def generate_self_intro(
    request: SelfIntroRequest,
    current_user: CurrentUser = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """生成自我介绍稿

    - 需要 JWT 认证
    - 支持 1min/2min/3min 三种时长
    - AI 不可用时自动降级为模板
    """
    result = await ResumeOptimizeService.generate_self_intro(
        db=db,
        user_id=current_user.user_id,
        position_id=request.position_id,
        duration=request.duration,
    )
    return SelfIntroResponse(**result)


@router.get("/cover-letter/history", response_model=CoverLetterHistoryResponse)
async def get_cover_letter_history(
    page: int = Query(1, ge=1),
    page_size: int = Query(10, ge=1, le=20),
    current_user: CurrentUser = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """获取求职信历史列表

    - 需要 JWT 认证
    - 按时间倒序排列
    - 支持分页
    """
    result = await ResumeOptimizeService.get_cover_letter_history(
        db=db,
        user_id=current_user.user_id,
        page=page,
        page_size=page_size,
    )
    return CoverLetterHistoryResponse(**result)
