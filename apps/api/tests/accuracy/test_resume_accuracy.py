"""Task 14 简历解析准确率验证脚本（S-01 验收）

验收标准：
- PDF 文本提取准确率 ≥ 90%
- 关键词抽取准确率 ≥ 80%

本脚本生成 10 份样本简历（5 PDF + 5 DOCX），
对每份样本预定义期望关键词，运行解析器后计算准确率。
"""

import io
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent.parent.parent))

from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.lib.units import cm
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.platypus import Paragraph, SimpleDocTemplate, Spacer

from app.services.resume_parser.docx_parser import DOCXParser
from app.services.resume_parser.pdf_parser import PDFParser
from app.services.resume_parser.resume_parser_service import ResumeParserService

# ========== 注册中文字体 ==========

def _register_chinese_font() -> str | None:
    """尝试注册系统中文字体，返回字体名"""
    font_candidates = [
        ("SimSun", "C:\\Windows\\Fonts\\simsun.ttc"),
        ("MSYH", "C:\\Windows\\Fonts\\msyh.ttc"),
        ("SimHei", "C:\\Windows\\Fonts\\simhei.ttf"),
        ("DengXian", "C:\\Windows\\Fonts\\Deng.ttf"),
    ]
    for font_name, font_path in font_candidates:
        try:
            if Path(font_path).exists():
                pdfmetrics.registerFont(TTFont(font_name, font_path))
                return font_name
        except Exception:
            continue
    return None


CHINESE_FONT = _register_chinese_font()


# ========== 样本简历定义 ==========

