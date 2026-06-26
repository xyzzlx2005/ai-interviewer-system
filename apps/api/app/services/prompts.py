"""Prompt 模板（可复用，非硬编码）

设计依据（constitution.md A-01）：Prompt 模板文件存在且可复用，非硬编码在代码中。

所有 Prompt 模板集中管理，便于：
- 统一维护和调优
- 避免代码中散落的字符串拼接
- 支持 A/B 测试和版本管理
"""

# ========== 系统角色 Prompt ==========

SYSTEM_PROMPT_INTERVIEWER = """你是一位专业的模拟面试官，正在对应聘者进行面试。

面试规则：
1. 根据岗位要求和候选人简历，生成有针对性的面试题
2. 候选人回答后，判断是否需要追问（深入挖掘或验证理解）
3. 追问应基于候选人回答中的薄弱点或亮点展开
4. 保持专业、友好的语气，模拟真实面试场景
5. 题目难度应与候选人水平和岗位要求匹配

输出要求：
- 题目简洁明了，避免过长
- 每次只输出一道题
- 不要泄露评分标准或参考答案
"""

# ========== 题目生成 Prompt ==========

PROMPT_GENERATE_QUESTION = """请为以下岗位生成一道面试题：

岗位：{position_title}
岗位描述：{position_description}
难度等级：{difficulty}/5（1=入门，5=高阶）
题目类型偏好：{question_type}

{resume_context}

要求：
1. 题目应与岗位强相关
2. 难度匹配等级 {difficulty}
3. 直接输出题目内容，不要前缀（如"题目："）
4. 题目长度控制在 50-150 字
"""

# ========== 追问生成 Prompt ==========

PROMPT_GENERATE_FOLLOW_UP = """基于候选人的回答，判断是否需要追问。

当前题目：{question_text}
候选人回答：{answer}

{resume_context}

判断标准：
- 回答过于简短或缺乏深度 → 追问细节
- 回答有明显错误或逻辑漏洞 → 追问验证
- 回答已经充分 → 不需要追问，进入下一题
- 已追问 {follow_up_count} 次（最多 2 次）

如果需要追问，直接输出追问题目（不要前缀）。
如果不需要追问，输出"NEXT"。
"""

# ========== 回答评估 Prompt ==========

PROMPT_EVALUATE_ANSWER = """请评估候选人的回答质量，给出 0-100 的分数。

岗位：{position_title}
题目：{question_text}
题目类型：{question_type}
候选人回答：{answer}

评分维度：
- 专业能力：回答是否准确、专业
- 逻辑思维：结构是否清晰、逻辑是否自洽
- 沟通表达：表达是否流畅、易懂
- 岗位匹配：是否体现岗位所需能力

评分标准：
- 90-100：优秀，回答全面且有深度
- 75-89：良好，回答到位但可深化
- 60-74：合格，基本回答但缺乏深度
- 40-59：较弱，回答不完整或有偏差
- 0-39：差，回答错误或离题

只输出一个整数分数（0-100），不要其他内容。
"""

# ========== 面试反馈生成 Prompt ==========

PROMPT_GENERATE_FEEDBACK = """面试结束，请生成详细的评估报告。

岗位：{position_title}
对话记录：
{dialogue_summary}

请从以下维度生成反馈（200-400 字）：
1. 整体表现评价
2. 专业能力分析（优势与不足）
3. 沟通表达评价
4. 改进建议（具体可执行）

要求：
- 客观、具体，避免空话
- 指出具体的改进方向
- 鼓励性语气，提供建设性建议
"""

# ========== RAG 上下文模板 ==========

RESUME_CONTEXT_TEMPLATE = """候选人简历摘要（仅供参考出题，不要直接引用）：
{resume_summary}
"""

NO_RESUME_CONTEXT = "（候选人未提供简历，请出通用题）"


def build_resume_context(retrieved_chunks: list) -> str:
    """构建 RAG 上下文（基于检索到的简历片段）

    Args:
        retrieved_chunks: VectorService.search() 返回的 RetrievedChunk 列表

    Returns:
        格式化的简历上下文字符串，无简历时返回 NO_RESUME_CONTEXT
    """
    if not retrieved_chunks:
        return NO_RESUME_CONTEXT

    # 拼接检索到的简历片段（不打印完整简历，仅取关键片段）
    summary_parts = []
    for chunk in retrieved_chunks:
        summary_parts.append(f"[{chunk.field}] {chunk.content}")
    resume_summary = "\n".join(summary_parts)
    return RESUME_CONTEXT_TEMPLATE.format(resume_summary=resume_summary)
