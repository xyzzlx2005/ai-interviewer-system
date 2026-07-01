"""职业测评题目数据

- 霍兰德职业兴趣测试：60题（6维度×10题），5级李克特量表
- MBTI 性格类型测试：93题，二选一迫选格式

题目数据用 Python 列表/字典存储，不需要数据库表。
"""

# ========== 霍兰德职业兴趣测试题目（60题）
# 维度：R(现实型) / I(研究型) / A(艺术型) / S(社会型) / E(企业型) / C(常规型)
# 每维度10题，5级李克特量表（非常不同意-非常同意）

HOLLAND_QUESTIONS = [
    # 现实型（R）- 10题
    {"id": 1, "dimension": "R", "text": "我喜欢动手操作机械设备或工具"},
    {"id": 2, "dimension": "R", "text": "我对修理电器或机械感兴趣"},
    {"id": 3, "dimension": "R", "text": "我喜欢户外活动和体力劳动"},
    {"id": 4, "dimension": "R", "text": "我擅长用手制作东西"},
    {"id": 5, "dimension": "R", "text": "我喜欢种植花草或养动物"},
    {"id": 6, "dimension": "R", "text": "我对建筑或工程类工作感兴趣"},
    {"id": 7, "dimension": "R", "text": "我喜欢驾驶车辆或操作大型机械"},
    {"id": 8, "dimension": "R", "text": "我擅长解决机械或设备的问题"},
    {"id": 9, "dimension": "R", "text": "我喜欢做实际的、看得见摸得着的工作"},
    {"id": 10, "dimension": "R", "text": "我对体育运动感兴趣"},

    # 研究型（I）- 10题
    {"id": 11, "dimension": "I", "text": "我喜欢科学研究和实验"},
    {"id": 12, "dimension": "I", "text": "我对数学或物理感兴趣"},
    {"id": 13, "dimension": "I", "text": "我喜欢分析和解决复杂问题"},
    {"id": 14, "dimension": "I", "text": "我喜欢阅读科学书籍或文章"},
    {"id": 15, "dimension": "I", "text": "我对探索未知事物充满好奇心"},
    {"id": 16, "dimension": "I", "text": "我喜欢独立思考和研究"},
    {"id": 17, "dimension": "I", "text": "我擅长逻辑推理和数据分析"},
    {"id": 18, "dimension": "I", "text": "我对新技术或新理论感兴趣"},
    {"id": 19, "dimension": "I", "text": "我喜欢做调查研究工作"},
    {"id": 20, "dimension": "I", "text": "我享受学习新知识的过程"},

    # 艺术型（A）- 10题
    {"id": 21, "dimension": "A", "text": "我喜欢绘画、雕塑或其他艺术创作"},
    {"id": 22, "dimension": "A", "text": "我对音乐、舞蹈或戏剧感兴趣"},
    {"id": 23, "dimension": "A", "text": "我喜欢写作或设计有创意的想法"},
    {"id": 24, "dimension": "A", "text": "我欣赏美的事物"},
    {"id": 25, "dimension": "A", "text": "我喜欢表达自己的想法和感受"},
    {"id": 26, "dimension": "A", "text": "我对设计或创意工作感兴趣"},
    {"id": 27, "dimension": "A", "text": "我喜欢尝试新鲜事物"},
    {"id": 28, "dimension": "A", "text": "我有丰富的想象力"},
    {"id": 29, "dimension": "A", "text": "我喜欢通过艺术形式表达自己"},
    {"id": 30, "dimension": "A", "text": "我对美学和艺术史感兴趣"},

    # 社会型（S）- 10题
    {"id": 31, "dimension": "S", "text": "我喜欢帮助别人解决问题"},
    {"id": 32, "dimension": "S", "text": "我对教育或培训工作感兴趣"},
    {"id": 33, "dimension": "S", "text": "我善于与人沟通交流"},
    {"id": 34, "dimension": "S", "text": "我喜欢参加社会公益活动"},
    {"id": 35, "dimension": "S", "text": "我关心他人的感受和需求"},
    {"id": 36, "dimension": "S", "text": "我对心理咨询或辅导工作感兴趣"},
    {"id": 37, "dimension": "S", "text": "我喜欢团队合作的工作环境"},
    {"id": 38, "dimension": "S", "text": "我擅长调解纠纷或协调关系"},
    {"id": 39, "dimension": "S", "text": "我喜欢分享知识或服务类工作"},
    {"id": 40, "dimension": "S", "text": "我对社会工作感兴趣"},

    # 企业型（E）- 10题
    {"id": 41, "dimension": "E", "text": "我喜欢领导团队完成目标"},
    {"id": 42, "dimension": "E", "text": "我对销售或市场营销感兴趣"},
    {"id": 43, "dimension": "E", "text": "我善于说服别人接受我的观点"},
    {"id": 44, "dimension": "E", "text": "我喜欢竞争和挑战"},
    {"id": 45, "dimension": "E", "text": "我对创业或经营管理感兴趣"},
    {"id": 46, "dimension": "E", "text": "我喜欢冒险和决策"},
    {"id": 47, "dimension": "E", "text": "我擅长组织和策划活动"},
    {"id": 48, "dimension": "E", "text": "我对政治或公共事务感兴趣"},
    {"id": 49, "dimension": "E", "text": "我喜欢追求权力和影响力"},
    {"id": 50, "dimension": "E", "text": "我对投资理财感兴趣"},

    # 常规型（C）- 10题
    {"id": 51, "dimension": "C", "text": "我喜欢按照规章制度办事"},
    {"id": 52, "dimension": "C", "text": "我对数据整理或归档工作感兴趣"},
    {"id": 53, "dimension": "C", "text": "我做事细心、有条理"},
    {"id": 54, "dimension": "C", "text": "我喜欢稳定和可预测的工作"},
    {"id": 55, "dimension": "C", "text": "我对财务或会计工作感兴趣"},
    {"id": 56, "dimension": "C", "text": "我喜欢计划和安排事情"},
    {"id": 57, "dimension": "C", "text": "我擅长处理数字和数据"},
    {"id": 58, "dimension": "C", "text": "我对行政或文秘工作感兴趣"},
    {"id": 59, "dimension": "C", "text": "我喜欢检查和核对信息"},
    {"id": 60, "dimension": "C", "text": "我对质量控制或质量管理感兴趣"},
]

