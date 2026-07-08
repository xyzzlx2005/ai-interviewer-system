"""面试技巧库种子数据导入脚本（简化版）

使用方式：
    cd apps/api
    python -m scripts.seed_articles
"""

import asyncio
import sys
from datetime import datetime, timezone
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent.parent))

from sqlalchemy import delete, text

from app.core.database import async_session
from app.core.logging import logger, setup_logger
from app.models.article import Article, ArticleCategory, ArticleTag, ArticleTagRelation

setup_logger()


async def main():
    logger.info("开始导入面试技巧库种子数据...")

    async with async_session() as db:
        await db.execute(delete(ArticleTagRelation))
        await db.execute(delete(Article))
        await db.execute(delete(ArticleCategory))
        await db.execute(delete(ArticleTag))
        await db.commit()

        now = datetime.now(timezone.utc)

        # ===== 1. 创建一级分类 =====
        cat_data = [
            ("面试礼仪", "etiquette", 1, "🎩", 1),
            ("自我介绍", "self-intro", 1, "🎤", 2),
            ("常见问题", "common-questions", 1, "❓", 3),
            ("技术面试", "tech-interview", 1, "💻", 4),
            ("薪资谈判", "salary-negotiation", 1, "💰", 5),
        ]
        top_cats = {}
        for name, slug, level, icon, sort in cat_data:
            c = ArticleCategory(
                name=name, slug=slug, level=level, icon=icon,
                sort_order=sort, is_active=True, article_count=0,
                description=name,
            )
            db.add(c)
            await db.flush()
            top_cats[slug] = c.id

        # ===== 2. 创建二级分类 =====
        sub_cat_data = [
            ("形象准备", "appearance", 2, 1, "👔", top_cats["etiquette"]),
            ("行为举止", "behavior", 2, 2, "🤝", top_cats["etiquette"]),
            ("框架模板", "framework", 2, 1, "📐", top_cats["self-intro"]),
            ("不同时长", "duration", 2, 2, "⏱️", top_cats["self-intro"]),
            ("自我介绍类", "intro-type", 2, 1, "💬", top_cats["common-questions"]),
            ("职业规划类", "career-type", 2, 2, "📈", top_cats["common-questions"]),
            ("离职原因类", "leaving-type", 2, 3, "🚪", top_cats["common-questions"]),
            ("算法题", "algorithm", 2, 1, "🧮", top_cats["tech-interview"]),
            ("系统设计", "system-design", 2, 2, "🏗️", top_cats["tech-interview"]),
            ("谈薪策略", "negotiation-strategy", 2, 1, "🎯", top_cats["salary-negotiation"]),
            ("避坑指南", "pitfalls", 2, 2, "⚠️", top_cats["salary-negotiation"]),
        ]
        sub_cats = {}
        for name, slug, level, sort, icon, parent_id in sub_cat_data:
            c = ArticleCategory(
                name=name, slug=slug, level=level, icon=icon,
                sort_order=sort, is_active=True, article_count=0,
                description=name, parent_id=parent_id,
            )
            db.add(c)
            await db.flush()
            sub_cats[slug] = c.id

        # ===== 3. 创建标签 =====
        tag_data = [
            ("STAR法则", "star", "blue"),
            ("自我介绍", "self-intro", "purple"),
            ("简历优化", "resume", "green"),
            ("压力面试", "stress", "red"),
            ("行为面试", "behavioral", "orange"),
            ("技术面", "tech", "cyan"),
            ("HR面", "hr", "pink"),
            ("群面", "group", "violet"),
            ("薪资谈判", "salary", "emerald"),
            ("面试礼仪", "etiquette", "indigo"),
            ("应届生", "fresh-grad", "sky"),
            ("社招", "experienced", "amber"),
            ("转行", "career-change", "rose"),
            ("职业规划", "career-plan", "teal"),
            ("算法", "algorithm", "fuchsia"),
            ("系统设计", "system-design", "lime"),
            ("情商", "eq", "yellow"),
            ("表达技巧", "communication", "blue"),
            ("面试心态", "mindset", "purple"),
            ("谈薪技巧", "negotiation", "green"),
        ]
        tag_ids = {}
        for name, slug, color in tag_data:
            t = ArticleTag(name=name, slug=slug, color=color, use_count=0)
            db.add(t)
            await db.flush()
            tag_ids[slug] = t.id

        await db.commit()

        # ===== 4. 创建文章 =====
        articles_data = [
            {
                "title": "面试自我介绍的3个黄金法则，让面试官一眼记住你",
                "slug": "self-intro-golden-rules",
                "summary": "好的自我介绍是面试成功的一半。本文教你用STAR法则、数字量化、故事化表达三大黄金法则，打造令人印象深刻的自我介绍。",
                "category_id": sub_cats["framework"],
                "tags": ["self-intro", "star", "communication", "fresh-grad"],
                "featured": True,
                "read_time": 10,
                "content": "# 面试自我介绍的3个黄金法则\n\n自我介绍是面试的\"第一印象\"，好的自我介绍能让面试官在短时间内记住你的核心优势。\n\n## 法则一：STAR法则结构化表达\n\nSituation（情境）→ Task（任务）→ Action（行动）→ Result（结果）\n\n- **情境**：简要描述背景\n- **任务**：你承担的角色和目标\n- **行动**：你具体做了什么\n- **结果**：取得了什么成果（尽量量化）\n\n## 法则二：数字量化成果\n\n用具体数字支撑你的成就，让表述更有说服力：\n\n- ❌ 错误：\"我负责了一个重要项目\"\n- ✅ 正确：\"我主导了用户增长项目，3个月内DAU提升40%\"\n\n## 法则三：故事化表达\n\n人们更容易记住故事而不是罗列事实：\n\n- 用一个小故事引出你的核心能力\n- 故事要有冲突、有转折、有成长\n- 控制在3分钟以内\n\n## 避坑提醒\n\n1. 不要背诵简历（简历上有的不用重复）\n2. 不要跑题（围绕岗位需求展开）\n3. 不要太长（控制在2-3分钟）\n4. 不要太谦虚（适度展示优势）",
            },
            {
                "title": "如何回答\"你的优缺点是什么\"——满分模板来了",
                "slug": "strengths-weaknesses-answer",
                "summary": "这是面试中最常见的问题之一，但很多人都答不好。本文提供优缺点的经典回答框架和真实案例，帮你避坑拿高分。",
                "category_id": sub_cats["intro-type"],
                "tags": ["behavioral", "hr", "eq", "communication"],
                "featured": True,
                "read_time": 7,
                "content": "# 如何回答\"你的优缺点是什么\"\n\n这道题看似简单，实则考察你的自我认知能力和情商。\n\n## 优点怎么答\n\n**公式：优点 + 具体事例 + 对工作的价值**\n\n✅ 好的回答：\n\"我学习能力比较强。在上一份工作中，公司引入了新的技术栈，我用了两周时间系统学习，成为团队里第一个用新技术完成项目的人，还整理了内部培训文档帮团队快速上手。\"\n\n## 缺点怎么答\n\n**避坑三不要**：\n1. 不要说\"我没有缺点\"（没人信）\n2. 不要说致命缺点（如\"我经常拖延\"）\n3. 不要把优点包装成缺点（如\"我太追求完美\"——太假了）\n\n**安全回答公式：正在改进的小缺点 + 改进措施**\n\n✅ 好的回答：\n\"我之前做事情容易陷入细节，导致整体进度受影响。后来我学会了用四象限法区分优先级，先完成重要的事情，再优化细节，现在已经改善很多了。\"\n\n## 常见误区\n\n- 优点说太多（说2-3个最相关的就行）\n- 缺点太\"真实\"（别说影响岗位胜任的缺点）\n- 没有具体例子（空口说白话没人信）",
            },
            {
                "title": "薪资谈判全攻略：如何优雅地拿到满意的offer",
                "slug": "salary-negotiation-guide",
                "summary": "谈薪是面试中最关键的环节之一。本文从谈薪时机、期望薪资报价、谈判策略到避坑指南，全方位教你拿到满意薪资。",
                "category_id": sub_cats["negotiation-strategy"],
                "tags": ["salary", "negotiation", "career-plan", "experienced"],
                "featured": True,
                "read_time": 12,
                "content": "# 薪资谈判全攻略\n\n谈薪是技术活，谈得好薪资涨20%不是梦。\n\n## 谈薪时机\n\n**不要主动先开口**，等HR问你期望薪资时再谈。如果面试早期被问，可以用区间+灵活来回应。\n\n## 报价策略\n\n### 1. 提前调研市场行情\n- 脉脉、BOSS直聘看同岗位薪资范围\n- 问同行朋友了解行情\n- 考虑城市、公司规模、行业差异\n\n### 2. 设定你的薪资区间\n- 底线：低于这个数就不去\n- 期望：你觉得合理且满意的薪资\n- 惊喜：能拿到就非常开心的薪资\n\n### 3. 报价技巧\n- 报区间，不报具体数\n- 区间下限比你的底线高10-15%\n- 用\"根据我的了解...\"开场\n\n## HR压价怎么应对\n\n1. **\"我们预算只有这么多\"**：问清楚薪资结构，有没有其他补贴、年终奖、调薪机制\n2. **\"你之前工资只有这么多\"**：强调能力提升、岗位差异、市场行情\n3. **\"你是转行/应届生\"**：强调学习能力、项目经验、适配性\n\n## 最终决策\n\n不要只看月薪，综合考虑：\n- 年终奖（几个月）\n- 公积金基数和比例\n- 调薪频率和幅度\n- 加班情况（时薪更重要）\n- 成长空间（隐性收益）",
            },
            {
                "title": "算法面试解题思路：从无从下手到AC的通用方法",
                "slug": "algorithm-interview-method",
                "summary": "算法面试总卡壳？本文总结了8种常用算法思想的识别特征和解题模板，帮你快速找到解题方向。",
                "category_id": sub_cats["algorithm"],
                "tags": ["algorithm", "tech", "fresh-grad"],
                "featured": True,
                "read_time": 15,
                "content": "# 算法面试解题思路\n\n算法面试不只是刷题，更重要的是掌握解题方法论。\n\n## 解题五步法\n\n### 1. 理解题意 + 确认边界\n- 输入输出是什么？\n- 数据规模多大？\n- 有没有特殊情况？（空、负数、重复等）\n\n### 2. 先想暴力解法\n- 不要上来就想最优解\n- 暴力解法能帮你理清思路\n- 说出暴力解法的时间复杂度\n\n### 3. 找优化方向\n- 有没有重复计算？→ DP / 记忆化\n- 有没有序关系？→ 排序 / 双指针\n- 有没有查找需求？→ 哈希表 / 二分\n- 有没有最优化？→ 贪心 / DP\n\n### 4. 写代码\n- 边写边解释思路\n- 注意边界条件\n- 变量名清晰\n\n### 5. 测试 + 复杂度分析\n- 用几个测试用例走一遍\n- 说明时间、空间复杂度\n\n## 8大算法思想识别\n\n| 思想 | 识别特征 | 典型题目 |\n|------|---------|---------|\n| 双指针 | 有序数组、子串/子数组 | 两数之和、滑动窗口 |\n| 二分查找 | 有序、搜索、O(logn) | 二分查找、搜索旋转数组 |\n| 动态规划 | 最优子结构、重叠子问题 | 爬楼梯、背包问题 |\n| 贪心 | 每步选最优、整体最优 | 跳跃游戏、区间调度 |\n| DFS/BFS | 树/图、遍历、最短路径 | 层序遍历、岛屿数量 |\n| 哈希表 | 查找、去重、计数 | 两数之和、LRU缓存 |\n| 排序 | 有序性、比较 | 合并区间、topK |\n| 递归/回溯 | 组合、排列、子集 | 全排列、组合总和 |",
            },
            {
                "title": "男士面试着装指南：穿出专业感的5个要点",
                "slug": "men-interview-attire",
                "summary": "面试第一印象7秒决定，着装占了一半。本文从西装选择、衬衫搭配、鞋袜细节等5个方面，教你穿出专业感。",
                "category_id": sub_cats["appearance"],
                "tags": ["etiquette", "fresh-grad", "experienced"],
                "read_time": 6,
                "content": "# 男士面试着装指南\n\n## 基础搭配公式\n\n**正装：深色西装 + 白色/浅蓝色衬衫 + 素色领带 + 黑色皮鞋**\n\n### 西装选择\n- 颜色：藏青 > 深灰 > 黑色\n- 款式：单排两粒扣（最稳妥）\n- 合身是关键：肩线对齐肩峰，袖长露出衬衫1-2cm\n\n### 衬衫搭配\n- 首选：白色（最安全）\n- 其次：浅蓝色（更亲和）\n- 避免：条纹太粗、颜色太亮\n\n### 领带选择\n- 颜色：和西装同色系稍浅\n- 花纹：细小点状或暗纹\n- 长度：尖端正对皮带扣\n\n### 鞋袜细节\n- 皮鞋：黑色系带款，擦亮\n- 袜子：深色（和皮鞋同色），长筒（避免露腿毛）\n\n### 加分细节\n- 皮带和皮鞋同色\n- 剪指甲、修发型\n- 戴一块简洁的手表\n- 少戴饰品（最多婚戒+手表）",
            },
            {
                "title": "5年职业规划怎么答？3个层次让面试官眼前一亮",
                "slug": "5-year-career-plan",
                "summary": "\"你未来5年的职业规划是什么\"——这道题考察的不是预言能力，而是你的目标感和成长思维。本文提供回答框架和案例。",
                "category_id": sub_cats["career-type"],
                "tags": ["career-plan", "hr", "behavioral"],
                "read_time": 8,
                "content": "# 5年职业规划怎么答\n\n## 面试官想考察什么\n\n1. **目标感**：你是不是一个有规划的人\n2. **稳定性**：你会不会干几个月就走\n3. **成长匹配度**：你的规划和公司发展是否一致\n\n## 三层回答结构\n\n### 第一层：短期（1年）——融入+胜任\n\"第一年我希望能快速熟悉公司业务和团队流程，把岗位工作做扎实，成为一个靠谱的执行者。\"\n\n### 第二层：中期（2-3年）——深耕+独当一面\n\"2-3年内，我希望在这个领域深耕，能够独立负责一块业务，带小项目，成为团队的骨干力量。\"\n\n### 第三层：长期（5年）——广度/深度发展\n\"5年的话，我希望能够在【专业方向/管理方向】上有更深的积累，能够承担更重要的职责，和公司一起成长。\"\n\n## 避坑提醒\n\n❌ 不要这样答：\n- \"我还没想好\"（显得没有目标）\n- \"5年内做到你的位置\"（太有攻击性）\n- \"我想创业\"（谁敢培养未来的竞争对手？）\n\n✅ 要这样答：\n- 体现你稳定性\n- 展现上进心\n- 和岗位/公司发展结合起来",
            },
            {
                "title": "离职原因怎么说？3种正面表达框架",
                "slug": "why-leaving-answer",
                "summary": "离职原因是面试必考题，答不好容易踩雷。本文教你3种安全正面的表达框架，既真实又不踩坑。",
                "category_id": sub_cats["leaving-type"],
                "tags": ["experienced", "hr", "eq", "communication"],
                "read_time": 7,
                "content": "# 离职原因怎么说\n\n## 核心原则\n\n**真实但不全说，负面情绪不要带**\n\n## 3种安全回答框架\n\n### 框架一：追求更好的发展\n\"在上一家公司我学到了很多，但我希望能在【某个方向】有更深的发展，你们公司在这方面做得很好，所以我想过来试试。\"\n\n✅ 优点：正面、上进、和岗位结合\n\n### 框架二：职业方向调整\n\"之前的工作偏【A方向】，但我更想往【B方向】发展，正好你们这个岗位就是做B方向的，我觉得很匹配。\"\n\n✅ 优点：逻辑通顺、解释了转行/换方向的原因\n\n### 框架三：客观原因\n\"之前公司因为【业务调整/搬迁/组织结构变化】，我的发展空间受限了，希望找一个更稳定的平台继续成长。\"\n\n✅ 优点：不是自己的问题、容易理解\n\n## 绝对不能说的离职原因\n\n❌ 骂前公司/前老板（面试官会想：你以后会不会也这么说我们）\n❌ 抱怨加班多（哪个公司不加班？）\n❌ 说薪资太低（显得你只看钱）\n❌ 说人际关系复杂（是不是你自己的问题？）\n❌ 说干得不爽（太情绪化）",
            },
            {
                "title": "系统设计面试框架：从需求到架构的完整思路",
                "slug": "system-design-framework",
                "summary": "系统设计面试无从下手？本文提供\"需求澄清→高层设计→深入设计→瓶颈分析\"四步框架，助你从容应对。",
                "category_id": sub_cats["system-design"],
                "tags": ["system-design", "tech", "experienced"],
                "read_time": 14,
                "content": "# 系统设计面试框架\n\n## 四步解题法\n\n### 第一步：需求澄清（3-5分钟）\n\n**功能需求**：\n- 核心功能是什么？（如短链接服务：生成短链、跳转、统计）\n- 用户量？DAU？QPS？\n- 数据规模？存储量？\n\n**非功能需求**：\n- 延迟要求？（P99 < 100ms？）\n- 可用性要求？（99.9%？）\n- 一致性要求？（强一致/最终一致？）\n\n### 第二步：高层设计（10分钟）\n\n- 画系统架构图\n- 核心组件：前端、后端服务、数据库、缓存、消息队列\n- 数据流向：请求怎么流转\n- API设计：核心接口定义\n\n### 第三步：深入设计（15分钟）\n\n选1-2个点深入：\n- **数据库设计**：表结构、索引、分库分表\n- **缓存策略**：缓存什么、缓存穿透/击穿/雪崩怎么处理\n- **负载均衡**：怎么扩缩容\n- **消息队列**：异步解耦场景\n\n### 第四步：瓶颈分析（5分钟）\n\n- 单点故障怎么解决？\n- 性能瓶颈在哪里？\n- 怎么水平扩展？\n- 监控和告警怎么做？\n\n## 常见系统设计类型\n\n- 短链接服务\n- 设计Twitter/微博\n- 设计聊天系统\n- 设计支付系统\n- 设计排行榜\n- 设计搜索引擎",
            },
            {
                "title": "面试后感谢信怎么写？模板+时机全攻略",
                "slug": "interview-thank-you-note",
                "summary": "面试后发感谢信能加分吗？什么时候发？写什么内容？本文一一解答，并提供中英文模板。",
                "category_id": sub_cats["behavior"],
                "tags": ["etiquette", "communication", "experienced"],
                "read_time": 5,
                "content": "# 面试后感谢信指南\n\n## 要不要发？\n\n**建议发**，尤其是你很想去的公司：\n- 加深面试官对你的印象\n- 展现你的诚意和职业素养\n- 补救面试中没答好的问题\n\n## 什么时候发？\n\n✅ 最佳时间：**面试当天晚上或第二天上午**\n\n- 太早：显得太急\n- 太晚：面试官可能已经忘了你\n\n## 写什么内容？\n\n### 必备要素\n1. **感谢**：谢谢面试官的时间\n2. **重申兴趣**：表达你对这个岗位的热情\n3. **补充信息**（可选）：面试中没答好的问题补充\n4. **再次感谢**：期待回复\n\n### 不要写什么\n- 不要太长（200-300字足够）\n- 不要催结果\n- 不要有错别字\n- 不要群发（每封都要个性化）\n\n## 模板示例\n\n**标题**：感谢面试 - 【你的名字】- 【岗位名称】\n\n正文：\n> 张经理您好，\n> \n> 非常感谢您今天下午抽出时间和我交流XX岗位的事情。\n> \n> 通过今天的沟通，我对这个岗位和团队有了更深的了解，也更加感兴趣了。特别是你们在做的XX项目，和我之前的经历很匹配，我觉得我能很快上手。\n> \n> 另外，关于XX问题，面试后我又想了一下，觉得还有一个角度可以补充：【补充内容】。\n> \n> 期待您的回复，谢谢！\n> \n> 此致\n> 【你的名字】\n> 【电话】\n> 【日期】",
            },
            {
                "title": "压力面试应对技巧：保持冷静的5个方法",
                "slug": "stress-interview-tips",
                "summary": "压力面试故意制造紧张氛围，考察你的抗压能力。本文教你识别压力面试类型和5个应对方法。",
                "category_id": sub_cats["intro-type"],
                "tags": ["stress", "eq", "tech"],
                "read_time": 7,
                "content": "# 压力面试应对技巧\n\n## 什么是压力面试？\n\n面试官故意制造紧张氛围，看你在压力下的反应。常见形式：\n- 连续追问，步步紧逼\n- 故意质疑你的能力\n- 长时间沉默\n- 抛出很刁钻的问题\n\n## 识别信号\n\n- 面试官表情严肃，不怎么笑\n- 问题一个接一个，不给思考时间\n- 质疑你的回答：\"就这？\"\"你确定吗？\"\n- 说一些打击你的话：\"你经验不够\"\n\n## 5个应对方法\n\n### 1. 保持冷静，放慢语速\n\n压力下容易越说越快，反而更乱。\n- 深呼吸\n- 放慢语速\n- 想清楚再说\n\n### 2. 不要被情绪带走\n\n面试官的质疑是**针对问题的，不是针对你个人的**。\n- 不要反驳、不要辩解\n- 客观分析问题\n- 承认不足，给出解决方案\n\n### 3. 用数据和事实说话\n\n用具体案例和数据支撑你的观点，比空口争辩有力得多。\n\n### 4. 主动确认问题\n\n如果问题很模糊或很刁钻，可以先确认：\n\"您的意思是【复述问题】，对吗？\"\n- 争取思考时间\n- 确保理解正确\n- 显得你很严谨\n\n### 5. 把压力转化为动力\n\n换个角度想：\n- 他们对你感兴趣才会压力面试你\n- 这是展示你抗压能力的好机会\n- 越是压力面，越说明岗位重要\n\n## 一句话心法\n\n**他狂任他狂，清风拂山岗；他横任他横，明月照大江。**",
            },
        ]

        use_count = {}
        for idx, ad in enumerate(articles_data):
            tag_slugs = ad.pop("tags")
            a = Article(
                title=ad["title"],
                slug=ad["slug"],
                summary=ad["summary"],
                content_md=ad["content"],
                category_id=ad["category_id"],
                is_featured=ad.get("featured", False),
                read_time_minutes=ad.get("read_time", 8),
                status="published",
                published_at=now,
                view_count=100 + idx * 50,
                like_count=10 + idx * 5,
            )
            db.add(a)
            await db.flush()

            for slug in tag_slugs:
                if slug in tag_ids:
                    rel = ArticleTagRelation(article_id=a.id, tag_id=tag_ids[slug])
                    db.add(rel)
                    use_count[slug] = use_count.get(slug, 0) + 1

        await db.flush()

        # 更新标签 use_count
        for slug, count in use_count.items():
            await db.execute(
                text(f"UPDATE article_tags SET use_count = {count} WHERE id = {tag_ids[slug]}")
            )

        # 更新分类 article_count
        cat_article_count = {}
        for ad in articles_data:
            cat_id = ad["category_id"]
            cat_article_count[cat_id] = cat_article_count.get(cat_id, 0) + 1

        for cat_id, count in cat_article_count.items():
            await db.execute(
                text(f"UPDATE article_categories SET article_count = {count} WHERE id = {cat_id}")
            )

        await db.commit()

        logger.info(f"导入完成：{len(top_cats)}个一级分类, {len(sub_cats)}个二级分类, {len(tag_ids)}个标签, {len(articles_data)}篇文章")


if __name__ == "__main__":
    asyncio.run(main())
