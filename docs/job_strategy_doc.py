"""AI应用开发实习求职方案文档生成器

每次新增阶段内容时，编辑 sections 列表并重新运行本脚本，
即可生成包含所有阶段的 docx 文档。
"""

from docx import Document
from docx.shared import Pt, Cm, RGBColor
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.enum.table import WD_TABLE_ALIGNMENT
from docx.oxml.ns import qn
import os

DOCS_DIR = os.path.dirname(os.path.abspath(__file__))
OUTPUT_PATH = os.path.join(DOCS_DIR, "AI应用开发实习求职方案.docx")


def set_run_font(run, font_name='宋体', size_pt=10.5, bold=False, color=RGBColor(0, 0, 0)):
    run.font.name = font_name
    run.font.size = Pt(size_pt)
    run.font.bold = bold
    run.font.color.rgb = color
    r = run._element
    rPr = r.find(qn('w:rPr'))
    if rPr is None:
        rPr = r.makeelement(qn('w:rPr'), {})
        r.insert(0, rPr)
    rFonts = rPr.find(qn('w:rFonts'))
    if rFonts is None:
        rFonts = rPr.makeelement(qn('w:rFonts'), {})
        rPr.append(rFonts)
    rFonts.set(qn('w:eastAsia'), font_name)


def add_heading1(doc, text):
    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.LEFT
    run = p.add_run(text)
    set_run_font(run, '宋体', 16, bold=True)
    p.paragraph_format.space_before = Pt(12)
    p.paragraph_format.space_after = Pt(6)
    return p


def add_heading2(doc, text):
    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.LEFT
    run = p.add_run(text)
    set_run_font(run, '宋体', 12, bold=True)
    p.paragraph_format.space_before = Pt(8)
    p.paragraph_format.space_after = Pt(4)
    return p


def add_heading3(doc, text):
    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.LEFT
    run = p.add_run(text)
    set_run_font(run, '宋体', 10.5, bold=True)
    p.paragraph_format.space_before = Pt(6)
    p.paragraph_format.space_after = Pt(3)
    return p


def add_body(doc, text):
    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.LEFT
    run = p.add_run(text)
    set_run_font(run, '宋体', 10.5)
    p.paragraph_format.space_before = Pt(3)
    p.paragraph_format.space_after = Pt(3)
    p.paragraph_format.line_spacing = Pt(18)
    return p


def add_bullet(doc, text):
    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.LEFT
    p.paragraph_format.left_indent = Cm(0.75)
    run = p.add_run('• ' + text)
    set_run_font(run, '宋体', 10.5)
    p.paragraph_format.space_before = Pt(2)
    p.paragraph_format.space_after = Pt(2)
    return p


def add_table(doc, headers, rows):
    table = doc.add_table(rows=1 + len(rows), cols=len(headers))
    table.alignment = WD_TABLE_ALIGNMENT.CENTER
    for i, header in enumerate(headers):
        cell = table.rows[0].cells[i]
        cell.text = ''
        p = cell.paragraphs[0]
        run = p.add_run(header)
        set_run_font(run, '宋体', 10.5, bold=True)
        p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    for r_idx, row in enumerate(rows):
        for c_idx, val in enumerate(row):
            cell = table.rows[r_idx + 1].cells[c_idx]
            cell.text = ''
            p = cell.paragraphs[0]
            run = p.add_run(str(val))
            set_run_font(run, '宋体', 10.5)
            p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    doc.add_paragraph()


# ==================== 阶段内容配置 ====================
# 每次新增阶段时，在此列表追加字典即可。

