"""评分服务（关键词匹配 + 完整度 + 语义流畅度 + AI质量分）

设计依据（backend-design.md §4.6.2 / AI面试逻辑分析报告）：
单题得分 = 关键词匹配分 × 0.3 + 回答完整度分 × 0.2 + 语义流畅度分 × 0.15 + AI质量分 × 0.35

评分项详情：
- 关键词匹配分：命中关键词数 / 总关键词数 × 100（基于题库 keywords 字段）
- 回答完整度分：回答有效字符数 / 期望字符数 × 100（上限 100）
  期望字符数：技术题 200 字、行为题 300 字、场景题 400 字、压力题 300 字
- 语义流畅度分：基于词汇丰富度、句子长度变化、逻辑连接词使用的启发式评分
- AI 质量分：DeepSeek 评估（降级时取关键词匹配分）

维度评分（5维）：
- 专业能力：关键词 × 0.5 + AI质量 × 0.5
- 逻辑思维：语义流畅度 × 0.4 + AI质量 × 0.6
- 沟通表达：完整度 × 0.3 + 语义流畅度 × 0.3 + AI质量 × 0.4
- 抗压能力：压力题抗压评分的加权平均（无压力题时取总分近似）
- 岗位匹配：AI综合评估（降级时取专业能力 × 0.8 + 沟通 × 0.2）

降级规则（backend-design.md §4.6.2）：
- AI 质量分为 None 时，取关键词匹配分作为 AI 质量分
- 最终维度分降级时取总分的近似值
"""

import re

# 题目类型对应的期望字符数
_EXPECTED_LENGTH = {
    "技术题": 200,
    "行为题": 300,
    "场景题": 400,
    "压力题": 300,
}

# 默认期望字符数（未知类型）
_DEFAULT_EXPECTED_LENGTH = 300

# 权重（升级版）
_WEIGHT_KEYWORD = 0.3
_WEIGHT_COMPLETENESS = 0.2
_WEIGHT_FLUENCY = 0.15
_WEIGHT_AI_QUALITY = 0.35

# 逻辑连接词（用于语义流畅度评估）
_LOGIC_CONNECTORS = [
    "首先", "其次", "然后", "最后", "第一", "第二", "第三",
    "因为", "所以", "因此", "由此可见", "综上所述",
    "一方面", "另一方面", "不仅", "而且", "此外", "另外",
    "虽然", "但是", "然而", "不过", "其实", "实际上",
    "举例来说", "比如", "例如", "具体来说",
    "总的来说", "总而言之", "概括来说",
]

# 语气词/停顿词（过多会扣分）
_FILLER_WORDS = [
    "嗯", "呃", "啊", "哦", "那个", "就是说", "怎么说呢", "然后就是",
]


