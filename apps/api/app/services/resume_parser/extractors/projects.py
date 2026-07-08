"""项目经历提取器

从简历文本中提取项目经历信息。

注意（P-07）：日志中禁止打印简历文本内容。
"""

import re
from dataclasses import dataclass


@dataclass
class ProjectEntry:
    """项目经历条目"""

    name: str | None = None
    role: str | None = None
    time: str | None = None
    description: str | None = None


ROLE_KEYWORDS = [
    "项目负责人",
    "负责人",
    "核心开发",
    "开发工程师",
    "前端开发",
    "后端开发",
    "全栈开发",
    "项目经理",
    "技术负责人",
    "架构师",
    "主程",
    "组长",
    "Team Lead",
    "Lead Developer",
    "Full Stack",
    "Frontend",
    "Backend",
    "Developer",
    "Engineer",
    "Architect",
    "Manager",
]

PROJECT_NAME_INDICATORS = [
    "项目名称",
    "项目名",
    "Project Name",
    "项目：",
    "项目:",
]


class ProjectsExtractor:
    """项目经历提取器"""

    @staticmethod
    def extract(text: str) -> str:
        """从文本中提取项目经历

        Args:
            text: 项目经历章节的文本内容

        Returns:
            格式化的项目经历字符串
        """
        entries = ProjectsExtractor._parse_entries(text)
        if not entries:
            return text.strip()

        return ProjectsExtractor._format_entries(entries)

    @staticmethod
    def _parse_entries(text: str) -> list[ProjectEntry]:
        """解析项目经历条目

        通过空行分隔或项目标题识别项目条目。

        Args:
            text: 项目经历章节文本

        Returns:
            项目经历条目列表
        """
        lines = text.strip().split("\n")
        entries: list[ProjectEntry] = []

        blocks = ProjectsExtractor._split_blocks(lines)

        for block in blocks:
            entry = ProjectsExtractor._parse_block(block)
            if entry.name or entry.description:
                entries.append(entry)

        return entries

    @staticmethod
    def _split_blocks(lines: list[str]) -> list[list[str]]:
        """将文本行分割为项目块

        通过空行或项目标题行分隔。

        Args:
            lines: 文本行列表

        Returns:
            项目块列表，每个块是行的列表
        """
        blocks: list[list[str]] = []
        current_block: list[str] = []

        for line in lines:
            line = line.strip()
            if not line:
                if current_block:
                    blocks.append(current_block)
                    current_block = []
                continue

            if ProjectsExtractor._is_project_title_line(line) and current_block:
                blocks.append(current_block)
                current_block = [line]
            else:
                current_block.append(line)

        if current_block:
            blocks.append(current_block)

        return blocks

    @staticmethod
    def _is_project_title_line(line: str) -> bool:
        """判断一行是否为项目标题行

        Args:
            line: 单行文本

        Returns:
            是否为项目标题
        """
        for indicator in PROJECT_NAME_INDICATORS:
            if indicator in line:
                return True

        date_pattern = r"\d{4}[\./\-年]\d{0,2}[\./\-月]*\s*[-~至到]"
        if re.search(date_pattern, line):
            return False

        if len(line) < 30 and not line.startswith("•") and not line.startswith("-"):
            has_role = any(role.lower() in line.lower() for role in ROLE_KEYWORDS)
            if has_role:
                return True

        return False

    @staticmethod
    def _parse_block(block: list[str]) -> ProjectEntry:
        """解析一个项目块

        Args:
            block: 项目块的行列表

        Returns:
            项目经历条目
        """
        entry = ProjectEntry()

        if not block:
            return entry

        first_line = block[0]
        entry.name = ProjectsExtractor._extract_project_name(first_line)
        entry.role = ProjectsExtractor._extract_role(first_line)
        entry.time = ProjectsExtractor._extract_time(first_line)

        if len(block) > 1:
            desc_lines = block[1:]
            desc_lines = [
                line.lstrip("•").lstrip("-").lstrip("·").strip()
                for line in desc_lines
            ]
            entry.description = "\n".join(desc_lines).strip()

        if not entry.description and entry.name and len(block) == 1:
            entry.description = entry.name

        return entry

    @staticmethod
    def _extract_project_name(line: str) -> str | None:
        """从行中提取项目名称

        Args:
            line: 文本行

        Returns:
            项目名称
        """
        for indicator in PROJECT_NAME_INDICATORS:
            if indicator in line:
                idx = line.find(indicator) + len(indicator)
                name = line[idx:].strip()
                name = re.split(r"[：:|/]", name, maxsplit=1)[0].strip()
                if name:
                    return name

        parts = re.split(r"[\s|｜]+", line, maxsplit=3)
        if parts:
            first_part = parts[0].strip()
            if first_part and not ProjectsExtractor._looks_like_date(first_part):
                return first_part

        return line.strip()

    @staticmethod
    def _extract_role(line: str) -> str | None:
        """从行中提取角色

        Args:
            line: 文本行

        Returns:
            角色名称
        """
        line_lower = line.lower()
        for role in ROLE_KEYWORDS:
            if role.lower() in line_lower:
                return role

        return None

    @staticmethod
    def _extract_time(line: str) -> str | None:
        """从行中提取时间

        Args:
            line: 文本行

        Returns:
            时间范围字符串
        """
        date_patterns = [
            r"\d{4}[\.\/\-]\d{1,2}\s*[-~至到]\s*(?:\d{4}[\.\/\-]\d{1,2}|至今|现在)",
            r"\d{4}年\d{1,2}月\s*[-~至到]\s*(?:\d{4}年\d{1,2}月|至今|现在)",
            r"\d{4}\s*[-~至到]\s*(?:\d{4}|至今|现在)",
        ]

        for pattern in date_patterns:
            match = re.search(pattern, line)
            if match:
                return match.group(0).strip()

        return None

    @staticmethod
    def _looks_like_date(text: str) -> bool:
        """判断文本是否看起来像日期

        Args:
            text: 文本

        Returns:
            是否像日期
        """
        return bool(re.match(r"^\d{2,4}[\.\/\-年]", text.strip()))

    @staticmethod
    def _format_entries(entries: list[ProjectEntry]) -> str:
        """将项目经历条目格式化为字符串

        Args:
            entries: 项目经历条目列表

        Returns:
            格式化的项目经历字符串
        """
        formatted: list[str] = []

        for entry in entries:
            parts: list[str] = []

            if entry.name:
                parts.append(entry.name)

            if entry.role:
                parts.append(f"({entry.role})")

            if entry.time:
                parts.append(f"[{entry.time}]")

            header = " ".join(parts) if parts else "项目经历"

            if entry.description:
                formatted.append(f"{header}\n{entry.description}")
            else:
                formatted.append(header)

        return "\n\n".join(formatted)
