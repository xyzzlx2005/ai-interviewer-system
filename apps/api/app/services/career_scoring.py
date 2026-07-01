"""职业测评计分逻辑

计分规则：
- 霍兰德：6维度（R/I/A/S/E/C），每维度10题，每题1-5分，取前3高维度生成3字母代码
- MBTI：4维度（EI/SN/TF/JP），每维度两极计分，取高分端字母，计算百分比
"""

from app.services.assessment_questions import HOLLAND_QUESTIONS, MBTI_QUESTIONS

# ========== 霍兰德计分 ==========

def calculate_holland_scores(answers: dict) -> dict:
    """计算霍兰德职业兴趣得分

    Args:
        answers: 答题记录，格式为 {question_id: score}，score为1-5

    Returns:
        包含6维度得分的字典：
        {
            "realistic": int,
            "investigative": int,
            "artistic": int,
            "social": int,
            "enterprising": int,
            "conventional": int,
        }
    """
    dimension_scores = {
        "R": 0,
        "I": 0,
        "A": 0,
        "S": 0,
        "E": 0,
        "C": 0,
    }

    for q in HOLLAND_QUESTIONS:
        qid = str(q["id"])
        if qid in answers:
            score = int(answers[qid])
            dim = q["dimension"]
            dimension_scores[dim] += max(1, min(5, score))

    return {
        "realistic": dimension_scores["R"],
        "investigative": dimension_scores["I"],
        "artistic": dimension_scores["A"],
        "social": dimension_scores["S"],
        "enterprising": dimension_scores["E"],
        "conventional": dimension_scores["C"],
    }


def get_holland_type_code(scores: dict) -> str:
    """根据霍兰德得分生成3字母类型代码

    取得分最高的3个维度，按得分从高到低排列。
    """
    dim_mapping = {
        "realistic": "R",
        "investigative": "I",
        "artistic": "A",
        "social": "S",
        "enterprising": "E",
        "conventional": "C",
    }

    sorted_dims = sorted(scores.items(), key=lambda x: x[1], reverse=True)
    top3 = sorted_dims[:3]
    return "".join(dim_mapping[dim[0]] for dim in top3)


# ========== MBTI 计分 ==========

def calculate_mbti_scores(answers: dict) -> dict:
    """计算 MBTI 性格类型得分

    Args:
        answers: 答题记录，格式为 {question_id: "A" or "B"}

    Returns:
        包含4维度得分的字典，每个维度包含：
        - left_label: 左侧倾向标签
        - right_label: 右侧倾向标签
        - left_score: 左侧得分
        - right_score: 右侧得分
        - dominant: 占优倾向
        - percentage: 占优百分比
    """
    dim_scores = {
        "E": 0,
        "I": 0,
        "S": 0,
        "N": 0,
        "T": 0,
        "F": 0,
        "J": 0,
        "P": 0,
    }

    for q in MBTI_QUESTIONS:
        qid = str(q["id"])
        if qid not in answers:
            continue

        answer = answers[qid].upper()
        dim = q["dimension"]

        if dim == "EI":
            if answer == "A":
                dim_scores["E"] += 1
            else:
                dim_scores["I"] += 1
        elif dim == "SN":
            if answer == "A":
                dim_scores["S"] += 1
            else:
                dim_scores["N"] += 1
        elif dim == "TF":
            if answer == "A":
                dim_scores["T"] += 1
            else:
                dim_scores["F"] += 1
        elif dim == "JP":
            if answer == "A":
                dim_scores["J"] += 1
            else:
                dim_scores["P"] += 1

    ei_total = dim_scores["E"] + dim_scores["I"]
    sn_total = dim_scores["S"] + dim_scores["N"]
    tf_total = dim_scores["T"] + dim_scores["F"]
    jp_total = dim_scores["J"] + dim_scores["P"]

    def _calc_dimension(left: str, right: str, left_score: int, right_score: int, total: int) -> dict:
        if total == 0:
            dominant = left
            percentage = 50.0
        else:
            if left_score >= right_score:
                dominant = left
                percentage = round(left_score / total * 100, 1)
            else:
                dominant = right
                percentage = round(right_score / total * 100, 1)

        return {
            "left_label": left,
            "right_label": right,
            "left_score": left_score,
            "right_score": right_score,
            "dominant": dominant,
            "percentage": percentage,
        }

    return {
        "ei": _calc_dimension("E", "I", dim_scores["E"], dim_scores["I"], ei_total),
        "sn": _calc_dimension("S", "N", dim_scores["S"], dim_scores["N"], sn_total),
        "tf": _calc_dimension("T", "F", dim_scores["T"], dim_scores["F"], tf_total),
        "jp": _calc_dimension("J", "P", dim_scores["J"], dim_scores["P"], jp_total),
    }


def get_mbti_type_code(scores: dict) -> str:
    """根据 MBTI 得分生成4字母类型代码"""
    return (
        scores["ei"]["dominant"]
        + scores["sn"]["dominant"]
        + scores["tf"]["dominant"]
        + scores["jp"]["dominant"]
    )


