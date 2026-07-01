"""职业测评报告模板数据

用于 AI 服务不可用时的降级策略：
- 霍兰德：常见类型组合的标准描述
- MBTI：16种类型的标准描述
"""

# ========== 霍兰德职业兴趣类型描述 ==========

_HOLLAND_DIMENSION_DESC = {
    "R": {
        "name": "现实型",
        "desc": "喜欢动手操作、使用工具和机械，偏好户外活动和体力劳动，务实注重实际成果。",
        "careers": "工程师、技术员、机械师、建筑工人、运动员、农林牧渔从业者",
    },
    "I": {
        "name": "研究型",
        "desc": "喜欢科学研究、实验和分析，善于思考和解决复杂问题，追求知识和真理。",
        "careers": "科学家、研究员、工程师、医生、教师、数据分析、程序员",
    },
    "A": {
        "name": "艺术型",
        "desc": "富有创造力和想象力，喜欢艺术创作和自我表达，追求美感和独特性。",
        "careers": "艺术家、设计师、作家、音乐家、演员、导演、编辑",
    },
    "S": {
        "name": "社会型",
        "desc": "乐于助人、善于与人沟通，关心他人福祉，喜欢教育、培训和服务类工作。",
        "careers": "教师、咨询师、社会工作者、护士、人力资源、培训师",
    },
    "E": {
        "name": "企业型",
        "desc": "具有领导才能和说服力，喜欢竞争和挑战，追求权力地位和商业成功。",
        "careers": "企业家、管理者、销售、市场营销、律师、政治家、投资顾问",
    },
    "C": {
        "name": "常规型",
        "desc": "做事有条理、细心负责，喜欢按规章制度办事，擅长数据处理和行政管理。",
        "careers": "会计、审计、行政、秘书、银行柜员、质量控制、档案管理",
    },
}


def get_holland_report(type_code: str, scores: dict) -> str:
    """生成霍兰德职业兴趣测评报告（降级版）

    Args:
        type_code: 3字母类型代码（如 RIA）
        scores: 6维度得分字典

    Returns:
        报告内容文本
    """
    dims = list(type_code)
    primary = dims[0] if len(dims) > 0 else "R"
    secondary = dims[1] if len(dims) > 1 else "I"
    tertiary = dims[2] if len(dims) > 2 else "A"

    primary_info = _HOLLAND_DIMENSION_DESC.get(primary, _HOLLAND_DIMENSION_DESC["R"])
    secondary_info = _HOLLAND_DIMENSION_DESC.get(secondary, _HOLLAND_DIMENSION_DESC["I"])
    tertiary_info = _HOLLAND_DIMENSION_DESC.get(tertiary, _HOLLAND_DIMENSION_DESC["A"])

    report = f"""## 霍兰德职业兴趣测评结果

### 你的职业兴趣类型：{type_code}

**{primary_info['name']}（{primary}）** - 主导型
{primary_info['desc']}

**{secondary_info['name']}（{secondary}）** - 辅助型
{secondary_info['desc']}

**{tertiary_info['name']}（{tertiary}）** - 补充型
{tertiary_info['desc']}

### 各维度得分

| 维度 | 得分 | 等级 |
|------|------|------|
| 现实型（R） | {scores.get('realistic', 0)} | {_get_score_level(scores.get('realistic', 0))} |
| 研究型（I） | {scores.get('investigative', 0)} | {_get_score_level(scores.get('investigative', 0))} |
| 艺术型（A） | {scores.get('artistic', 0)} | {_get_score_level(scores.get('artistic', 0))} |
| 社会型（S） | {scores.get('social', 0)} | {_get_score_level(scores.get('social', 0))} |
| 企业型（E） | {scores.get('enterprising', 0)} | {_get_score_level(scores.get('enterprising', 0))} |
| 常规型（C） | {scores.get('conventional', 0)} | {_get_score_level(scores.get('conventional', 0))} |

### 推荐职业方向

**{primary_info['name']} + {secondary_info['name']}** 组合推荐：
- {primary_info['careers']}
- {secondary_info['careers']}

### 发展建议

1. 充分发挥{primary_info['name']}的核心优势，在相关领域深耕发展
2. 培养{secondary_info['name']}的能力特质，作为职业发展的辅助支撑
3. 注意补充{tertiary_info['name']}的相关技能，提升综合素质
4. 建议在选择职业时，优先考虑与{primary_info['name']}和{secondary_info['name']}匹配度高的工作环境
"""

    return report


def _get_score_level(score: int) -> str:
    """根据得分返回等级描述"""
    if score >= 40:
        return "高"
    elif score >= 30:
        return "中等偏高"
    elif score >= 20:
        return "中等"
    else:
        return "较低"


# ========== MBTI 16种性格类型描述 ==========

