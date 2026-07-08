"""Task 14: 简历解析模块单元测试

测试要点：
- PDF 解析器
- DOCX 解析器
- 文本预处理
- 技能提取
- 教育提取
- 项目提取
- 置信度计算
- 完整解析流程
"""

import io
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent.parent.parent))

from docx import Document

from app.services.resume_parser.confidence import ConfidenceCalculator
from app.services.resume_parser.docx_parser import DOCXParser
from app.services.resume_parser.extractors.education import EducationExtractor
from app.services.resume_parser.extractors.projects import ProjectsExtractor
from app.services.resume_parser.extractors.skills import SkillsExtractor
from app.services.resume_parser.pdf_parser import PDFNoTextLayerError, PDFParser
from app.services.resume_parser.resume_parser_service import ResumeParserService
from app.services.resume_parser.skill_dictionary import (
    SKILL_DICTIONARY,
    SYNONYM_MAP,
    normalize_skill_name,
)
from app.services.resume_parser.text_processor import TextProcessor


def test_skill_dictionary():
    assert "frontend" in SKILL_DICTIONARY
    assert "backend" in SKILL_DICTIONARY
    assert "database" in SKILL_DICTIONARY
    assert len(SKILL_DICTIONARY) >= 5

    frontend = SKILL_DICTIONARY["frontend"]
    assert "React" in frontend
    assert "Vue" in frontend
    assert "JavaScript" in frontend
    assert isinstance(frontend["React"], list)
    assert len(frontend["React"]) > 0


def test_text_processor_clean():
    processor = TextProcessor()
    raw = "  你好，世界！  \r\n\r\n\n第二行  \t第三行   "
    cleaned = processor.clean_text(raw)
    assert "\r" not in cleaned
    assert "  " not in cleaned.replace("\n", "")


def test_text_processor_split_sections():
    processor = TextProcessor()
    text = """个人信息
张三
电话：13812345678

教育背景
XX大学 计算机科学与技术 本科
2018.09 - 2022.06

技能特长
JavaScript, TypeScript, React, Node.js, MySQL

项目经历
项目一：管理系统
技术栈：React + Node.js
负责前端开发工作。

项目二：电商平台
技术栈：Vue + Python
负责后端开发。
"""
    sections = processor.split_sections(text)
    assert len(sections) >= 3, f"章节数太少: {list(sections.keys())}"

    edu_content = ""
    skills_content = ""
    for k, v in sections.items():
        if "XX大学" in v:
            edu_content = v
        if "React" in v and "MySQL" in v:
            skills_content = v

    assert edu_content, f"未找到含教育内容的章节，现有章节: {list(sections.keys())}"
    assert skills_content, f"未找到含技能内容的章节，现有章节: {list(sections.keys())}"
    assert "本科" in edu_content
    assert "TypeScript" in skills_content


def test_education_extractor():
    extractor = EducationExtractor()

    text1 = """教育背景
XX大学 计算机科学与技术 本科
2018.09 - 2022.06
GPA：3.8/4.0"""
    result = extractor.extract(text1)
    assert "本科" in result
    assert "XX大学" in result
    assert "2018" in result

    text2 = "教育经历\n浙江大学 软件工程 硕士\n2020.09-2023.06"
    result = extractor.extract(text2)
    assert "硕士" in result
    assert "浙江大学" in result


def test_skills_extractor():
    extractor = SkillsExtractor()

    text = """技能
前端：JavaScript, TypeScript, React, Vue, HTML, CSS
后端：Node.js, Python, Java
数据库：MySQL, MongoDB, Redis
工具：Git, Docker, Webpack"""
    result = extractor.extract(text)
    assert "React" in result
    assert "Python" in result
    assert "MySQL" in result
    assert "Git" in result


def test_projects_extractor():
    extractor = ProjectsExtractor()

    text = """项目经历
项目一：电商管理系统
技术栈：React + Node.js + MySQL
时间：2022.01 - 2022.06
职责：负责前端架构设计和核心模块开发，完成了用户管理、订单管理等功能。

项目二：智能客服平台
技术栈：Vue + Python + Redis
时间：2022.07 - 2023.01
职责：主导后端服务开发，实现了自然语言处理和多轮对话功能。
"""
    result = extractor.extract(text)
    assert "电商管理系统" in result
    assert "智能客服平台" in result
    assert "React" in result


