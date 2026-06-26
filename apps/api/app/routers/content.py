"""内容管理路由（岗位库 + 题库）

对应 openapi.yaml 中的 3 个端点：
- GET /api/positions — 获取岗位列表（按分类筛选）
- GET /api/positions/{position_id} — 获取岗位详情
- GET /api/questions — 按岗位获取题目列表

分层规范：
- 所有内容接口公开访问，无需登录
- Router 层只做参数解析、调用 Service、返回响应
"""


from fastapi import APIRouter, Depends, Query
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.schemas.content import PositionDetail, PositionItem, QuestionItem
from app.services.content_service import ContentService

router = APIRouter(prefix="/api", tags=["content"])


@router.get("/positions", response_model=list[PositionItem])
async def get_positions(
    category: str | None = Query(
        None,
        description="按岗位分类筛选",
        enum=["技术", "产品", "运营", "市场", "设计", "全部"],
    ),
    db: AsyncSession = Depends(get_db),
):
    """获取岗位列表

    - 公开访问，无需登录
    - category 参数可选，传"全部"或不传表示返回所有岗位
    """
    positions = await ContentService.get_positions(db, category)
    return [
        PositionItem(
            id=p.id,
            title=p.title,
            category=p.category,
            icon=p.icon,
        )
        for p in positions
    ]


@router.get("/positions/{position_id}", response_model=PositionDetail)
async def get_position_detail(
    position_id: int,
    db: AsyncSession = Depends(get_db),
):
    """获取岗位详情

    - 公开访问，无需登录
    - 岗位不存在时返回 404（NOT_FOUND_003）
    """
    position = await ContentService.get_position_by_id(db, position_id)
    return PositionDetail(
        id=position.id,
        title=position.title,
        category=position.category,
        description=position.description,
        icon=position.icon,
    )


@router.get("/questions", response_model=list[QuestionItem])
async def get_questions(
    position_id: int = Query(..., description="岗位 ID（必填）"),
    difficulty: int | None = Query(
        None,
        description="难度等级（1-5，可选）",
        ge=1,
        le=5,
    ),
    question_type: str | None = Query(
        None,
        description="题目类型（可选）",
        enum=["技术题", "行为题", "场景题", "压力题"],
    ),
    db: AsyncSession = Depends(get_db),
):
    """按岗位获取题目列表

    - 公开访问，无需登录
    - position_id 必填，difficulty 和 question_type 可选
    - 默认按难度升序排列
    """
    questions = await ContentService.get_questions(
        db,
        position_id=position_id,
        difficulty=difficulty,
        question_type=question_type,
    )
    return [
        QuestionItem(
            id=q.id,
            question_text=q.question_text,
            difficulty=q.difficulty,
            question_type=q.question_type,
            keywords=q.keywords,
        )
        for q in questions
    ]
