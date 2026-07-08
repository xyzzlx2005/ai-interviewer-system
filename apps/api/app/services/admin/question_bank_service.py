"""运营后台-题库管理服务层

职责：
- 题目 CRUD（带软删除）
- 分类 CRUD（支持树形结构、排序）
- 批量导入（CSV 格式解析 + 数据校验）
- 批量删除
- 批量修改分类
- 难度/题型统计
- 操作日志记录

设计要点：
- 所有查询默认过滤 is_deleted=False 的题目
- 分类支持无限级树形结构
- 操作日志通过 OperationLog 模型记录
- 使用 selectinload 预加载关联数据，避免 N+1 问题
"""

import csv
import io
import json
from typing import Any

from sqlalchemy import desc, func, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.core.exceptions import (
    not_found_question,
    not_found_question_category,
    param_duplicate,
    param_invalid,
)
from app.core.logging import logger
from app.models.operation_log import OperationLog
from app.models.question import InterviewQuestion, QuestionCategory

# 题型映射（CSV 中文 -> 英文枚举）
QUESTION_TYPE_MAP = {
    "单选题": "single_choice",
    "single_choice": "single_choice",
    "多选题": "multiple_choice",
    "multiple_choice": "multiple_choice",
    "判断题": "true_false",
    "true_false": "true_false",
    "简答题": "short_answer",
    "short_answer": "short_answer",
    "论述题": "essay",
    "essay": "essay",
    "编程题": "coding",
    "coding": "coding",
}

# 难度映射
DIFFICULTY_MAP = {
    "简单": "easy",
    "easy": "easy",
    "中等": "medium",
    "medium": "medium",
    "困难": "hard",
    "hard": "hard",
}