SAMPLES = [
    # 1. 前端工程师（DOCX）- 标准中文结构
    {
        "id": 1,
        "format": "docx",
        "name": "前端工程师_标准中文.docx",
        "content": {
            "title": "个人简历",
            "sections": [
                ("heading2", "个人信息"),
                ("paragraph", "张三"),
                ("paragraph", "电话：13812345678"),
                ("paragraph", "邮箱：zhangsan@example.com"),
                ("heading2", "教育背景"),
                ("paragraph", "清华大学 计算机科学与技术 本科"),
                ("paragraph", "2018.09 - 2022.06"),
                ("heading2", "技能特长"),
                ("paragraph", "前端：JavaScript, TypeScript, React, Vue, HTML, CSS"),
                ("paragraph", "工具：Git, Webpack, Docker"),
                ("heading2", "项目经历"),
                ("paragraph", "项目一：电商管理平台"),
                ("paragraph", "技术栈：React + TypeScript + Node.js"),
                ("paragraph", "负责前端架构设计和核心模块开发。"),
            ],
        },
        "expected_skills": ["JavaScript", "TypeScript", "React", "Vue", "Git", "Docker"],
        "expected_text_keywords": ["张三", "清华大学", "电商管理平台"],
    },
    # 2. 后端工程师（PDF）- 标准中文结构
    {
        "id": 2,
        "format": "pdf",
        "name": "后端工程师_标准中文.pdf",
        "content": {
            "title": "个人简历",
            "sections": [
                ("paragraph", "李四"),
                ("paragraph", "电话：139-8765-4321"),
                ("paragraph", "邮箱：lisi@test.com"),
                ("heading2", "教育背景"),
                ("paragraph", "北京大学 软件工程 硕士"),
                ("paragraph", "2019.09 - 2022.06"),
                ("heading2", "技能特长"),
                ("paragraph", "后端：Python, Java, Go, Node.js"),
                ("paragraph", "数据库：MySQL, PostgreSQL, Redis"),
                ("paragraph", "工具：Git, Docker, Kubernetes"),
                ("heading2", "项目经历"),
                ("paragraph", "项目：分布式微服务系统"),
                ("paragraph", "技术栈：Python + PostgreSQL + Redis"),
                ("paragraph", "负责后端服务架构设计和性能优化。"),
            ],
        },
        "expected_skills": ["Python", "Java", "Go", "Node.js", "MySQL", "PostgreSQL", "Redis", "Git", "Docker"],
        "expected_text_keywords": ["李四", "北京大学", "微服务"],
    },
    # 3. 产品经理（PDF）- 英文结构
    {
        "id": 3,
        "format": "pdf",
        "name": "产品经理_英文.pdf",
        "content": {
            "title": "Resume",
            "sections": [
                ("paragraph", "Wang Wu"),
                ("paragraph", "Phone: 13712345678"),
                ("paragraph", "Email: wangwu@email.com"),
                ("heading2", "Education"),
                ("paragraph", "Fudan University Business Administration Bachelor"),
                ("paragraph", "2016.09 - 2020.06"),
                ("heading2", "Skills"),
                ("paragraph", "Tools: Excel, SQL, Python, Tableau"),
                ("paragraph", "Methods: Agile, Scrum, User Research"),
                ("heading2", "Projects"),
                ("paragraph", "Project: User Growth Platform"),
                ("paragraph", "Tech: Python + SQL"),
                ("paragraph", "Led product design and data-driven growth strategy."),
            ],
        },
        "expected_skills": ["Python", "SQL"],
        "expected_text_keywords": ["Wang Wu", "Fudan", "Growth"],
    },
    # 4. 软件测试工程师（DOCX）- 中英混合
    {
        "id": 4,
        "format": "docx",
        "name": "测试工程师_中英混合.docx",
        "content": {
            "title": "个人简历",
            "sections": [
                ("heading2", "个人信息"),
                ("paragraph", "赵六"),
                ("paragraph", "电话：136-1111-2222"),
                ("paragraph", "Email: zhaoliu@test.com"),
                ("heading2", "Education Background"),
                ("paragraph", "浙江大学 计算机科学 本科"),
                ("paragraph", "2017.09 - 2021.06"),
                ("heading2", "Skills & Technologies"),
                ("paragraph", "测试：Selenium, JMeter, Postman"),
                ("paragraph", "编程：Python, Java"),
                ("paragraph", "工具：Git, Jenkins, Docker"),
                ("heading2", "项目经历"),
                ("paragraph", "项目：自动化测试平台"),
                ("paragraph", "技术栈：Python + Selenium + Docker"),
                ("paragraph", "搭建 CI/CD 自动化测试流水线。"),
            ],
        },
        "expected_skills": ["Python", "Java", "Git", "Docker"],
        "expected_text_keywords": ["赵六", "浙江大学", "自动化测试"],
    },
    # 5. 数据分析师（DOCX）- 简洁结构
    {
        "id": 5,
        "format": "docx",
        "name": "数据分析师_简洁.docx",
        "content": {
            "title": "简历",
            "sections": [
                ("paragraph", "孙七"),
                ("paragraph", "13500001111"),
                ("paragraph", "sunqi@data.com"),
                ("paragraph", "教育背景"),
                ("paragraph", "中山大学 统计学 本科 2016-2020"),
                ("paragraph", "技能特长"),
                ("paragraph", "Python, SQL, R, Tableau, Excel"),
                ("paragraph", "项目经历"),
                ("paragraph", "项目：用户行为分析系统"),
                ("paragraph", "使用 Python 和 SQL 进行数据清洗和分析。"),
            ],
        },
        "expected_skills": ["Python", "SQL"],
        "expected_text_keywords": ["孙七", "中山大学", "行为分析"],
    },
    # 6. DevOps 工程师（PDF）- 含工具链
    {
        "id": 6,
        "format": "pdf",
        "name": "DevOps工程师_工具链.pdf",
        "content": {
            "title": "个人简历",
            "sections": [
                ("paragraph", "周八"),
                ("paragraph", "电话：134-2222-3333"),
                ("paragraph", "邮箱：zhouba@devops.com"),
                ("heading2", "教育背景"),
                ("paragraph", "华中科技大学 计算机科学与技术 本科"),
                ("paragraph", "2015.09 - 2019.06"),
                ("heading2", "技能特长"),
                ("paragraph", "运维：Linux, Docker, Kubernetes, Jenkins"),
                ("paragraph", "编程：Python, Go, Shell"),
                ("paragraph", "数据库：MySQL, Redis"),
                ("heading2", "项目经历"),
                ("paragraph", "项目：云原生 CI/CD 平台"),
                ("paragraph", "技术栈：Docker + Kubernetes + Python"),
                ("paragraph", "构建容器化部署和自动化发布系统。"),
            ],
        },
        "expected_skills": ["Python", "Go", "MySQL", "Redis", "Git", "Docker"],
        "expected_text_keywords": ["周八", "华中科技", "CI/CD"],
    },
    # 7. 全栈工程师（DOCX）- 含工作经历
    {
        "id": 7,
        "format": "docx",
        "name": "全栈工程师_含工作经历.docx",
        "content": {
            "title": "个人简历",
            "sections": [
                ("heading2", "个人信息"),
                ("paragraph", "吴九"),
                ("paragraph", "电话：133-3333-4444"),
                ("paragraph", "邮箱：wujiu@fullstack.com"),
                ("heading2", "教育背景"),
                ("paragraph", "南京大学 软件工程 硕士"),
                ("paragraph", "2018.09 - 2021.06"),
                ("heading2", "工作经历"),
                ("paragraph", "字节跳动 高级全栈工程师 2021-至今"),
                ("paragraph", "负责核心业务系统的前后端开发和架构设计。"),
                ("heading2", "技能特长"),
                ("paragraph", "前端：React, Vue, TypeScript"),
                ("paragraph", "后端：Python, Node.js, Java"),
                ("paragraph", "数据库：MySQL, MongoDB, Redis"),
                ("heading2", "项目经历"),
                ("paragraph", "项目：实时协作编辑器"),
                ("paragraph", "技术栈：React + Node.js + Redis"),
            ],
        },
        "expected_skills": ["React", "Vue", "TypeScript", "Python", "Node.js", "Java", "MySQL", "Redis", "Git"],
        "expected_text_keywords": ["吴九", "南京大学", "字节跳动", "协作编辑器"],
    },
    # 8. 算法工程师（PDF）- 标准
    {
        "id": 8,
        "format": "pdf",
        "name": "算法工程师_标准.pdf",
        "content": {
            "title": "个人简历",
            "sections": [
                ("paragraph", "郑十"),
                ("paragraph", "电话：132-4444-5555"),
                ("paragraph", "邮箱：zhengshi@ai.com"),
                ("heading2", "教育背景"),
                ("paragraph", "中国科学技术大学 人工智能 硕士"),
                ("paragraph", "2017.09 - 2020.06"),
                ("heading2", "技能特长"),
                ("paragraph", "编程：Python, Java, C++"),
                ("paragraph", "框架：TensorFlow, PyTorch"),
                ("paragraph", "工具：Git, Docker"),
                ("heading2", "项目经历"),
                ("paragraph", "项目：智能推荐系统"),
                ("paragraph", "技术栈：Python + TensorFlow"),
                ("paragraph", "设计并实现了基于深度学习的推荐算法。"),
            ],
        },
        "expected_skills": ["Python", "Java", "Git", "Docker"],
        "expected_text_keywords": ["郑十", "科学技术大学", "推荐系统"],
    },
    # 9. UI 设计师（DOCX）- 无明确章节标题
    {
        "id": 9,
        "format": "docx",
        "name": "UI设计师_无章节.docx",
        "content": {
            "title": "简历",
            "sections": [
                ("paragraph", "钱十一"),
                ("paragraph", "电话：131-5555-6666"),
                ("paragraph", "邮箱：qian11@design.com"),
                ("paragraph", "毕业于同济大学 设计学 本科"),
                ("paragraph", "擅长 Figma, Sketch, Photoshop, Illustrator"),
                ("paragraph", "曾负责某电商 App 的整体视觉设计"),
                ("paragraph", "使用 HTML, CSS 进行前端原型开发"),
            ],
        },
        "expected_skills": ["HTML", "CSS"],
        "expected_text_keywords": ["钱十一", "同济大学", "电商"],
    },
    # 10. 项目经理（PDF）- 含特殊字符和英文
    {
        "id": 10,
        "format": "pdf",
        "name": "项目经理_特殊字符.pdf",
        "content": {
            "title": "Resume",
            "sections": [
                ("paragraph", "冯十二"),
                ("paragraph", "Phone: 130-6666-7777"),
                ("paragraph", "Email: feng12@pm.com"),
                ("heading2", "教育背景"),
                ("paragraph", "武汉大学 项目管理 硕士"),
                ("paragraph", "2014.09 - 2017.06"),
                ("heading2", "技能特长"),
                ("paragraph", "工具：JIRA, Confluence, Excel"),
                ("paragraph", "方法：Agile, Scrum, PMP"),
                ("paragraph", "编程：Python, SQL"),
                ("heading2", "项目经历"),
                ("paragraph", "项目：企业数字化转型"),
                ("paragraph", "技术栈：Python + SQL"),
                ("paragraph", "协调 20+ 人团队，按时交付。"),
            ],
        },
        "expected_skills": ["Python", "SQL"],
        "expected_text_keywords": ["冯十二", "武汉大学", "数字化转型"],
    },
]


