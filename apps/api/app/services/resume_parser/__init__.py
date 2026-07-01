"""简历文件解析模块

提供 PDF/DOCX 简历文件的文本提取、结构化解析服务。

模块结构：
- pdf_parser: PDF 文本提取
- docx_parser: Word 文档文本提取
- text_processor: 文本预处理
- skill_dictionary: 技能关键词词典
- extractors.education: 教育背景提取
- extractors.skills: 技能关键词匹配
- extractors.projects: 项目经历提取
- confidence: 置信度计算
- resume_parser_service: 统一入口服务
"""

from app.services.resume_parser.resume_parser_service import ResumeParserService

__all__ = ["ResumeParserService"]
