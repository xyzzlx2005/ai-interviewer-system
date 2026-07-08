"""题库种子数据（统一版）

将旧题库 question_bank 的数据迁移到 interview_questions，并补充高质量题目。

总题量目标：200+ 道，覆盖 12 个岗位、4 种面试场景、5 个难度等级。

用法:
    python -m app.seed.question_bank_seed
"""

import asyncio

from sqlalchemy import select

from app.core.database import async_session
from app.models.position import Position
from app.models.question import InterviewQuestion, Question, QuestionCategory

# ============================================================================
# 补充的高质量题目（按岗位）
# ============================================================================

# 前端开发工程师（position_id = 2）
EXTRA_QUESTIONS = {
    2: [  # 前端开发工程师
        # 技术题 - 较难
        {
            "question_text": "请深入解释 React Fiber 架构的设计思想和工作原理。",
            "difficulty": 4,
            "interview_type": "技术题",
            "keywords": ["Fiber", "时间切片", "优先级调度", "可中断渲染", "双缓存"],
            "reference_answer": "Fiber是React16引入的新协调引擎，将渲染工作拆分为小单元，支持可中断/可恢复/优先级调度。核心概念：Fiber节点、双缓存树（current/workInProgress）、时间切片、优先级队列（Lane模型）。",
            "question_type": "essay",
        },
        {
            "question_text": "Webpack 的构建流程是什么？常用的 loader 和 plugin 有哪些，区别是什么？",
            "difficulty": 4,
            "interview_type": "技术题",
            "keywords": ["Webpack", "loader", "plugin", "构建流程", "打包"],
            "reference_answer": "构建流程：初始化参数 → 开始编译 → 确定入口 → 编译模块 → 完成编译 → 输出资源 → 写入文件。loader转换模块内容（文件级别），plugin扩展webpack功能（构建生命周期钩子）。",
            "question_type": "essay",
        },
        {
            "question_text": "请说明 HTTP/2 相比 HTTP/1.1 的主要改进，以及 HTTP/3 的新特性。",
            "difficulty": 4,
            "interview_type": "技术题",
            "keywords": ["HTTP/2", "HTTP/3", "多路复用", "头部压缩", "QUIC"],
            "reference_answer": "HTTP/2改进：二进制分帧、多路复用、头部压缩HPACK、服务器推送、流量控制。HTTP/3：基于QUIC协议（UDP）、0-RTT建连、连接迁移、无队头阻塞、内置TLS。",
            "question_type": "essay",
        },
        # 行为题
        {
            "question_text": "请描述一个你最有成就感的前端项目，你在其中扮演了什么角色？",
            "difficulty": 2,
            "interview_type": "行为题",
            "keywords": ["项目", "角色", "挑战", "成果", "STAR"],
            "reference_answer": "用STAR法则：项目背景(S) → 你的任务(T) → 采取的行动(A) → 取得的结果(R)，突出个人贡献和技术深度。",
            "question_type": "essay",
        },
    ],
    1: [  # Python 后端工程师
        {
            "question_text": "请设计一个高可用的秒杀系统，从架构、缓存、消息队列、数据库等维度说明。",
            "difficulty": 4,
            "interview_type": "技术题",
            "keywords": ["秒杀", "高并发", "限流", "异步", "库存"],
            "reference_answer": "架构：前端+CDN+Nginx+网关+服务+DB；缓存：页面静态化+Redis库存预扣；异步：MQ削峰，下单异步处理；限流：令牌桶/漏桶+前端限流；数据库：乐观锁/悲观锁扣库存+分库分表。",
            "question_type": "essay",
        },
        {
            "question_text": "分布式系统中如何保证数据一致性？请说明常见方案和适用场景。",
            "difficulty": 4,
            "interview_type": "技术题",
            "keywords": ["一致性", "CAP", "BASE", "分布式事务", "最终一致性"],
            "reference_answer": "CAP定理：一致性、可用性、分区容错性三者不可兼得。方案：强一致性（2PC/3PC）、最终一致性（TCC、可靠消息、本地消息表、Saga）。根据业务场景选择，大部分业务最终一致性即可。",
            "question_type": "essay",
        },
    ],
}