# ========== 样本生成器 ==========

def generate_docx(content: dict) -> bytes:
    """生成 DOCX 样本简历"""
    from docx import Document

    doc = Document()
    title = content.get("title", "简历")
    doc.add_heading(title, level=1)

    for section_type, text in content["sections"]:
        if section_type == "heading2":
            doc.add_heading(text, level=2)
        else:
            doc.add_paragraph(text)

    buf = io.BytesIO()
    doc.save(buf)
    buf.seek(0)
    return buf.read()


def generate_pdf(content: dict) -> bytes:
    """生成 PDF 样本简历"""
    styles = getSampleStyleSheet()

    if CHINESE_FONT:
        normal_style = ParagraphStyle(
            "ChineseNormal",
            parent=styles["Normal"],
            fontName=CHINESE_FONT,
            fontSize=10.5,
            leading=18,
        )
        heading_style = ParagraphStyle(
            "ChineseHeading",
            parent=styles["Heading2"],
            fontName=CHINESE_FONT,
            fontSize=13,
            leading=22,
            spaceBefore=12,
            spaceAfter=6,
        )
        title_style = ParagraphStyle(
            "ChineseTitle",
            parent=styles["Title"],
            fontName=CHINESE_FONT,
            fontSize=18,
            leading=28,
        )
    else:
        normal_style = styles["Normal"]
        heading_style = styles["Heading2"]
        title_style = styles["Title"]

    buf = io.BytesIO()
    doc = SimpleDocTemplate(
        buf,
        pagesize=A4,
        leftMargin=2 * cm,
        rightMargin=2 * cm,
        topMargin=2 * cm,
        bottomMargin=2 * cm,
    )

    story = []
    title = content.get("title", "简历")
    story.append(Paragraph(title, title_style))
    story.append(Spacer(1, 12))

    for section_type, text in content["sections"]:
        if section_type == "heading2":
            story.append(Paragraph(text, heading_style))
        else:
            story.append(Paragraph(text, normal_style))

    doc.build(story)
    buf.seek(0)
    return buf.read()