SECTIONS = [
    {
        "title": "第一阶段：AI应用开发实习求职定位分析",
        "content": [
            ("heading2", "一、当前情况"),
            ("heading3", "1. 竞争优势"),
            ("body", "有完整独立项目经验：独立完成「AI模拟面试官与职业规划系统」，覆盖用户门户、管理后台、后端 API、AI 接入。本科生中较少见，能体现全栈闭环能力。"),
            ("body", "Prompt 设计能力较强：自评 7/10，项目中有大量 Prompt 模板（评估、追问、简历优化、测评报告）。AI 应用岗核心能力，可直接讲清楚如何设计/调优 Prompt。"),
            ("body", "技术栈与目标岗位匹配：FastAPI + React + DeepSeek API + RAG（FAISS）+ TTS/ASR，正好覆盖 AI 应用开发常见技术组合。"),
            ("body", "工程实践意识：项目有 OpenAPI 契约、Alembic 迁移、统一错误码、JWT 鉴权、降级策略、单元测试/E2E，能体现超出课程项目的工程化思维。"),
            ("body", "可长期实习：大四无课，可长期校外实习，对企业吸引力强，降低培养成本。"),
            ("heading3", "2. 明显短板"),
            ("table", {
                "headers": ["短板", "风险等级", "面试中可能被问到"],
                "rows": [
                    ["Linux 基础几乎为 0", "高", "你在 Linux 下调试过服务吗？"],
                    ["Python / FastAPI 掌握不深", "高", "说说 FastAPI 的依赖注入/异步/中间件"],
                    ["RAG 只知道概念", "中高", "你的 FAISS 索引是怎么构建的？Embedding 怎么来的？"],
                    ["Docker 几乎不会", "中", "项目怎么部署？Dockerfile 写过吗？"],
                    ["算法基础偏弱", "中", "部分公司笔试/面试会考 LeetCode"],
                    ["Git 使用生疏", "中", "你是怎么分支管理的？怎么处理冲突？"],
                ]
            }),
            ("heading3", "3. 求职定位建议"),
            ("body", "主攻岗位：AI应用开发实习生 / 大模型应用开发实习生 / AI产品研发实习生。理由：项目经历与这类岗位高度匹配；Prompt 设计是差异化优势；本科生投 AI 应用岗竞争相对算法岗小很多。"),
            ("body", "兜底岗位：全栈开发实习生 / Python 后端开发实习生。理由：项目中前后端都是你独立完成，如果 AI 岗机会少，全栈岗更容易获得面试。"),
            ("body", "南昌本地特别提示：南昌 AI 应用岗数量较少，更多是 Java / Web / Python 后端。建议同步关注远程实习和长沙/武汉/杭州等周边城市。"),
            ("heading2", "二、推荐岗位列表"),
            ("table", {
                "headers": ["优先级", "岗位", "匹配度", "说明"],
                "rows": [
                    ["⭐⭐⭐", "AI应用开发实习生", "90%", "最匹配，重点投递"],
                    ["⭐⭐⭐", "大模型应用开发实习生", "85%", "强调 DeepSeek API + Prompt + RAG"],
                    ["⭐⭐⭐", "Python开发实习生（AI方向）", "85%", "南昌更常见的岗位名称"],
                    ["⭐⭐⭐", "全栈开发实习生", "80%", "兜底首选，强调独立完成前后端"],
                    ["⭐⭐", "AI产品经理实习生", "60%", "如果沟通能力好，可考虑"],
                    ["⭐", "Java开发实习生", "40%", "仅作为最后备选"],
                ]
            }),
            ("heading2", "三、简历策略"),
            ("body", "核心策略：AI 应用落地能力 + 工程闭环能力。"),
            ("body", "不要写：自主研发大模型、训练 AI 算法、精通 Python/FastAPI。"),
            ("body", "应该写：独立完成 AI 模拟面试官系统；接入 DeepSeek 大模型 API 实现智能出题、追问、评分；设计 Prompt 模板体系；使用 FAISS 构建简历上下文向量索引；实现前后端分离架构并部署至 Render + Supabase；设计统一错误码、JWT 鉴权、降级策略、限流等工程化能力。"),
            ("body", "关键词：大模型 API 调用 | Prompt 工程 | RAG | FastAPI | React | SQLAlchemy | 异步编程 | JWT 鉴权 | 降级策略 | 单元测试 | E2E 测试 | 前后端分离"),
            ("heading2", "四、未来30天计划概览"),
            ("table", {
                "headers": ["阶段", "时间", "重点"],
                "rows": [
                    ["第 1 周", "Day 1-7", "Python + FastAPI 基础"],
                    ["第 2 周", "Day 8-14", "项目后端精读 + 数据库"],
                    ["第 3 周", "Day 15-21", "AI 应用 + RAG + Prompt"],
                    ["第 4 周", "Day 22-27", "Linux + Docker + Git + 部署"],
                    ["第 5 周", "Day 28-30", "面试准备 + 项目复盘"],
                ]
            }),
            ("heading2", "五、行动方案"),
            ("heading3", "立即执行"),
            ("bullet", "注册 BOSS直聘 / 实习僧 / 牛客，完善在线简历"),
            ("bullet", "整理项目 README，确保能 3 分钟讲清楚项目是做什么的"),
            ("bullet", "准备 1 分钟 + 3 分钟两个版本的项目介绍"),
            ("bullet", "每天至少投入 3 小时按 30 天计划补强技术短板"),
            ("heading3", "本周内完成"),
            ("bullet", "把后端核心代码（main.py、interview_service.py、ai_service.py、scoring_service.py）读懂"),
            ("bullet", "把前端面试流程（InterviewPage.tsx、DigitalHuman.tsx）理顺"),
            ("bullet", "准备 5 个最常见面试问题的回答稿"),
        ]
    },
    {
        "title": "第二阶段：30天学习路线",
        "content": [
            ("heading2", "总体设计思路"),
            ("body", "核心矛盾是：项目经历不错，但技术深度不够。面试官问细节时，如果答不上来，项目就白写了。所以 30 天不是重新学计算机，而是把自己的项目吃透，并把项目中用到的技术补到能讲清楚原理的水平。"),
            ("heading2", "第 1 周：Python + FastAPI 基础"),
            ("table", {
                "headers": ["天数", "学习内容", "具体任务", "产出"],
                "rows": [
                    ["Day 1", "Python 异步编程", "学习 async/await、asyncio", "能解释 FastAPI 为什么快"],
                    ["Day 2", "Python 类型注解", "学习 typing、Pydantic 模型", "能看懂 schemas/interview.py"],
                    ["Day 3", "FastAPI 入门", "路由、请求参数、依赖注入", "写一个最小 FastAPI 示例"],
                    ["Day 4", "FastAPI 依赖注入", "Depends、数据库会话注入", "能解释 get_db() 原理"],
                    ["Day 5", "SQLAlchemy 2.0 异步", "select()、AsyncSession、关系模型", "能解释 app/models/user.py"],
                    ["Day 6", "项目后端通读", "精读 main.py、config.py、database.py", "画出后端启动流程"],
                    ["Day 7", "周复习", "总结本周笔记，做 5 道面试题", "笔记文档"],
                ]
            }),
            ("body", "面试表达目标：FastAPI 是异步框架，使用 Python 的 async/await，配合 Pydantic 做请求校验，SQLAlchemy 2.0 做异步 ORM。"),
            ("heading2", "第 2 周：项目后端精读 + 数据库"),
            ("table", {
                "headers": ["天数", "学习内容", "具体任务", "产出"],
                "rows": [
                    ["Day 8", "面试引擎会话管理", "精读 interview_service.py 前半部分", "能讲清楚会话创建流程"],
                    ["Day 9", "抽题与追问策略", "精读 _pick_first_question、追问逻辑", "能解释每题最多 2 次追问"],
                    ["Day 10", "评分系统", "精读 scoring_service.py", "能解释评分公式"],
                    ["Day 11", "AI 服务封装", "精读 ai_service.py（熔断器、超时、降级）", "能解释熔断器状态机"],
                    ["Day 12", "TTS/ASR 服务", "精读 tts_service.py、asr_service.py", "能解释 Edge TTS 调用"],
                    ["Day 13", "数据库表设计", "通读 models/ 下所有模型", "能画出 ER 图"],
                    ["Day 14", "Alembic 迁移", "学习迁移命令，执行 alembic upgrade head", "能解释数据库版本管理"],
                ]
            }),
            ("body", "面试表达目标：面试引擎会创建会话，从题库抽第一题，之后根据用户回答走 AI 追问或抽新题，评分由关键词匹配、完整度和 AI 质量分加权得到。"),
            ("heading2", "第 3 周：AI 应用 + RAG + Prompt"),
            ("table", {
                "headers": ["天数", "学习内容", "具体任务", "产出"],
                "rows": [
                    ["Day 15", "大模型 API 调用", "复习 DeepSeek/OpenAI SDK 用法", "能解释 AsyncOpenAI"],
                    ["Day 16", "Prompt 工程", "精读 app/services/prompts.py", "能讲 3 个 Prompt 设计技巧"],
                    ["Day 17", "Embedding 基础", "了解文本如何变成向量", "能解释 Embedding 作用"],
                    ["Day 18", "RAG 原理", "了解检索增强生成流程", "能画出 RAG 流程图"],
                    ["Day 19", "FAISS 向量检索", "精读 vector_service.py", "能解释项目中的 RAG 实现"],
                    ["Day 20", "项目 AI 流程复盘", "串联出题 → 评分 → 报告 → 简历优化", "能完整讲 AI 业务流"],
                    ["Day 21", "周复习", "准备 10 个 AI 相关面试题答案", "面试题文档"],
                ]
            }),
            ("body", "面试表达目标：项目中用 FAISS 做简历上下文的向量检索，把用户简历内容转成向量，面试出题时检索相关经历，增强 Prompt 上下文。"),
            ("heading2", "第 4 周：Linux + Docker + Git + 部署"),
            ("table", {
                "headers": ["天数", "学习内容", "具体任务", "产出"],
                "rows": [
                    ["Day 22", "Linux 基础", "常用命令：ls/cd/cat/grep/ps/top/ssh", "能在 Linux 下操作文件"],
                    ["Day 23", "Linux 进程与端口", "netstat、lsof、systemctl", "能查看服务是否启动"],
                    ["Day 24", "Git 进阶", "分支、合并、冲突解决、rebase", "能解释项目分支策略"],
                    ["Day 25", "Dockerfile", "学习 Dockerfile 指令", "能解释 apps/api/Dockerfile"],
                    ["Day 26", "Docker Compose", "本地启动 PostgreSQL", "能独立 docker-compose up"],
                    ["Day 27", "部署全流程", "阅读 render.yaml，尝试部署", "部署笔记"],
                ]
            }),
            ("body", "面试表达目标：项目通过 Dockerfile 打包，部署在 Render 免费层，数据库用 Supabase 的 PostgreSQL，本地开发用 Docker Compose 启动 Postgres。"),
            ("heading2", "第 5 周：面试准备 + 项目复盘"),
            ("table", {
                "headers": ["天数", "学习内容", "具体任务", "产出"],
                "rows": [
                    ["Day 28", "自我介绍 + 项目介绍", "准备 1 分钟/3 分钟版本", "能流畅背诵"],
                    ["Day 29", "项目面试题", "过一遍 50 道面试题", "每道题都有答案"],
                    ["Day 30", "简历定稿 + 投递准备", "整理简历，注册招聘平台", "可投递简历"],
                ]
            }),
            ("heading2", "每日时间分配"),
            ("table", {
                "headers": ["时段", "时长", "内容"],
                "rows": [
                    ["晚上 19:00-20:30", "1.5h", "学习新技术/读代码"],
                    ["晚上 20:30-21:30", "1h", "做笔记/写示例/跑项目"],
                    ["睡前/碎片时间", "0.5h", "复习当天面试表达"],
                ]
            }),
            ("heading2", "关键检查点"),
            ("bullet", "第 1 周结束：FastAPI 依赖注入是什么？async/await 有什么用？"),
            ("bullet", "第 2 周结束：面试引擎如何抽题、如何评分、如何结束？"),
            ("bullet", "第 3 周结束：项目中 RAG 是怎么实现的？Prompt 如何设计？"),
            ("bullet", "第 4 周结束：项目如何本地运行？如何部署？"),
            ("bullet", "第 5 周结束：请用 3 分钟介绍你的项目。"),
        ]
    },
    {
        "title": "第三阶段：完整简历方案",
        "content": [
            ("heading2", "一、求职定位"),
            ("body", "AI应用开发实习生 / 大模型应用开发实习生 / Python开发实习生（AI方向）；全栈开发实习生（兜底）。"),
            ("heading2", "二、简历技能栏"),
            ("body", "编程语言：Python、JavaScript、Java"),
            ("body", "后端框架：FastAPI、SpringBoot（了解）"),
            ("body", "前端框架：React、Vue"),
            ("body", "数据库：PostgreSQL、MySQL、SQLAlchemy"),
            ("body", "AI应用：大模型 API 调用、Prompt 工程、RAG（FAISS）、Embedding 基础"),
            ("body", "工程实践：REST API 设计、JWT 鉴权、Alembic 数据库迁移、Git、Docker（了解）"),
            ("body", "测试：Vitest 单元测试、Playwright E2E 测试"),
            ("heading2", "三、项目经历"),
            ("heading3", "项目名称"),
            ("body", "AI模拟面试官与职业规划系统"),
            ("heading3", "项目时间"),
            ("body", "2025.10 – 2026.06"),
            ("heading3", "项目描述"),
            ("body", "独立设计并开发的一款 AI 模拟面试训练平台，面向求职者提供模拟面试、简历优化、职业规划测评、职业路径图、面试技巧库等一站式服务。系统采用 FastAPI + React 前后端分离架构，接入 DeepSeek 大模型实现智能出题、追问、评分与报告生成，并通过 Render + Supabase 完成部署。"),
            ("heading3", "技术栈"),
            ("body", "后端：FastAPI、SQLAlchemy 2.0（异步）、Alembic、Pydantic、JWT"),
            ("body", "前端：React 19、Vite、Tailwind CSS、shadcn/ui、React Router"),
            ("body", "AI：DeepSeek API、Prompt 工程、FAISS 向量检索、Edge TTS"),
            ("body", "数据库：PostgreSQL / SQLite"),
            ("body", "部署：Docker、Render、Supabase"),
            ("heading3", "个人职责"),
            ("bullet", "独立完成全栈开发：负责后端 API 设计实现、前端用户门户、运维管理后台的整体开发"),
            ("bullet", "AI 面试引擎设计：实现面试会话管理、智能抽题、AI 追问、多维度评分、动态调压与降级策略"),
            ("bullet", "Prompt 模板体系：设计并维护面试评估、简历优化、职业测评报告等多场景 Prompt 模板"),
            ("bullet", "RAG 上下文增强：使用 FAISS 构建简历内容向量索引，面试出题时检索相关经历增强 Prompt 上下文"),
            ("bullet", "工程化建设：制定统一错误码体系（6 类 23 码）、JWT 鉴权与滑动窗口续期、接口限流、操作日志与数据看板"),
            ("bullet", "测试与部署：编写 Vitest 单元测试与 Playwright E2E 测试，使用 Docker + Render 完成后端部署"),
            ("heading3", "项目成果"),
            ("bullet", "完成用户门户、管理后台、后端 API 三端完整闭环，支持文字/语音/伪 2D 数字人三种面试形态"),
            ("bullet", "实现 5 维度 AI 评估报告（专业/逻辑/沟通/匹配/抗压），提升面试反馈质量"),
            ("bullet", "设计 DeepSeek 超时降级与 60s 熔断器机制，保障核心功能在 AI 服务异常时可用"),
            ("bullet", "项目代码通过 ruff 与 ESLint 规范检查，接口 100% 与 docs/openapi.yaml 契约对应"),
            ("heading2", "四、招聘平台可直接复制的项目段落"),
            ("body", "AI模拟面试官与职业规划系统 | 独立完成 | 2025.10-2026.06"),
            ("body", "基于 FastAPI + React 的 AI 模拟面试训练平台，接入 DeepSeek 大模型实现智能出题、追问与评分，使用 FAISS 做简历上下文向量检索增强。"),
            ("body", "主要工作："),
            ("bullet", "设计并实现面试引擎（会话管理、抽题、追问、评分、动态调压、降级策略）"),
            ("bullet", "设计多场景 Prompt 模板（面试评估、简历优化、测评报告）"),
            ("bullet", "使用 FAISS 构建简历向量索引，实现 RAG 上下文增强"),
            ("bullet", "建设统一错误码、JWT 鉴权、接口限流、操作日志等工程化能力"),
            ("bullet", "完成 Vitest 单元测试、Playwright E2E 测试与 Render 部署"),
            ("body", "技术栈：FastAPI / React / DeepSeek API / FAISS / PostgreSQL / Docker"),
            ("heading2", "五、简历投递关键词组合"),
            ("table", {
                "headers": ["岗位", "关键词"],
                "rows": [
                    ["AI应用开发", "大模型 API 调用、Prompt 工程、RAG、FAISS、DeepSeek"],
                    ["大模型应用开发", "LLM 应用落地、Agent 流程设计、Embedding、向量检索"],
                    ["Python开发", "FastAPI、异步编程、SQLAlchemy、REST API、Docker"],
                    ["全栈开发", "前后端分离、React、FastAPI、PostgreSQL、E2E 测试"],
                ]
            }),
        ]
    },
    {
        "title": "第四阶段：项目面试题库（60 题）",
        "content": [
            ("heading2", "使用说明"),
            ("body", "本题库按面试高频考察方向分为 7 类，共 60 题。每道题包含「面试官目的」「回答重点」「推荐回答模板」。建议按以下方式使用："),
            ("bullet", "先通读一遍，理解每道题面试官想考察什么"),
            ("bullet", "用自己的话改写「推荐回答模板」，形成自然表达"),
            ("bullet", "重点准备加 ★ 的题目，这些是出现频率最高的问题"),
            ("heading2", "一、项目介绍与定位（8 题）"),
            ("heading3", "Q1. ★ 请用 1-2 分钟介绍一下你的项目"),
            ("body", "面试官目的：考察候选人的项目概述能力、表达清晰度，以及能否快速抓住项目核心价值。"),
            ("body", "回答重点：项目背景 → 核心功能 → 技术栈 → 个人职责 → 项目成果。控制在 1-2 分钟。"),
            ("body", "推荐回答模板：我独立开发了一个 AI 模拟面试与职业规划系统，主要帮助求职者进行面试练习。系统包含模拟面试、简历优化、职业测评、面试技巧库等模块，采用 FastAPI + React 前后端分离架构，接入 DeepSeek 大模型实现智能出题、追问和评分。我在项目中负责后端 API、前端门户和管理后台的全栈开发，实现了面试引擎、Prompt 模板体系、RAG 简历上下文增强等核心功能，最终完成了一个可部署的完整闭环。"),

            ("heading3", "Q2. 你为什么要做这个项目？解决了什么问题？"),
            ("body", "面试官目的：考察需求洞察能力，判断项目是否是为了做而做，还是有真实痛点驱动。"),
            ("body", "回答重点：真实痛点（面试经验不足、反馈不及时、培训成本高）→ 解决方案（AI 模拟面试）→ 目标用户（求职者/应届生）。"),
            ("body", "推荐回答模板：我在准备实习面试时发现，身边同学普遍缺少模拟面试渠道，网上付费课程又比较贵。所以我想做一个低成本的 AI 模拟面试平台，让求职者能随时随地练习，并获得即时反馈。项目面向应届生和求职者，提供多岗位模拟面试、简历优化、职业规划测评等功能。"),

            ("heading3", "Q3. 项目的目标用户是谁？"),
            ("body", "面试官目的：考察产品思维，是否清楚为谁而做。"),
            ("body", "回答重点：核心用户画像 → 使用场景 → 用户需求。"),
            ("body", "推荐回答模板：核心用户是准备求职面试的应届生和初级职场人。典型场景是：用户在平台上选择目标岗位，上传或填写简历，进入模拟面试，系统根据简历和岗位出题，面试结束后给出评分报告和改进建议。"),

            ("heading3", "Q4. 你在项目中是什么角色？"),
            ("body", "面试官目的：考察团队协作与个人贡献，判断候选人是否能独立负责模块。"),
            ("body", "回答重点：明确说明独立负责/主要负责人 → 具体模块 → 遇到的挑战。"),
            ("body", "推荐回答模板：这个项目是我独立完成的，我负责了后端 API 设计与实现、前端用户门户、管理后台、AI 接入、测试和部署等全部环节。虽然是独立项目，但我按照团队协作的规范来管理，比如使用 openapi.yaml 作为前后端契约、用 Git 分支管理、写测试和文档。"),

            ("heading3", "Q5. ★ 项目最大的难点是什么？你怎么解决的？"),
            ("body", "面试官目的：考察问题解决能力和技术深度，喜欢听具体的挑战和解决过程。"),
            ("body", "回答重点：选择 1 个真实技术难点 → 描述现象 → 分析原因 → 给出方案 → 说明结果。"),
            ("body", "推荐回答模板：最大的难点是 AI 服务不稳定时的降级处理。DeepSeek API 偶尔会超时或失败，如果直接报错会严重影响用户体验。我的解决方案是设计了一个熔断器：当 AI 调用连续失败时进入熔断状态，后续请求改用本地题库兜底；同时设置 60 秒超时保护。这样即使 AI 服务异常，用户也能继续完成面试。"),

            ("heading3", "Q6. 项目有哪些核心功能？"),
            ("body", "面试官目的：考察对项目功能的整体把握。"),
            ("body", "回答重点：按模块列举核心功能，每个功能一句话说明。"),
            ("body", "推荐回答模板：核心功能包括：AI 模拟面试（文字/语音/伪 2D 数字人三种形态）、智能抽题与追问、多维度评分报告、简历优化、职业测评（霍兰德/MBTI）、职业路径图、面试技巧库、管理后台的用户/内容/题库/数据看板。"),

            ("heading3", "Q7. 如果让你重新做这个项目，你会怎么改进？"),
            ("body", "面试官目的：考察反思能力和技术视野，是否能发现当前方案的不足。"),
            ("body", "回答重点：指出真实可改进点 → 说明原因 → 给出改进方向。"),
            ("body", "推荐回答模板：如果重新做，我会重点改进两点：一是把本地 FAISS 索引改为持久化存储，目前进程内索引在重启后会丢失；二是增加更多真实岗位题库，目前题库覆盖还不够全面。另外也会考虑引入更完善的缓存机制来提升高并发下的响应速度。"),

            ("heading3", "Q8. 你在这个项目中学到了什么？"),
            ("body", "面试官目的：考察学习能力和成长思维。"),
            ("body", "回答重点：技术能力 + 工程思维 + 软技能。"),
            ("body", "推荐回答模板：技术上我系统掌握了 FastAPI 异步开发、SQLAlchemy 2.0、Prompt 工程和 RAG 流程；工程上学会了 API 契约优先、统一错误码、测试驱动、降级设计；软技能上提升了独立解决问题和项目管理的能力，比如如何把一个复杂需求拆分成可执行的任务。"),

            ("heading2", "二、系统架构与设计（8 题）"),
            ("heading3", "Q9. ★ 项目整体技术架构是什么？"),
            ("body", "面试官目的：考察架构理解能力，能否把系统分层讲清楚。"),
            ("body", "回答重点：前端 → 后端 → 数据库 → AI/第三方服务 → 部署。每层说明技术选型。"),
            ("body", "推荐回答模板：项目是前后端分离架构。前端是 React + Vite + Tailwind CSS，分用户门户和管理后台；后端是 FastAPI 单体应用，按功能模块划分路由；数据库用 PostgreSQL 部署在 Supabase，本地开发用 SQLite；AI 服务接入 DeepSeek API，向量检索用 FAISS，TTS 用 Edge TTS；整体通过 Docker 打包部署在 Render。"),

            ("heading3", "Q10. 为什么选择 FastAPI + React 这个技术组合？"),
            ("body", "面试官目的：考察技术选型能力，是否清楚每个技术栈的优势。"),
            ("body", "回答重点：FastAPI 优势（异步、自动生成文档、Pydantic 集成）+ React 优势（组件化、生态成熟）。"),
            ("body", "推荐回答模板：选择 FastAPI 是因为它是 Python 中性能较好的异步框架，原生支持 Pydantic 数据校验，能自动生成 Swagger 文档，非常适合 AI 应用这种需要频繁调用外部 API 的场景。React 是目前主流前端框架，组件化和生态都很成熟，Vite 构建速度快，适合独立开发。"),

            ("heading3", "Q11. 前后端是如何协作的？API 契约怎么管理？"),
            ("body", "面试官目的：考察工程规范意识，是否使用契约驱动开发。"),
            ("body", "回答重点：OpenAPI 契约 → 前后端按契约实现/调用 → 变更时同步更新。"),
            ("body", "推荐回答模板：我们采用契约优先的方式，所有 API 先在 docs/openapi.yaml 中定义，后端按契约实现，前端按契约调用。每次接口变更都会同步更新 openapi.yaml，并通过 redocly/cli lint 校验。这样前后端可以并行开发，也降低了联调成本。"),

            ("heading3", "Q12. 项目中的模块是如何划分的？"),
            ("body", "面试官目的：考察代码组织能力，是否理解单一职责原则。"),
            ("body", "回答重点：按功能模块划分 routers/services/models → 每个模块职责单一。"),
            ("body", "推荐回答模板：后端按功能模块划分：routers 下有 auth、interview、resume、career、content、admin 等路由；services 层处理业务逻辑，如 interview_service、ai_service、scoring_service；models 层定义 SQLAlchemy 数据模型。每个模块职责清晰，避免相互耦合。"),

            ("heading3", "Q13. 数字人方案是怎么设计的？为什么不用视频流？"),
            ("body", "面试官目的：考察技术方案权衡能力，是否理解成本和效果平衡。"),
            ("body", "回答重点：伪 2D 方案描述 → 技术选型原因（零预算、无需第三方 SDK）→ 动画实现方式。"),
            ("body", "推荐回答模板：我们采用伪 2D 数字人方案：静态头像 + Edge TTS 语音合成 + CSS 动画表达状态。不用视频流是因为 HeyGen/D-ID 等方案是付费的，而且视频流对带宽和性能要求高。我们通过光晕、滤镜、呼吸动画、频谱驱动缩放等方式，让用户感知到数字人在听、在想、在说，既低成本又能达到基本沉浸感。"),

            ("heading3", "Q14. 面试引擎的状态机是怎样的？"),
            ("body", "面试官目的：考察状态设计和流程控制能力。"),
            ("body", "回答重点：5 个状态 → 状态流转 → 全双工打断支持。"),
            ("body", "推荐回答模板：面试引擎有 5 个状态：idle（待机）、speaking（AI 读题）、listening（倾听用户回答）、thinking（AI 评分/出题）、ended（结束）。正常流转是 speaking → listening → thinking → speaking 循环。支持全双工打断：用户在 AI 说话时可以输入，状态会切回 listening 并停止当前 TTS。"),

            ("heading3", "Q15. 系统中的权限控制是怎么做的？"),
            ("body", "面试官目的：考察安全设计能力，区分用户端和后台权限。"),
            ("body", "回答重点：JWT 鉴权 → role 字段区分 user/admin → 后台接口 /api/admin/ 前缀隔离。"),
            ("body", "推荐回答模板：权限控制分两层：一是 Router 层通过 JWT 依赖注入校验登录状态；二是 Service 层做资源归属校验，比如用户只能访问自己的面试记录。后台接口统一用 /api/admin/ 前缀，并校验 role=admin，普通用户访问返回 403。"),

            ("heading3", "Q16. 如何保证代码质量和接口一致性？"),
            ("body", "面试官目的：考察工程化意识和质量保障手段。"),
            ("body", "回答重点：代码规范 + API 契约 + 测试 + 代码审查。"),
            ("body", "推荐回答模板：主要通过四个手段：一是代码规范，后端用 ruff、前端用 ESLint；二是 API 契约，所有接口走 openapi.yaml 并用 redocly lint 校验；三是测试覆盖，包括 Vitest 单元测试和 Playwright E2E 测试；四是关键流程有代码审查 checklist，比如文档同步、敏感数据脱敏等。"),

            ("heading2", "三、后端与 FastAPI（10 题）"),
            ("heading3", "Q17. ★ FastAPI 的依赖注入是怎么工作的？"),
            ("body", "面试官目的：考察 FastAPI 核心机制理解。"),
            ("body", "回答重点：Depends → 可嵌套 → 常用于数据库会话、权限校验。"),
            ("body", "推荐回答模板：FastAPI 通过 Depends 实现依赖注入。比如 get_db() 返回数据库会话，路由函数通过 db: AsyncSession = Depends(get_db) 获取。依赖可以嵌套，比如 get_current_user 依赖 get_db。它的好处是解耦了数据库连接、权限校验等横切逻辑，让业务代码更简洁。"),

            ("heading3", "Q18. 项目中异步编程是怎么使用的？"),
            ("body", "面试官目的：考察 async/await 的理解和实际应用场景。"),
            ("body", "回答重点：IO 密集型操作异步化 → 数据库查询/AI 调用/TTS 调用都用 async → CPU 密集任务放线程池。"),
            ("body", "推荐回答模板：项目中所有 IO 密集型操作都用异步，比如 SQLAlchemy 2.0 的 AsyncSession、DeepSeek API 的 AsyncOpenAI、Edge TTS 的异步调用。CPU 密集型任务如 bcrypt 密码哈希、FAISS 索引构建则通过 run_in_threadpool 放到线程池，避免阻塞事件循环。"),

            ("heading3", "Q19. 统一错误码体系是怎么设计的？"),
            ("body", "面试官目的：考察错误处理和接口规范性。"),
            ("body", "回答重点：6 类 23 码 → 错误响应包含 error_code/message/request_id → 前后端统一处理。"),
            ("body", "推荐回答模板：我们设计了 6 类 23 个错误码，覆盖认证、参数、业务、AI、TTS/ASR、系统错误。每个错误响应都包含 error_code、message、request_id 字段。这样前端可以根据 error_code 做精确提示，后端日志也能快速定位问题。"),

            ("heading3", "Q20. JWT 鉴权和滑动窗口续期是怎么实现的？"),
            ("body", "面试官目的：考察认证机制和安全设计。"),
            ("body", "回答重点：登录时签发 JWT → 每次请求校验 → 剩余有效期小于 3 天自动续期。"),
            ("body", "推荐回答模板：用户登录成功后，后端用 jwt.encode 签发包含 user_id、role、exp 的 Token。前端请求时携带 Token，后端通过依赖函数校验 Token 有效性。当 Token 剩余有效期小于 3 天时，后端会在响应头中返回新的 Token，实现无感续期，避免用户频繁登录。"),

            ("heading3", "Q21. 接口限流是怎么做的？"),
            ("body", "面试官目的：考察服务保护意识。"),
            ("body", "回答重点：FastAPI 中间件 → 基于 IP 或用户 ID 计数 → 超过阈值返回 429。"),
            ("body", "推荐回答模板：我通过 FastAPI 中间件实现接口限流，使用内存字典记录每个 IP 或用户 ID 在窗口期内的请求次数。超过阈值时返回 429 Too Many Requests。因为项目是零预算部署，没有引入 Redis，所以使用进程内缓存，适合单实例部署。"),

            ("heading3", "Q22. 操作日志是怎么记录的？"),
            ("body", "面试官目的：考察审计和安全意识。"),
            ("body", "回答重点：用户操作日志 + 后台管理操作日志 → 记录 user_id/operation_type/target/detail/ip/user_agent。"),
            ("body", "推荐回答模板：我们区分两类操作日志：user_operation_logs 记录普通用户操作，如注册、登录、开始面试、结束面试；admin_operation_logs 记录后台管理操作，如禁用用户、修改题库、发布文章。每条日志记录操作人、操作类型、操作对象、详情、IP 地址、用户代理和创建时间。"),

            ("heading3", "Q23. 文件上传/简历解析是怎么处理的？"),
            ("body", "面试官目的：考察文件处理和安全意识。"),
            ("body", "回答重点：MVP 手动录入 → 二期 PDF/Word 本地解析 → 关键词匹配 → 不存储原始录音。"),
            ("body", "推荐回答模板：MVP 阶段为避免引入付费 OCR，简历通过三个多行文本框手动录入。二期使用 PyPDF2/python-docx 做本地解析，提取文本后做关键词匹配。出于隐私和成本考虑，我们不存储用户原始录音文件，只保存 ASR 识别后的文本。"),

            ("heading3", "Q24. 后端如何处理 AI 服务超时？"),
            ("body", "面试官目的：考察外部服务依赖的健壮性设计。"),
            ("body", "回答重点：设置超时时间 → 捕获异常 → 熔断器 → 本地题库兜底。"),
            ("body", "推荐回答模板：后端对 DeepSeek API 调用设置 60 秒超时。超时或异常时，先由熔断器判断是否需要进入熔断状态；如果处于熔断状态或连续失败，则切换到本地内存题库兜底，保证用户仍然能收到题目。同时记录错误日志和 request_id，便于排查。"),

            ("heading3", "Q25. 熔断器的状态机是怎样的？"),
            ("body", "面试官目的：考察熔断器原理和实现。"),
            ("body", "回答重点：Closed → Open → Half-Open → 失败计数/时间窗口。"),
            ("body", "推荐回答模板：熔断器有三个状态：Closed 正常调用；当连续失败次数超过阈值进入 Open 状态，后续请求直接走兜底；经过一段冷却时间后进入 Half-Open，允许少量请求试探 AI 服务，如果成功则切回 Closed，失败则回到 Open。这个机制能防止故障级联，保护系统稳定性。"),

            ("heading3", "Q26. 后端中间件有哪些？分别做什么？"),
            ("body", "面试官目的：考察横切关注点处理能力。"),
            ("body", "回答重点：CORS → 日志/请求 ID → 限流 → 错误处理。"),
            ("body", "推荐回答模板：后端中间件包括：CORS 中间件处理跨域，配置多个前端端口；日志中间件为每个请求生成 request_id 并记录请求路径、状态码、耗时；限流中间件保护接口不被滥用；错误处理中间件捕获未处理异常并返回统一错误响应。所有中间件都用 async/await 实现。"),

            ("heading2", "四、数据库与 ORM（8 题）"),
            ("heading3", "Q27. 数据库选型是什么？为什么选择 PostgreSQL/SQLite？"),
            ("body", "面试官目的：考察数据库选型和场景匹配。"),
            ("body", "回答重点：本地 SQLite 轻量 → 部署 PostgreSQL 生产级 → Supabase 免费层。"),
            ("body", "推荐回答模板：本地开发用 SQLite，启动简单、无需额外服务；生产部署用 PostgreSQL，因为 Supabase 提供免费 500MB 的 PostgreSQL，支持复杂查询和 JSON 字段。这种组合既降低了开发成本，又满足了部署需求。"),

            ("heading3", "Q28. SQLAlchemy 2.0 的异步用法是怎样的？"),
            ("body", "面试官目的：考察 ORM 使用和现代特性。"),
            ("body", "回答重点：AsyncSession → select() 语法 → async with → expire_on_commit=False。"),
            ("body", "推荐回答模板：我们使用 SQLAlchemy 2.0 的 AsyncSession 配合 asyncpg 驱动。查询用 select(Model).where(...) 的新式语法，通过 async with db 管理事务。创建 sessionmaker 时设置 expire_on_commit=False，避免提交后对象过期导致异步访问问题。"),

            ("heading3", "Q29. 项目中主要有哪些数据表？"),
            ("body", "面试官目的：考察数据模型设计能力。"),
            ("body", "回答重点：用户表 → 简历表 → 面试会话/题目/回答表 → 评分报告表 → 内容表 → 日志表。"),
            ("body", "推荐回答模板：主要数据表包括：users 用户表、resumes 简历表、interview_sessions 面试会话表、interview_questions 题目表、interview_answers 回答表、assessment_reports 评估报告表、articles/categories/tags 内容管理表、admin_operation_logs 和 user_operation_logs 日志表。"),

            ("heading3", "Q30. Alembic 迁移是怎么管理的？"),
            ("body", "面试官目的：考察数据库版本控制和团队协作。"),
            ("body", "回答重点：模型变更 → 生成迁移脚本 → 审查 → 执行 upgrade/downgrade。"),
            ("body", "推荐回答模板：模型变更后运行 alembic revision --autogenerate 生成迁移脚本，然后人工审查脚本确保正确性，最后通过 alembic upgrade head 应用到数据库。Alembic 支持回滚，升级前会备份关键数据。每个迁移脚本都纳入 Git 版本管理。"),

            ("heading3", "Q31. 数据库关系模型是怎么设计的？"),
            ("body", "面试官目的：考察关系型数据库设计能力。"),
            ("body", "回答重点：一对多/多对多关系 → 外键约束 → 级联删除。"),
            ("body", "推荐回答模板：用户和简历是一对多关系，一个用户可以有多个简历版本。用户和面试会话是一对多。面试会话和题目、回答是一对多。内容和分类是多对多，通过 article_category 关联表实现。关键外键都设置了级联删除或 restrict，避免脏数据。"),

            ("heading3", "Q32. 如何处理数据库并发问题？"),
            ("body", "面试官目的：考察并发控制和事务理解。"),
            ("body", "回答重点：乐观锁/事务隔离 → 异步 Session 管理 → 避免长事务。"),
            ("body", "推荐回答模板：主要通过事务和适当的隔离级别处理并发，比如创建面试会话、提交回答、生成报告等关键操作都在事务中完成。异步 Session 配合连接池管理。对于统计类查询，避免在业务事务中执行复杂聚合，防止长事务阻塞。"),

            ("heading3", "Q33. 用户密码是怎么存储的？"),
            ("body", "面试官目的：考察安全基础。"),
            ("body", "回答重点：bcrypt 哈希 → salt rounds=12 → 不存明文 → 日志脱敏。"),
            ("body", "推荐回答模板：用户密码使用 bcrypt 哈希存储，salt rounds 设置为 12，数据库中只保存哈希值，不存明文。登录时通过 bcrypt.checkpw 校验。密码和 Token 等敏感信息在日志中都会脱敏，仅记录错误类型和 request_id。"),

            ("heading3", "Q34. 数据看板中的统计是怎么实现的？"),
            ("body", "面试官目的：考察聚合查询和性能意识。"),
            ("body", "回答重点：SQLAlchemy func.count → 按时间分组 → 缓存热门统计。"),
            ("body", "推荐回答模板：数据看板通过 SQLAlchemy 的 func.count 和 group_by 实现用户增长、面试次数、岗位分布等统计。按天/周聚合时使用数据库原生函数。部分热门指标会在进程内缓存一段时间，减少重复查询。"),

            ("heading2", "五、AI 应用与大模型（10 题）"),
            ("heading3", "Q35. 项目中接入了哪些大模型？为什么选择 DeepSeek？"),
            ("body", "面试官目的：考察模型选型和成本控制。"),
            ("body", "回答重点：DeepSeek 主选 → 成本低/中文好/接口兼容 OpenAI → 可替换。"),
            ("body", "推荐回答模板：项目主要接入 DeepSeek API。选择原因是：价格便宜，适合学生零预算项目；中文理解和生成效果不错，适合面试场景；接口兼容 OpenAI SDK，替换成本低。如果后续需要，也可以方便切换到其他兼容模型。"),

            ("heading3", "Q36. ★ AI 面试引擎的完整流程是什么？"),
            ("body", "面试官目的：考察对核心业务逻辑的理解。"),
            ("body", "回答重点：创建会话 → 抽第一题 → 用户回答 → AI 评分/追问决策 → 循环/结束。"),
            ("body", "推荐回答模板：流程是：用户选择岗位和难度创建面试会话；系统从题库抽取第一题；AI 以文字/语音/数字人方式读题；用户回答后，系统进行关键词匹配、完整度分析和 AI 质量评分；根据评分决定是追问还是出新题；循环直到题目用完、时间到或用户主动结束；最后生成多维度评估报告。"),

            ("heading3", "Q37. 抽题策略是怎么设计的？"),
            ("body", "面试官目的：考察业务规则设计。"),
            ("body", "回答重点：岗位匹配 → 难度过滤 → 已答题排除 → RAG 简历上下文增强。"),
            ("body", "推荐回答模板：抽题时会根据用户选择的岗位和难度过滤题库，排除已经回答过的题目。如果用户上传了简历，还会用 FAISS 检索与简历内容相关的题目或生成个性化问题，增强面试针对性。"),

            ("heading3", "Q38. 追问策略是怎么实现的？"),
            ("body", "面试官目的：考察细节设计和 AI 交互。"),
            ("body", "回答重点：每题最多 2 次追问 → 追问权重 0.4 → 基于回答质量决策。"),
            ("body", "推荐回答模板：每道原题最多追 2 次问，追问得分权重为 0.4。追问决策基于用户回答的关键词命中情况和完整度：如果回答比较模糊或缺少关键细节，系统会让 AI 追问；如果回答已经很完整，则进入下一题。"),

            ("heading3", "Q39. 评分公式是怎么设计的？"),
            ("body", "面试官目的：考察评分系统设计。"),
            ("body", "回答重点：关键词匹配 × 0.4 + 答案完整度 × 0.3 + AI 质量分 × 0.3。"),
            ("body", "推荐回答模板：评分公式是：关键词匹配分 × 0.4 + 答案完整度 × 0.3 + AI 质量分 × 0.3。关键词匹配看用户回答中是否包含题目预设的关键点；完整度看回答长度和结构；AI 质量分由 DeepSeek 从专业性和逻辑性角度给出。"),

            ("heading3", "Q40. 多维度评估报告是怎么生成的？"),
            ("body", "面试官目的：考察报告生成和 Prompt 应用。"),
            ("body", "回答重点：5 维度评分 → 逐题点评 → 改进建议 → Prompt 模板渲染。"),
            ("body", "推荐回答模板：评估报告从专业、逻辑、沟通、匹配、抗压 5 个维度评分。系统会汇总每道题的评分和 AI 点评，通过 Prompt 模板让 DeepSeek 生成总体评价和个性化改进建议。最终返回结构化的 JSON，前端渲染成可视化报告。"),

            ("heading3", "Q41. AI 服务超时或不可用时怎么降级？"),
            ("body", "面试官目的：考察系统稳定性设计。"),
            ("body", "回答重点：熔断器 → 内存题库 → 模板化评语 → 用户提示。"),
            ("body", "推荐回答模板：当 DeepSeek 超时或不可用时，熔断器进入 Open 状态，后续请求走本地内存题库。评分和报告生成也切换为模板化评语，而不是等待 AI。同时前端会提示用户『AI 深度分析暂不可用，展示基础分析』，保证核心流程不中断。"),

            ("heading3", "Q42. TTS/ASR 是怎么集成的？"),
            ("body", "面试官目的：考察语音交互实现。"),
            ("body", "回答重点：TTS 用 Edge TTS 服务端合成 → ASR 用 Web Speech API 前端识别。"),
            ("body", "推荐回答模板：TTS 使用 Edge TTS 在服务端合成语音，音色选择 zh-CN-YunjianNeural，合成后通过 HTTP 返回给前端播放。ASR 主要用浏览器原生的 Web Speech API 做实时语音识别，这样响应快且无需额外成本。后端也预留了百度智能云 ASR 免费层接口作为备选。"),

            ("heading3", "Q43. 如何控制 AI 调用成本？"),
            ("body", "面试官目的：考察成本意识和工程优化。"),
            ("body", "回答重点：选择低价模型 → Prompt 压缩 → 缓存 → 限流。"),
            ("body", "推荐回答模板：成本控制主要从四个方面：一是选择性价比高的 DeepSeek 模型；二是 Prompt 设计时精简上下文，只传必要信息；三是对题库和静态内容做缓存，减少重复调用；四是通过接口限流防止被滥用。"),

            ("heading3", "Q44. 简历优化功能是怎么实现的？"),
            ("body", "面试官目的：考察 AI 应用的具体落地方案。"),
            ("body", "回答重点：解析简历 → 提取关键词 → Prompt 模板 → AI 改写 → 对比展示。"),
            ("body", "推荐回答模板：简历优化流程是：先解析用户简历文本，提取技能、项目、经历等关键信息；然后把简历内容和目标岗位一起填入 Prompt 模板；调用 DeepSeek 生成优化建议；最后前端展示优化前后的对比，并高亮改进点。AI 不可用时返回关键词高亮和规则模板建议。"),

            ("heading2", "六、Prompt 工程与 RAG（8 题）"),
            ("heading3", "Q45. 项目中有哪些 Prompt 模板？"),
            ("body", "面试官目的：考察 Prompt 工程实践能力。"),
            ("body", "回答重点：出题/追问/评分/报告/简历优化/测评报告。"),
            ("body", "推荐回答模板：项目中有多个场景的 Prompt 模板：面试题目生成、根据回答生成追问、答案评分与点评、多维度评估报告、简历优化建议、职业测评报告。每个模板都包含角色设定、输入数据、输出格式要求和示例。"),

            ("heading3", "Q46. ★ 如何设计一个好的 Prompt？"),
            ("body", "面试官目的：考察 Prompt 设计方法论。"),
            ("body", "回答重点：角色明确 → 上下文充分 → 输出格式约束 → 示例说明 → 迭代调优。"),
            ("body", "推荐回答模板：我总结为五步：第一，明确 AI 角色，比如『你是一位资深技术面试官』；第二，提供充分上下文，如岗位、难度、用户简历；第三，约束输出格式，要求返回 JSON 或固定结构；第四，给示例说明，让模型理解期望；第五，根据输出效果迭代调优，调整描述和约束条件。"),

            ("heading3", "Q47. 如何避免 Prompt 注入？"),
            ("body", "面试官目的：考察 AI 安全意识。"),
            ("body", "回答重点：输入校验 → 分隔用户输入和系统指令 → 输出格式校验 → 敏感词过滤。"),
            ("body", "推荐回答模板：防止 Prompt 注入主要做四点：一是对用户输入做长度和敏感内容校验；二是在 Prompt 中用明确分隔符区分系统指令和用户内容，比如用 ### 包裹；三是对 AI 返回结果做 JSON Schema 校验，避免异常输出；四是过滤敏感词和不当内容。"),

            ("heading3", "Q48. ★ RAG 在你的项目中是怎么实现的？"),
            ("body", "面试官目的：考察 RAG 落地能力，这是 AI 应用岗高频问题。"),
            ("body", "回答重点：简历文本 → 分块 → Embedding → FAISS 索引 → 检索 → 拼接进 Prompt。"),
            ("body", "推荐回答模板：RAG 流程是：用户简历内容经过简单分块后，通过 Embedding 模型转成向量，存入 FAISS 索引；抽题时把当前岗位描述也转成向量，在 FAISS 中检索最相关的简历片段；把检索结果和用户回答一起拼进 Prompt 上下文，让 DeepSeek 生成更个性化的题目或追问。"),

            ("heading3", "Q49. FAISS 索引是怎么构建的？"),
            ("body", "面试官目的：考察向量检索具体实现。"),
            ("body", "回答重点：本地文件索引 → 进程内加载 → 独立构建脚本。"),
            ("body", "推荐回答模板：FAISS 索引通过独立脚本构建：读取简历文本，按句子或段落分块，调用 Embedding 接口获取向量，然后创建 FAISS 索引并保存到本地文件。后端启动时加载索引到内存，检索时直接查询内存索引。目前索引是进程内的，重启后重新加载。"),

            ("heading3", "Q50. Embedding 模型是怎么选择的？"),
            ("body", "面试官目的：考察 Embedding 理解和选型能力。"),
            ("body", "回答重点：开源中文模型 → 免费 → 本地/远程调用 → 根据效果调整。"),
            ("body", "推荐回答模板：项目使用开源的中文 Embedding 模型，比如 BAAI/bge-small-zh 或类似的免费模型。选择标准是中文效果好、模型小、可以免费使用。如果本地资源有限，也可以调用免费的 Embedding API。选型时会用几份样例简历测试检索效果，看 top-k 召回是否准确。"),

            ("heading3", "Q51. 向量检索在面试出题中起什么作用？"),
            ("body", "面试官目的：考察 RAG 的业务价值。"),
            ("body", "回答重点：个性化出题 → 结合用户经历 → 提高面试真实感。"),
            ("body", "推荐回答模板：向量检索让面试题目更个性化。比如用户简历里写了『做过一个电商项目』，系统检索到这段经历后，会在出题时生成与电商项目相关的问题，而不是泛泛地问八股文。这样面试更贴近真实面试场景，用户也能更好展示自己的项目经验。"),

            ("heading3", "Q52. Prompt 调优过程中遇到什么问题？"),
            ("body", "面试官目的：考察实际调优经验和问题解决能力。"),
            ("body", "回答重点：输出不稳定 → JSON 格式偶尔不对 → 增加格式约束和示例 → 加重试/校验。"),
            ("body", "推荐回答模板：最开始 DeepSeek 返回的 JSON 格式不固定，偶尔缺少字段或解析失败。我通过三个方法解决：一是在 Prompt 里明确输出 JSON 格式和字段说明；二是给 1-2 个示例；三是后端对返回结果做 JSON 校验，失败时重试一次或返回降级模板。"),

            ("heading2", "七、部署与工程化（8 题）"),
            ("heading3", "Q53. 项目是怎么部署的？"),
            ("body", "面试官目的：考察部署经验和 DevOps 基础。"),
            ("body", "回答重点：Docker 打包 → Render 免费层 → Supabase 数据库 → 环境变量管理。"),
            ("body", "推荐回答模板：后端通过 Dockerfile 打包成镜像，部署在 Render 的免费 Web Service 上。数据库用 Supabase 提供的免费 PostgreSQL。前端通过 Vite 构建后作为静态站点部署。敏感信息如 API Key、数据库密码通过环境变量注入，不写入代码。"),

            ("heading3", "Q54. Dockerfile 是怎么写的？"),
            ("body", "面试官目的：考察容器化基础。"),
            ("body", "回答重点：多阶段构建 → 基础镜像 → 安装依赖 → 暴露端口 → 启动命令。"),
            ("body", "推荐回答模板：Dockerfile 基于 python:3.11-slim 镜像，先安装依赖，再复制项目代码，暴露 8000 端口，最后用 uvicorn 启动 FastAPI。生产环境使用非 root 用户运行，提高安全性。本地开发配合 docker-compose.yml 启动 PostgreSQL。"),

            ("heading3", "Q55. 本地开发环境是怎么搭建的？"),
            ("body", "面试官目的：考察环境管理能力。"),
            ("body", "回答重点：Python 虚拟环境 → 安装依赖 → 配置 .env → docker-compose 启动数据库 → 运行后端/前端。"),
            ("body", "推荐回答模板：本地开发步骤：创建 Python 虚拟环境并安装 requirements.txt；复制 .env.example 为 .env 并填写 DeepSeek API Key；用 docker-compose up 启动 PostgreSQL；执行 alembic upgrade head 初始化数据库；分别启动后端 uvicorn 和前端 pnpm dev。"),

            ("heading3", "Q56. 项目中的测试策略是什么？"),
            ("body", "面试官目的：考察测试意识和实践能力。"),
            ("body", "回答重点：单元测试 → 集成测试 → E2E 测试 → 覆盖率要求。"),
            ("body", "推荐回答模板：测试分三层：后端用 pytest 做单元测试和接口测试，重点覆盖服务层和降级逻辑；前端用 Vitest 做组件和工具函数测试；用 Playwright 做 E2E 测试覆盖核心用户流程。目标是核心模块测试覆盖率达到 80% 以上。"),

            ("heading3", "Q57. Git 分支管理策略是什么？"),
            ("body", "面试官目的：考察版本控制协作规范。"),
            ("body", "回答重点：main 保护 → feature 分支 → PR 合并 → 提交信息规范。"),
            ("body", "推荐回答模板：项目使用简化版 Git Flow：main 分支是生产就绪分支，禁止直接推送；每个功能从 main 切出 feature/模块-功能 分支；完成后通过 PR 合并回 main。提交信息遵循 conventional commit 规范，比如 feat:、fix:、docs: 等前缀。"),

            ("heading3", "Q58. CI/CD 有没有做？怎么做的？"),
            ("body", "面试官目的：考察自动化和工程成熟度。"),
            ("body", "回答重点：代码提交触发检查 → lint/test → 自动部署（或手动部署）。"),
            ("body", "推荐回答模板：作为学生项目，CI/CD 做得比较轻量。代码提交后会运行 ruff 检查和基础测试。部署到 Render 是自动的，因为 Render 绑定了 GitHub 仓库，main 分支更新后会自动重新构建和部署。"),

            ("heading3", "Q59. 如何监控线上服务？"),
            ("body", "面试官目的：考察可观测性意识。"),
            ("body", "回答重点：日志记录 → 错误告警 → 接口耗时统计 → 定期查看 Render 面板。"),
            ("body", "推荐回答模板：监控主要依靠日志：每个请求都有 request_id，错误日志会记录异常堆栈。Render 提供了基础的服务状态面板，可以看到 CPU、内存、请求量等。关键接口会记录 P95 耗时，超过阈值时排查优化。"),

            ("heading3", "Q60. 项目中的安全机制有哪些？"),
            ("body", "面试官目的：考察安全基础。"),
            ("body", "回答重点：密码哈希 → JWT 鉴权 → 接口限流 → 输入校验 → 敏感数据脱敏 → CORS 配置。"),
            ("body", "推荐回答模板：安全措施包括：用户密码用 bcrypt 哈希；接口用 JWT 鉴权并做权限隔离；敏感操作和接口有速率限制；所有用户输入做 Pydantic 校验；日志中密码、Token、简历文本脱敏；CORS 只允许指定前端域名和端口。"),

            ("heading2", "附录：题库速查表"),
            ("body", "以下为高频必背题，建议优先准备："),
            ("bullet", "Q1. 请用 1-2 分钟介绍一下你的项目"),
            ("bullet", "Q5. 项目最大的难点是什么？你怎么解决的？"),
            ("bullet", "Q9. 项目整体技术架构是什么？"),
            ("bullet", "Q17. FastAPI 的依赖注入是怎么工作的？"),
            ("bullet", "Q36. AI 面试引擎的完整流程是什么？"),
            ("bullet", "Q46. 如何设计一个好的 Prompt？"),
            ("bullet", "Q48. RAG 在你的项目中是怎么实现的？"),
            ("bullet", "Q53. 项目是怎么部署的？"),
        ]
    },
]


