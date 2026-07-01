"""教育背景提取器

从简历文本中提取教育背景信息，包括学校、学历、专业、时间等。

支持的学历：博士、硕士、本科、大专、高中
支持的时间格式：
- YYYY.MM-YYYY.MM
- YYYY.MM - YYYY.MM
- YYYY/MM-YYYY/MM
- YYYY-MM-YYYY-MM
- YYYY年MM月-YYYY年MM月
- 至今

注意（P-07）：日志中禁止打印简历文本内容。
"""

import re
from dataclasses import dataclass


@dataclass
class EducationEntry:
    """教育经历条目"""

    school: str | None = None
    degree: str | None = None
    major: str | None = None
    start_date: str | None = None
    end_date: str | None = None


DEGREE_KEYWORDS: dict[str, list[str]] = {
    "博士": ["博士", "博士研究生", "PhD", "Ph.D", "Doctor", "Doctorate", "博士后"],
    "硕士": [
        "硕士",
        "硕士研究生",
        "研究生",
        "Master",
        "M.S.",
        "MS",
        "M.A.",
        "MA",
        "MBA",
        "MEM",
        "MPA",
    ],
    "本科": ["本科", "学士", "Bachelor", "B.S.", "BS", "B.A.", "BA", "大学本科"],
    "大专": ["大专", "专科", "高职", "高专", "Associate", "Diploma", "College"],
    "高中": ["高中", "中专", "中职", "High School", "Senior High"],
}

SCHOOL_SUFFIXES = [
    "大学",
    "学院",
    "学校",
    "University",
    "College",
    "Institute",
    "Academy",
    "School",
    "理工大学",
    "师范大学",
    "医科大学",
    "农业大学",
    "林业大学",
    "财经大学",
    "政法大学",
    "民族大学",
    "工业大学",
    "科技大学",
    "交通大学",
    "航空航天大学",
    "邮电大学",
    "化工大学",
    "地质大学",
    "矿业大学",
    "石油大学",
    "海洋大学",
    "中医药大学",
]

DATE_PATTERNS = [
    (
        r"(\d{4})[\.\/\-](\d{1,2})\s*[-~至到]\s*(\d{4})[\.\/\-](\d{1,2})",
        "range_full",
    ),
    (
        r"(\d{4})[\.\/\-](\d{1,2})\s*[-~至到]\s*至今|现在|至今|Present|Now|Ongoing",
        "range_present",
    ),
    (
        r"(\d{4})年(\d{1,2})月\s*[-~至到]\s*(\d{4})年(\d{1,2})月",
        "range_full_cn",
    ),
    (
        r"(\d{4})年(\d{1,2})月\s*[-~至到]\s*至今|现在|至今",
        "range_present_cn",
    ),
    (r"(\d{4})\s*[-~至到]\s*(\d{4})", "year_range"),
    (r"(\d{4})年\s*[-~至到]\s*(\d{4})年", "year_range_cn"),
]

MAJOR_KEYWORDS = [
    "专业",
    "方向",
    "主修",
    "Major",
    "Specialty",
    "Discipline",
    "Field of Study",
]