class AdminQuestionBankService:
    """运营后台题库管理服务"""

    # ========== 题目相关 ==========

    @staticmethod
    async def get_questions(
        db: AsyncSession,
        page: int = 1,
        page_size: int = 20,
        keyword: str | None = None,
        category_id: int | None = None,
        question_type: str | None = None,
        difficulty: str | None = None,
        is_active: bool | None = None,
        sort_by: str = "created_at",
        sort_order: str = "desc",
    ) -> tuple[list[InterviewQuestion], int]:
        """获取题目列表（分页 + 筛选）

        Args:
            db: 数据库会话
            page: 页码
            page_size: 每页数量
            keyword: 搜索关键词（题干模糊匹配）
            category_id: 分类 ID 筛选
            question_type: 题型筛选
            difficulty: 难度筛选
            is_active: 是否启用筛选
            sort_by: 排序字段
            sort_order: 排序方向（asc/desc）

        Returns:
            (题目列表, 总数)
        """
        stmt = select(InterviewQuestion).where(InterviewQuestion.is_deleted.is_(False))

        # 关键词搜索
        if keyword:
            keyword_pattern = f"%{keyword}%"
            stmt = stmt.where(InterviewQuestion.question_text.ilike(keyword_pattern))

        # 分类筛选
        if category_id is not None:
            stmt = stmt.where(InterviewQuestion.category_id == category_id)

        # 题型筛选
        if question_type:
            stmt = stmt.where(InterviewQuestion.question_type == question_type)

        # 难度筛选
        if difficulty:
            stmt = stmt.where(InterviewQuestion.difficulty == difficulty)

        # 启用状态筛选
        if is_active is not None:
            stmt = stmt.where(InterviewQuestion.is_active == is_active)

        # 统计总数
        count_stmt = select(func.count()).select_from(stmt.subquery())
        total_result = await db.execute(count_stmt)
        total = total_result.scalar() or 0

        # 排序
        sort_column = getattr(InterviewQuestion, sort_by, InterviewQuestion.created_at)
        if sort_order == "desc":
            stmt = stmt.order_by(desc(sort_column), desc(InterviewQuestion.id))
        else:
            stmt = stmt.order_by(sort_column, InterviewQuestion.id)

        # 分页 + 预加载
        stmt = stmt.options(
            selectinload(InterviewQuestion.category),
        ).offset((page - 1) * page_size).limit(page_size)

        result = await db.execute(stmt)
        questions = list(result.scalars().all())

        return questions, total

    @staticmethod
    async def get_question_by_id(
        db: AsyncSession, question_id: int
    ) -> InterviewQuestion:
        """获取题目详情

        Raises:
            AppException(NOT_FOUND_009): 题目不存在
        """
        result = await db.execute(
            select(InterviewQuestion)
            .options(
                selectinload(InterviewQuestion.category),
            )
            .where(
                InterviewQuestion.id == question_id,
                InterviewQuestion.is_deleted.is_(False),
            )
        )
        question = result.scalar_one_or_none()
        if question is None:
            raise not_found_question()
        return question

    @staticmethod
    async def create_question(
        db: AsyncSession,
        question_text: str,
        question_type: str,
        difficulty: str,
        category_id: int,
        options: list[dict[str, Any]] | None = None,
        correct_answer: str | None = None,
        explanation: str | None = None,
        reference_answer: str | None = None,
        keywords: list[str] | None = None,
        is_active: bool = True,
        admin_id: int = 0,
    ) -> InterviewQuestion:
        """创建题目

        Args:
            db: 数据库会话
            question_text: 题干
            question_type: 题型
            difficulty: 难度
            category_id: 分类 ID
            options: 选项列表
            correct_answer: 正确答案
            explanation: 答案解析
            reference_answer: 参考答案要点
            keywords: 关键词列表
            is_active: 是否启用
            admin_id: 操作人 ID

        Returns:
            创建的题目对象

        Raises:
            AppException(NOT_FOUND_010): 分类不存在
        """
        # 验证分类存在
        category = await AdminQuestionBankService._get_category_by_id(db, category_id)
        if category is None:
            raise not_found_question_category()

        question = InterviewQuestion(
            question_text=question_text,
            question_type=question_type,
            difficulty=difficulty,
            category_id=category_id,
            options=options if options else None,
            correct_answer=correct_answer,
            explanation=explanation,
            reference_answer=reference_answer,
            keywords=keywords if keywords else None,
            is_active=is_active,
            created_by=admin_id,
            updated_by=admin_id,
        )

        db.add(question)
        await db.flush()

        # 更新分类题目计数
        await AdminQuestionBankService._update_category_question_count(db, category_id)

        await db.refresh(question)
        # 预加载关联数据
        result = await db.execute(
            select(InterviewQuestion)
            .options(
                selectinload(InterviewQuestion.category),
            )
            .where(InterviewQuestion.id == question.id)
        )
        question = result.scalar_one()

        return question

    @staticmethod
    async def update_question(
        db: AsyncSession,
        question_id: int,
        question_text: str | None = None,
        question_type: str | None = None,
        difficulty: str | None = None,
        category_id: int | None = None,
        options: list[dict[str, Any]] | None = None,
        correct_answer: str | None = None,
        explanation: str | None = None,
        reference_answer: str | None = None,
        keywords: list[str] | None = None,
        is_active: bool | None = None,
        admin_id: int = 0,
    ) -> InterviewQuestion:
        """更新题目

        Args:
            db: 数据库会话
            question_id: 题目 ID
            question_text: 新题干
            question_type: 新题型
            difficulty: 新难度
            category_id: 新分类 ID
            options: 新选项列表
            correct_answer: 新正确答案
            explanation: 新答案解析
            reference_answer: 新参考答案要点
            keywords: 新关键词列表
            is_active: 新启用状态
            admin_id: 操作人 ID

        Returns:
            更新后的题目对象

        Raises:
            AppException(NOT_FOUND_009): 题目不存在
            AppException(NOT_FOUND_010): 分类不存在
        """
        question = await AdminQuestionBankService.get_question_by_id(db, question_id)
        old_category_id = question.category_id

        # 更新字段
        if question_text is not None:
            question.question_text = question_text
        if question_type is not None:
            question.question_type = question_type
        if difficulty is not None:
            question.difficulty = difficulty
        if options is not None:
            question.options = options if options else None
        if correct_answer is not None:
            question.correct_answer = correct_answer
        if explanation is not None:
            question.explanation = explanation
        if reference_answer is not None:
            question.reference_answer = reference_answer
        if keywords is not None:
            question.keywords = keywords if keywords else None
        if is_active is not None:
            question.is_active = is_active

        # 更新分类
        if category_id is not None and category_id != question.category_id:
            category = await AdminQuestionBankService._get_category_by_id(
                db, category_id
            )
            if category is None:
                raise not_found_question_category()
            question.category_id = category_id

        question.updated_by = admin_id

        await db.flush()

        # 更新分类题目计数（如果分类变了）
        if category_id is not None and category_id != old_category_id:
            await AdminQuestionBankService._update_category_question_count(
                db, old_category_id
            )
            await AdminQuestionBankService._update_category_question_count(
                db, category_id
            )

        await db.refresh(question)
        # 预加载关联数据
        result = await db.execute(
            select(InterviewQuestion)
            .options(
                selectinload(InterviewQuestion.category),
            )
            .where(InterviewQuestion.id == question.id)
        )
        question = result.scalar_one()

        return question

    @staticmethod
    async def delete_question(
        db: AsyncSession, question_id: int, admin_id: int = 0
    ) -> None:
        """软删除题目

        Raises:
            AppException(NOT_FOUND_009): 题目不存在
        """
        question = await AdminQuestionBankService.get_question_by_id(db, question_id)
        question.is_deleted = True
        question.updated_by = admin_id
        await db.flush()

        # 更新分类题目计数
        await AdminQuestionBankService._update_category_question_count(
            db, question.category_id
        )

    @staticmethod
    async def batch_delete_questions(
        db: AsyncSession, question_ids: list[int], admin_id: int = 0
    ) -> tuple[int, int]:
        """批量删除题目

        Args:
            db: 数据库会话
            question_ids: 题目 ID 列表
            admin_id: 操作人 ID

        Returns:
            (成功数, 失败数)
        """
        success_count = 0
        fail_count = 0
        affected_category_ids: set[int] = set()

        for qid in question_ids:
            try:
                result = await db.execute(
                    select(InterviewQuestion).where(
                        InterviewQuestion.id == qid,
                        InterviewQuestion.is_deleted.is_(False),
                    )
                )
                question = result.scalar_one_or_none()
                if question:
                    question.is_deleted = True
                    question.updated_by = admin_id
                    affected_category_ids.add(question.category_id)
                    success_count += 1
                else:
                    fail_count += 1
            except Exception:
                fail_count += 1

        await db.flush()

        # 更新受影响分类的题目计数
        for cat_id in affected_category_ids:
            await AdminQuestionBankService._update_category_question_count(db, cat_id)

        return success_count, fail_count

    @staticmethod
    async def batch_move_category(
        db: AsyncSession,
        question_ids: list[int],
        target_category_id: int,
        admin_id: int = 0,
    ) -> tuple[int, int]:
        """批量移动题目到指定分类

        Args:
            db: 数据库会话
            question_ids: 题目 ID 列表
            target_category_id: 目标分类 ID
            admin_id: 操作人 ID

        Returns:
            (成功数, 失败数)

        Raises:
            AppException(NOT_FOUND_010): 目标分类不存在
        """
        # 验证目标分类存在
        target_category = await AdminQuestionBankService._get_category_by_id(
            db, target_category_id
        )
        if target_category is None:
            raise not_found_question_category()

        success_count = 0
        fail_count = 0
        source_category_ids: set[int] = set()

        for qid in question_ids:
            try:
                result = await db.execute(
                    select(InterviewQuestion).where(
                        InterviewQuestion.id == qid,
                        InterviewQuestion.is_deleted.is_(False),
                    )
                )
                question = result.scalar_one_or_none()
                if question:
                    source_category_ids.add(question.category_id)
                    question.category_id = target_category_id
                    question.updated_by = admin_id
                    success_count += 1
                else:
                    fail_count += 1
            except Exception:
                fail_count += 1

        await db.flush()

        # 更新源分类和目标分类的题目计数
        source_category_ids.discard(target_category_id)
        for cat_id in source_category_ids:
            await AdminQuestionBankService._update_category_question_count(db, cat_id)
        await AdminQuestionBankService._update_category_question_count(
            db, target_category_id
        )

        return success_count, fail_count

    # ========== 导入相关 ==========

    @staticmethod
    async def import_questions_from_csv(
        db: AsyncSession,
        file_content: bytes,
        category_id: int | None = None,
        admin_id: int = 0,
    ) -> dict[str, Any]:
        """从 CSV 文件批量导入题目

        CSV 列格式：题型,分类,难度,题干,选项A,选项B,选项C,选项D,答案,解析,关键词

        Args:
            db: 数据库会话
            file_content: CSV 文件内容（字节）
            category_id: 目标分类 ID（可选，CSV 中的分类会优先使用）
            admin_id: 操作人 ID

        Returns:
            导入结果字典
        """
        try:
            content = file_content.decode("utf-8-sig")  # 支持带 BOM 的 UTF-8
        except UnicodeDecodeError:
            content = file_content.decode("gbk", errors="replace")

        reader = csv.reader(io.StringIO(content))
        rows = list(reader)

        if not rows:
            raise param_invalid("file", "CSV 文件为空")

        # 跳过表头
        data_rows = rows[1:]

        total_count = len(data_rows)
        success_count = 0
        skip_count = 0
        fail_count = 0
        errors: list[dict[str, Any]] = []
        affected_category_ids: set[int] = set()

        for row_idx, row in enumerate(data_rows, start=2):
            try:
                # 确保列数足够
                while len(row) < 11:
                    row.append("")

                q_type_raw = row[0].strip()
                category_name = row[1].strip()
                difficulty_raw = row[2].strip()
                question_text = row[3].strip()
                option_a = row[4].strip()
                option_b = row[5].strip()
                option_c = row[6].strip()
                option_d = row[7].strip()
                answer = row[8].strip()
                explanation = row[9].strip() or None
                keywords_raw = row[10].strip()

                # 验证必填字段
                if not question_text:
                    fail_count += 1
                    errors.append({"row": row_idx, "error": "题干不能为空"})
                    continue

                # 映射题型
                question_type = QUESTION_TYPE_MAP.get(q_type_raw)
                if not question_type:
                    fail_count += 1
                    errors.append(
                        {"row": row_idx, "error": f"不支持的题型: {q_type_raw}"}
                    )
                    continue

                # 映射难度
                difficulty = DIFFICULTY_MAP.get(difficulty_raw, "medium")

                # 确定分类 ID
                cat_id = category_id
                if category_name:
                    cat = await AdminQuestionBankService._get_category_by_name(
                        db, category_name
                    )
                    if cat:
                        cat_id = cat.id
                    else:
                        # 分类不存在，跳过
                        skip_count += 1
                        errors.append(
                            {
                                "row": row_idx,
                                "error": f"分类不存在: {category_name}",
                            }
                        )
                        continue

                if cat_id is None:
                    fail_count += 1
                    errors.append({"row": row_idx, "error": "未指定分类"})
                    continue

                # 构建选项（选择题）
                options = None
                if question_type in ("single_choice", "multiple_choice"):
                    opts = []
                    if option_a:
                        opts.append(
                            {"id": "A", "text": option_a, "is_correct": "A" in answer}
                        )
                    if option_b:
                        opts.append(
                            {"id": "B", "text": option_b, "is_correct": "B" in answer}
                        )
                    if option_c:
                        opts.append(
                            {"id": "C", "text": option_c, "is_correct": "C" in answer}
                        )
                    if option_d:
                        opts.append(
                            {"id": "D", "text": option_d, "is_correct": "D" in answer}
                        )
                    options = opts

                # 判断题特殊处理
                if question_type == "true_false":
                    options = [
                        {"id": "正确", "text": "正确", "is_correct": answer in ("正确", "对", "T", "True", "true")},
                        {"id": "错误", "text": "错误", "is_correct": answer in ("错误", "错", "F", "False", "false")},
                    ]

                # 关键词
                keywords = None
                if keywords_raw:
                    keywords = [k.strip() for k in keywords_raw.split(";") if k.strip()]

                # 创建题目
                question = InterviewQuestion(
                    question_text=question_text,
                    question_type=question_type,
                    difficulty=difficulty,
                    category_id=cat_id,
                    options=options,
                    correct_answer=answer or None,
                    explanation=explanation,
                    reference_answer=None,
                    keywords=keywords,
                    is_active=True,
                    created_by=admin_id,
                    updated_by=admin_id,
                )
                db.add(question)
                affected_category_ids.add(cat_id)
                success_count += 1

            except Exception as e:
                fail_count += 1
                errors.append({"row": row_idx, "error": f"解析错误: {str(e)}"})

        await db.flush()

        # 更新受影响分类的题目计数
        for cat_id in affected_category_ids:
            await AdminQuestionBankService._update_category_question_count(db, cat_id)

        return {
            "success": True,
            "total_count": total_count,
            "success_count": success_count,
            "skip_count": skip_count,
            "fail_count": fail_count,
            "errors": errors,
        }

    # ========== 统计相关 ==========

    @staticmethod
    async def get_question_type_stats(
        db: AsyncSession, category_id: int | None = None
    ) -> list[dict[str, Any]]:
        """按题型统计题目数量"""
        stmt = select(
            InterviewQuestion.question_type,
            func.count(InterviewQuestion.id).label("count"),
        ).where(InterviewQuestion.is_deleted.is_(False))

        if category_id is not None:
            stmt = stmt.where(InterviewQuestion.category_id == category_id)

        stmt = stmt.group_by(InterviewQuestion.question_type)

        result = await db.execute(stmt)
        return [
            {"question_type": row[0], "count": row[1]}
            for row in result.all()
        ]

    @staticmethod
    async def get_question_difficulty_stats(
        db: AsyncSession, category_id: int | None = None
    ) -> list[dict[str, Any]]:
        """按难度统计题目数量"""
        stmt = select(
            InterviewQuestion.difficulty,
            func.count(InterviewQuestion.id).label("count"),
        ).where(InterviewQuestion.is_deleted.is_(False))

        if category_id is not None:
            stmt = stmt.where(InterviewQuestion.category_id == category_id)

        stmt = stmt.group_by(InterviewQuestion.difficulty)

        result = await db.execute(stmt)
        return [
            {"difficulty": row[0], "count": row[1]}
            for row in result.all()
        ]

    # ========== 分类相关 ==========

    @staticmethod
    async def get_categories(db: AsyncSession) -> list[QuestionCategory]:
        """获取全部分类（按层级排序）

        Returns:
            分类列表（扁平结构，按 level + sort_order 排序）
        """
        result = await db.execute(
            select(QuestionCategory)
            .order_by(
                QuestionCategory.level,
                QuestionCategory.sort_order,
                QuestionCategory.id,
            )
        )
        return list(result.scalars().all())

    @staticmethod
    async def get_category_tree(db: AsyncSession) -> list[dict[str, Any]]:
        """获取分类树（树形结构）

        Returns:
            分类树节点列表（顶级分类），每个节点含 children 字段
        """
        all_cats = await AdminQuestionBankService.get_categories(db)

        cat_map: dict[int, dict[str, Any]] = {}
        for cat in all_cats:
            cat_map[cat.id] = {
                "id": cat.id,
                "name": cat.name,
                "parent_id": cat.parent_id,
                "sort_order": cat.sort_order,
                "question_count": cat.question_count or 0,
                "children": [],
                "created_at": cat.created_at,
            }

        roots: list[dict[str, Any]] = []
        for cat in all_cats:
            node = cat_map[cat.id]
            if cat.parent_id is None:
                roots.append(node)
            else:
                parent = cat_map.get(cat.parent_id)
                if parent:
                    parent["children"].append(node)

        return roots

    @staticmethod
    async def _get_category_by_id(
        db: AsyncSession, category_id: int
    ) -> QuestionCategory | None:
        """根据 ID 获取分类（内部方法，不抛异常）"""
        result = await db.execute(
            select(QuestionCategory).where(QuestionCategory.id == category_id)
        )
        return result.scalar_one_or_none()

    @staticmethod
    async def _get_category_by_name(
        db: AsyncSession, name: str, parent_id: int | None = None
    ) -> QuestionCategory | None:
        """根据名称获取分类（内部方法，不抛异常）"""
        stmt = select(QuestionCategory).where(QuestionCategory.name == name)
        if parent_id is not None:
            stmt = stmt.where(QuestionCategory.parent_id == parent_id)
        result = await db.execute(stmt)
        return result.scalar_one_or_none()

    @staticmethod
    async def create_category(
        db: AsyncSession,
        name: str,
        parent_id: int | None = None,
        sort_order: int = 0,
    ) -> QuestionCategory:
        """创建分类

        Raises:
            AppException(PARAM_004): 分类名称重复
            AppException(NOT_FOUND_010): 父分类不存在
        """
        # 检查名称是否重复（同层级下）
        existing = await db.execute(
            select(QuestionCategory).where(
                QuestionCategory.name == name,
                QuestionCategory.parent_id == parent_id,
            )
        )
        if existing.scalar_one_or_none():
            raise param_duplicate("name")

        # 确定层级
        level = 1
        if parent_id is not None:
            parent = await AdminQuestionBankService._get_category_by_id(db, parent_id)
            if parent is None:
                raise not_found_question_category()
            level = parent.level + 1

        category = QuestionCategory(
            name=name,
            parent_id=parent_id,
            sort_order=sort_order,
            level=level,
        )
        db.add(category)
        await db.flush()
        await db.refresh(category)

        return category

    @staticmethod
    async def update_category(
        db: AsyncSession,
        category_id: int,
        name: str | None = None,
        parent_id: int | None = None,
        sort_order: int | None = None,
    ) -> QuestionCategory:
        """更新分类

        Raises:
            AppException(NOT_FOUND_010): 分类不存在
            AppException(PARAM_004): 名称重复
        """
        category = await AdminQuestionBankService._get_category_by_id(db, category_id)
        if category is None:
            raise not_found_question_category()

        # 更新名称
        if name is not None and name != category.name:
            # 检查同层级下名称是否重复
            existing = await db.execute(
                select(QuestionCategory).where(
                    QuestionCategory.name == name,
                    QuestionCategory.parent_id == category.parent_id,
                    QuestionCategory.id != category_id,
                )
            )
            if existing.scalar_one_or_none():
                raise param_duplicate("name")
            category.name = name

        # 更新父分类
        if parent_id is not None and parent_id != category.parent_id:
            # 不能设自己为父分类
            if parent_id == category_id:
                raise param_duplicate("parent_id")

            # 检查父分类存在
            new_parent = await AdminQuestionBankService._get_category_by_id(
                db, parent_id
            )
            if new_parent is None:
                raise not_found_question_category()

            # 检查是否会造成循环
            if await AdminQuestionBankService._is_descendant(
                db, category_id, parent_id
            ):
                raise param_duplicate("parent_id")

            category.parent_id = parent_id
            category.level = new_parent.level + 1

            # 递归更新子分类的层级
            await AdminQuestionBankService._update_children_level(
                db, category_id, category.level
            )

        # 更新排序
        if sort_order is not None:
            category.sort_order = sort_order

        await db.flush()
        await db.refresh(category)

        return category

    @staticmethod
    async def delete_category(db: AsyncSession, category_id: int) -> None:
        """删除分类

        Raises:
            AppException(NOT_FOUND_010): 分类不存在
            AppException(PARAM_004): 分类下存在题目或子分类
        """
        category = await AdminQuestionBankService._get_category_by_id(db, category_id)
        if category is None:
            raise not_found_question_category()

        # 检查是否有子分类
        children = await db.execute(
            select(QuestionCategory).where(
                QuestionCategory.parent_id == category_id
            )
        )
        if children.scalars().first() is not None:
            raise param_duplicate("children")

        # 检查是否有题目
        question_count = await db.execute(
            select(func.count(InterviewQuestion.id)).where(
                InterviewQuestion.category_id == category_id,
                InterviewQuestion.is_deleted.is_(False),
            )
        )
        if question_count.scalar() or 0 > 0:
            raise param_duplicate("questions")

        await db.delete(category)
        await db.flush()

    @staticmethod
    async def _is_descendant(
        db: AsyncSession, ancestor_id: int, descendant_id: int
    ) -> bool:
        """检查 descendant 是否是 ancestor 的子孙分类"""
        current_id = descendant_id
        visited: set[int] = set()

        while current_id is not None and current_id not in visited:
            visited.add(current_id)
            if current_id == ancestor_id:
                return True

            result = await db.execute(
                select(QuestionCategory.parent_id).where(
                    QuestionCategory.id == current_id
                )
            )
            current_id = result.scalar_one_or_none()

        return False

    @staticmethod
    async def _update_children_level(
        db: AsyncSession, parent_id: int, parent_level: int
    ) -> None:
        """递归更新子分类的层级"""
        result = await db.execute(
            select(QuestionCategory).where(QuestionCategory.parent_id == parent_id)
        )
        children = result.scalars().all()

        for child in children:
            child.level = parent_level + 1
            await AdminQuestionBankService._update_children_level(
                db, child.id, child.level
            )

    @staticmethod
    async def _update_category_question_count(
        db: AsyncSession, category_id: int
    ) -> None:
        """更新分类的题目数量缓存"""
        # 计算该分类及所有子分类的题目数
        child_ids = await AdminQuestionBankService._get_all_descendant_ids(
            db, category_id
        )
        all_category_ids = [category_id] + child_ids

        count_result = await db.execute(
            select(func.count(InterviewQuestion.id)).where(
                InterviewQuestion.category_id.in_(all_category_ids),
                InterviewQuestion.is_deleted.is_(False),
            )
        )
        count = count_result.scalar() or 0

        category = await AdminQuestionBankService._get_category_by_id(db, category_id)
        if category:
            category.question_count = count

        await db.flush()

    @staticmethod
    async def _get_all_descendant_ids(
        db: AsyncSession, parent_id: int
    ) -> list[int]:
        """获取所有子孙分类的 ID"""
        result = await db.execute(
            select(QuestionCategory.id).where(
                QuestionCategory.parent_id == parent_id
            )
        )
        child_ids = [row[0] for row in result.all()]

        all_ids = list(child_ids)
        for child_id in child_ids:
            all_ids.extend(
                await AdminQuestionBankService._get_all_descendant_ids(db, child_id)
            )

        return all_ids

    # ========== 操作日志 ==========

    @staticmethod
    async def log_operation(
        db: AsyncSession,
        admin_id: int,
        operation_type: str,
        target_type: str,
        target_id: int | None = None,
        detail: dict | None = None,
        ip_address: str | None = None,
        user_agent: str | None = None,
    ) -> None:
        """记录操作日志

        Args:
            db: 数据库会话
            admin_id: 操作人 ID
            operation_type: 操作类型（create/update/delete/import/batch_delete/batch_move）
            target_type: 操作对象类型（question/question_category）
            target_id: 操作对象 ID
            detail: 操作详情（字典，会序列化为 JSON）
            ip_address: 操作 IP
            user_agent: 浏览器 UA
        """
        try:
            detail_str = json.dumps(detail, ensure_ascii=False) if detail else None
            log = OperationLog(
                admin_id=admin_id,
                operation_type=operation_type,
                target_type=target_type,
                target_id=target_id,
                detail=detail_str,
                ip_address=ip_address,
                user_agent=user_agent,
            )
            db.add(log)
            await db.flush()
        except Exception as e:
            # 操作日志记录失败不影响主流程
            logger.warning(f"记录操作日志失败: {e}")
