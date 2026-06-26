"""简历路由

对应 openapi.yaml 中的 2 个端点：
- GET /api/resume — 获取当前用户简历
- PUT /api/resume — 更新简历（upsert 语义，有则更新无则创建）

分层规范：
- Router 层只做参数解析、调用 Service、返回响应
- 不直接操作数据库（通过 Service 层）
- 归属校验通过 current_user.user_id 隐式完成（JWT 解析）
"""

from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.dependencies import CurrentUser, get_current_user
from app.schemas.resume import ResumeResponse, ResumeUpdateRequest
from app.services.resume_service import ResumeService

router = APIRouter(prefix="/api/resume", tags=["resume"])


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