def build_document():
    doc = Document()
    for section in doc.sections:
        section.top_margin = Cm(2.54)
        section.bottom_margin = Cm(2.54)
        section.left_margin = Cm(3.17)
        section.right_margin = Cm(3.17)

    # 封面
    for _ in range(4):
        doc.add_paragraph()
    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    run = p.add_run('AI应用开发实习求职方案')
    set_run_font(run, '宋体', 22, bold=True)
    doc.add_paragraph()
    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    run = p.add_run('基于项目：AI模拟面试官与职业规划系统')
    set_run_font(run, '宋体', 14, bold=True)
    doc.add_paragraph()
    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    run = p.add_run('生成日期：2026-07-11')
    set_run_font(run, '宋体', 12)
    doc.add_page_break()

    # 目录
    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    run = p.add_run('目录')
    set_run_font(run, '宋体', 16, bold=True)
    doc.add_paragraph()
    for idx, section in enumerate(SECTIONS, 1):
        p = doc.add_paragraph()
        run = p.add_run(f"{idx}. {section['title']}")
        set_run_font(run, '宋体', 10.5)
    doc.add_page_break()

    # 正文
    for section in SECTIONS:
        add_heading1(doc, section['title'])
        for item_type, item_value in section['content']:
            if item_type == 'heading2':
                add_heading2(doc, item_value)
            elif item_type == 'heading3':
                add_heading3(doc, item_value)
            elif item_type == 'body':
                add_body(doc, item_value)
            elif item_type == 'bullet':
                add_bullet(doc, item_value)
            elif item_type == 'table':
                add_table(doc, item_value['headers'], item_value['rows'])
        doc.add_page_break()

    doc.save(OUTPUT_PATH)
    print(f"Document saved to: {OUTPUT_PATH}")


if __name__ == '__main__':
    build_document()
