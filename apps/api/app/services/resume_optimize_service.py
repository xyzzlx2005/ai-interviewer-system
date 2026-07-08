"""简历优化服务层（Task 17）

职责：
- 简历智能优化（AI + 降级模板）
- 求职信生成
- 自我介绍稿生成
- 优化历史记录管理
- 应用优化结果到简历

分层规范：
- Service 层做归属校验（user_id 匹配）
- Service 层不直接返回 HTTP 响应，通过 raise AppException 传递错误
- 日志中不打印简历内容和优化详情（P-07）
"""

import json
import re
import time
from collections import defaultdict
from typing import Any

from sqlalchemy import desc, func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.exceptions import not_found_optimization, rate_limit_exceeded
from app.core.logging import logger
from app.models.position import Position
from app.models.resume import CoverLetterRecord, Resume, ResumeOptimization, SelfIntroRecord
from app.services.ai_service import DeepSeekService
from app.services.prompts import (
    PROMPT_GENERATE_COVER_LETTER,
    PROMPT_GENERATE_SELF_INTRO,
    PROMPT_OPTIMIZE_RESUME,
    SYSTEM_PROMPT_RESUME_OPTIMIZER,
)
from app.services.resume_service import ResumeService

# ========== 降级模板 ==========

class _SimpleRateLimiter:
    """简单内存滑动窗口限流（单进程可用）"""

    def __init__(self, max_requests: int, window_seconds: int):
        self.max_requests = max_requests
        self.window_seconds = window_seconds
        self._requests: dict[str, list[float]] = defaultdict(list)

    def is_allowed(self, key: str) -> bool:
        now = time.time()
        window_start = now - self.window_seconds
        self._requests[key] = [t for t in self._requests[key] if t > window_start]
        if len(self._requests[key]) >= self.max_requests:
            return False
        self._requests[key].append(now)
        return True

# 简历优化限流：每用户每分钟 5 次
_optimize_limiter = _SimpleRateLimiter(max_requests=5, window_seconds=60)
# 内容生成限流：每用户每分钟 3 次
_generate_limiter = _SimpleRateLimiter(max_requests=3, window_seconds=60)

SKILL_SUGGESTIONS: dict[str, list[str]] = {
    "frontend": [
        "建议添加具体的前端框架版本（如 React 18、Vue 3）",
        "补充构建工具和工程化经验（Webpack/Vite）",
        "添加性能优化和兼容性处理经验",
        "补充 TypeScript 使用经验和类型体操能力",
        "添加状态管理方案（Redux/Zustand/Pinia）使用经验",
    ],
    "backend": [
        "建议添加具体的数据库优化经验",
        "补充高并发/分布式系统经验",
        "添加系统设计和架构能力说明",
        "补充微服务架构和服务治理经验",
        "添加缓存策略和性能调优经验",
    ],
    "product": [
        "建议添加具体的产品数据指标（DAU、转化率等）",
        "补充用户研究和需求分析方法论",
        "添加跨团队协作和项目管理经验",
        "补充 A/B 测试和数据驱动决策经验",
        "添加产品规划和 roadmap 制定经验",
    ],
    "default": [
        "建议补充具体的项目成果数据（提升 XX%、减少 XX%）",
        "添加可量化的工作成果描述",
        "补充与岗位相关的专业技能关键词",
        "使用 STAR 法则描述项目经历",
        "突出个人在团队中的角色和贡献",
    ],
}

QUANTIFY_TEMPLATES: list[str] = [
    "将'负责项目开发'改为'主导 XX 项目开发，提升 XX 效率 XX%'",
    "将'参与团队工作'改为'作为核心成员参与 XX 人团队，完成 XX 功能'",
    "添加具体数据支撑：用户量、性能提升、代码覆盖率等",
    "用具体数字描述项目规模：X 万用户、X 万日活、X 万行代码",
    "补充项目交付时间和效率提升数据",
]

STAR_GUIDE: list[str] = [
    "Situation（情境）：描述项目背景和面临的挑战",
    "Task（任务）：说明你的具体职责和目标",
    "Action（行动）：描述你采取了什么具体行动",
    "Result（结果）：说明取得了什么成果，最好有数据支撑",
]

COMMON_ISSUES: list[str] = [
    "简历是否控制在 1-2 页内？",
    "是否有明确的求职意向和定位？",
    "项目经历是否按时间倒序排列？",
    "是否使用了量化的数据来描述成果？",
    "技能描述是否与目标岗位匹配？",
    "有没有错别字或格式不统一的问题？",
    "联系方式是否完整准确？",
]