_MBTI_TYPE_DESC = {
    "INTJ": {
        "name": "建筑师",
        "desc": "富有想象力和战略性思维的思想家，一切皆在计划之中。独立、自信、有远见，擅长长期规划和复杂系统分析。",
        "strengths": "战略思维、独立自主、意志坚定、高标准、知识渊博",
        "weaknesses": "过于分析、傲慢、对情感不敏感、完美主义、不善于表达",
        "careers": "科学家、工程师、战略顾问、架构师、投资分析师、企业家",
    },
    "INTP": {
        "name": "逻辑学家",
        "desc": "具有创造力的发明家，对知识有着止不住的渴望。善于理论思考和逻辑分析，追求真理和理解。",
        "strengths": "分析能力强、原创思维、开放包容、客观公正、诚实直接",
        "weaknesses": "与人疏远、不善表达、过于理论化、情绪化、缺乏执行力",
        "careers": "程序员、科学家、研究员、数学家、哲学家、系统分析师",
    },
    "ENTJ": {
        "name": "指挥官",
        "desc": "大胆、富有想象力且意志强大的领导者，总能找到或创造解决方法。果断、自信、有组织能力。",
        "strengths": "高效、精力充沛、自信、意志坚定、战略思维",
        "weaknesses": "固执、不耐烦、傲慢、冷酷、不容异议",
        "careers": "企业家、高管、律师、管理咨询、投资银行家、政治家",
    },
    "ENTP": {
        "name": "辩论家",
        "desc": "聪明好奇的思想者，不会放弃任何智力上的挑战。思维敏捷、善于辩论、富有创新精神。",
        "strengths": "知识渊博、快速思维、原创性强、魅力自信、精力充沛",
        "weaknesses": "好争论、不敏感、不耐烦、难以集中、不擅长实践",
        "careers": "企业家、律师、顾问、产品经理、发明家、市场营销",
    },
    "INFJ": {
        "name": "提倡者",
        "desc": "安静而神秘，同时鼓舞人心且不知疲倦的理想主义者。富有洞察力、有同理心、追求意义。",
        "strengths": "富有洞察力、激励他人、有决心、有原则、利他主义",
        "weaknesses": "敏感、完美主义、容易倦怠、回避冲突、过于理想化",
        "careers": "心理咨询师、作家、教师、社会工作者、人力资源、非营利组织",
    },
    "INFP": {
        "name": "调停者",
        "desc": "诗意、善良的利他主义者，总是热切地为正义事业提供帮助。富有同情心、有创造力、追求和谐。",
        "strengths": "理想主义、寻求和谐、开放灵活、有创造力、热情专注",
        "weaknesses": "过于理想化、过于利他、不切实际、情绪化、难以集中",
        "careers": "作家、艺术家、心理咨询师、社会工作者、教师、编辑",
    },
    "ENFJ": {
        "name": "主人公",
        "desc": "富有魅力且鼓舞人心的领导者，有使听众着迷的能力。热情、有同理心、善于激励他人。",
        "strengths": "容忍、可靠、有魅力、利他无私、天生领袖",
        "weaknesses": "理想化、太无私、过于敏感、优柔寡断、自责",
        "careers": "教师、人力资源、培训师、销售经理、政治家、非营利组织领导",
    },
    "ENFP": {
        "name": "竞选者",
        "desc": "热情、有创造力、社交自由的人，总能找到微笑的理由。充满活力、富有想象力、善于与人连接。",
        "strengths": "好奇、热情、善于交际、精力充沛、乐观向上",
        "weaknesses": "缺乏专注力、过于理想化、难以集中、容易紧张、不够实际",
        "careers": "记者、演员、市场营销、公关、创业、咨询顾问",
    },
    "ISTJ": {
        "name": "物流师",
        "desc": "实际且注重事实的个人，可靠性不容怀疑。负责、有条理、注重细节、遵守规则。",
        "strengths": "诚实正直、意志坚定、责任心强、冷静理性、实用主义",
        "weaknesses": "固执、缺乏灵活性、不敏感、过于理性、不擅表达",
        "careers": "会计、审计、行政管理、项目经理、质量控制、军官",
    },
    "ISFJ": {
        "name": "守卫者",
        "desc": "非常专注且温暖的守护者，时刻准备着保护爱着的人们。忠诚、有责任心、关心他人。",
        "strengths": "支持他人、可靠耐心、有想象力、观察力强、热情友好",
        "weaknesses": "过于谦逊、过于利他、压抑情感、过于害羞、过于保守",
        "careers": "护士、教师、行政助理、社会工作者、图书管理员、客服",
    },
    "ESTJ": {
        "name": "总经理",
        "desc": "出色的管理者，在管理事情或人的方面无与伦比。务实、有条理、善于组织、注重效率。",
        "strengths": "专注、意志坚定、直接诚实、忠诚耐心、出色组织",
        "weaknesses": "固执不灵活、不敏感、过于注重社会地位、难以放松、难以表达",
        "careers": "管理者、军官、法官、财务经理、项目经理、行政领导",
    },
    "ESFJ": {
        "name": "执政官",
        "desc": "极有同情心、爱社交、受欢迎的人，总是热心帮助他人。善于社交、有责任心、注重和谐。",
        "strengths": "忠诚、敏感、温暖热情、善于连接、实用主义",
        "weaknesses": "担心社会地位、不灵活、易受影响、过于无私、过于认真",
        "careers": "护士、教师、销售、人力资源、活动策划、社区工作者",
    },
    "ISTP": {
        "name": "鉴赏家",
        "desc": "大胆而实际的实验家，擅长使用各种工具。动手能力强、冷静、喜欢探索。",
        "strengths": "乐观积极、创造力强、实用主义、自发主动、理性分析",
        "weaknesses": "固执、不敏感、私密、容易无聊、冒险行为",
        "careers": "工程师、技术员、机械师、飞行员、消防员、运动员",
    },
    "ISFP": {
        "name": "探险家",
        "desc": "灵活、有魅力的艺术家，时刻准备着探索和体验新鲜事物。温和、敏感、有艺术气质。",
        "strengths": "有魅力、敏感、想象力强、热情好奇、艺术天赋",
        "weaknesses": "极度独立、不可预测、容易紧张、自尊心低、难以规划",
        "careers": "艺术家、设计师、音乐家、摄影师、厨师、兽医",
    },
    "ESTP": {
        "name": "企业家",
        "desc": "聪明、精力充沛、善于感知的人，真正享受冒险的生活。外向、务实、善于解决问题。",
        "strengths": "大胆、理性、原创、直接、善于社交",
        "weaknesses": "不敏感、不耐烦、冒险行为、不守承诺、难以集中",
        "careers": "销售、企业家、运动员、股票经纪人、警察、消防员",
    },
    "ESFP": {
        "name": "表演者",
        "desc": "自发、精力充沛、热情的人——生活在他们身边永远不会无聊。外向、友好、善于表达、追求快乐。",
        "strengths": "大胆、原创、乐观、实用、善于观察",
        "weaknesses": "敏感、容易无聊、难以长期专注、不善规划、容易冲动",
        "careers": "演员、销售、活动策划、导游、厨师、健身教练",
    },
}