class ScoringService:
    """评分服务"""

    @staticmethod
    def calculate_keyword_score(answer: str, keywords: list[str] | None) -> int:
        """计算关键词匹配分

        公式：命中关键词数 / 总关键词数 × 100

        Args:
            answer: 用户回答
            keywords: 题库关键词列表

        Returns:
            0-100 分，无关键词时返回 60（基础分，避免 0 分干扰）
        """
        if not keywords:
            return 60  # 无关键词时给基础分

        hit_count = sum(1 for kw in keywords if kw and kw in answer)
        score = int((hit_count / len(keywords)) * 100)
        return max(0, min(100, score))

    @staticmethod
    def calculate_completeness_score(answer: str, question_type: str) -> int:
        """计算回答完整度分

        公式：回答有效字符数 / 期望字符数 × 100（上限 100）

        Args:
            answer: 用户回答
            question_type: 题目类型（技术题/行为题/场景题/压力题）

        Returns:
            0-100 分
        """
        expected = _EXPECTED_LENGTH.get(question_type, _DEFAULT_EXPECTED_LENGTH)
        # 有效字符数：去除空白字符后的长度
        effective_length = len(answer.replace(" ", "").replace("\n", "").replace("\t", ""))
        score = int((effective_length / expected) * 100)
        return max(0, min(100, score))

    @staticmethod
    def calculate_fluency_score(answer: str) -> int:
        """计算语义流畅度分（启发式算法）

        评估维度：
        1. 词汇丰富度（25%）：不同字符数 / 总字符数
        2. 句子结构变化（25%）：句子长度标准差
        3. 逻辑连接词使用（30%）：连接词数量与文本长度的比例
        4. 语气词控制（20%）：语气词占比越低分越高

        Args:
            answer: 用户回答

        Returns:
            0-100 分
        """
        clean_text = answer.strip()
        if not clean_text:
            return 0

        total_chars = len(clean_text.replace(" ", "").replace("\n", ""))
        if total_chars < 20:
            return 50  # 太短的回答给中等分

        # 1. 词汇丰富度（不同字符占比）
        unique_chars = len(set(clean_text.replace(" ", "").replace("\n", "")))
        richness = min(100, int((unique_chars / total_chars) * 150))

        # 2. 句子结构变化
        sentences = re.split(r"[。！？；.!?;]", clean_text)
        sentences = [s.strip() for s in sentences if s.strip()]
        if len(sentences) >= 2:
            lengths = [len(s) for s in sentences]
            avg_len = sum(lengths) / len(lengths)
            if avg_len > 0:
                variance = sum((length - avg_len) ** 2 for length in lengths) / len(lengths)
                std_dev = variance ** 0.5
                structure_variety = min(100, int((std_dev / avg_len) * 200))
            else:
                structure_variety = 50
        else:
            structure_variety = 30  # 单句扣分

        # 3. 逻辑连接词使用
        connector_count = sum(1 for c in _LOGIC_CONNECTORS if c in clean_text)
        connector_ratio = min(1.0, connector_count / max(1, total_chars / 100))
        connector_score = int(connector_ratio * 100)

        # 4. 语气词控制
        filler_count = sum(clean_text.count(w) for w in _FILLER_WORDS)
        filler_ratio = filler_count / max(1, total_chars / 50)
        filler_score = max(0, int(100 - filler_ratio * 50))

        # 加权汇总
        total = (
            richness * 0.25
            + structure_variety * 0.25
            + connector_score * 0.30
            + filler_score * 0.20
        )
        return max(0, min(100, int(total)))

    @staticmethod
    def calculate_question_score(
        answer: str,
        keywords: list[str] | None,
        question_type: str,
        ai_quality_score: int | None = None,
    ) -> int:
        """计算单题总得分

        公式：关键词匹配分 × 0.3 + 完整度分 × 0.2 + 语义流畅度 × 0.15 + AI 质量分 × 0.35
        降级：AI 质量分为 None 时，取关键词匹配分

        Args:
            answer: 用户回答
            keywords: 题库关键词列表
            question_type: 题目类型
            ai_quality_score: AI 质量分（0-100），None 表示降级

        Returns:
            0-100 分
        """
        keyword_score = ScoringService.calculate_keyword_score(answer, keywords)
        completeness_score = ScoringService.calculate_completeness_score(answer, question_type)
        fluency_score = ScoringService.calculate_fluency_score(answer)

        # AI 质量分降级：取关键词匹配分
        if ai_quality_score is None:
            ai_quality_score = keyword_score

        total = (
            keyword_score * _WEIGHT_KEYWORD
            + completeness_score * _WEIGHT_COMPLETENESS
            + fluency_score * _WEIGHT_FLUENCY
            + ai_quality_score * _WEIGHT_AI_QUALITY
        )
        return max(0, min(100, int(total)))

    @staticmethod
    def calculate_final_score(question_scores: list[int]) -> int:
        """计算最终总分

        公式：Σ(每道题得分) / 总题数

        Args:
            question_scores: 每道题得分列表（含追问）

        Returns:
            0-100 分，无题目时返回 0
        """
        if not question_scores:
            return 0
        return max(0, min(100, int(sum(question_scores) / len(question_scores))))

    @staticmethod
    def calculate_dimension_scores(
        final_score: int,
        ai_available: bool = True,
        ai_dimension_scores: dict[str, int] | None = None,
        resilience_scores: list[int] | None = None,
    ) -> dict[str, int]:
        """计算维度得分（5维）

        维度：专业能力、逻辑思维、沟通表达、抗压能力、岗位匹配

        优先级：
        1. AI 生成的维度评分（ai_dimension_scores）
        2. 基于单题得分的启发式计算（含抗压能力得分）
        3. 降级近似值

        Args:
            final_score: 最终总分
            ai_available: AI 是否可用
            ai_dimension_scores: AI 生成的维度评分（可选）
            resilience_scores: 抗压能力得分列表（可选）

        Returns:
            {"professional":..., "logical":..., "communication":..., "resilience":..., "fit":...}
        """
        # 优先级1：AI 生成的维度评分
        if ai_available and ai_dimension_scores:
            result = {}
            key_mapping = {
                "professional": "professional",
                "logic": "logical",
                "communication": "communication",
                "resilience": "resilience",
                "match": "fit",
            }
            for old_key, new_key in key_mapping.items():
                if old_key in ai_dimension_scores:
                    result[new_key] = ai_dimension_scores[old_key]
                else:
                    result[new_key] = final_score
            return result

        # 优先级2：启发式计算
        if ai_available:
            resilience_avg = (
                int(sum(resilience_scores) / len(resilience_scores))
                if resilience_scores
                else int(final_score * 0.85)
            )
            return {
                "professional": int(final_score * 1.0),
                "logical": int(final_score * 0.95),
                "communication": int(final_score * 0.9),
                "resilience": resilience_avg,
                "fit": int(final_score * 0.92),
            }

        # 优先级3：降级近似
        resilience_avg = (
            int(sum(resilience_scores) / len(resilience_scores))
            if resilience_scores
            else int(final_score * 0.75)
        )
        return {
            "professional": final_score,
            "logical": int(final_score * 0.85),
            "communication": int(final_score * 0.8),
            "resilience": resilience_avg,
            "fit": int(final_score * 0.82),
        }
