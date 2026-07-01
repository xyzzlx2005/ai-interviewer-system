"""技能关键词提取器

基于技能词典进行关键词匹配，从简历文本中提取技能信息。

注意（P-07）：日志中禁止打印简历文本内容。
"""

import re

from app.services.resume_parser.skill_dictionary import (
    SYNONYM_MAP,
    get_all_skill_keywords,
    get_skill_category,
)


class SkillsExtractor:
    """技能关键词提取器"""

    def __init__(self) -> None:
        """初始化技能提取器"""
        self.skill_keywords = get_all_skill_keywords()
        for syn, skill_name in SYNONYM_MAP.items():
            self.skill_keywords[syn] = skill_name
        self._sorted_keywords = sorted(
            self.skill_keywords.keys(),
            key=len,
            reverse=True,
        )
        self._skill_to_synonyms: dict[str, set[str]] = {}
        for keyword, skill_name in self.skill_keywords.items():
            if skill_name not in self._skill_to_synonyms:
                self._skill_to_synonyms[skill_name] = set()
            self._skill_to_synonyms[skill_name].add(keyword)

    def extract(self, text: str) -> str:
        """从文本中提取技能关键词

        Args:
            text: 技能章节的文本内容

        Returns:
            提取的技能关键词（逗号分隔，按分类排序）
        """
        found_skills: dict[str, set[str]] = {}

        text_lower = text.lower()

        for keyword in self._sorted_keywords:
            skill_name = self.skill_keywords[keyword]
            if self._keyword_in_text(text_lower, keyword):
                category = get_skill_category(skill_name) or "other"
                if category not in found_skills:
                    found_skills[category] = set()
                found_skills[category].add(skill_name)

        if not found_skills:
            return text.strip()

        return self._format_skills(found_skills)

    def _keyword_in_text(self, text_lower: str, keyword: str) -> bool:
        """检查关键词是否在文本中（支持中英文边界和同义词匹配）

        Args:
            text_lower: 小写文本
            keyword: 小写关键词

        Returns:
            是否匹配
        """
        skill_name = self.skill_keywords.get(keyword, keyword)
        synonyms = self._skill_to_synonyms.get(skill_name, {keyword})
        for syn in synonyms:
            if self._match_keyword(text_lower, syn):
                return True
        return False

    def _match_keyword(self, text_lower: str, keyword: str) -> bool:
        """检查单个关键词是否在文本中（支持中英文边界）

        Args:
            text_lower: 小写文本
            keyword: 小写关键词

        Returns:
            是否匹配
        """
        if keyword.isascii():
            pattern = r"(?<![a-zA-Z0-9])" + re.escape(keyword) + r"(?![a-zA-Z0-9])"
            return bool(re.search(pattern, text_lower))
        return keyword in text_lower

    @staticmethod
    def _format_skills(found_skills: dict[str, set[str]]) -> str:
        """将提取的技能格式化为字符串

        Args:
            found_skills: 分类到技能集合的映射

        Returns:
            格式化的技能字符串
        """
        category_order = [
            "frontend",
            "backend",
            "mobile",
            "database",
            "devops",
            "cloud",
            "ai_ml",
            "tools",
            "other",
        ]

        category_names = {
            "frontend": "前端",
            "backend": "后端",
            "mobile": "移动端",
            "database": "数据库",
            "devops": "DevOps",
            "cloud": "云计算",
            "ai_ml": "AI/ML",
            "tools": "工具",
            "other": "其他",
        }

        lines: list[str] = []

        for category in category_order:
            if category in found_skills and found_skills[category]:
                skills_list = sorted(found_skills[category])
                name = category_names.get(category, category)
                lines.append(f"{name}: {', '.join(skills_list)}")

        return "\n".join(lines)