# 霍兰德李克特量表选项
HOLLAND_OPTIONS = [
    "非常不同意",
    "不同意",
    "一般",
    "同意",
    "非常同意",
]

# ========== MBTI 性格类型测试题目（93题）
# 维度：EI(外向/内向) / SN(感觉/直觉) / TF(思考/情感) / JP(判断/知觉)
# 二选一迫选格式

MBTI_QUESTIONS = [
    # EI 维度 - 外向/内向（约23题）
    {"id": 1, "dimension": "EI", "a": "在聚会时，我通常主动与陌生人攀谈", "b": "在聚会时，我通常等别人来找我聊天"},
    {"id": 2, "dimension": "EI", "a": "我喜欢团队合作的工作方式", "b": "我喜欢独立完成工作"},
    {"id": 3, "dimension": "EI", "a": "社交活动让我感到精力充沛", "b": "独处让我感到精力充沛"},
    {"id": 4, "dimension": "EI", "a": "我倾向于先行动后思考", "b": "我倾向于先思考后行动"},
    {"id": 5, "dimension": "EI", "a": "我喜欢广交朋友", "b": "我只有几个知心朋友"},
    {"id": 6, "dimension": "EI", "a": "在人群中我感到自在", "b": "在人群中我感到紧张"},
    {"id": 7, "dimension": "EI", "a": "我喜欢表达自己的想法", "b": "我喜欢倾听别人说话"},
    {"id": 8, "dimension": "EI", "a": "我喜欢热闹的环境", "b": "我喜欢安静的环境"},
    {"id": 9, "dimension": "EI", "a": "我容易结识新朋友", "b": "我需要时间才能熟悉陌生人"},
    {"id": 10, "dimension": "EI", "a": "我喜欢参加各种活动", "b": "我喜欢在家看书或看电视"},
    {"id": 11, "dimension": "EI", "a": "我说话比较直接坦率", "b": "我说话比较委婉含蓄"},
    {"id": 12, "dimension": "EI", "a": "我喜欢被关注", "b": "我避免成为焦点"},
    {"id": 13, "dimension": "EI", "a": "我很快回复消息", "b": "我思考后才回复"},
    {"id": 14, "dimension": "EI", "a": "我喜欢户外", "b": "我深度交流"},
    {"id": 15, "dimension": "EI", "a": "我喜欢变化", "b": "我喜欢稳定"},
    {"id": 16, "dimension": "EI", "a": "我能同时做很多事", "b": "我一次专注做一件事"},
    {"id": 17, "dimension": "EI", "a": "我精力旺盛", "b": "我沉稳内敛"},
    {"id": 18, "dimension": "EI", "a": "我喜欢分享我的生活", "b": "我喜欢反思我的想法"},
    {"id": 19, "dimension": "EI", "a": "我主动打招呼", "b": "我等人打招呼"},
    {"id": 20, "dimension": "EI", "a": "我喜欢公开演讲", "b": "我喜欢私下交流"},
    {"id": 21, "dimension": "EI", "a": "我轻松地表达情绪", "b": "我掩饰自己消化情绪"},
    {"id": 22, "dimension": "EI", "a": "我喜欢聚会", "b": "我喜欢一对一的对话"},
    {"id": 23, "dimension": "EI", "a": "我快速", "b": "我深入"},

    # SN 维度 - 感觉/直觉（约23题）
    {"id": 24, "dimension": "SN", "a": "我更关注事实和细节", "b": "我更关注整体和可能性"},
    {"id": 25, "dimension": "SN", "a": "我依赖过去的经验", "b": "我依赖直觉和灵感"},
    {"id": 26, "dimension": "SN", "a": "我喜欢实际的东西", "b": "我喜欢理论和想象的东西"},
    {"id": 27, "dimension": "SN", "a": "我按步骤做事", "b": "我凭感觉做事"},
    {"id": 28, "dimension": "SN", "a": "我具体的描述", "b": "我比喻的描述"},
    {"id": 29, "dimension": "SN", "a": "我做过的事情", "b": "我想做的事情"},
    {"id": 30, "dimension": "SN", "a": "我现实", "b": "我未来"},
    {"id": 31, "dimension": "SN", "a": "我", "b": "我含义"},
    {"id": 32, "dimension": "SN", "a": "我传统的方法", "b": "我新颖的方法"},
    {"id": 33, "dimension": "SN", "a": "我具体的例子", "b": "我抽象的概念"},
    {"id": 34, "dimension": "SN", "a": "我现在", "b": "我将来"},
    {"id": 35, "dimension": "SN", "a": "我事物本来的样子", "b": "我事物可能的样子"},
    {"id": 36, "dimension": "SN", "a": "我用常规思维", "b": "我用发散思维"},
    {"id": 37, "dimension": "SN", "a": "我已知的", "b": "我未知的"},
    {"id": 38, "dimension": "SN", "a": "我数据和事实", "b": "我模式和规律"},
    {"id": 39, "dimension": "SN", "a": "我循序渐进", "b": "我跳跃式前进"},
    {"id": 40, "dimension": "SN", "a": "我表面的", "b": "我深层的"},
    {"id": 41, "dimension": "SN", "a": "我实际应用", "b": "我理论探讨"},
    {"id": 42, "dimension": "SN", "a": "我细节", "b": "我大局"},
    {"id": 43, "dimension": "SN", "a": "我真实的", "b": "我可能的"},
    {"id": 44, "dimension": "SN", "a": "我稳定", "b": "我变化"},
    {"id": 45, "dimension": "SN", "a": "我亲眼所见", "b": "我第六感"},
    {"id": 46, "dimension": "SN", "a": "我标准的答案", "b": "我多种的可能"},

    # TF 维度 - 思考/情感（约24题）
    {"id": 47, "dimension": "TF", "a": "我做决定时靠逻辑分析", "b": "我做决定时靠个人价值观"},
    {"id": 48, "dimension": "TF", "a": "我追求公平公正", "b": "我追求和谐融洽"},
    {"id": 49, "dimension": "TF", "a": "我善于发现问题", "b": "我善于欣赏别人"},
    {"id": 50, "dimension": "TF", "a": "我理性", "b": "我感性"},
    {"id": 51, "dimension": "TF", "a": "我批评", "b": "我鼓励"},
    {"id": 52, "dimension": "TF", "a": "我客观", "b": "我主观"},
    {"id": 53, "dimension": "TF", "a": "我原则", "b": "我情感"},
    {"id": 54, "dimension": "TF", "a": "我真相", "b": "我和睦"},
    {"id": 55, "dimension": "TF", "a": "我分析问题", "b": "我体谅他人感受"},
    {"id": 56, "dimension": "TF", "a": "我严格", "b": "我温柔"},
    {"id": 57, "dimension": "TF", "a": "我讲道理", "b": "我讲人情"},
    {"id": 58, "dimension": "TF", "a": "我效率", "b": "我感受"},
    {"id": 59, "dimension": "TF", "a": "我直接指出问题", "b": "我委婉表达意见"},
    {"id": 60, "dimension": "TF", "a": "我公正无私", "b": "我有同情心"},
    {"id": 61, "dimension": "TF", "a": "我逻辑推理", "b": "我价值判断"},
    {"id": 62, "dimension": "TF", "a": "我批判性思维", "b": "我接纳性思维"},
    {"id": 63, "dimension": "TF", "a": "我对错", "b": "我好恶"},
    {"id": 64, "dimension": "TF", "a": "我冷冰冰的", "b": "我温暖的"},
    {"id": 65, "dimension": "TF", "a": "我能力", "b": "我关系"},
    {"id": 66, "dimension": "TF", "a": "我挑战", "b": "我配合"},
    {"id": 67, "dimension": "TF", "a": "我就事论事", "b": "我考虑人情"},
    {"id": 68, "dimension": "TF", "a": "我严格要求", "b": "我善解人意"},
    {"id": 69, "dimension": "TF", "a": "我理智", "b": "我热情"},
    {"id": 70, "dimension": "TF", "a": "我解决问题", "b": "我理解他人"},

    # JP 维度 - 判断/知觉（约23题）
    {"id": 71, "dimension": "JP", "a": "我喜欢提前计划好", "b": "我喜欢随机应变"},
    {"id": 72, "dimension": "JP", "a": "我做事有条理", "b": "我灵活随性"},
    {"id": 73, "dimension": "JP", "a": "我喜欢有明确的规则", "b": "我喜欢自由发挥"},
    {"id": 74, "dimension": "JP", "a": "我准时", "b": "我拖延"},
    {"id": 75, "dimension": "JP", "a": "我决定", "b": "我选择"},
    {"id": 76, "dimension": "JP", "a": "我结构化", "b": "我开放性"},
    {"id": 77, "dimension": "JP", "a": "我按部就班", "b": "我灵活调整"},
    {"id": 78, "dimension": "JP", "a": "我清单", "b": "我随意"},
    {"id": 79, "dimension": "JP", "a": "我稳定", "b": "我新鲜"},
    {"id": 80, "dimension": "JP", "a": "我完成", "b": "我开始"},
    {"id": 81, "dimension": "JP", "a": "我秩序", "b": "我混乱"},
    {"id": 82, "dimension": "JP", "a": "我安排好的", "b": "我突发的"},
    {"id": 83, "dimension": "JP", "a": "我结果", "b": "我过程"},
    {"id": 84, "dimension": "JP", "a": "我确定性", "b": "我可能性"},
    {"id": 85, "dimension": "JP", "a": "我规划未来", "b": "我享受当下"},
    {"id": 86, "dimension": "JP", "a": "我组织有序", "b": "我自由自在"},
    {"id": 87, "dimension": "JP", "a": "我截止日期", "b": "我最后时刻"},
    {"id": 88, "dimension": "JP", "a": "我常规", "b": "我变化"},
    {"id": 89, "dimension": "JP", "a": "我可预测", "b": "我不可预测"},
    {"id": 90, "dimension": "JP", "a": "我提前完成", "b": "我赶工完成"},
    {"id": 91, "dimension": "JP", "a": "我系统性", "b": "我随性"},
    {"id": 92, "dimension": "JP", "a": "我已知", "b": "我未知"},
    {"id": 93, "dimension": "JP", "a": "我结论性", "b": "我开放性"},
]


# ========== 获取题目函数 ==========

def get_holland_questions() -> list[dict]:
    """获取霍兰德职业兴趣测试题目列表"""
    return [
        {
            "question_id": q["id"],
            "question_text": q["text"],
            "question_type": "likert",
            "options": HOLLAND_OPTIONS,
            "dimension": q["dimension"],
        }
        for q in HOLLAND_QUESTIONS
    ]


def get_mbti_questions() -> list[dict]:
    """获取 MBTI 性格类型测试题目列表"""
    return [
        {
            "question_id": q["id"],
            "question_text": f"A. {q['a']}  B. {q['b']}",
            "question_type": "forced_choice",
            "options": [q["a"], q["b"]],
            "dimension": q["dimension"],
        }
        for q in MBTI_QUESTIONS
    ]


def get_questions(assessment_type: str) -> list[dict]:
    """根据测评类型获取题目列表"""
    if assessment_type == "holland":
        return get_holland_questions()
    elif assessment_type == "mbti":
        return get_mbti_questions()
    else:
        return []