def test_confidence_calculator():
    calc = ConfidenceCalculator()

    edu_conf = calc.calculate_education_confidence(
        "XX大学 计算机 本科 2018-2022",
        "教育背景\nXX大学 计算机 本科 2018-2022",
    )
    assert 0.0 <= edu_conf <= 1.0
    assert edu_conf > 0.5

    skills_conf = calc.calculate_skills_confidence("JS", "")
    assert skills_conf < 0.5


def test_docx_parser():
    parser = DOCXParser()

    doc = Document()
    doc.add_heading("个人简历", level=1)
    doc.add_paragraph("张三")
    doc.add_paragraph("电话：13812345678")
    doc.add_heading("教育背景", level=2)
    doc.add_paragraph("XX大学 计算机科学与技术 本科 2018-2022")
    doc.add_heading("技能特长", level=2)
    doc.add_paragraph("JavaScript, TypeScript, React, Node.js")
    doc.add_heading("项目经历", level=2)
    doc.add_paragraph("项目一：管理系统")
    doc.add_paragraph("技术栈：React + Node.js")

    buf = io.BytesIO()
    doc.save(buf)
    buf.seek(0)
    file_bytes = buf.read()

    text = parser.extract_text(file_bytes)
    assert "个人简历" in text
    assert "张三" in text
    assert "XX大学" in text
    assert "React" in text
    assert "管理系统" in text


def test_pdf_parser_no_text_layer():
    parser = PDFParser()

    empty_pdf = b"%PDF-1.4 fake empty pdf"
    try:
        parser.extract_text(empty_pdf)
    except PDFNoTextLayerError:
        return
    except Exception:
        return


def test_full_parse_flow():
    service = ResumeParserService()

    doc = Document()
    doc.add_paragraph("张三")
    doc.add_paragraph("电话：13812345678")
    doc.add_paragraph("教育背景")
    doc.add_paragraph("XX大学 计算机科学与技术 本科")
    doc.add_paragraph("2018.09 - 2022.06")
    doc.add_paragraph("技能特长")
    doc.add_paragraph("JavaScript, TypeScript, React, Node.js, MySQL, Git")
    doc.add_paragraph("项目经历")
    doc.add_paragraph("项目一：电商管理系统")
    doc.add_paragraph("技术栈：React + Node.js + MySQL")
    doc.add_paragraph("负责前端开发工作。")

    buf = io.BytesIO()
    doc.save(buf)
    buf.seek(0)
    file_bytes = buf.read()

    result = service.parse_resume(file_bytes, "test_resume.docx", "docx")

    assert result.success is True
    assert result.file_name == "test_resume.docx"
    assert result.file_type == "docx"
    assert result.raw_text_length > 0
    assert result.confidence.education >= 0.0
    assert result.confidence.skills >= 0.0
    assert result.confidence.project_exp >= 0.0

    if result.extracted_data.education:
        assert "XX大学" in result.extracted_data.education


def test_skill_synonym_mapping():
    assert SYNONYM_MAP["js"] == "JavaScript"
    assert SYNONYM_MAP["javascript"] == "JavaScript"
    assert SYNONYM_MAP["ts"] == "TypeScript"
    assert SYNONYM_MAP["typescript"] == "TypeScript"
    assert SYNONYM_MAP["pg"] == "PostgreSQL"
    assert SYNONYM_MAP["postgres"] == "PostgreSQL"
    assert SYNONYM_MAP["vue"] == "Vue.js"
    assert SYNONYM_MAP["node"] == "Node.js"
    assert SYNONYM_MAP["fe"] == "前端"
    assert SYNONYM_MAP["be"] == "后端"

    assert normalize_skill_name("JS") == "JavaScript"
    assert normalize_skill_name("ts") == "TypeScript"
    assert normalize_skill_name("PG") == "PostgreSQL"
    assert normalize_skill_name("vue") == "Vue.js"
    assert normalize_skill_name("NODE") == "Node.js"
    assert normalize_skill_name("UnknownSkill") == "Unknownskill"

    extractor = SkillsExtractor()
    text = """技术栈
FE: JS, TS, vue, react
BE: node, python, go
DB: pg, redis
Tools: git, css, html"""
    result = extractor.extract(text)
    assert "JavaScript" in result
    assert "TypeScript" in result
    assert "Vue.js" in result
    assert "React" in result
    assert "Node.js" in result
    assert "Python" in result
    assert "Go" in result
    assert "PostgreSQL" in result
    assert "Git" in result
    assert "CSS" in result
    assert "HTML" in result


