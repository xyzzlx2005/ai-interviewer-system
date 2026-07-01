from app.services.assessment_questions import HOLLAND_QUESTIONS, MBTI_QUESTIONS
from app.services.career_scoring import (
    calculate_holland_consistency,
    calculate_mbti_consistency,
)


class TestHollandConsistency:
    def test_holland_all_max_scores(self):
        answers = {str(q["id"]): 5 for q in HOLLAND_QUESTIONS}
        result = calculate_holland_consistency(answers, HOLLAND_QUESTIONS)
        assert result["is_reliable"] is False
        assert "uniform_scores" in result["warning_flags"]
        assert 0.0 <= result["consistency_score"] <= 1.0

    def test_holland_all_min_scores(self):
        answers = {str(q["id"]): 1 for q in HOLLAND_QUESTIONS}
        result = calculate_holland_consistency(answers, HOLLAND_QUESTIONS)
        assert result["is_reliable"] is False
        assert "uniform_scores" in result["warning_flags"]
        assert 0.0 <= result["consistency_score"] <= 1.0

    def test_holland_normal(self):
        answers = {}
        for i, q in enumerate(HOLLAND_QUESTIONS):
            score = (i % 5) + 1
            answers[str(q["id"])] = score
        result = calculate_holland_consistency(answers, HOLLAND_QUESTIONS)
        assert result["is_reliable"] is True
        assert 0.0 <= result["consistency_score"] <= 1.0

    def test_holland_question_distribution(self):
        assert len(HOLLAND_QUESTIONS) == 60
        dim_counts = {}
        for q in HOLLAND_QUESTIONS:
            dim = q["dimension"]
            dim_counts[dim] = dim_counts.get(dim, 0) + 1
        assert len(dim_counts) == 6
        for dim, count in dim_counts.items():
            assert count == 10, f"维度 {dim} 应该有 10 题，实际有 {count} 题"
        assert set(dim_counts.keys()) == {"R", "I", "A", "S", "E", "C"}


class TestMbtiConsistency:
    def test_mbti_all_a(self):
        answers = {str(q["id"]): "A" for q in MBTI_QUESTIONS}
        result = calculate_mbti_consistency(answers, MBTI_QUESTIONS)
        assert result["is_reliable"] is False
        assert "uniform_answers" in result["warning_flags"]
        assert 0.0 <= result["consistency_score"] <= 1.0

    def test_mbti_all_b(self):
        answers = {str(q["id"]): "B" for q in MBTI_QUESTIONS}
        result = calculate_mbti_consistency(answers, MBTI_QUESTIONS)
        assert result["is_reliable"] is False
        assert "uniform_answers" in result["warning_flags"]
        assert 0.0 <= result["consistency_score"] <= 1.0

    def test_mbti_question_count(self):
        assert len(MBTI_QUESTIONS) == 93
        dim_counts = {}
        for q in MBTI_QUESTIONS:
            dim = q["dimension"]
            dim_counts[dim] = dim_counts.get(dim, 0) + 1
        assert len(dim_counts) == 4
        assert set(dim_counts.keys()) == {"EI", "SN", "TF", "JP"}
