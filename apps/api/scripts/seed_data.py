"""种子数据导入脚本

用途：向数据库预置 10+ 岗位、100+ 题目，供 MVP 演示使用。

使用方式：
    cd apps/api
    python -m scripts.seed_data

设计说明：
- 幂等：重复执行不会产生重复数据（先清空再插入）
- 数据量：12 个岗位 × 8-10 题 ≈ 100+ 道题
- 覆盖分类：技术、产品、运营、市场、设计
"""

import asyncio
import sys
from pathlib import Path

# 确保能导入 app 模块
sys.path.insert(0, str(Path(__file__).parent.parent))

from sqlalchemy import delete

from app.core.database import async_session, engine
from app.core.logging import logger, setup_logger
from app.models.position import Position
from app.models.question import Question

# ========== 岗位种子数据（12 个）==========
POSITIONS = [
    # 技术类（4 个）
    {"title": "Python 后端工程师", "category": "技术", "icon": "🐍",
     "description": "负责服务端 API 开发，使用 Python + FastAPI/Django 技术栈，需熟悉数据库设计与异步编程。"},
    {"title": "前端开发工程师", "category": "技术", "icon": "🌐",
     "description": "负责 Web 前端开发，使用 React/Vue 技术栈，需熟悉 TypeScript、组件化设计与响应式布局。"},
    {"title": "全栈工程师", "category": "技术", "icon": "⚡",
     "description": "独立完成前后端开发，需具备全栈技术能力，熟悉至少一门后端语言与一个前端框架。"},
    {"title": "数据分析师", "category": "技术", "icon": "📊",
     "description": "负责数据采集、清洗、分析与可视化，需熟悉 SQL、Python 数据分析库与 BI 工具。"},

    # 产品类（2 个）
    {"title": "产品经理", "category": "产品", "icon": "🎯",
     "description": "负责产品规划与需求管理，需具备用户研究、竞品分析、原型设计能力，熟悉敏捷开发流程。"},
    {"title": "产品运营", "category": "产品", "icon": "📈",
     "description": "负责产品上线后的运营策略，关注用户增长、留存与转化，需熟悉数据分析与活动策划。"},

    # 运营类（2 个）
    {"title": "内容运营", "category": "运营", "icon": "✍️",
     "description": "负责内容策划与生产，需具备文案撰写、选题策划、社群运营能力。"},
    {"title": "用户运营", "category": "运营", "icon": "👥",
     "description": "负责用户生命周期管理，制定拉新、促活、留存策略，需熟悉用户分层与精细化运营。"},

    # 市场类（2 个）
    {"title": "市场专员", "category": "市场", "icon": "📢",
     "description": "负责品牌推广与市场活动策划，需具备文案能力、媒介资源与活动执行经验。"},
    {"title": "品牌策划", "category": "市场", "icon": "💡",
     "description": "负责品牌定位与传播策略，需具备创意策划、品牌管理、整合营销能力。"},

    # 设计类（2 个）
    {"title": "UI 设计师", "category": "设计", "icon": "🎨",
     "description": "负责产品界面视觉设计，需熟悉 Figma/Sketch，具备设计规范与组件库建设能力。"},
    {"title": "交互设计师", "category": "设计", "icon": "🖱️",
     "description": "负责产品交互流程设计，需具备用户研究、原型设计、可用性测试能力。"},
]


# ========== 题目种子数据生成器 ==========
def _build_questions(position_id: int, position_title: str) -> list[dict]:
    """为指定岗位生成 8-10 道题目（技术/行为/场景/压力四类）"""
    # 通用行为题（所有岗位）
    behavioral = [
        {"question_text": f"请做一下自我介绍，重点说明你为什么适合{position_title}这个岗位？",
         "difficulty": 1, "question_type": "行为题", "keywords": ["自我介绍", "岗位匹配", "动机"]},
        {"question_text": "请描述一个你遇到过的最大挑战，你是如何克服的？",
         "difficulty": 2, "question_type": "行为题", "keywords": ["挑战", "解决问题", "抗压"]},
        {"question_text": "讲述一次团队合作的经历，你在其中扮演什么角色？",
         "difficulty": 2, "question_type": "行为题", "keywords": ["团队合作", "沟通", "角色"]},
        {"question_text": "你为什么选择我们公司？你对这个岗位的期望是什么？",
         "difficulty": 1, "question_type": "行为题", "keywords": ["公司了解", "职业规划", "期望"]},
    ]

    # 通用场景题
    scenario = [
        {"question_text": f"如果入职后第一个月，你被分配了一个你不熟悉的{position_title}任务，你会如何处理？",
         "difficulty": 3, "question_type": "场景题", "keywords": ["学习能力", "求助", "任务拆解"]},
        {"question_text": "如果你的方案与上级意见不一致，你会如何沟通？",
         "difficulty": 3, "question_type": "场景题", "keywords": ["沟通", "冲突处理", "职业素养"]},
    ]

    # 通用压力题
    pressure = [
        {"question_text": "如果项目 deadline 提前一周，你会如何调整计划？",
         "difficulty": 4, "question_type": "压力题", "keywords": ["时间管理", "优先级", "抗压"]},
        {"question_text": "你最大的缺点是什么？它会如何影响你胜任这个岗位？",
         "difficulty": 4, "question_type": "压力题", "keywords": ["自我认知", "改进", "诚实"]},
    ]

    # 技术题（根据岗位分类定制）
    technical = _get_technical_questions(position_title)
    return behavioral + scenario + pressure + technical


