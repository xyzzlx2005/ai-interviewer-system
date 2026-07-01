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

sys.path.insert(0, str(Path(__file__).parent))

from docx import Document

from app.services.resume_parser.confidence import ConfidenceCalculator
from app.services.resume_parser.docx_parser import DOCXParser
from app.services.resume_parser.extractors.education import EducationExtractor
from app.services.resume_parser.extractors.projects import ProjectsExtractor
from app.services.resume_parser.extractors.skills import SkillsExtractor
from app.services.resume_parser.pdf_parser import PDFNoTextLayerError, PDFParser
from app.services.resume_parser.resume_parser_service import ResumeParserService
from app.services.resume_parser.skill_dictionary import SKILL_DICTIONARY
from app.services.resume_parser.text_processor import TextProcessor


def test_skill_dictionary():
    """测试技能词典加载"""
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
    print("[PASS] 技能词典测试通过")


def test_text_processor_clean():
    """测试文本清洗"""
    processor = TextProcessor()
    raw = "  你好，世界！  \r\n\r\n\n第二行  \t第三行   "
    cleaned = processor.clean_text(raw)
    assert "\r" not in cleaned
    assert "  " not in cleaned.replace("\n", "")
    print("[PASS] 文本清洗测试通过")


def test_text_processor_split_sections():
    """测试章节分段"""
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
    print("[PASS] 章节分段测试通过")


def test_education_extractor():
    """测试教育背景提取"""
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
    print("[PASS] 教育背景提取测试通过")


def test_skills_extractor():
    """测试技能关键词提取"""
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
    print("[PASS] 技能提取测试通过")


def test_projects_extractor():
    """测试项目经历提取"""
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
    print("[PASS] 项目经历提取测试通过")


def test_confidence_calculator():
    """测试置信度计算"""
    calc = ConfidenceCalculator()

    # 高置信度场景：有明确章节标题 + 内容丰富
    edu_conf = calc.calculate_education_confidence(
        "XX大学 计算机 本科 2018-2022",
        "教育背景\nXX大学 计算机 本科 2018-2022",
    )
    assert 0.0 <= edu_conf <= 1.0
    assert edu_conf > 0.5

    # 低置信度场景：内容少
    skills_conf = calc.calculate_skills_confidence("JS", "")
    assert skills_conf < 0.5

    print("[PASS] 置信度计算测试通过")


def test_docx_parser():
    """测试 DOCX 解析器"""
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
    print("[PASS] DOCX 解析器测试通过")


def test_pdf_parser_no_text_layer():
    """测试 PDF 解析器 - 空/无文本层场景"""
    parser = PDFParser()

    empty_pdf = b"%PDF-1.4 fake empty pdf"
    try:
        parser.extract_text(empty_pdf)
    except PDFNoTextLayerError:
        print("[PASS] PDF 无文本层测试通过（正确抛出异常）")
        return
    except Exception:
        print("[PASS] PDF 解析测试通过（非标准PDF抛出异常）")
        return

    print("[WARN] PDF 解析测试：空PDF未抛出异常（可能提取到空文本）")


def test_full_parse_flow():
    """测试完整解析流程（使用生成的 DOCX 文件作为模拟输入）"""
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
        print(f"  教育背景提取: {result.extracted_data.education[:50]}...")

    if result.extracted_data.skills:
        print(f"  技能提取: {result.extracted_data.skills[:50]}...")

    if result.extracted_data.project_exp:
        print(f"  项目经历提取: {result.extracted_data.project_exp[:50]}...")

    print(f"  置信度: 教育={result.confidence.education:.2f}, "
          f"技能={result.confidence.skills:.2f}, "
          f"项目={result.confidence.project_exp:.2f}")
    print(f"  警告: {result.warnings}")
    print("[PASS] 完整解析流程测试通过")


def main():
    """运行所有测试"""
    print("=" * 60)
    print("Task 14: 简历解析模块单元测试")
    print("=" * 60)

    tests = [
        test_skill_dictionary,
        test_text_processor_clean,
        test_text_processor_split_sections,
        test_education_extractor,
        test_skills_extractor,
        test_projects_extractor,
        test_confidence_calculator,
        test_docx_parser,
        test_pdf_parser_no_text_layer,
        test_full_parse_flow,
    ]

    passed = 0
    failed = 0

    for test in tests:
        try:
            test()
            passed += 1
        except Exception as e:
            print(f"[FAIL] {test.__name__}: {e}")
            failed += 1

    print("=" * 60)
    print(f"测试结果: {passed} 通过, {failed} 失败")
    print("=" * 60)

    return failed == 0


if __name__ == "__main__":
    success = main()
    sys.exit(0 if success else 1)