class EducationExtractor:
    """教育背景提取器"""

    @staticmethod
    def extract(text: str) -> str:
        """从文本中提取教育背景信息

        Args:
            text: 教育章节的文本内容

        Returns:
            格式化的教育背景字符串
        """
        entries = EducationExtractor._parse_entries(text)
        if not entries:
            return text.strip()

        return EducationExtractor._format_entries(entries)

    @staticmethod
    def _parse_entries(text: str) -> list[EducationEntry]:
        """解析教育经历条目

        Args:
            text: 教育章节文本

        Returns:
            教育经历条目列表
        """
        lines = text.strip().split("\n")
        entries: list[EducationEntry] = []

        current_entry = EducationEntry()
        entry_started = False

        for line in lines:
            line = line.strip()
            if not line:
                if entry_started and EducationExtractor._is_entry_valid(current_entry):
                    entries.append(current_entry)
                current_entry = EducationEntry()
                entry_started = False
                continue

            entry_started = True

            if not current_entry.school:
                school = EducationExtractor._extract_school(line)
                if school:
                    current_entry.school = school

            if not current_entry.degree:
                degree = EducationExtractor._extract_degree(line)
                if degree:
                    current_entry.degree = degree

            if not current_entry.major:
                major = EducationExtractor._extract_major(line)
                if major:
                    current_entry.major = major

            if not current_entry.start_date or not current_entry.end_date:
                start_date, end_date = EducationExtractor._extract_dates(line)
                if start_date and not current_entry.start_date:
                    current_entry.start_date = start_date
                if end_date and not current_entry.end_date:
                    current_entry.end_date = end_date

        if entry_started and EducationExtractor._is_entry_valid(current_entry):
            entries.append(current_entry)

        return entries

    @staticmethod
    def _extract_school(line: str) -> str | None:
        """从一行文本中提取学校名称

        Args:
            line: 单行文本

        Returns:
            学校名称，未找到则返回 None
        """
        for suffix in SCHOOL_SUFFIXES:
            pattern = r"([\u4e00-\u9fa5A-Za-z\s]+?)" + re.escape(suffix)
            match = re.search(pattern, line)
            if match:
                school = match.group(0).strip()
                if len(school) >= 4:
                    return school

        return None

    @staticmethod
    def _extract_degree(line: str) -> str | None:
        """从一行文本中提取学历

        Args:
            line: 单行文本

        Returns:
            标准化的学历名称，未找到则返回 None
        """
        line_lower = line.lower()

        for degree, keywords in DEGREE_KEYWORDS.items():
            for kw in keywords:
                if kw.lower() in line_lower:
                    return degree

        return None

    @staticmethod
    def _extract_major(line: str) -> str | None:
        """从一行文本中提取专业

        Args:
            line: 单行文本

        Returns:
            专业名称，未找到则返回 None
        """
        for kw in MAJOR_KEYWORDS:
            pattern = kw + r"[：:]\s*([\u4e00-\u9fa5A-Za-z\s、,，/]+)"
            match = re.search(pattern, line)
            if match:
                major = match.group(1).strip()
                major = re.sub(r"[，,、/]+$", "", major).strip()
                if major:
                    return major

        return None

    @staticmethod
    def _extract_dates(line: str) -> tuple[str | None, str | None]:
        """从一行文本中提取起止时间

        Args:
            line: 单行文本

        Returns:
            (开始时间, 结束时间) 元组
        """
        for pattern, pattern_type in DATE_PATTERNS:
            match = re.search(pattern, line)
            if match:
                if pattern_type in ("range_full", "range_full_cn"):
                    start = f"{match.group(1)}.{match.group(2).zfill(2)}"
                    end = f"{match.group(3)}.{match.group(4).zfill(2)}"
                    return start, end
                if pattern_type in ("range_present", "range_present_cn"):
                    start = f"{match.group(1)}.{match.group(2).zfill(2)}"
                    return start, "至今"
                if pattern_type in ("year_range", "year_range_cn"):
                    return match.group(1), match.group(2)

        return None, None

    @staticmethod
    def _is_entry_valid(entry: EducationEntry) -> bool:
        """判断教育经历条目是否有效

        Args:
            entry: 教育经历条目

        Returns:
            是否有效
        """
        return bool(entry.school or entry.degree or entry.major)

    @staticmethod
    def _format_entries(entries: list[EducationEntry]) -> str:
        """将教育经历条目格式化为字符串

        Args:
            entries: 教育经历条目列表

        Returns:
            格式化的教育背景字符串
        """
        formatted: list[str] = []

        for entry in entries:
            parts: list[str] = []

            if entry.start_date and entry.end_date:
                parts.append(f"{entry.start_date} - {entry.end_date}")

            if entry.school:
                parts.append(entry.school)

            if entry.degree:
                parts.append(entry.degree)

            if entry.major:
                parts.append(entry.major)

            if parts:
                formatted.append(" | ".join(parts))

        return "\n".join(formatted)