# 通用高质量题目（适用于所有岗位）
GENERAL_HIGH_QUALITY = [
    {
        "question_text": "请做一下自我介绍，重点说明你为什么适合这个岗位？",
        "difficulty": 1,
        "interview_type": "行为题",
        "keywords": ["自我介绍", "岗位匹配", "动机", "亮点"],
        "reference_answer": "结构化回答：基本背景 → 核心技能/经历 → 代表性项目/成就 → 为什么选择这个公司/岗位 → 你的优势",
        "question_type": "short_answer",
    },
    {
        "question_text": "请描述一个你遇到过的最大挑战，你是如何克服的？",
        "difficulty": 2,
        "interview_type": "行为题",
        "keywords": ["挑战", "解决问题", "抗压", "成长"],
        "reference_answer": "STAR法则：具体挑战 → 分析问题 → 尝试的方案 → 最终解决 → 学到什么，展示解决问题的能力和韧性。",
        "question_type": "essay",
    },
    {
        "question_text": "你为什么选择我们公司？你对这个岗位的期望是什么？",
        "difficulty": 1,
        "interview_type": "行为题",
        "keywords": ["公司了解", "职业规划", "期望", "动机"],
        "reference_answer": "展示对公司的了解 → 说明为什么选择 → 你能带来什么价值 → 和你的职业发展的契合点",
        "question_type": "short_answer",
    },
    {
        "question_text": "你最大的优点和缺点分别是什么？",
        "difficulty": 2,
        "interview_type": "行为题",
        "keywords": ["优点", "缺点", "自我认知", "改进", "真实"],
        "reference_answer": "优点：结合岗位需求说具体的优点+实例证明。缺点：说真实但不影响核心工作的缺点+你正在如何改进。",
        "question_type": "short_answer",
    },
    {
        "question_text": "你的期望薪资是多少？为什么这么定？",
        "difficulty": 3,
        "interview_type": "压力题",
        "keywords": ["薪资", "期望", "市场行情", "自我价值", "谈判"],
        "reference_answer": "给出一个合理的范围 → 说明定价依据（市场行情/能力匹配/过往薪资）→ 表达可以商量的态度 → 强调更看重发展机会",
        "question_type": "short_answer",
    },
    {
        "question_text": "你有什么想问我们的吗？",
        "difficulty": 1,
        "interview_type": "行为题",
        "keywords": ["提问", "积极性", "思考深度", "公司了解"],
        "reference_answer": "准备2-3个有质量的问题：团队情况/岗位挑战/公司战略/技术选型/成长路径等。展示你的思考深度和对岗位的兴趣。",
        "question_type": "short_answer",
    },
    {
        "question_text": "如果项目 deadline 提前一周，你会如何调整计划？",
        "difficulty": 4,
        "interview_type": "压力题",
        "keywords": ["时间管理", "优先级", "抗压", "沟通"],
        "reference_answer": "先评估影响 → 重新排优先级（砍非核心功能）→ 评估是否需要加人/加班 → 和相关方沟通调整预期 → 风险控制 → 确保核心质量",
        "question_type": "short_answer",
    },
    {
        "question_text": "你最大的缺点是什么？它会如何影响你胜任这个岗位？",
        "difficulty": 4,
        "interview_type": "压力题",
        "keywords": ["自我认知", "改进", "诚实", "成长思维"],
        "reference_answer": "坦诚说一个真实的缺点 → 说明你已经意识到 → 正在采取的改进措施 → 如何避免影响工作，展示自我认知和成长型思维。",
        "question_type": "short_answer",
    },
    {
        "question_text": "如果你的方案与上级意见不一致，你会如何沟通？",
        "difficulty": 3,
        "interview_type": "场景题",
        "keywords": ["沟通", "冲突处理", "职业素养", "数据驱动"],
        "reference_answer": "先充分理解对方想法 → 用数据/事实支撑自己的观点 → 寻找共识 → 如上级坚持则先执行 → 执行后复盘反馈",
        "question_type": "short_answer",
    },
    {
        "question_text": "请分享一次你主动学习新技术并应用到工作中的经历。",
        "difficulty": 3,
        "interview_type": "行为题",
        "keywords": ["学习能力", "主动性", "新技术", "应用", "成果"],
        "reference_answer": "学习背景和动机 → 学习方法和过程 → 如何应用到工作中 → 取得的效果和价值 → 后续持续学习的计划",
        "question_type": "essay",
    },
]