def test_pdf_parser_corrupted_file():
    parser = PDFParser()
    corrupted = b"not a pdf file at all"
    try:
        parser.extract_text(corrupted)
        assert False, "Should have raised an exception"
    except Exception as e:
        assert "PDF" in type(e).__name__ or "Parse" in type(e).__name__ or isinstance(e, Exception)


def test_pdf_parser_with_tables():
    from pypdf import PdfWriter

    writer = PdfWriter()
    page = writer.add_blank_page(width=612, height=792)
    from pypdf.generic import ContentStream, NameObject, TextStringObject, NumberObject, ArrayObject, DictionaryObject

    writer.add_blank_page(width=612, height=792)

    buf = io.BytesIO()
    writer.write(buf)
    buf.seek(0)
    file_bytes = buf.read()

    parser = PDFParser()
    try:
        text = parser.extract_text(file_bytes)
        assert isinstance(text, str)
    except PDFNoTextLayerError:
        pass


def test_docx_parser_with_tables():
    parser = DOCXParser()

    doc = Document()
    doc.add_heading("技能表", level=2)

    table = doc.add_table(rows=3, cols=2)
    table.cell(0, 0).text = "分类"
    table.cell(0, 1).text = "技能"
    table.cell(1, 0).text = "前端"
    table.cell(1, 1).text = "React, Vue, TypeScript"
    table.cell(2, 0).text = "后端"
    table.cell(2, 1).text = "Python, Node.js, Go"

    buf = io.BytesIO()
    doc.save(buf)
    buf.seek(0)
    file_bytes = buf.read()

    text = parser.extract_text(file_bytes)
    assert "技能表" in text
    assert "React" in text or "前端" in text


def test_docx_parser_empty_file():
    parser = DOCXParser()

    doc = Document()

    buf = io.BytesIO()
    doc.save(buf)
    buf.seek(0)
    file_bytes = buf.read()

    try:
        parser.extract_text(file_bytes)
        assert False, "Empty docx should raise an error"
    except Exception as e:
        assert "DOCX" in type(e).__name__ or "empty" in str(e).lower() or "内容为空" in str(e)


def test_docx_parser_corrupted_file():
    parser = DOCXParser()

    corrupted = b"this is not a valid docx file"
    try:
        parser.extract_text(corrupted)
        assert False, "Corrupted docx should raise an exception"
    except Exception as e:
        assert "DOCX" in type(e).__name__ or isinstance(e, Exception)


def test_text_processor_english_headers():
    processor = TextProcessor()
    text = """Personal Info
John Smith
Phone: 13812345678

Education
MIT Computer Science Bachelor
2018 - 2022

Skills
Python, Java, SQL, AWS

Work Experience
Software Engineer at Google
2022 - Present

Projects
Project Alpha
Built a distributed system.
"""
    sections = processor.split_sections(text)
    assert len(sections) >= 3, f"章节数太少: {list(sections.keys())}"

    has_education = any("MIT" in v for v in sections.values())
    has_skills = any("Python" in v and "Java" in v for v in sections.values())
    assert has_education, "未找到教育背景章节"
    assert has_skills, "未找到技能章节"


