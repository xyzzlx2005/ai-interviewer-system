"""文本预处理模块

对提取的简历原始文本进行清洗、分段、标题识别等预处理操作。

注意（P-07）：日志中禁止打印简历文本内容。
"""

import re


class TextProcessor:
    """文本预处理器"""

    SECTION_HEADERS = [
        "教育背景",
        "教育经历",
        "教育",
        "学历背景",
        "技能",
        "技能特长",
        "专业技能",
        "技术栈",
        "掌握技能",
        "项目经历",
        "项目经验",
        "项目",
        "工作经历",
        "工作经验",
        "实习经历",
        "实习经验",
        "个人信息",
        "基本信息",
        "求职意向",
        "自我评价",
        "获奖情况",
        "荣誉奖项",
        "证书",
        "资格证书",
        "语言能力",
    ]

    ENGLISH_HEADERS = [
        "education",
        "educational background",
        "skills",
        "technical skills",
        "skills & expertise",
        "skills & technologies",
        "projects",
        "project experience",
        "work experience",
        "employment",
        "internship",
        "personal info",
        "personal information",
        "objective",
        "about me",
        "summary",
        "awards",
        "honors",
        "certifications",
        "languages",
    ]

    @staticmethod
    def clean_text(raw_text: str) -> str:
        """清洗原始文本

        去除多余空白、特殊字符，统一换行格式。

        Args:
            raw_text: 原始文本

        Returns:
            清洗后的文本
        """
        text = raw_text.replace("\r\n", "\n").replace("\r", "\n")

        text = text.replace("\u00a0", " ").replace("\u2002", " ").replace("\u3000", " ")
        text = text.replace("\u200b", "").replace("\ufeff", "")

        text = re.sub(r"[ \t]+", " ", text)

        lines = [line.strip() for line in text.split("\n")]
        lines = [line for line in lines if line]

        return "\n".join(lines)

    @staticmethod
    def split_sections(text: str) -> dict[str, str]:
        """将文本按章节分段

        识别常见的简历章节标题，将文本分割为多个章节。

        Args:
            text: 清洗后的文本

        Returns:
            章节名称到章节内容的映射字典
        """
        lines = text.split("\n")
        sections: dict[str, list[str]] = {}
        current_section = "header"
        sections[current_section] = []

        for line in lines:
            section_name = TextProcessor._detect_section_header(line)
            if section_name:
                current_section = section_name
                if current_section not in sections:
                    sections[current_section] = []
            else:
                sections[current_section].append(line)

        return {k: "\n".join(v).strip() for k, v in sections.items() if v}

    @staticmethod
    def _detect_section_header(line: str) -> str | None:
        """检测一行是否为章节标题

        Args:
            line: 单行文本

        Returns:
            章节名称（标准化后），如果不是标题则返回 None
        """
        line_lower = line.lower().strip()

        if not line_lower:
            return None

        if line_lower.startswith("•") or line_lower.startswith("-") or line_lower.startswith("*"):
            return None

        line_clean = re.sub(r"[^\w\u4e00-\u9fa5]", "", line_lower)

        if len(line_clean) > 20:
            return None

        for header in TextProcessor.SECTION_HEADERS:
            header_clean = re.sub(r"[^\w\u4e00-\u9fa5]", "", header)
            if line_clean == header_clean:
                return TextProcessor._normalize_section_name(header)
            if line_clean.startswith(header_clean):
                rest = line_clean[len(header_clean):]
                if len(rest) <= 2:
                    return TextProcessor._normalize_section_name(header)

        for header in TextProcessor.ENGLISH_HEADERS:
            header_clean = re.sub(r"[^\w]", "", header)
            if line_clean == header_clean:
                return TextProcessor._normalize_section_name(header)
            if line_clean.startswith(header_clean):
                rest = line_clean[len(header_clean):]
                if len(rest) <= 2:
                    return TextProcessor._normalize_section_name(header)

        return None

    @staticmethod
    def _normalize_section_name(header: str) -> str:
        """标准化章节名称

        将各种同义标题映射到统一的章节名称。

        Args:
            header: 原始标题

        Returns:
            标准化后的章节名称
        """
        header_lower = header.lower()

        education_keywords = [
            "教育背景", "教育经历", "教育", "学历背景",
            "education", "educational background",
        ]
        skills_keywords = [
            "技能", "技能特长", "专业技能", "技术栈", "掌握技能",
            "skills", "technical skills", "skills & expertise", "skills & technologies",
        ]
        projects_keywords = [
            "项目经历", "项目经验", "项目",
            "projects", "project experience",
        ]
        work_keywords = [
            "工作经历", "工作经验", "实习经历", "实习经验",
            "work experience", "employment", "internship",
        ]
        personal_keywords = [
            "个人信息", "基本信息",
            "personal info", "personal information",
        ]

        for kw in education_keywords:
            if kw in header_lower:
                return "education"

        for kw in skills_keywords:
            if kw in header_lower:
                return "skills"

        for kw in projects_keywords:
            if kw in header_lower:
                return "projects"

        for kw in work_keywords:
            if kw in header_lower:
                return "work"

        for kw in personal_keywords:
            if kw in header_lower:
                return "personal_info"

        return header_lower

    @staticmethod
    def extract_bullet_points(text: str) -> list[str]:
        """提取项目符号列表

        识别以 •、·、-、*、数字等开头的列表项。

        Args:
            text: 输入文本

        Returns:
            列表项列表
        """
        lines = text.split("\n")
        items: list[str] = []

        bullet_patterns = [
            r"^[•·●○■□◆◇★☆▪▫][\s]*",
            r"^[-*+][\s]+",
            r"^\d+[.、)][\s]*",
            r"^[（(]\d+[)）][\s]*",
        ]

        for line in lines:
            stripped = line.strip()
            for pattern in bullet_patterns:
                if re.match(pattern, stripped):
                    cleaned = re.sub(pattern, "", stripped, count=1).strip()
                    if cleaned:
                        items.append(cleaned)
                    break

        return items