async def seed_question_bank():
    """写入题库种子数据（从旧题库迁移 + 新增高质量题）"""

    async with async_session() as db:
        # 检查新题库是否已有数据
        result = await db.execute(
            select(InterviewQuestion).where(~InterviewQuestion.is_deleted).limit(1)
        )
        if result.scalar_one_or_none() is not None:
            print("  ⏭️  新题库已有数据，跳过写入")
            return

        # 创建默认分类
        default_category = QuestionCategory(
            name="综合题库",
            level=1,
            sort_order=0,
            is_active=True,
            question_count=0,
        )
        db.add(default_category)
        await db.flush()

        total_count = 0

        # ===== 1. 从旧题库 question_bank 迁移数据 =====
        old_questions_result = await db.execute(select(Question))
        old_questions = old_questions_result.scalars().all()

        for old_q in old_questions:
            new_q = InterviewQuestion(
                question_text=old_q.question_text,
                question_type="short_answer",  # 旧题都是简答题
                interview_type=old_q.question_type,  # 旧的 question_type 就是面试场景类型
                category_id=default_category.id,
                difficulty=old_q.difficulty,
                keywords=old_q.keywords or [],
                reference_answer=None,
                position_id=old_q.position_id,
                is_active=True,
                is_deleted=False,
                created_by=1,
            )
            db.add(new_q)
            total_count += 1

        print(f"  📥 从旧题库迁移：{total_count} 道题")

        # ===== 2. 补充各岗位高质量题目 =====
        for pos_id, questions in EXTRA_QUESTIONS.items():
            # 验证岗位存在
            pos_result = await db.execute(
                select(Position).where(Position.id == pos_id)
            )
            position = pos_result.scalar_one_or_none()
            if position is None:
                print(f"  ⚠️  岗位 ID={pos_id} 不存在，跳过")
                continue

            for q_data in questions:
                q = InterviewQuestion(
                    question_text=q_data["question_text"],
                    question_type=q_data.get("question_type", "short_answer"),
                    interview_type=q_data["interview_type"],
                    category_id=default_category.id,
                    difficulty=q_data["difficulty"],
                    keywords=q_data.get("keywords", []),
                    reference_answer=q_data.get("reference_answer"),
                    position_id=pos_id,
                    is_active=True,
                    is_deleted=False,
                    created_by=1,
                )
                db.add(q)
                total_count += 1

        print(f"  ➕ 补充岗位专项题：{sum(len(v) for v in EXTRA_QUESTIONS.values())} 道")

        # ===== 3. 补充通用题目（每个岗位都加） =====
        all_positions_result = await db.execute(select(Position))
        all_positions = all_positions_result.scalars().all()
        pos_count = len(all_positions)

        general_added = 0
        for pos in all_positions:
            for q_data in GENERAL_HIGH_QUALITY:
                q = InterviewQuestion(
                    question_text=q_data["question_text"],
                    question_type=q_data.get("question_type", "short_answer"),
                    interview_type=q_data["interview_type"],
                    category_id=default_category.id,
                    difficulty=q_data["difficulty"],
                    keywords=q_data.get("keywords", []),
                    reference_answer=q_data.get("reference_answer"),
                    position_id=pos.id,
                    is_active=True,
                    is_deleted=False,
                    created_by=1,
                )
                db.add(q)
                general_added += 1

        total_count += general_added
        print(f"  🔄 补充通用题：{len(GENERAL_HIGH_QUALITY)} 道 × {pos_count} 岗位 = {general_added} 道")

        # 更新分类题目计数
        default_category.question_count = total_count

        await db.commit()

        # 统计信息
        stats_result = await db.execute(
            select(InterviewQuestion).where(~InterviewQuestion.is_deleted)
        )
        all_new = stats_result.scalars().all()

        # 按岗位统计
        pos_stats = {}
        type_stats = {}
        diff_stats = {}
        for q in all_new:
            pos_stats[q.position_id] = pos_stats.get(q.position_id, 0) + 1
            type_stats[q.interview_type] = type_stats.get(q.interview_type, 0) + 1
            diff_stats[q.difficulty] = diff_stats.get(q.difficulty, 0) + 1

        print(f"\n  ✅ 题库种子数据写入完成：共 {total_count} 道题")
        print(f"     - 岗位数：{len(pos_stats)}")
        print(f"     - 面试场景分布：{type_stats}")
        print(f"     - 难度分布：{sorted(diff_stats.items())}")
        print(f"     - 各岗位题量：{sorted(pos_stats.items())}")


if __name__ == "__main__":
    print("🚀 开始写入题库种子数据（从旧题库迁移 + 新增高质量题）...")
    asyncio.run(seed_question_bank())
    print("🎉 题库种子数据写入完成！")