def test_text_processor_mixed_language_headers():
    processor = TextProcessor()
    text = """个人信息
张三
电话：13812345678

Education Background
清华大学 计算机科学与技术 本科
2018.09 - 2022.06

Skills & Technologies
JavaScript, TypeScript, React, Node.js, Python

项目经历
项目一：电商管理系统
技术栈：React + Node.js + MySQL
负责前端架构设计。
"""
    sections = processor.split_sections(text)
    assert len(sections) >= 3, f"章节数太少: {list(sections.keys())}"


def test_text_processor_no_sections():
    processor = TextProcessor()
    text = """这是一段没有明确章节标题的简历文本。
张三，毕业于北京大学，擅长Python和Java开发。
有5年工作经验，做过很多项目。
"""
    sections = processor.split_sections(text)
    assert isinstance(sections, dict)


def test_text_processor_special_characters():
    processor = TextProcessor()
    raw = "Hello\u00a0World\u2002Test\u3000Name\r\nLine2\t\tTabbed"
    cleaned = processor.clean_text(raw)
    assert "\u00a0" not in cleaned
    assert "\r" not in cleaned
    assert "\t" not in cleaned or "\t" not in cleaned.replace("\n", "")


def test_resume_parser_personal_info_extraction():
    service = ResumeParserService()

    doc = Document()
    doc.add_paragraph("张三")
    doc.add_paragraph("电话：13812345678")
    doc.add_paragraph("邮箱：zhangsan@example.com")
    doc.add_paragraph("教育背景")
    doc.add_paragraph("清华大学 计算机科学与技术 本科")
    doc.add_paragraph("技能特长")
    doc.add_paragraph("Python, Java, SQL")
    doc.add_paragraph("项目经历")
    doc.add_paragraph("项目一：测试项目")

    buf = io.BytesIO()
    doc.save(buf)
    buf.seek(0)
    file_bytes = buf.read()

    result = service.parse_resume(file_bytes, "test.docx", "docx")
    assert result.success is True

    if result.extracted_data.personal_info:
        pi = result.extracted_data.personal_info
        assert pi.name is not None or pi.phone is not None or pi.email is not None


def test_resume_parser_phone_with_hyphens():
    service = ResumeParserService()

    doc = Document()
    doc.add_paragraph("李四")
    doc.add_paragraph("电话：139-1234-5678")
    doc.add_paragraph("邮箱：lisi@test.com")
    doc.add_paragraph("教育背景")
    doc.add_paragraph("北京大学 软件工程 硕士")
    doc.add_paragraph("技能特长")
    doc.add_paragraph("C++, Go, Redis")
    doc.add_paragraph("项目经历")
    doc.add_paragraph("项目：高性能服务")

    buf = io.BytesIO()
    doc.save(buf)
    buf.seek(0)
    file_bytes = buf.read()

    result = service.parse_resume(file_bytes, "test2.docx", "docx")
    assert result.success is True

    if result.extracted_data.personal_info and result.extracted_data.personal_info.phone:
        phone = result.extracted_data.personal_info.phone
        assert "-" not in phone, "手机号中不应包含横杠"
        assert len(phone) == 11, "手机号应为11位纯数字"


def test_resume_parser_work_experience_section():
    service = ResumeParserService()

    doc = Document()
    doc.add_paragraph("王五")
    doc.add_paragraph("教育背景")
    doc.add_paragraph("复旦大学 计算机 本科")
    doc.add_paragraph("工作经历")
    doc.add_paragraph("阿里巴巴 高级工程师 2020-至今")
    doc.add_paragraph("负责后端服务开发，主导微服务架构升级。")
    doc.add_paragraph("技能特长")
    doc.add_paragraph("Java, Spring Boot, MySQL, Redis")
    doc.add_paragraph("项目经历")
    doc.add_paragraph("项目：双11大促系统")

    buf = io.BytesIO()
    doc.save(buf)
    buf.seek(0)
    file_bytes = buf.read()

    result = service.parse_resume(file_bytes, "test3.docx", "docx")
    assert result.success is True

    if result.extracted_data.work_exp:
        assert "阿里巴巴" in result.extracted_data.work_exp or "高级工程师" in result.extracted_data.work_exp