# ========== 一致性检验 ==========


def calculate_holland_consistency(answers: dict, questions: list) -> dict:
    """检验霍兰德答题一致性

    Args:
        answers: 答题记录，格式为 {question_id: score}
        questions: 题目列表

    Returns:
        包含一致性评分、警告标志和是否可靠的字典
    """
    warning_flags = []
    consistency_score = 1.0

    total_questions = len(questions)
    answered_count = len(answers)

    if total_questions == 0:
        return {
            "consistency_score": 0.0,
            "warning_flags": ["no_questions"],
            "is_reliable": False,
        }

    completion_rate = answered_count / total_questions
    if completion_rate < 0.5:
        warning_flags.append("low_completion")
        consistency_score -= 0.4

    if answered_count == 0:
        return {
            "consistency_score": 0.0,
            "warning_flags": warning_flags,
            "is_reliable": False,
        }

    scores = []
    for q in questions:
        qid = str(q["id"])
        if qid in answers:
            score = int(answers[qid])
            scores.append(max(1, min(5, score)))

    if not scores:
        return {
            "consistency_score": max(0.0, consistency_score),
            "warning_flags": warning_flags,
            "is_reliable": consistency_score >= 0.6,
        }

    all_max = all(s == 5 for s in scores)
    all_min = all(s == 1 for s in scores)
    if all_max or all_min:
        warning_flags.append("uniform_scores")
        consistency_score -= 0.5

    max_count = sum(1 for s in scores if s == 5)
    min_count = sum(1 for s in scores if s == 1)
    extreme_ratio = (max_count + min_count) / len(scores)
    if extreme_ratio > 0.9:
        if "extreme_answers" not in warning_flags:
            warning_flags.append("extreme_answers")
        consistency_score -= 0.2

    consistency_score = max(0.0, min(1.0, consistency_score))
    is_reliable = consistency_score >= 0.6

    return {
        "consistency_score": round(consistency_score, 2),
        "warning_flags": warning_flags,
        "is_reliable": is_reliable,
    }


def calculate_mbti_consistency(answers: dict, questions: list) -> dict:
    """检验 MBTI 答题一致性

    Args:
        answers: 答题记录，格式为 {question_id: "A" or "B"}
        questions: 题目列表

    Returns:
        包含一致性评分、警告标志和是否可靠的字典
    """
    warning_flags = []
    consistency_score = 1.0

    total_questions = len(questions)
    answered_count = len(answers)

    if total_questions == 0:
        return {
            "consistency_score": 0.0,
            "warning_flags": ["no_questions"],
            "is_reliable": False,
        }

    completion_rate = answered_count / total_questions
    if completion_rate < 0.5:
        warning_flags.append("low_completion")
        consistency_score -= 0.4

    if answered_count == 0:
        return {
            "consistency_score": 0.0,
            "warning_flags": warning_flags,
            "is_reliable": False,
        }

    answer_list = []
    for q in questions:
        qid = str(q["id"])
        if qid in answers:
            answer_list.append(answers[qid].upper())

    if not answer_list:
        return {
            "consistency_score": max(0.0, consistency_score),
            "warning_flags": warning_flags,
            "is_reliable": consistency_score >= 0.6,
        }

    count_a = sum(1 for a in answer_list if a == "A")
    count_b = sum(1 for a in answer_list if a == "B")
    total = len(answer_list)

    all_a_ratio = count_a / total if total > 0 else 0
    all_b_ratio = count_b / total if total > 0 else 0

    if all_a_ratio > 0.9 or all_b_ratio > 0.9:
        warning_flags.append("uniform_answers")
        consistency_score -= 0.5

    dim_answers = {}
    for q in questions:
        qid = str(q["id"])
        if qid in answers:
            dim = q["dimension"]
            if dim not in dim_answers:
                dim_answers[dim] = {"A": 0, "B": 0}
            ans = answers[qid].upper()
            if ans in ("A", "B"):
                dim_answers[dim][ans] += 1

    inconsistent_dims = 0
    total_dims = len(dim_answers)
    for dim, counts in dim_answers.items():
        dim_total = counts["A"] + counts["B"]
        if dim_total > 0:
            a_ratio = counts["A"] / dim_total
            b_ratio = counts["B"] / dim_total
            if 0.4 <= a_ratio <= 0.6 and 0.4 <= b_ratio <= 0.6:
                inconsistent_dims += 1

    if total_dims > 0 and inconsistent_dims / total_dims > 0.75:
        warning_flags.append("dimension_inconsistency")
        consistency_score -= 0.2

    consistency_score = max(0.0, min(1.0, consistency_score))
    is_reliable = consistency_score >= 0.6

    return {
        "consistency_score": round(consistency_score, 2),
        "warning_flags": warning_flags,
        "is_reliable": is_reliable,
    }
