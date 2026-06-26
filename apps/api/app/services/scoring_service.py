"""评分服务（关键词匹配 + 完整度 + AI 质量分）

设计依据（backend-design.md §4.6.2）：
单题得分 = 关键词匹配分 × 0.4 + 回答完整度分 × 0.3 + AI 质量分 × 0.3

评分项详情：
- 关键词匹配分：命中关键词数 / 总关键词数 × 100（基于题库 keywords 字段）
- 回答完整度分：回答有效字符数 / 期望字符数 × 100（上限 100）
  期望字符数：技术题 200 字、行为题 300 字、场景题 400 字、压力题 300 字
- AI 质量分：DeepSeek 评估（降级时取关键词匹配分）

降级规则（backend-design.md §4.6.2）：
- AI 质量分为 None 时，取关键词匹配分作为 AI 质量分
- 最终维度分降级时取总分的近似值
"""

# 题目类型对应的期望字符数
_EXPECTED_LENGTH = {
    "技术题": 200,
    "行为题": 300,
    "场景题": 400,
    "压力题": 300,
}

# 默认期望字符数（未知类型）
_DEFAULT_EXPECTED_LENGTH = 300

# 权重
_WEIGHT_KEYWORD = 0.4
_WEIGHT_COMPLETENESS = 0.3
_WEIGHT_AI_QUALITY = 0.3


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
    def calculate_question_score(
        answer: str,
        keywords: list[str] | None,
        question_type: str,
        ai_quality_score: int | None = None,
    ) -> int:
        """计算单题总得分

        公式：关键词匹配分 × 0.4 + 完整度分 × 0.3 + AI 质量分 × 0.3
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

        # AI 质量分降级：取关键词匹配分
        if ai_quality_score is None:
            ai_quality_score = keyword_score

        total = (
            keyword_score * _WEIGHT_KEYWORD
            + completeness_score * _WEIGHT_COMPLETENESS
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
    ) -> dict[str, int]:
        """计算维度得分

        降级规则（backend-design.md §4.6.2）：
        - AI 可用时：由 DeepSeek 生成（此处降级处理）
        - AI 降级时：维度分取总分的近似值
          专业=总分, 逻辑=总分×0.9, 沟通=总分×0.8, 匹配=总分×0.85

        Args:
            final_score: 最终总分
            ai_available: AI 是否可用（用于决定是否降级）

        Returns:
            {"professional":..., "logic":..., "communication":..., "match":...}
        """
        if not ai_available:
            return {
                "professional": final_score,
                "logic": int(final_score * 0.9),
                "communication": int(final_score * 0.8),
                "match": int(final_score * 0.85),
            }
        # AI 可用时，维度分理论上应由 DeepSeek 生成
        # 此处提供基于总分的近似值作为兜底
        return {
            "professional": final_score,
            "logic": int(final_score * 0.95),
            "communication": int(final_score * 0.85),
            "match": int(final_score * 0.90),
        }
