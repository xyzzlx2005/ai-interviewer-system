"""职业路径服务（Task 16）

设计依据（spec.md §4 数据流设计）：
- 路径模板：静态 JSON 模板 + 数据库持久化
- 技能树：层级结构，支持进度追踪
- AI 个性化：异步生成 + 状态轮询
- 降级策略：AI 不可用时自动降级为标准路径
- 归属校验：Service 层校验 user_id 匹配，失败返回 404
"""

import asyncio
from datetime import datetime

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.exceptions import not_found_position, server_error
from app.core.logging import logger
from app.models.career import CareerPathway, UserPathwayProgress, UserSkillProgress
from app.models.position import Position
from app.services.ai_service import DeepSeekService
from app.services.pathway_templates import PATHWAY_TEMPLATES
from app.services.pathway_templates_extended import EXTENDED_PATHWAY_TEMPLATES

_ALL_PATHWAY_TEMPLATES = PATHWAY_TEMPLATES + EXTENDED_PATHWAY_TEMPLATES

# AI 建议生成预计时间（秒）
_ESTIMATED_ADVICE_TIME = 8


class PathwayService:
    """职业路径服务"""

    # ========== 路径列表 ==========

    @staticmethod
    async def get_pathway_list(db: AsyncSession) -> list[dict]:
        """获取可用的职业路径列表"""
        # 优先从数据库读取
        result = await db.execute(
            select(CareerPathway).where(CareerPathway.is_active)
        )
        pathways = result.scalars().all()

        # 如果数据库为空，初始化种子数据
        if not pathways:
            await PathwayService._init_seed_data(db)
            result = await db.execute(
                select(CareerPathway).where(CareerPathway.is_active)
            )
            pathways = result.scalars().all()

        return [
            {
                "pathway_id": p.id,
                "position_id": p.position_id,
                "position_title": p.position_title,
                "description": p.description or "",
                "total_phases": p.total_phases,
                "total_nodes": p.total_nodes,
                "total_skills": p.total_skills,
                "difficulty": p.difficulty or "",
            }
            for p in pathways
        ]

    # ========== 路径详情 ==========

    @staticmethod
    async def get_pathway_detail(
        db: AsyncSession,
        user_id: int,
        position_id: int,
    ) -> dict:
        """获取指定岗位的职业路径详情

        Raises:
            AppException(NOT_FOUND_003): 路径不存在
        """
        pathway = await PathwayService._get_pathway_by_position(db, position_id)
        if pathway is None:
            raise not_found_position()

        # 获取用户进度
        progress = await PathwayService._get_user_progress(db, user_id, pathway.id)

        # 构建节点响应（附带用户进度信息）
        completed_nodes = set(progress.completed_nodes) if progress else set()
        current_phase = progress.current_phase if progress else 0

        nodes_with_progress = []
        for node in pathway.nodes:
            node_id = node.get("id", "")
            is_completed = node_id in completed_nodes
            # 当前阶段第一个未完成节点标记为 current
            is_current = (
                not is_completed
                and node.get("phase_index") == current_phase
                and not any(
                    n.get("phase_index") == current_phase and n.get("id") not in completed_nodes
                    for n in nodes_with_progress
                )
            )
            nodes_with_progress.append(
                {
                    **node,
                    "is_completed": is_completed,
                    "is_current": is_current and not is_completed,
                }
            )

        return {
            "pathway_id": pathway.id,
            "position_id": pathway.position_id,
            "position_title": pathway.position_title,
            "phases": pathway.phases,
            "nodes": nodes_with_progress,
            "is_degraded": progress.is_degraded if progress else False,
            "ai_advice_status": progress.ai_advice_status if progress else "none",
        }

    # ========== 技能树 ==========

    @staticmethod
    async def get_skill_tree(
        db: AsyncSession,
        user_id: int,
        position_id: int,
    ) -> dict:
        """获取技能树数据及用户学习进度

        Raises:
            AppException(NOT_FOUND_003): 路径不存在
        """
        pathway = await PathwayService._get_pathway_by_position(db, position_id)
        if pathway is None:
            raise not_found_position()

        # 获取用户技能进度
        skill_progress_map = await PathwayService._get_skill_progress_map(
            db, user_id, pathway.id
        )

        # 递归合并进度信息
        skill_tree_with_progress = PathwayService._merge_skill_progress(
            pathway.skill_tree, skill_progress_map
        )

        # 计算汇总数据
        summary = PathwayService._calculate_skill_summary(
            pathway.skill_tree, skill_progress_map
        )

        return {
            "skill_tree": skill_tree_with_progress,
            "summary": summary,
        }

    # ========== AI 个性化建议 ==========

    @staticmethod
    async def trigger_personalize(
        db: AsyncSession,
        user_id: int,
        position_id: int,
        preferences: dict | None = None,
    ) -> dict:
        """触发个性化路径建议生成（异步）

        Raises:
            AppException(NOT_FOUND_003): 路径不存在
        """
        pathway = await PathwayService._get_pathway_by_position(db, position_id)
        if pathway is None:
            raise not_found_position()

        # 获取或创建用户进度
        progress = await PathwayService._get_or_create_progress(
            db, user_id, pathway.id
        )

        # 检查是否正在生成
        if progress.ai_advice_status == "generating":
            from app.core.exceptions import AppException, ErrorCode
            raise AppException(
                ErrorCode.PARAM_002,
                message="AI 建议正在生成中，请勿重复请求",
            )

        # 更新状态为 generating
        progress.ai_advice_status = "generating"
        await db.flush()

        # 异步后台生成
        asyncio.create_task(
            PathwayService._generate_advice_background(user_id, pathway.id, preferences or {})
        )

        logger.info(f"AI 路径建议已触发: user_id={user_id}, pathway_id={pathway.id}")

        return {
            "status": "generating",
            "estimated_time": _ESTIMATED_ADVICE_TIME,
            "message": "AI 个性化建议生成中，请稍后重试",
        }

    @staticmethod
    async def get_advice(
        db: AsyncSession,
        user_id: int,
        position_id: int,
    ) -> dict:
        """获取 AI 个性化建议

        Returns:
            dict: 包含状态和建议内容
        Raises:
            AppException(NOT_FOUND_003): 路径不存在
        """
        pathway = await PathwayService._get_pathway_by_position(db, position_id)
        if pathway is None:
            raise not_found_position()

        progress = await PathwayService._get_user_progress(db, user_id, pathway.id)

        if progress is None or progress.ai_advice_status == "none":
            # 未触发过，自动触发
            return await PathwayService.trigger_personalize(db, user_id, position_id)

        if progress.ai_advice_status == "generating":
            return {
                "status": "generating",
                "estimated_time": _ESTIMATED_ADVICE_TIME,
                "message": "AI 个性化建议生成中，请稍后重试",
            }

        if progress.ai_advice_status == "failed":
            raise server_error()

        # completed 状态
        advice_data = progress.ai_advice or {}
        return {
            "status": "completed",
            "is_degraded": progress.is_degraded,
            "node_adjustments": advice_data.get("node_adjustments", []),
            "skill_priorities": advice_data.get("skill_priorities", []),
            "advice_list": advice_data.get("advice_list", []),
        }

    # ========== 技能进度保存 ==========

    @staticmethod
    async def update_skill_progress(
        db: AsyncSession,
        user_id: int,
        position_id: int,
        skill_id: str,
        status: str,
        progress: int = 0,
    ) -> dict:
        """保存技能学习进度

        Raises:
            AppException(NOT_FOUND_003): 路径不存在
        """
        pathway = await PathwayService._get_pathway_by_position(db, position_id)
        if pathway is None:
            raise not_found_position()

        # 获取或创建进度记录
        skill_progress = await PathwayService._get_or_create_skill_progress(
            db, user_id, pathway.id, skill_id
        )

        skill_progress.status = status
        skill_progress.progress = progress

        if status == "mastered" and skill_progress.completed_at is None:
            skill_progress.completed_at = datetime.utcnow()

        await db.flush()
        await db.refresh(skill_progress)

        # 重新计算汇总
        skill_progress_map = await PathwayService._get_skill_progress_map(
            db, user_id, pathway.id
        )
        summary = PathwayService._calculate_skill_summary(
            pathway.skill_tree, skill_progress_map
        )

        return {
            "success": True,
            "updated_summary": summary,
        }

    # ========== 整体进度 ==========

    @staticmethod
    async def get_overall_progress(
        db: AsyncSession,
        user_id: int,
        position_id: int,
    ) -> dict:
        """获取整体路径进度

        Raises:
            AppException(NOT_FOUND_003): 路径不存在
        """
        pathway = await PathwayService._get_pathway_by_position(db, position_id)
        if pathway is None:
            raise not_found_position()

        # 路径进度
        progress = await PathwayService._get_user_progress(db, user_id, pathway.id)
        completed_nodes = progress.completed_nodes if progress else []
        current_phase = progress.current_phase if progress else 0
        total_nodes = pathway.total_nodes or len(pathway.nodes)
        node_completion_rate = (
            round(len(completed_nodes) / total_nodes * 100, 1) if total_nodes > 0 else 0
        )

        # 技能进度
        skill_progress_map = await PathwayService._get_skill_progress_map(
            db, user_id, pathway.id
        )
        skill_summary = PathwayService._calculate_skill_summary(
            pathway.skill_tree, skill_progress_map
        )

        return {
            "pathway_progress": {
                "current_phase": current_phase,
                "completed_nodes": completed_nodes,
                "total_nodes": total_nodes,
                "node_completion_rate": node_completion_rate,
            },
            "skill_progress": skill_summary,
            "last_updated": progress.updated_at if progress else datetime.utcnow(),
        }

    # ========== 内部辅助方法 ==========

    @staticmethod
    async def _get_pathway_by_position(
        db: AsyncSession, position_id: int
    ) -> CareerPathway | None:
        """根据岗位 ID 获取路径模板"""
        result = await db.execute(
            select(CareerPathway).where(
                CareerPathway.position_id == position_id,
                CareerPathway.is_active,
            )
        )
        return result.scalar_one_or_none()

    @staticmethod
    async def _get_user_progress(
        db: AsyncSession, user_id: int, pathway_id: int
    ) -> UserPathwayProgress | None:
        """获取用户路径进度"""
        result = await db.execute(
            select(UserPathwayProgress).where(
                UserPathwayProgress.user_id == user_id,
                UserPathwayProgress.pathway_id == pathway_id,
            )
        )
        return result.scalar_one_or_none()

    @staticmethod
    async def _get_or_create_progress(
        db: AsyncSession, user_id: int, pathway_id: int
    ) -> UserPathwayProgress:
        """获取或创建用户进度记录"""
        progress = await PathwayService._get_user_progress(db, user_id, pathway_id)
        if progress is None:
            progress = UserPathwayProgress(
                user_id=user_id,
                pathway_id=pathway_id,
            )
            db.add(progress)
            await db.flush()
            await db.refresh(progress)
        return progress

    @staticmethod
    async def _get_skill_progress_map(
        db: AsyncSession, user_id: int, pathway_id: int
    ) -> dict[str, UserSkillProgress]:
        """获取用户技能进度映射（skill_id -> record）"""
        result = await db.execute(
            select(UserSkillProgress).where(
                UserSkillProgress.user_id == user_id,
                UserSkillProgress.pathway_id == pathway_id,
            )
        )
        records = result.scalars().all()
        return {r.skill_id: r for r in records}

    @staticmethod
    async def _get_or_create_skill_progress(
        db: AsyncSession, user_id: int, pathway_id: int, skill_id: str
    ) -> UserSkillProgress:
        """获取或创建技能进度记录"""
        progress_map = await PathwayService._get_skill_progress_map(db, user_id, pathway_id)
        if skill_id in progress_map:
            return progress_map[skill_id]

        record = UserSkillProgress(
            user_id=user_id,
            pathway_id=pathway_id,
            skill_id=skill_id,
        )
        db.add(record)
        await db.flush()
        await db.refresh(record)
        return record

    @staticmethod
    def _merge_skill_progress(skill_tree: list, progress_map: dict) -> list:
        """递归合并技能进度信息"""
        result = []
        for skill in skill_tree:
            skill_id = skill.get("id", "")
            progress = progress_map.get(skill_id)
            merged = {
                **skill,
                "status": progress.status if progress else skill.get("status", "not_started"),
                "progress": progress.progress if progress else skill.get("progress", 0),
            }
            if "children" in skill and skill["children"]:
                merged["children"] = PathwayService._merge_skill_progress(
                    skill["children"], progress_map
                )
            result.append(merged)
        return result

    @staticmethod
    def _calculate_skill_summary(skill_tree: list, progress_map: dict) -> dict:
        """计算技能进度汇总"""
        all_skills = PathwayService._flatten_skills(skill_tree)
        total = len(all_skills)
        mastered = 0
        learning = 0
        not_started = 0
        total_progress = 0

        for skill in all_skills:
            skill_id = skill.get("id", "")
            progress = progress_map.get(skill_id)
            status = progress.status if progress else "not_started"
            prog = progress.progress if progress else 0

            if status == "mastered":
                mastered += 1
            elif status == "learning":
                learning += 1
            else:
                not_started += 1

            total_progress += prog

        overall_progress = round(total_progress / total, 1) if total > 0 else 0

        return {
            "total_skills": total,
            "mastered": mastered,
            "learning": learning,
            "not_started": not_started,
            "overall_progress": overall_progress,
        }

    @staticmethod
    def _flatten_skills(skill_tree: list) -> list[dict]:
        """扁平化技能树为列表"""
        result = []
        for skill in skill_tree:
            result.append(skill)
            if "children" in skill and skill["children"]:
                result.extend(PathwayService._flatten_skills(skill["children"]))
        return result

    # ========== 种子数据初始化 ==========

    @staticmethod
    async def _init_seed_data(db: AsyncSession) -> None:
        """初始化路径模板种子数据"""
        logger.info("初始化职业路径种子数据...")

        for template in _ALL_PATHWAY_TEMPLATES:
            # 检查岗位是否存在
            result = await db.execute(
                select(Position).where(Position.id == template["position_id"])
            )
            position = result.scalar_one_or_none()

            # 如果岗位不存在，创建岗位
            if position is None:
                position = Position(
                    id=template["position_id"],
                    title=template["position_title"],
                    category="技术",
                    description=template["description"],
                )
                db.add(position)

            # 计算统计数据
            total_nodes = len(template["nodes"])
            total_skills = len(PathwayService._flatten_skills(template["skill_tree"]))

            pathway = CareerPathway(
                position_id=template["position_id"],
                position_title=template["position_title"],
                description=template["description"],
                phases=template["phases"],
                nodes=template["nodes"],
                skill_tree=template["skill_tree"],
                total_phases=len(template["phases"]),
                total_nodes=total_nodes,
                total_skills=total_skills,
                difficulty=template.get("difficulty"),
                estimated_duration=template.get("estimated_duration"),
                is_active=True,
            )
            db.add(pathway)

        await db.flush()
        logger.info(f"职业路径种子数据初始化完成，共 {len(_ALL_PATHWAY_TEMPLATES)} 条")

    # ========== 后台生成 AI 建议 ==========

    @staticmethod
    async def _generate_advice_background(
        user_id: int, pathway_id: int, preferences: dict
    ) -> None:
        """后台生成 AI 个性化建议"""
        from app.core.database import async_session

        async with async_session() as db:
            try:
                # 获取路径信息
                pathway = await db.get(CareerPathway, pathway_id)
                if pathway is None:
                    logger.error(f"后台生成建议失败: 路径不存在 pathway_id={pathway_id}")
                    return

                # 尝试 AI 生成
                ai_advice = await DeepSeekService.generate_pathway_advice(
                    position_title=pathway.position_title,
                    phases=pathway.phases,
                    nodes=pathway.nodes,
                    skill_tree=pathway.skill_tree,
                    preferences=preferences,
                )

                # 获取进度记录
                progress = await PathwayService._get_user_progress(db, user_id, pathway_id)
                if progress is None:
                    logger.error("后台生成建议失败: 进度记录不存在")
                    return

                if ai_advice:
                    progress.ai_advice = ai_advice
                    progress.is_degraded = False
                else:
                    # 降级：生成模板化建议
                    progress.ai_advice = PathwayService._generate_fallback_advice(
                        pathway, preferences
                    )
                    progress.is_degraded = True

                progress.ai_advice_status = "completed"
                await db.commit()

                logger.info(
                    f"AI 路径建议生成完成: user_id={user_id}, "
                    f"pathway_id={pathway_id}, is_degraded={progress.is_degraded}"
                )

            except Exception as e:
                logger.error(f"后台生成建议异常: {type(e).__name__}: {e}")
                try:
                    progress = await PathwayService._get_user_progress(db, user_id, pathway_id)
                    if progress:
                        progress.ai_advice_status = "failed"
                        await db.commit()
                except Exception as inner_e:
                    logger.error(f"更新建议失败状态异常: {inner_e}")

    @staticmethod
    def _generate_fallback_advice(pathway: CareerPathway, preferences: dict) -> dict:
        """生成降级版模板化建议"""
        position_title = pathway.position_title
        daily_time = preferences.get("daily_study_time", "1-2h")

        # 节点调整：前 3 个节点标记为 priority
        node_adjustments = []
        for i, node in enumerate(pathway.nodes[:3]):
            node_adjustments.append(
                {
                    "node_id": node.get("id", ""),
                    "tag": "priority",
                    "reason": f"{position_title}入门核心节点，建议优先学习",
                }
            )

        # 技能优先级
        all_skills = PathwayService._flatten_skills(pathway.skill_tree)
        skill_priorities = []
        for i, skill in enumerate(all_skills[:5]):
            priority = "high" if i < 3 else "medium"
            skill_priorities.append(
                {
                    "skill_id": skill.get("id", ""),
                    "priority": priority,
                    "reason": f"{position_title}基础技能，建议重点掌握",
                }
            )

        # 建议列表
        advice_list = [
            {
                "id": 1,
                "title": "制定每日学习计划",
                "content": f"根据您每日可投入 {daily_time} 的时间，建议制定规律的学习计划，循序渐进，保持学习节奏。",
                "action_plan": f"每天固定 {daily_time} 学习时间，周末进行复盘总结",
            },
            {
                "id": 2,
                "title": "重视基础知识",
                "content": f"{position_title}的核心是扎实的基础能力，建议在入门阶段投入足够时间打牢基础，不要急于求成。",
                "action_plan": "入门阶段重点掌握基础概念和核心技能，确保每个知识点都理解到位",
            },
            {
                "id": 3,
                "title": "实践驱动学习",
                "content": "编程/产品类技能的提升离不开实践，建议边学边练，通过项目巩固所学知识。",
                "action_plan": "每学完一个知识点，完成对应的练习项目，定期做综合项目实战",
            },
            {
                "id": 4,
                "title": "建立知识体系",
                "content": "学习过程中注意建立完整的知识体系，了解各知识点之间的关联，形成系统化的认知。",
                "action_plan": "定期绘制思维导图，整理知识框架，查漏补缺",
            },
            {
                "id": 5,
                "title": "保持学习节奏",
                "content": "持续学习比短期突击更有效，保持稳定的学习节奏，避免三分钟热度。",
                "action_plan": "设定周目标和月目标，定期回顾进度，及时调整计划",
            },
        ]

        return {
            "node_adjustments": node_adjustments,
            "skill_priorities": skill_priorities,
            "advice_list": advice_list,
        }