def get_mbti_report(type_code: str, scores: dict) -> str:
    """生成 MBTI 性格类型测评报告（降级版）

    Args:
        type_code: 4字母类型代码（如 INTP）
        scores: 4维度得分字典

    Returns:
        报告内容文本
    """
    type_info = _MBTI_TYPE_DESC.get(type_code, _MBTI_TYPE_DESC["INTP"])

    ei = scores.get("ei", {})
    sn = scores.get("sn", {})
    tf = scores.get("tf", {})
    jp = scores.get("jp", {})

    report = f"""## MBTI 性格类型测评结果

### 你的性格类型：{type_code} - {type_info['name']}

{type_info['desc']}

### 各维度倾向

| 维度 | 倾向 | 百分比 |
|------|------|--------|
| 外向（E）- 内向（I） | {ei.get('dominant', 'I')} | {ei.get('percentage', 50)}% |
| 感觉（S）- 直觉（N） | {sn.get('dominant', 'N')} | {sn.get('percentage', 50)}% |
| 思考（T）- 情感（F） | {tf.get('dominant', 'T')} | {tf.get('percentage', 50)}% |
| 判断（J）- 知觉（P） | {jp.get('dominant', 'P')} | {jp.get('percentage', 50)}% |

### 性格优势

{type_info['strengths']}

### 潜在不足

{type_info['weaknesses']}

### 适合的职业方向

{type_info['careers']}

### 发展建议

1. 充分发挥你的{type_info['name']}特质，在擅长的领域深耕
2. 注意弥补性格中的不足，有意识地发展相对薄弱的维度
3. 在职业选择时，优先考虑与你的性格类型高度匹配的工作环境
4. 理解人与人之间的性格差异，学会欣赏不同类型的人
5. 持续自我觉察，在实践中不断完善和成长
"""

    return report


def get_report_template(assessment_type: str, type_code: str, scores: dict) -> str:
    """根据测评类型获取报告模板

    Args:
        assessment_type: 测评类型（holland/mbti）
        type_code: 类型代码
        scores: 得分字典

    Returns:
        报告内容文本
    """
    if assessment_type == "holland":
        return get_holland_report(type_code, scores)
    elif assessment_type == "mbti":
        return get_mbti_report(type_code, scores)
    else:
        return "暂无报告内容"