class ResumeOptimizeService:
    """简历优化服务"""

    # ========== 简历优化 ==========

    @staticmethod
    async def optimize_resume(
        db: AsyncSession,
        user_id: int,
        target_position_id: int | None,
        optimize_type: str = "full",
    ) -> dict[str, Any]:
        """优化简历

        优先使用 AI 优化，失败则降级为模板建议。

        Args:
            db: 数据库会话
            user_id: 用户 ID
            target_position_id: 目标岗位 ID（可选）
            optimize_type: 优化类型

        Returns:
            优化结果字典
        """
        # 获取用户简历
        resume = await ResumeService.get_resume_by_user_id(db, user_id)

        # 限流检查
        if not _optimize_limiter.is_allowed(f"user:{user_id}"):
            raise rate_limit_exceeded()

        # 获取目标岗位信息
        position_title = None
        if target_position_id:
            position = await db.get(Position, target_position_id)
            if position:
                position_title = position.title

        # 尝试 AI 优化
        is_ai_generated = False
        optimized_content: dict[str, str | None] = {}
        improvements: list[dict[str, str]] = []
        overall_suggestions: list[str] = []

        try:
            ai_result = await ResumeOptimizeService._try_ai_optimize(
                resume=resume,
                position_title=position_title,
                optimize_type=optimize_type,
            )
            if ai_result:
                is_ai_generated = True
                optimized_content = ai_result["optimized_content"]
                improvements = ai_result["improvements"]
                overall_suggestions = ai_result["overall_suggestions"]
        except Exception as e:
            logger.warning(
                f"AI 简历优化失败，使用降级模板: "
                f"user_id={user_id}, error={type(e).__name__}"
            )

        # AI 失败，使用降级模板
        if not is_ai_generated:
            template_result = ResumeOptimizeService._template_optimize(
                resume=resume,
                position_title=position_title,
                optimize_type=optimize_type,
            )
            optimized_content = template_result["optimized_content"]
            improvements = template_result["improvements"]
            overall_suggestions = template_result["overall_suggestions"]

        # 保存优化记录
        original_content = {
            "education": resume.education,
            "skills": resume.skills,
            "project_exp": resume.project_exp,
            "awards": resume.awards,
        }

        record = ResumeOptimization(
            user_id=user_id,
            target_position_id=target_position_id,
            optimize_type=optimize_type,
            original_content=original_content,
            optimized_content=optimized_content,
            improvements=improvements,
            overall_suggestions=overall_suggestions,
            is_ai_generated=is_ai_generated,
            is_applied=False,
        )
        db.add(record)
        await db.flush()
        await db.refresh(record)

        # 清理超出 10 条的旧记录
        await ResumeOptimizeService._cleanup_old_records(db, user_id)

        logger.info(
            f"简历优化完成: optimization_id={record.id}, "
            f"user_id={user_id}, is_ai={is_ai_generated}"
        )

        return {
            "optimization_id": record.id,
            "optimize_type": record.optimize_type,
            "is_ai_generated": is_ai_generated,
            "optimized_content": optimized_content,
            "improvements": improvements,
            "overall_suggestions": overall_suggestions,
            "created_at": record.created_at,
        }

    @staticmethod
    async def _try_ai_optimize(
        resume: Resume,
        position_title: str | None,
        optimize_type: str,
    ) -> dict[str, Any] | None:
        """尝试使用 AI 优化简历

        Args:
            resume: 简历对象
            position_title: 目标岗位名称
            optimize_type: 优化类型

        Returns:
            AI 优化结果，失败返回 None 走降级
        """
        try:
            pos_title = position_title or "目标岗位"
            job_desc_section = ""
            if position_title:
                job_desc_section = f"优化方向：针对{position_title}岗位进行定向优化"

            user_prompt = PROMPT_OPTIMIZE_RESUME.format(
                position_title=pos_title,
                education=resume.education or "（未填写）",
                project_exp=resume.project_exp or "（未填写）",
                skills=resume.skills or "（未填写）",
                awards=resume.awards or "（未填写）",
                optimize_type=optimize_type,
                job_description_section=job_desc_section,
            )

            result = await DeepSeekService.chat(
                system_prompt=SYSTEM_PROMPT_RESUME_OPTIMIZER,
                user_prompt=user_prompt,
            )

            if not result:
                return None

            result = result.strip()
            if result.startswith("```json"):
                result = result[7:]
            if result.startswith("```"):
                result = result[3:]
            if result.endswith("```"):
                result = result[:-3]
            result = result.strip()

            parsed = json.loads(result)

            improvements = []
            raw_improvements = parsed.get("improvements", [])
            if isinstance(raw_improvements, list):
                for item in raw_improvements:
                    if isinstance(item, dict):
                        improvements.append({
                            "field": item.get("field", "content"),
                            "original_text": item.get("original_text", ""),
                            "optimized_text": item.get("optimized_text", ""),
                            "reason": item.get("reason", ""),
                        })

            overall_suggestions = parsed.get("overall_suggestions", [])
            if isinstance(overall_suggestions, str):
                overall_suggestions = [s.strip() for s in overall_suggestions.split("\n") if s.strip()]

            return {
                "education": parsed.get("education", resume.education or ""),
                "project_exp": parsed.get("project_exp", resume.project_exp or ""),
                "skills": parsed.get("skills", resume.skills or ""),
                "awards": parsed.get("awards", resume.awards or ""),
                "improvements": improvements[:8],
                "overall_suggestions": overall_suggestions[:6],
            }

        except Exception as e:
            logger.warning(
                f"AI 简历优化失败，使用降级模板: "
                f"user_id={resume.user_id}, error={type(e).__name__}"
            )
            return None

    @staticmethod
    def _template_optimize(
        resume: Resume,
        position_title: str | None,
        optimize_type: str,
    ) -> dict[str, Any]:
        """降级模板优化（规则改写 + 真实片段改进点）

        Args:
            resume: 简历对象
            position_title: 目标岗位名称
            optimize_type: 优化类型

        Returns:
            模板优化结果
        """
        # 判断岗位类型
        position_type = "default"
        if position_title:
            title_lower = position_title.lower()
            if any(kw in title_lower for kw in ["前端", "frontend", "web", "react", "vue"]):
                position_type = "frontend"
            elif any(kw in title_lower for kw in ["后端", "backend", "服务端", "java", "go", "python"]):
                position_type = "backend"
            elif any(kw in title_lower for kw in ["产品", "product", "pm"]):
                position_type = "product"

        # 提取原文片段（用于 improvements 的真实 original_text）
        skill_fragments = ResumeOptimizeService._extract_skill_fragments(resume.skills or "")
        proj_sentences = ResumeOptimizeService._extract_project_sentences(resume.project_exp or "")

        # 构建优化内容（规则改写后的版本，非优化字段保留原值）
        opt_education = ResumeOptimizeService._rule_rewrite_education(resume.education or "")
        opt_skills = ResumeOptimizeService._rule_rewrite_skills(resume.skills or "", position_type)
        opt_project_exp = ResumeOptimizeService._rule_rewrite_project_exp(resume.project_exp or "")
        opt_awards = ResumeOptimizeService._rule_rewrite_awards(resume.awards or "")

        # 根据 optimize_type 过滤：非目标字段保留原值
        if optimize_type == "skills":
            optimized_content = {
                "education": resume.education or "",
                "skills": opt_skills,
                "project_exp": resume.project_exp or "",
                "awards": resume.awards or "",
            }
        elif optimize_type == "projects":
            optimized_content = {
                "education": resume.education or "",
                "skills": resume.skills or "",
                "project_exp": opt_project_exp,
                "awards": resume.awards or "",
            }
        else:  # full
            optimized_content = {
                "education": opt_education,
                "skills": opt_skills,
                "project_exp": opt_project_exp,
                "awards": opt_awards,
            }

        # 构建改进点（基于真实原文片段）
        improvements: list[dict[str, str]] = []
        skill_sugs = SKILL_SUGGESTIONS.get(position_type, SKILL_SUGGESTIONS["default"])

        # 技能改进点（基于真实片段）
        if optimize_type in ("full", "skills"):
            if skill_fragments:
                for i, fragment in enumerate(skill_fragments[:2]):
                    sug_idx = i % len(skill_sugs)
                    improvements.append({
                        "section": "skills",
                        "original_text": fragment,
                        "optimized_text": f"{fragment}（{skill_sugs[sug_idx]}）",
                        "improvement_type": "keyword",
                        "reason": skill_sugs[sug_idx],
                    })
            else:
                improvements.append({
                    "section": "skills",
                    "original_text": "（技能内容待补充）",
                    "optimized_text": f"建议补充 8-15 项核心技能。{skill_sugs[0]}",
                    "improvement_type": "keyword",
                    "reason": "技能清单建议包含编程语言、框架、工具等多个维度",
                })

        # 项目改进点（基于真实句子）
        if optimize_type in ("full", "projects"):
            if proj_sentences:
                for i, sentence in enumerate(proj_sentences[:2]):
                    template_idx = i % len(QUANTIFY_TEMPLATES)
                    improved = sentence.rstrip("。.") + "，通过数据量化成果（如提升 X%、服务 X 万用户）"
                    improvements.append({
                        "section": "project_exp",
                        "original_text": sentence,
                        "optimized_text": improved,
                        "improvement_type": "quantification",
                        "reason": f"原句缺少量化数据支撑。{QUANTIFY_TEMPLATES[template_idx]}",
                    })
            else:
                improvements.append({
                    "section": "project_exp",
                    "original_text": "（项目经历待补充）",
                    "optimized_text": QUANTIFY_TEMPLATES[0],
                    "improvement_type": "structure",
                    "reason": "建议使用 STAR 法则重构项目描述",
                })

        # 总体建议
        overall_suggestions: list[str] = []
        overall_suggestions.extend(skill_sugs[:3])
        overall_suggestions.extend(QUANTIFY_TEMPLATES[:2])
        overall_suggestions.append("--- STAR 法则应用指南 ---")
        overall_suggestions.extend(STAR_GUIDE)
        overall_suggestions.append("--- 简历自查清单 ---")
        overall_suggestions.extend(COMMON_ISSUES)

        return {
            "optimized_content": optimized_content,
            "improvements": improvements,
            "overall_suggestions": overall_suggestions,
        }

    # ========== 规则改写工具函数 ==========

    @staticmethod
    def _rule_rewrite_education(original: str) -> str:
        """规则改写教育经历：补充 GPA、核心课程等建议"""
        if not original or len(original.strip()) == 0:
            return "【教育背景】\n请补充：学校名称、专业、学历、入学/毕业时间\n\n【建议补充】\n· GPA（如 3.8/4.0，专业前 10%）\n· 核心课程（数据结构、算法、操作系统等）\n· 学术成果/奖学金"
        return original + "\n\n【建议补充】\n· GPA 与排名（如专业前 10%）\n· 核心课程（与目标岗位相关的 3-5 门）\n· 学术成果或竞赛获奖"

    @staticmethod
    def _rule_rewrite_skills(original: str, position_type: str) -> str:
        """规则改写技能清单：按熟练度分层、补充关键词方向"""
        if not original or len(original.strip()) == 0:
            category_map = {
                "frontend": "前端框架 | 工程化 | 性能优化 | 浏览器原理",
                "backend": "后端框架 | 数据库 | 缓存 | 分布式系统",
                "product": "产品方法论 | 数据分析 | 用户研究 | 项目管理",
                "default": "专业技能 | 工具使用 | 软技能",
            }
            cat = category_map.get(position_type, category_map["default"])
            return f"【核心技能】\n请补充 8-15 项与目标岗位相关的技能\n\n【能力方向参考】{cat}\n\n【建议】按熟练度（精通/熟练/了解）分层展示"
        lines = [line.strip() for line in original.split("\n") if line.strip()]
        joined = "、".join(lines)
        category_map = {
            "frontend": "前端框架 · 工程化 · 性能优化 · 浏览器原理",
            "backend": "后端框架 · 数据库 · 缓存 · 分布式系统",
            "product": "产品方法论 · 数据分析 · 用户研究 · 项目管理",
            "default": "专业技能 · 工具使用 · 软技能",
        }
        cat = category_map.get(position_type, category_map["default"])
        return f"【核心技能】{joined}\n\n【能力方向】{cat}\n\n【优化建议】可按熟练度（精通/熟练/了解）分层展示，突出与目标岗位匹配的技能"

    @staticmethod
    def _rule_rewrite_project_exp(original: str) -> str:
        """规则改写项目经验：注入 STAR 结构引导"""
        if not original or len(original.strip()) == 0:
            return ("【项目背景】\n请补充项目名称、时间、团队规模\n\n"
                    "【我的职责】\n· 负责核心模块的设计与开发\n"
                    "· 参与技术方案评审和代码审查\n"
                    "· 推动功能迭代和性能优化\n\n"
                    "【主要成果】\n"
                    "· 通过 XX 优化，将系统性能提升 30%+（请补充具体数据）\n"
                    "· 主导 XX 功能从 0 到 1 落地，服务 X 万用户（请补充具体数据）\n\n"
                    "【提示】使用 STAR 法则：情境 → 任务 → 行动 → 结果")
        lines = [line.strip() for line in original.split("\n") if line.strip()]
        first_line = lines[0][:50] if lines else "项目描述"
        return (
            f"【项目背景】{first_line}\n\n"
            f"【我的职责】\n· 负责核心模块的设计与开发\n"
            f"· 参与技术方案评审和代码审查\n"
            f"· 推动功能迭代和性能优化\n\n"
            f"【主要成果】\n"
            f"· 通过 XX 优化，将系统性能提升 30%+（建议补充具体数据）\n"
            f"· 主导 XX 功能从 0 到 1 落地，服务 X 万用户（建议补充具体数据）\n\n"
            f"【原始内容参考】\n{original}\n\n"
            f"【提示】建议使用 STAR 法则重构，重点突出量化成果"
        )

    @staticmethod
    def _rule_rewrite_awards(original: str) -> str:
        """规则改写奖项荣誉：补充级别和含金量说明"""
        if not original or len(original.strip()) == 0:
            return "【奖项荣誉】\n请补充：奖学金、竞赛获奖、认证证书等\n\n【建议补充标注】\n· 奖项级别（国家级/省级/校级）\n· 获奖比例（如前 5%）"
        return original + "\n\n【建议补充】标注奖项级别（国家级/省级/校级）、获奖比例（如全校前 3%），突出含金量"

    # ========== 文本片段提取工具 ==========

    @staticmethod
    def _extract_skill_fragments(skills_text: str) -> list[str]:
        """从技能文本中提取真实片段"""
        if not skills_text:
            return []
        fragments = [f.strip() for f in re.split(r'[，,、\n；;]', skills_text) if f.strip()]
        return fragments[:3]

    @staticmethod
    def _extract_project_sentences(project_text: str) -> list[str]:
        """从项目经验中提取真实句子"""
        if not project_text:
            return []
        sentences = [s.strip() for s in re.split(r'[。\n]', project_text) if len(s.strip()) > 5]
        return sentences[:2]

    @staticmethod
    def _extract_resume_highlights(resume: Resume) -> dict[str, str]:
        """从简历中提取求职信/自我介绍需要的关键信息"""
        skills = resume.skills or ""
        skill_list = [s.strip() for s in re.split(r'[，,、\n；;]', skills) if s.strip()]
        top_skills = skill_list[:3] if len(skill_list) >= 3 else skill_list
        skills_str = "、".join(top_skills) if top_skills else "扎实的专业技能"

        projects = resume.project_exp or ""
        proj_lines = [line.strip() for line in projects.split("\n") if len(line.strip()) > 3]
        first_project = proj_lines[0][:30] if proj_lines else "核心项目"

        education = resume.education or ""
        edu_short = education[:30] + ("..." if len(education) > 30 else "") if education else "相关专业背景"

        proj_len = len(resume.project_exp or "")
        if proj_len > 500:
            exp_years = "3年以上"
        elif proj_len > 200:
            exp_years = "1-3年"
        else:
            exp_years = "相关"

        return {
            "skills": skills_str,
            "first_project": first_project,
            "education": edu_short,
            "exp_years": exp_years,
        }

    # ========== 历史记录管理 ==========

    @staticmethod
    async def get_optimize_history(
        db: AsyncSession,
        user_id: int,
        page: int = 1,
        page_size: int = 10,
    ) -> dict[str, Any]:
        """获取优化历史列表

        Args:
            db: 数据库会话
            user_id: 用户 ID
            page: 页码
            page_size: 每页数量

        Returns:
            分页结果
        """
        # 查询总数
        count_result = await db.execute(
            select(func.count(ResumeOptimization.id)).where(
                ResumeOptimization.user_id == user_id
            )
        )
        total = count_result.scalar() or 0

        # 查询分页数据
        offset = (page - 1) * page_size
        result = await db.execute(
            select(ResumeOptimization, Position.title)
            .outerjoin(Position, ResumeOptimization.target_position_id == Position.id)
            .where(ResumeOptimization.user_id == user_id)
            .order_by(desc(ResumeOptimization.created_at))
            .offset(offset)
            .limit(page_size)
        )
        rows = result.all()

        items = []
        for record, pos_title in rows:
            items.append({
                "id": record.id,
                "optimize_type": record.optimize_type,
                "is_ai_generated": record.is_ai_generated,
                "is_applied": record.is_applied,
                "target_position": pos_title,
                "created_at": record.created_at,
            })

        return {
            "items": items,
            "total": total,
            "page": page,
            "page_size": page_size,
        }

    @staticmethod
    async def get_optimize_detail(
        db: AsyncSession,
        user_id: int,
        optimization_id: int,
    ) -> dict[str, Any]:
        """获取优化详情

        Args:
            db: 数据库会话
            user_id: 用户 ID
            optimization_id: 优化记录 ID

        Returns:
            优化详情

        Raises:
            AppException: 记录不存在或无权限
        """
        result = await db.execute(
            select(ResumeOptimization).where(
                ResumeOptimization.id == optimization_id,
                ResumeOptimization.user_id == user_id,
            )
        )
        record = result.scalar_one_or_none()
        if record is None:
            raise not_found_optimization()

        return {
            "optimization_id": record.id,
            "optimize_type": record.optimize_type,
            "is_ai_generated": record.is_ai_generated,
            "optimized_content": record.optimized_content,
            "improvements": record.improvements or [],
            "overall_suggestions": record.overall_suggestions or [],
            "created_at": record.created_at,
        }

    @staticmethod
    async def apply_optimization(
        db: AsyncSession,
        user_id: int,
        optimization_id: int,
    ) -> Resume:
        """应用优化结果到简历

        Args:
            db: 数据库会话
            user_id: 用户 ID
            optimization_id: 优化记录 ID

        Returns:
            更新后的 Resume 对象

        Raises:
            AppException: 记录不存在或无权限
        """
        # 获取优化记录
        result = await db.execute(
            select(ResumeOptimization).where(
                ResumeOptimization.id == optimization_id,
                ResumeOptimization.user_id == user_id,
            )
        )
        record = result.scalar_one_or_none()
        if record is None:
            raise not_found_optimization()

        # 获取优化后的内容
        content = record.optimized_content or {}
        education = content.get("education")
        skills = content.get("skills")
        project_exp = content.get("project_exp")
        awards = content.get("awards")

        # 更新简历（使用当前存在的值，缺省用原值）
        current = await ResumeService.get_resume_by_user_id(db, user_id)
        resume = await ResumeService.upsert_resume(
            db=db,
            user_id=user_id,
            education=education or current.education,
            project_exp=project_exp or current.project_exp,
            skills=skills or current.skills,
            awards=awards if awards is not None else current.awards,
        )

        # 标记为已应用
        record.is_applied = True
        await db.flush()

        logger.info(
            f"优化结果已应用: optimization_id={optimization_id}, "
            f"user_id={user_id}, resume_id={resume.id}"
        )

        return resume

    @staticmethod
    async def _cleanup_old_records(db: AsyncSession, user_id: int) -> None:
        """清理超出 10 条的旧记录

        Args:
            db: 数据库会话
            user_id: 用户 ID
        """
        # 查询第 11 条及以后的记录 ID
        result = await db.execute(
            select(ResumeOptimization.id)
            .where(ResumeOptimization.user_id == user_id)
            .order_by(desc(ResumeOptimization.created_at))
            .offset(10)
        )
        old_ids = [row[0] for row in result.all()]

        if old_ids:
            for old_id in old_ids:
                record = await db.get(ResumeOptimization, old_id)
                if record:
                    await db.delete(record)
            await db.flush()
            logger.info(f"清理旧优化记录: user_id={user_id}, count={len(old_ids)}")

    # ========== 求职信生成 ==========

    @staticmethod
    async def generate_cover_letter(
        db: AsyncSession,
        user_id: int,
        position_id: int | None,
        job_description: str | None,
        style: str = "professional",
    ) -> dict[str, Any]:
        """生成求职信

        Args:
            db: 数据库会话
            user_id: 用户 ID
            position_id: 目标岗位 ID
            job_description: 职位描述
            style: 风格类型

        Returns:
            求职信结果
        """
        # 获取简历
        resume = await ResumeService.get_resume_by_user_id(db, user_id)

        # 限流检查
        if not _generate_limiter.is_allowed(f"cover_letter:{user_id}"):
            raise rate_limit_exceeded()

        # 获取岗位信息
        position_title = None
        if position_id:
            position = await db.get(Position, position_id)
            if position:
                position_title = position.title

        # 尝试 AI 生成
        is_ai_generated = False
        content = ""

        try:
            ai_content = await ResumeOptimizeService._try_ai_cover_letter(
                resume=resume,
                position_title=position_title,
                job_description=job_description,
                style=style,
            )
            if ai_content:
                is_ai_generated = True
                content = ai_content
        except Exception as e:
            logger.warning(
                f"AI 求职信生成失败，使用降级模板: "
                f"user_id={user_id}, error={type(e).__name__}"
            )

        # 降级模板
        if not content:
            content = ResumeOptimizeService._template_cover_letter(
                resume=resume,
                position_title=position_title,
                style=style,
            )

        # 保存记录
        record = CoverLetterRecord(
            user_id=user_id,
            position_id=position_id,
            content=content,
            job_description=job_description,
            style=style,
            is_ai_generated=is_ai_generated,
        )
        db.add(record)
        await db.flush()
        await db.refresh(record)

        logger.info(
            f"求职信生成完成: record_id={record.id}, "
            f"user_id={user_id}, is_ai={is_ai_generated}"
        )

        return {
            "record_id": record.id,
            "content": content,
            "is_ai_generated": is_ai_generated,
        }

    @staticmethod
    async def _try_ai_cover_letter(
        resume: Resume,
        position_title: str | None,
        job_description: str | None,
        style: str,
    ) -> str | None:
        """尝试使用 AI 生成求职信

        Args:
            resume: 简历对象
            position_title: 目标岗位名称
            job_description: 岗位描述
            style: 风格

        Returns:
            AI 生成的求职信内容，失败返回 None 走降级
        """
        try:
            pos_title = position_title or "贵司相关岗位"
            job_desc_section = ""
            if job_description:
                job_desc_section = f"岗位描述：\n{job_description}"

            user_prompt = PROMPT_GENERATE_COVER_LETTER.format(
                style=style,
                position_title=pos_title,
                education=resume.education or "（未填写）",
                project_exp=resume.project_exp or "（未填写）",
                skills=resume.skills or "（未填写）",
                job_description_section=job_desc_section,
            )

            result = await DeepSeekService.chat(
                system_prompt=SYSTEM_PROMPT_RESUME_OPTIMIZER,
                user_prompt=user_prompt,
            )

            if not result:
                return None

            return result.strip()

        except Exception as e:
            logger.warning(
                f"AI 求职信生成失败，使用降级模板: "
                f"user_id={resume.user_id}, error={type(e).__name__}"
            )
            return None

    @staticmethod
    def _template_cover_letter(
        resume: Resume,
        position_title: str | None,
        style: str,
    ) -> str:
        """降级模板求职信（注入用户简历数据）

        Args:
            resume: 简历对象
            position_title: 目标岗位
            style: 风格

        Returns:
            求职信内容
        """
        position = position_title or "贵司相关岗位"
        highlights = ResumeOptimizeService._extract_resume_highlights(resume)

        if style == "passionate":
            return f"""尊敬的招聘负责人：

您好！

我怀着极大的热情向贵公司申请{position}一职。我拥有{highlights['education']}的背景，以及{highlights['skills']}等核心技能，对技术充满热爱，一直关注着贵公司的发展。

在过去的工作中，我积累了丰富的项目经验，其中{highlights['first_project']}等项目让我对这个领域有了深入理解。我善于主动学习新技术，勇于面对挑战，在团队中总能以积极的态度带动氛围，推动项目高效前进。

我相信我的技术能力和工作热情能够为贵公司创造价值。非常期待能有机会加入贵公司，与优秀的团队一起成长！

感谢您抽出宝贵时间阅读我的求职信，期待您的回复！

此致
敬礼！"""

        elif style == "concise":
            return f"""您好：

申请{position}岗位。

核心优势：
- {highlights['skills']}
- {highlights['education']}背景
- {highlights['first_project']}项目经验

期待进一步沟通的机会。

谢谢！"""

        else:  # professional
            return f"""尊敬的招聘负责人：

您好！

我是一名有着{highlights['education']}背景的{position}从业者，在了解到贵公司的招聘信息后，我认为我的工作经历和技能与该岗位高度匹配，特此投递简历。

在专业技能方面，我熟练掌握{highlights['skills']}，具备系统的理论知识和丰富的实践经验，能够独立完成复杂的技术任务。在项目经历中，我曾参与{highlights['first_project']}等重要项目的开发，积累了从需求分析到上线运维的全流程经验。

我具备良好的沟通能力和团队协作精神，能够在跨部门协作中高效推进工作。同时，我注重自我提升，保持持续学习的习惯，紧跟行业技术发展趋势。

我相信自己能够胜任贵公司{position}岗位的工作，为团队贡献价值。期待能有机会与您进一步交流。

感谢您的阅读，期待您的回复！

此致
敬礼！"""

    # ========== 自我介绍生成 ==========

    @staticmethod
    async def generate_self_intro(
        db: AsyncSession,
        user_id: int,
        position_id: int | None,
        duration: str = "2min",
    ) -> dict[str, Any]:
        """生成自我介绍稿

        Args:
            db: 数据库会话
            user_id: 用户 ID
            position_id: 目标岗位 ID
            duration: 时长版本

        Returns:
            自我介绍结果
        """
        # 获取简历
        resume = await ResumeService.get_resume_by_user_id(db, user_id)

        # 限流检查
        if not _generate_limiter.is_allowed(f"self_intro:{user_id}"):
            raise rate_limit_exceeded()

        # 获取岗位信息
        position_title = None
        if position_id:
            position = await db.get(Position, position_id)
            if position:
                position_title = position.title

        # 尝试 AI 生成
        is_ai_generated = False
        content = ""

        try:
            ai_content = await ResumeOptimizeService._try_ai_self_intro(
                resume=resume,
                position_title=position_title,
                duration=duration,
            )
            if ai_content:
                is_ai_generated = True
                content = ai_content
        except Exception as e:
            logger.warning(
                f"AI 自我介绍生成失败，使用降级模板: "
                f"user_id={user_id}, error={type(e).__name__}"
            )

        # 降级模板
        if not content:
            content = ResumeOptimizeService._template_self_intro(
                resume=resume,
                position_title=position_title,
                duration=duration,
            )

        # 保存记录
        record = SelfIntroRecord(
            user_id=user_id,
            position_id=position_id,
            content=content,
            duration=duration,
            is_ai_generated=is_ai_generated,
        )
        db.add(record)
        await db.flush()
        await db.refresh(record)

        logger.info(
            f"自我介绍生成完成: record_id={record.id}, "
            f"user_id={user_id}, is_ai={is_ai_generated}"
        )

        return {
            "record_id": record.id,
            "content": content,
            "is_ai_generated": is_ai_generated,
        }

    @staticmethod
    async def _try_ai_self_intro(
        resume: Resume,
        position_title: str | None,
        duration: str,
    ) -> str | None:
        """尝试使用 AI 生成自我介绍

        Args:
            resume: 简历对象
            position_title: 目标岗位名称
            duration: 时长版本

        Returns:
            AI 生成的自我介绍文稿，失败返回 None 走降级
        """
        try:
            pos_title = position_title or "相关岗位"
            word_count_map = {"1min": "150-200字", "2min": "300-400字", "3min": "500-600字"}
            word_count = word_count_map.get(duration, "300-400字")

            user_prompt = PROMPT_GENERATE_SELF_INTRO.format(
                duration=duration,
                word_count=word_count,
                position_title=pos_title,
                education=resume.education or "（未填写）",
                project_exp=resume.project_exp or "（未填写）",
                skills=resume.skills or "（未填写）",
            )

            result = await DeepSeekService.chat(
                system_prompt=SYSTEM_PROMPT_RESUME_OPTIMIZER,
                user_prompt=user_prompt,
            )

            if not result:
                return None

            return result.strip()

        except Exception as e:
            logger.warning(
                f"AI 自我介绍生成失败，使用降级模板: "
                f"user_id={resume.user_id}, error={type(e).__name__}"
            )
            return None

    @staticmethod
    def _template_self_intro(
        resume: Resume,
        position_title: str | None,
        duration: str,
    ) -> str:
        """降级模板自我介绍（注入用户简历数据）

        Args:
            resume: 简历对象
            position_title: 目标岗位
            duration: 时长

        Returns:
            自我介绍内容
        """
        position = position_title or "相关"
        highlights = ResumeOptimizeService._extract_resume_highlights(resume)

        if duration == "1min":
            return f"""面试官您好，我有{highlights['exp_years']}{position}经验。

我主要擅长{highlights['skills']}，在之前的工作中负责过{highlights['first_project']}等项目，积累了扎实的实战经验。

我对贵公司的这个岗位非常感兴趣，希望能有机会加入团队，谢谢！"""

        elif duration == "3min":
            return f"""面试官您好，我拥有{highlights['education']}背景，有{highlights['exp_years']}{position}经验。

首先介绍一下我的专业技能。我精通{highlights['skills']}，具备扎实的基本功和良好的工程素养，在项目中注重代码质量和可维护性。

然后说说我的项目经历。在上一份工作中，我主要负责{highlights['first_project']}相关的开发工作。在这个项目中，我承担了核心模块的设计与实现，通过优化和重构，提升了系统的整体性能和稳定性。除此之外，我还参与过多个不同类型的项目，积累了丰富的实战经验和问题解决能力。

最后说说我的个人特点。我热爱技术，平时会主动关注行业动态和新技术，保持持续学习的习惯。我也很看重团队协作，善于沟通，能够在团队中发挥积极作用。

我对贵公司的这个岗位非常感兴趣，相信我的经验和能力能够匹配岗位需求。非常期待能有机会加入贵公司，谢谢！"""

        else:  # 2min
            return f"""面试官您好，我有{highlights['exp_years']}{position}经验。

在技术方面，我精通{highlights['skills']}，具备扎实的基本功和良好的工程素养，能够独立完成复杂的功能开发。

项目经历方面，我在上一家公司主要负责{highlights['first_project']}的开发工作。在项目中，我负责核心模块的设计与实现，通过技术优化提升了系统性能和用户体验。此外，我还参与过多个项目的迭代，积累了丰富的实战经验。

我个人比较注重代码质量和团队协作，平时也会主动学习新技术，保持技术敏感度。

我对贵公司的这个岗位很感兴趣，觉得和我的经验匹配度很高，期待能有机会加入团队，谢谢！"""

    # ========== 求职信历史 ==========

    @staticmethod
    async def get_cover_letter_history(
        db: AsyncSession,
        user_id: int,
        page: int = 1,
        page_size: int = 10,
    ) -> dict[str, Any]:
        """获取求职信历史列表

        Args:
            db: 数据库会话
            user_id: 用户 ID
            page: 页码
            page_size: 每页数量

        Returns:
            分页结果
        """
        # 查询总数
        count_result = await db.execute(
            select(func.count(CoverLetterRecord.id)).where(
                CoverLetterRecord.user_id == user_id
            )
        )
        total = count_result.scalar() or 0

        # 查询分页数据
        offset = (page - 1) * page_size
        result = await db.execute(
            select(CoverLetterRecord, Position.title)
            .outerjoin(Position, CoverLetterRecord.position_id == Position.id)
            .where(CoverLetterRecord.user_id == user_id)
            .order_by(desc(CoverLetterRecord.created_at))
            .offset(offset)
            .limit(page_size)
        )
        rows = result.all()

        items = []
        for record, pos_title in rows:
            items.append({
                "id": record.id,
                "position_title": pos_title,
                "style": record.style,
                "is_ai_generated": record.is_ai_generated,
                "created_at": record.created_at,
            })

        return {
            "items": items,
            "total": total,
            "page": page,
            "page_size": page_size,
        }

    # ========== 自我介绍历史 ==========

    @staticmethod
    async def get_self_intro_history(
        db: AsyncSession,
        user_id: int,
        page: int = 1,
        page_size: int = 10,
    ) -> dict[str, Any]:
        """获取自我介绍历史列表

        Args:
            db: 数据库会话
            user_id: 用户 ID
            page: 页码
            page_size: 每页数量

        Returns:
            分页结果
        """
        count_result = await db.execute(
            select(func.count(SelfIntroRecord.id)).where(
                SelfIntroRecord.user_id == user_id
            )
        )
        total = count_result.scalar() or 0

        offset = (page - 1) * page_size
        result = await db.execute(
            select(SelfIntroRecord, Position.title)
            .outerjoin(Position, SelfIntroRecord.position_id == Position.id)
            .where(SelfIntroRecord.user_id == user_id)
            .order_by(desc(SelfIntroRecord.created_at))
            .offset(offset)
            .limit(page_size)
        )
        rows = result.all()

        items = []
        for record, pos_title in rows:
            items.append({
                "id": record.id,
                "position_title": pos_title,
                "duration": record.duration,
                "is_ai_generated": record.is_ai_generated,
                "created_at": record.created_at,
            })

        return {
            "items": items,
            "total": total,
            "page": page,
            "page_size": page_size,
        }
