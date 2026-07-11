"""简历解析统一入口服务

调度各子模块完成简历文件的完整解析流程：
1. 文件类型识别
2. 文本提取（PDF/DOCX）
3. 文本预处理和分段
4. 各字段结构化提取
5. 置信度计算

注意（P-07）：日志中禁止打印简历文本内容。
"""

import asyncio

from app.core.logging import logger
from app.schemas.resume import (
    ConfidenceScores,
    ExtractedData,
    ParseResumeResponse,
    PersonalInfo,
)
from app.services.resume_parser.confidence import ConfidenceCalculator
from app.services.resume_parser.docx_parser import DOCXParseError, DOCXParser
from app.services.resume_parser.extractors.education import EducationExtractor
from app.services.resume_parser.extractors.projects import ProjectsExtractor
from app.services.resume_parser.extractors.skills import SkillsExtractor
from app.services.resume_parser.pdf_parser import PDFNoTextLayerError, PDFParseError, PDFParser
from app.services.resume_parser.text_processor import TextProcessor


class ResumeParserService:
    """简历解析服务

    提供统一的简历文件解析入口，支持 PDF 和 DOCX 格式。
    """

    def __init__(self) -> None:
        """初始化简历解析服务"""
        self.pdf_parser = PDFParser()
        self.docx_parser = DOCXParser()
        self.text_processor = TextProcessor()
        self.skills_extractor = SkillsExtractor()
        self.education_extractor = EducationExtractor()
        self.projects_extractor = ProjectsExtractor()
        self.confidence_calculator = ConfidenceCalculator()

    def parse_resume(
        self,
        file_bytes: bytes,
        file_name: str,
        file_type: str,
    ) -> ParseResumeResponse:
        """解析简历文件

        Args:
            file_bytes: 文件字节数据
            file_name: 原始文件名
            file_type: 文件类型（pdf/docx）

        Returns:
            解析结果响应对象
        """
        warnings: list[str] = []

        try:
            raw_text = self._extract_text(file_bytes, file_type)
        except PDFNoTextLayerError as e:
            logger.warning(f"简历解析失败: PDF 无文本层, file_name={file_name}")
            return self._build_error_response(
                file_name=file_name,
                file_type=file_type,
                error_message=str(e),
                warnings=[str(e)],
            )
        except (PDFParseError, DOCXParseError) as e:
            logger.warning(
                f"简历解析失败: {type(e).__name__}, file_name={file_name}"
            )
            return self._build_error_response(
                file_name=file_name,
                file_type=file_type,
                error_message=str(e),
                warnings=[str(e)],
            )

        raw_text_length = len(raw_text)
        logger.info(
            f"简历文本提取完成, file_name={file_name}, "
            f"file_type={file_type}, length={raw_text_length}"
        )

        cleaned_text = self.text_processor.clean_text(raw_text)
        sections = self.text_processor.split_sections(cleaned_text)

        extracted_data = self._extract_structured_data(sections, cleaned_text)

        confidence = self._calculate_confidence(sections, extracted_data)

        if not sections.get("education"):
            warnings.append("未识别到教育背景章节")
        if not sections.get("skills"):
            warnings.append("未识别到技能章节")
        if not sections.get("projects"):
            warnings.append("未识别到项目经历章节")

        return ParseResumeResponse(
            success=True,
            file_name=file_name,
            file_type=file_type,
            raw_text_length=raw_text_length,
            extracted_data=extracted_data,
            confidence=confidence,
            warnings=warnings,
        )

    async def parse_resume_async(
        self,
        file_bytes: bytes,
        file_name: str,
        file_type: str,
    ) -> ParseResumeResponse:
        """异步解析简历文件

        使用 asyncio.to_thread 将同步解析任务卸载到线程池，
        避免阻塞事件循环。

        Args:
            file_bytes: 文件字节数据
            file_name: 原始文件名
            file_type: 文件类型（pdf/docx）

        Returns:
            解析结果响应对象
        """
        return await asyncio.to_thread(
            self.parse_resume,
            file_bytes,
            file_name,
            file_type,
        )

    def _extract_text(self, file_bytes: bytes, file_type: str) -> str:
        """根据文件类型提取文本

        Args:
            file_bytes: 文件字节数据
            file_type: 文件类型

        Returns:
            提取的原始文本

        Raises:
            PDFParseError: PDF 解析失败
            PDFNoTextLayerError: PDF 无文本层
            DOCXParseError: DOCX 解析失败
            ValueError: 不支持的文件类型
        """
        file_type_lower = file_type.lower().lstrip(".")

        if file_type_lower == "pdf":
            return self.pdf_parser.extract_text(file_bytes)

        if file_type_lower in ("docx", "doc"):
            return self.docx_parser.extract_text(file_bytes)

        raise ValueError(f"不支持的文件类型: {file_type}")

    def _extract_structured_data(
        self,
        sections: dict[str, str],
        full_text: str,
    ) -> ExtractedData:
        """提取结构化数据

        Args:
            sections: 分段后的章节文本
            full_text: 完整清洗后的文本

        Returns:
            提取的结构化数据
        """
        education_section = sections.get("education", "")
        skills_section = sections.get("skills", "")
        projects_section = sections.get("projects", "")
        work_section = sections.get("work", "")
        personal_section = sections.get("personal_info", "")
        header_section = sections.get("header", "")

        education_text = education_section or full_text
        skills_text = skills_section or full_text
        projects_text = projects_section or full_text
        work_text = work_section or ""
        personal_text = personal_section or header_section

        education = self.education_extractor.extract(education_text)
        skills = self.skills_extractor.extract(skills_text)
        project_exp = self.projects_extractor.extract(projects_text)

        personal_info = self._extract_personal_info(personal_text)

        return ExtractedData(
            education=education if education_section else None,
            skills=skills if (skills_section or skills) else None,
            project_exp=project_exp if projects_section else None,
            work_exp=work_text if work_section else None,
            personal_info=personal_info,
        )

    def _extract_personal_info(self, text: str) -> PersonalInfo | None:
        """提取个人基本信息

        Args:
            text: 个人信息章节文本

        Returns:
            个人信息对象，若无有效信息则返回 None
        """
        if not text:
            return None

        name = self._extract_name(text)
        phone = self._extract_phone(text)
        email = self._extract_email(text)

        if not any([name, phone, email]):
            return None

        return PersonalInfo(
            name=name,
            phone=phone,
            email=email,
        )

    @staticmethod
    def _extract_name(text: str) -> str | None:
        """从文本中提取姓名

        Args:
            text: 输入文本

        Returns:
            姓名，未找到则返回 None
        """
        import re

        lines = text.split("\n")
        for line in lines[:5]:
            line = line.strip()
            if 2 <= len(line) <= 6 and re.match(r"^[\u4e00-\u9fa5]{2,4}$", line):
                return line

        name_patterns = [
            r"姓名[：:]\s*([\u4e00-\u9fa5]{2,4})",
            r"Name[：:]\s*([A-Za-z\s]+)",
        ]
        for pattern in name_patterns:
            match = re.search(pattern, text)
            if match:
                return match.group(1).strip()

        return None

    @staticmethod
    def _extract_phone(text: str) -> str | None:
        """从文本中提取手机号

        Args:
            text: 输入文本

        Returns:
            手机号，未找到则返回 None
        """
        import re

        pattern = r"1[3-9]\d[\s\-]?\d{4}[\s\-]?\d{4}"
        match = re.search(pattern, text)
        if match:
            return re.sub(r"[\s\-]", "", match.group(0))

        return None

    @staticmethod
    def _extract_email(text: str) -> str | None:
        """从文本中提取邮箱

        Args:
            text: 输入文本

        Returns:
            邮箱地址，未找到则返回 None
        """
        import re

        pattern = r"[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}"
        match = re.search(pattern, text)
        if match:
            return match.group(0)

        return None

    def _calculate_confidence(
        self,
        sections: dict[str, str],
        extracted_data: ExtractedData,
    ) -> ConfidenceScores:
        """计算各字段提取置信度

        Args:
            sections: 分段后的章节文本
            extracted_data: 提取的结构化数据

        Returns:
            置信度评分对象
        """
        education_section = sections.get("education", "")
        skills_section = sections.get("skills", "")
        projects_section = sections.get("projects", "")

        education_confidence = (
            self.confidence_calculator.calculate_education_confidence(
                extracted_data.education or "",
                education_section,
            )
        )

        skills_confidence = self.confidence_calculator.calculate_skills_confidence(
            extracted_data.skills or "",
            skills_section,
        )

        project_exp_confidence = (
            self.confidence_calculator.calculate_projects_confidence(
                extracted_data.project_exp or "",
                projects_section,
            )
        )

        return ConfidenceScores(
            education=education_confidence,
            skills=skills_confidence,
            project_exp=project_exp_confidence,
        )

    @staticmethod
    def _build_error_response(
        file_name: str,
        file_type: str,
        error_message: str,
        warnings: list[str],
    ) -> ParseResumeResponse:
        """构建解析失败的响应

        Args:
            file_name: 文件名
            file_type: 文件类型
            error_message: 错误信息
            warnings: 警告列表

        Returns:
            解析失败响应
        """
        return ParseResumeResponse(
            success=False,
            file_name=file_name,
            file_type=file_type,
            raw_text_length=0,
            extracted_data=ExtractedData(
                education=None,
                skills=None,
                project_exp=None,
                work_exp=None,
                personal_info=None,
            ),
            confidence=ConfidenceScores(
                education=0.0,
                skills=0.0,
                project_exp=0.0,
            ),
            warnings=warnings,
        )