def _get_technical_questions(position_title: str) -> list[dict]:
    """根据岗位生成技术题"""
    tech_map = {
        "Python 后端工程师": [
            {"question_text": "请解释 Python 的 GIL 是什么？它对多线程程序有什么影响？",
             "difficulty": 3, "question_type": "技术题", "keywords": ["GIL", "多线程", "并发"]},
            {"question_text": "FastAPI 与 Django 的主要区别是什么？什么场景下选择 FastAPI？",
             "difficulty": 3, "question_type": "技术题", "keywords": ["FastAPI", "Django", "异步"]},
            {"question_text": "请解释 ORM 的 N+1 查询问题，如何解决？",
             "difficulty": 4, "question_type": "技术题", "keywords": ["ORM", "N+1", "性能优化"]},
        ],
        "前端开发工程师": [
            {"question_text": "请解释 React 的虚拟 DOM 机制及其优势。",
             "difficulty": 3, "question_type": "技术题", "keywords": ["虚拟DOM", "React", "性能"]},
            {"question_text": "什么是闭包？请举例说明在前端开发中的应用场景。",
             "difficulty": 3, "question_type": "技术题", "keywords": ["闭包", "作用域", "JavaScript"]},
            {"question_text": "如何优化首屏加载性能？请列举至少 3 种方案。",
             "difficulty": 4, "question_type": "技术题", "keywords": ["性能优化", "懒加载", "CDN"]},
        ],
        "全栈工程师": [
            {"question_text": "请描述一个完整的用户登录流程，涉及前端、后端、数据库哪些环节？",
             "difficulty": 3, "question_type": "技术题", "keywords": ["登录流程", "JWT", "认证"]},
            {"question_text": "如何设计一个支持高并发的 API 接口？请从架构层面说明。",
             "difficulty": 4, "question_type": "技术题", "keywords": ["高并发", "缓存", "限流"]},
            {"question_text": "RESTful API 设计有哪些最佳实践？请举例说明。",
             "difficulty": 3, "question_type": "技术题", "keywords": ["RESTful", "HTTP", "API设计"]},
        ],
        "数据分析师": [
            {"question_text": "请解释 SQL 的窗口函数，并举一个业务分析场景的例子。",
             "difficulty": 3, "question_type": "技术题", "keywords": ["SQL", "窗口函数", "数据分析"]},
            {"question_text": "如何处理数据中的缺失值？请列举至少 3 种策略。",
             "difficulty": 3, "question_type": "技术题", "keywords": ["缺失值", "数据清洗", "统计"]},
            {"question_text": "A/B 测试的核心原理是什么？如何判断结果显著性？",
             "difficulty": 4, "question_type": "技术题", "keywords": ["A/B测试", "假设检验", "显著性"]},
        ],
    }
    # 默认技术题（非技术岗位）
    return tech_map.get(position_title, [
        {"question_text": f"请分享一个你做过的最成功的{position_title}相关项目。",
         "difficulty": 2, "question_type": "技术题", "keywords": ["项目经验", "成果", "复盘"]},
        {"question_text": f"你平时如何提升自己作为{position_title}的专业能力？",
         "difficulty": 2, "question_type": "技术题", "keywords": ["学习", "成长", "自驱"]},
    ])


async def seed_data():
    """执行种子数据导入"""
    setup_logger()
    logger.info("=" * 50)
    logger.info("开始导入种子数据...")
    logger.info("=" * 50)

    async with async_session() as db:
        # 1. 清空旧数据（幂等）
        logger.info("清空旧数据...")
        await db.execute(delete(Question))
        await db.execute(delete(Position))
        await db.commit()

        # 2. 插入岗位
        logger.info(f"插入 {len(POSITIONS)} 个岗位...")
        positions = [Position(**p) for p in POSITIONS]
        db.add_all(positions)
        await db.flush()  # 获取自增 ID

        # 3. 为每个岗位生成题目
        total_questions = 0
        for pos in positions:
            questions_data = _build_questions(pos.id, pos.title)
            questions = [Question(position_id=pos.id, **q) for q in questions_data]
            db.add_all(questions)
            total_questions += len(questions_data)
            logger.info(f"  - {pos.title}: {len(questions_data)} 道题")

        await db.commit()

    logger.info("=" * 50)
    logger.info(f"种子数据导入完成: {len(POSITIONS)} 个岗位, {total_questions} 道题")
    logger.info("=" * 50)

    await engine.dispose()


if __name__ == "__main__":
    asyncio.run(seed_data())