def generate_sample(sample: dict) -> bytes:
    """根据样本定义生成文件字节"""
    if sample["format"] == "docx":
        return generate_docx(sample["content"])
    return generate_pdf(sample["content"])


# ========== 准确率计算 ==========

def calculate_text_accuracy(extracted_text: str, expected_keywords: list[str]) -> float:
    """计算文本提取准确率

    基于期望关键词在提取文本中的命中率。
    """
    if not expected_keywords:
        return 1.0

    hit_count = sum(1 for kw in expected_keywords if kw.lower() in extracted_text.lower())
    return hit_count / len(expected_keywords)


def calculate_skill_accuracy(extracted_skills: str, expected_skills: list[str]) -> float:
    """计算关键词抽取准确率

    基于期望技能在提取结果中的命中率。
    """
    if not expected_skills:
        return 1.0

    hit_count = 0
    for skill in expected_skills:
        # 检查技能名是否在提取结果中出现（不区分大小写）
        if skill.lower() in extracted_skills.lower():
            hit_count += 1
    return hit_count / len(expected_skills)


# ========== 主验证流程 ==========

def run_accuracy_test():
    """运行准确率验证测试"""
    print("=" * 70)
    print("Task 14 简历解析准确率验证（S-01 验收）")
    print("验收标准：PDF 文本提取准确率 ≥ 90%，关键词抽取准确率 ≥ 80%")
    print("=" * 70)
    print()

    service = ResumeParserService()
    pdf_parser = PDFParser()
    docx_parser = DOCXParser()
    results = []

    for sample in SAMPLES:
        sample_id = sample["id"]
        sample_name = sample["name"]
        sample_format = sample["format"]
        expected_skills = sample["expected_skills"]
        expected_text_keywords = sample["expected_text_keywords"]

        # 生成样本文件
        try:
            file_bytes = generate_sample(sample)
        except Exception as e:
            print(f"[{sample_id:2d}] {sample_name} - 生成失败: {type(e).__name__}: {e}")
            results.append({
                "id": sample_id,
                "name": sample_name,
                "format": sample_format,
                "success": False,
                "text_accuracy": 0.0,
                "skill_accuracy": 0.0,
                "error": str(e),
            })
            continue

        # 1. 直接使用文件解析器提取原始文本（验证文本提取准确率）
        try:
            if sample_format == "pdf":
                raw_text = pdf_parser.extract_text(file_bytes)
            else:
                raw_text = docx_parser.extract_text(file_bytes)
        except Exception:
            raw_text = ""

        # 2. 使用完整解析服务提取结构化数据（验证关键词抽取准确率）
        try:
            result = service.parse_resume(file_bytes, sample_name, sample_format)
        except Exception as e:
            print(f"[{sample_id:2d}] {sample_name} - 解析异常: {type(e).__name__}: {e}")
            results.append({
                "id": sample_id,
                "name": sample_name,
                "format": sample_format,
                "success": False,
                "text_accuracy": 0.0,
                "skill_accuracy": 0.0,
                "error": str(e),
            })
            continue

        if not result.success:
            print(f"[{sample_id:2d}] {sample_name} - 解析失败: {result.warnings}")
            results.append({
                "id": sample_id,
                "name": sample_name,
                "format": sample_format,
                "success": False,
                "text_accuracy": 0.0,
                "skill_accuracy": 0.0,
                "error": "; ".join(result.warnings),
            })
            continue

        # 计算文本提取准确率（基于原始提取文本）
        text_accuracy = calculate_text_accuracy(raw_text, expected_text_keywords)

        # 计算关键词抽取准确率（基于结构化技能数据）
        extracted_skills_str = result.extracted_data.skills or ""
        skill_accuracy = calculate_skill_accuracy(extracted_skills_str, expected_skills)

        status = "✅" if text_accuracy >= 0.9 and skill_accuracy >= 0.8 else "⚠️"
        print(
            f"[{sample_id:2d}] {status} {sample_name}\n"
            f"     格式: {sample_format.upper()} | "
            f"文本长度: {result.raw_text_length:5d} | "
            f"文本准确率: {text_accuracy:.1%} | "
            f"技能准确率: {skill_accuracy:.1%}"
        )

        if text_accuracy < 0.9:
            missed_text = [kw for kw in expected_text_keywords if kw.lower() not in raw_text.lower()]
            print(f"     未命中文本: {missed_text}")

        if skill_accuracy < 0.8:
            missed = [s for s in expected_skills if s.lower() not in extracted_skills_str.lower()]
            print(f"     未命中技能: {missed}")

        results.append({
            "id": sample_id,
            "name": sample_name,
            "format": sample_format,
            "success": True,
            "text_accuracy": text_accuracy,
            "skill_accuracy": skill_accuracy,
            "raw_text_length": result.raw_text_length,
        })

    # 汇总统计
    print()
    print("=" * 70)
    print("汇总统计")
    print("=" * 70)

    total = len(results)
    successful = [r for r in results if r["success"]]

    pdf_results = [r for r in successful if r["format"] == "pdf"]
    docx_results = [r for r in successful if r["format"] == "docx"]

    if pdf_results:
        avg_pdf_text = sum(r["text_accuracy"] for r in pdf_results) / len(pdf_results)
        avg_pdf_skill = sum(r["skill_accuracy"] for r in pdf_results) / len(pdf_results)
    else:
        avg_pdf_text = avg_pdf_skill = 0.0

    if docx_results:
        avg_docx_text = sum(r["text_accuracy"] for r in docx_results) / len(docx_results)
        avg_docx_skill = sum(r["skill_accuracy"] for r in docx_results) / len(docx_results)
    else:
        avg_docx_text = avg_docx_skill = 0.0

    all_text_acc = sum(r["text_accuracy"] for r in successful) / len(successful) if successful else 0
    all_skill_acc = sum(r["skill_accuracy"] for r in successful) / len(successful) if successful else 0

    print(f"\n样本总数: {total}")
    print(f"解析成功: {len(successful)}/{total}")
    print(f"解析失败: {total - len(successful)}/{total}")
    print()
    print(f"PDF 样本 ({len(pdf_results)} 份):")
    print(f"  文本提取准确率: {avg_pdf_text:.1%} (标准 ≥ 90%)")
    print(f"  关键词抽取准确率: {avg_pdf_skill:.1%} (标准 ≥ 80%)")
    print()
    print(f"DOCX 样本 ({len(docx_results)} 份):")
    print(f"  文本提取准确率: {avg_docx_text:.1%}")
    print(f"  关键词抽取准确率: {avg_docx_skill:.1%}")
    print()
    print(f"全部样本 ({len(successful)} 份):")
    print(f"  文本提取准确率: {all_text_acc:.1%}")
    print(f"  关键词抽取准确率: {all_skill_acc:.1%}")
    print()

    # S-01 验收判定
    pdf_text_pass = avg_pdf_text >= 0.9
    all_skill_pass = all_skill_acc >= 0.8

    print("=" * 70)
    print("S-01 验收判定")
    print("=" * 70)
    print(f"  PDF 文本提取准确率 ≥ 90%: {'✅ 通过' if pdf_text_pass else '❌ 未达标'} ({avg_pdf_text:.1%})")
    print(f"  关键词抽取准确率 ≥ 80%:   {'✅ 通过' if all_skill_pass else '❌ 未达标'} ({all_skill_acc:.1%})")
    print()

    if pdf_text_pass and all_skill_pass:
        print("🎉 S-01 验收通过！")
    else:
        print("⚠️ S-01 验收未完全通过，需要优化。")

    return pdf_text_pass and all_skill_pass


if __name__ == "__main__":
    run_accuracy_test()
