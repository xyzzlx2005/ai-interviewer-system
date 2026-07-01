"""置信度计算模块

根据提取结果的质量计算各字段的置信度评分。

置信度评分范围：0.0 - 1.0
- 0.0: 完全没有提取到有效信息
- 1.0: 提取结果非常完整可靠

注意（P-07）：日志中禁止打印简历文本内容。
"""

import re


class ConfidenceCalculator:
    """置信度计算器"""

    @staticmethod
    def calculate_education_confidence(extracted_text: str, section_text: str) -> float:
        """计算教育背景提取置信度

        Args:
            extracted_text: 提取后的教育背景文本
            section_text: 原始教育章节文本

        Returns:
            置信度评分 (0.0 - 1.0)
        """
        if not extracted_text or not section_text:
            return 0.0

        score = 0.0
        max_score = 0.0

        max_score += 1.0
        if re.search(r"大学|学院|学校|University|College|Institute", extracted_text):
            score += 1.0

        max_score += 1.0
        if re.search(
            r"博士|硕士|本科|大专|PhD|Master|Bachelor|Doctor",
            extracted_text,
        ):
            score += 1.0

        max_score += 1.0
        if re.search(r"专业|Major|方向|主修", extracted_text):
            score += 1.0

        max_score += 1.0
        if re.search(r"\d{4}[\.\-\/年]", extracted_text):
            score += 1.0

        lines = [line for line in extracted_text.split("\n") if line.strip()]
        if lines:
            ratio = min(len(lines) / 5.0, 1.0)
            max_score += 1.0
            score += ratio

        if max_score == 0:
            return 0.0

        return round(score / max_score, 2)

    @staticmethod
    def calculate_skills_confidence(extracted_text: str, section_text: str) -> float:
        """计算技能提取置信度

        Args:
            extracted_text: 提取后的技能文本
            section_text: 原始技能章节文本

        Returns:
            置信度评分 (0.0 - 1.0)
        """
        if not extracted_text or not section_text:
            return 0.0

        score = 0.0
        max_score = 0.0

        skill_count = extracted_text.count(",") + extracted_text.count("、") + 1
        if skill_count >= 10:
            score += 1.0
        elif skill_count >= 5:
            score += 0.7
        elif skill_count >= 3:
            score += 0.4
        elif skill_count >= 1:
            score += 0.2
        max_score += 1.0

        categories = [
            "前端",
            "后端",
            "移动端",
            "数据库",
            "DevOps",
            "云计算",
            "AI/ML",
            "工具",
        ]
        category_count = sum(1 for cat in categories if f"{cat}:" in extracted_text)
        if category_count >= 4:
            score += 1.0
        elif category_count >= 2:
            score += 0.6
        elif category_count >= 1:
            score += 0.3
        max_score += 1.0

        if section_text and extracted_text:
            coverage_ratio = len(extracted_text) / len(section_text)
            if coverage_ratio > 0.8:
                score += 0.5
            elif coverage_ratio > 0.5:
                score += 0.3
            elif coverage_ratio > 0.2:
                score += 0.1
        max_score += 0.5

        if max_score == 0:
            return 0.0

        return round(min(score / max_score, 1.0), 2)

    @staticmethod
    def calculate_projects_confidence(extracted_text: str, section_text: str) -> float:
        """计算项目经历提取置信度

        Args:
            extracted_text: 提取后的项目经历文本
            section_text: 原始项目章节文本

        Returns:
            置信度评分 (0.0 - 1.0)
        """
        if not extracted_text or not section_text:
            return 0.0

        score = 0.0
        max_score = 0.0

        project_count = extracted_text.count("\n\n") + 1
        if project_count >= 5:
            score += 1.0
        elif project_count >= 3:
            score += 0.7
        elif project_count >= 2:
            score += 0.5
        elif project_count >= 1:
            score += 0.3
        max_score += 1.0

        has_bullets = bool(
            re.search(r"^[•\-\*]", extracted_text, re.MULTILINE)
        ) or extracted_text.count("\n") >= 3
        if has_bullets:
            score += 0.5
        max_score += 0.5

        if re.search(r"\d{4}[\.\-\/年]", extracted_text):
            score += 0.5
        max_score += 0.5

        roles = [
            "开发",
            "负责",
            "项目",
            "实现",
            "设计",
            "开发",
            "优化",
            "参与",
        ]
        role_matches = sum(1 for r in roles if r in extracted_text)
        if role_matches >= 4:
            score += 1.0
        elif role_matches >= 2:
            score += 0.5
        max_score += 1.0

        if section_text and extracted_text:
            coverage_ratio = len(extracted_text) / len(section_text)
            if coverage_ratio > 0.7:
                score += 0.5
            elif coverage_ratio > 0.4:
                score += 0.3
            elif coverage_ratio > 0.2:
                score += 0.1
        max_score += 0.5

        if max_score == 0:
            return 0.0

        return round(min(score / max_score, 1.0), 2)
