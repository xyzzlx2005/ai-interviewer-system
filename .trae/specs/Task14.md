# Task 14: 简历文件解析系统 — 开发文档

> **Task 编号**：Task 14
> **优先级**：P2
> **对应功能**：F1.3 简历解析与关键信息提取
> **所属阶段**：二期完整版
> **依从文档**：宪法 v1.1 §2.2.6 S-01、AGENTS.md v0.7 §7 二期技术决策
> **预计工时**：2 周

---

## 一、功能需求说明

### 1.1 背景与目标

现有 MVP 版本仅支持三个多行文本框手动录入简历，用户体验较差。Task 14 的目标是实现简历文件解析功能，支持用户上传 PDF/Word 格式的简历文件，系统自动提取其中的关键信息（教育背景、技能、项目经历等），填充到简历表单中，用户可在自动提取的基础上进行修改确认。

### 1.2 核心功能需求

| 编号 | 功能点 | 优先级 | 详细说明 |
|------|--------|--------|---------|
| R1 | PDF 文件解析 | P1 | 支持 .pdf 格式简历上传，提取文本内容 |
| R2 | Word 文件解析 | P1 | 支持 .docx 格式简历上传，提取文本内容 |
| R3 | 教育背景提取 | P1 | 自动识别学历、学校、专业、入学/毕业时间 |
| R4 | 技能关键词提取 | P1 | 自动识别技术栈、工具、语言等技能关键词 |
| R5 | 项目经历提取 | P2 | 自动识别项目名称、时间、描述、职责 |
| R6 | 工作经历提取 | P2 | 自动识别公司、职位、时间、工作内容 |
| R7 | 个人信息提取 | P2 | 自动识别姓名、联系方式、邮箱 |
| R8 | 手动确认与修改 | P1 | 提取结果预填到表单，用户可编辑确认 |
| R9 | 解析结果对比 | P2 | 展示提取前后对比，标注不确定项 |

### 1.3 非功能需求

| 编号 | 需求 | 标准 |
|------|------|------|
| NFR1 | 解析准确率 | PDF 文本提取准确率 ≥ 90%，关键词抽取准确率 ≥ 80% |
| NFR2 | 文件大小限制 | 单文件 ≤ 5MB |
| NFR3 | 支持格式 | PDF (.pdf)、Word (.docx)，不支持 .doc 旧格式 |
| NFR4 | 响应时间 | 单次解析 ≤ 3 秒（不含 AI 深度分析） |
| NFR5 | 隐私保护 | 解析后不存储原始文件，仅保存提取的结构化文本 |

### 1.4 使用场景

**Scenario 1: 上传 PDF 简历并自动提取**
- GIVEN: 用户已登录，进入简历编辑页面
- WHEN: 用户上传一份 PDF 格式的简历文件
- THEN:
  1. 系统验证文件格式和大小
  2. 后端使用 PyPDF2 提取文本内容
  3. 关键词匹配算法提取结构化信息（教育/技能/项目）
  4. 提取结果预填到简历表单的三个文本框中
  5. 用户可查看并编辑修改
  6. 用户点击"保存"后持久化到数据库

**Scenario 2: 解析失败的降级处理**
- GIVEN: 用户上传一份扫描件 PDF（图片格式，无文本层）
- WHEN: 系统尝试提取文本失败
- THEN:
  1. 返回友好提示："该 PDF 为图片格式，无法自动提取，请手动填写"
  2. 提供手动录入入口
  3. 不阻塞用户流程

**Scenario 3: Word 文档解析**
- GIVEN: 用户上传一份 .docx 格式的简历
- WHEN: 系统解析 Word 文档
- THEN:
  1. 使用 python-docx 提取段落、表格中的文本
  2. 按相同规则提取结构化信息
  3. 预填到表单供用户确认

---

## 二、技术实现方案

### 2.1 技术选型（零预算约束）

| 模块 | 技术方案 | 说明 |
|------|---------|------|
| PDF 解析 | PyPDF2 | Python 开源库，纯文本提取，免费 |
| Word 解析 | python-docx | Python 开源库，.docx 格式，免费 |
| 关键词提取 | 正则表达式 + 关键词匹配 | 基于预设技能词典和教育关键词 |
| 文件存储 | 内存处理，不持久化原始文件 | 符合零预算 + 隐私保护要求 |
| AI 辅助（可选） | DeepSeek API 优化提取结果 | 降级方案：纯规则提取 |

> **禁止项**（宪法 P-06.1）：不引入任何付费 OCR/简历解析 API，不使用阿里云/腾讯云等第三方付费服务。

### 2.2 整体架构

```
用户上传文件
    │
    ▼
┌─────────────────────────────────┐
│  ResumeParserController         │
│  - 文件验证（格式/大小）          │
│  - 多格式分发（PDF/Word）        │
└─────────────┬───────────────────┘
              │
     ┌────────┴────────┐
     ▼                 ▼
┌───────────┐    ┌───────────┐
│ PDFParser │    │ DocxParser│
│  PyPDF2   │    │python-docx│
└─────┬─────┘    └─────┬─────┘
      │                │
      └────────┬───────┘
               ▼
     ┌──────────────────┐
     │ TextExtractor    │
     │  - 原始文本提取   │
     │  - 段落/标题识别  │
     └────────┬─────────┘
              ▼
     ┌──────────────────┐
     │ InfoExtractor    │
     │  - 教育背景提取   │
     │  - 技能关键词匹配 │
     │  - 项目经历识别   │
     └────────┬─────────┘
              ▼
     ┌──────────────────┐
     │ ResultFormatter  │
     │  - 结构化输出     │
     │  - 对应表单字段   │
     └──────────────────┘
```

### 2.3 核心算法设计

#### 2.3.1 教育背景提取

```
规则1: 关键词匹配
  - 学历关键词：本科/硕士/博士/大专/高中/Bachelor/Master/PhD
  - 学校关键词：大学/学院/学校/University/College/Institute
  - 专业关键词：专业/主修/方向/Major/Specialty

规则2: 时间提取
  - 正则匹配：YYYY.MM - YYYY.MM / YYYY年 - YYYY年 / YYYY - YYYY

规则3: 段落识别
  - 定位"教育背景"等标题段落
  - 提取标题后 2-5 行内容
```

#### 2.3.2 技能关键词提取

```
规则1: 词典匹配
  - 预设技能词典：前端/后端/数据库/工具/语言 等分类
  - 匹配方式：全文本扫描，不区分大小写
  - 去重与排序：按出现频次排序

规则2: 上下文增强
  - "技能"、"技术栈"等标题下的内容优先提取
  - 项目经历中的技术词加权
```

#### 2.3.3 项目经历提取

```
规则1: 标题识别
  - 关键词：项目经历/项目经验/Project Experience
  - 项目名称模式：通常为第一行，加粗或单独成行

规则2: 时间提取
  - 与教育背景相同的时间正则模式

规则3: 描述提取
  - 项目名称后到下一个项目标题之间的内容
  - 保留要点符号（• / - / 数字序号）
```

---

## 三、接口设计

### 3.1 API 端点列表

| 方法 | 路径 | 说明 | 鉴权 |
|------|------|------|------|
| POST | `/api/resume/parse` | 上传并解析简历文件 | 是 |
| GET | `/api/resume/parse/{task_id}` | 获取解析结果（异步可选） | 是 |

### 3.2 接口详细设计

#### POST /api/resume/parse

**功能**：上传简历文件，返回提取的结构化信息

**请求**：
- Content-Type: `multipart/form-data`
- 参数：

| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| file | File | 是 | 简历文件（.pdf / .docx） |
| extract_mode | String | 否 | 提取模式：basic（仅文本）/ structured（结构化，默认） |

**成功响应（200）**：
```json
{
  "success": true,
  "file_name": "resume.pdf",
  "file_type": "pdf",
  "raw_text_length": 2345,
  "extracted_data": {
    "education": "XX大学 计算机科学与技术 本科\n2018.09 - 2022.06\n主修课程：...",
    "skills": "JavaScript, TypeScript, React, Vue, Node.js, MySQL, Git",
    "project_exp": "项目一：XX管理系统\n技术栈：React + Node.js + MySQL\n职责：...\n\n项目二：...",
    "work_exp": null,
    "personal_info": {
      "name": "张三",
      "phone": "138****1234",
      "email": "zhangsan@example.com"
    }
  },
  "confidence": {
    "education": 0.85,
    "skills": 0.92,
    "project_exp": 0.75
  },
  "warnings": [
    "未检测到工作经历",
    "部分项目时间可能识别不准确，请核对"
  ]
}
```

**错误响应**：

| 状态码 | error_code | 说明 |
|--------|-----------|------|
| 400 | PARAM_001 | 文件为空 |
| 400 | PARAM_002 | 文件格式不支持（仅支持 .pdf / .docx） |
| 400 | PARAM_003 | 文件大小超过限制（5MB） |
| 400 | PARSE_001 | PDF 解析失败（图片格式，无文本层） |
| 400 | PARSE_002 | Word 解析失败（文件损坏或格式不兼容） |
| 401 | AUTH_001 | 未登录 |
| 500 | SERVER_001 | 服务器内部错误 |

---

## 四、数据结构设计

### 4.1 请求/响应模型（Pydantic）

```python
class ParseResumeResponse(BaseModel):
    success: bool
    file_name: str
    file_type: str  # pdf / docx
    raw_text_length: int
    extracted_data: ExtractedData
    confidence: ConfidenceScores
    warnings: list[str]

class ExtractedData(BaseModel):
    education: str | None
    skills: str | None
    project_exp: str | None
    work_exp: str | None
    personal_info: PersonalInfo | None

class PersonalInfo(BaseModel):
    name: str | None
    phone: str | None
    email: str | None

class ConfidenceScores(BaseModel):
    education: float  # 0-1
    skills: float
    project_exp: float
```

### 4.2 数据存储说明

**不新增数据库表**，解析结果不持久化：
- 原始文件：内存处理后立即丢弃，不保存到磁盘
- 解析结果：仅返回给前端，由用户确认后通过现有 `/api/resume` 接口保存
- 原因：符合隐私保护原则，减少存储开销，且用户确认后的数据才有效

### 4.3 技能词典数据结构

```python
SKILL_DICTIONARY = {
    "frontend": {
        "languages": ["JavaScript", "TypeScript", "HTML", "CSS"],
        "frameworks": ["React", "Vue", "Angular", "Next.js", "Nuxt.js"],
        "tools": ["Webpack", "Vite", "npm", "yarn", "pnpm"],
    },
    "backend": {
        "languages": ["Python", "Java", "Go", "Node.js", "PHP"],
        "frameworks": ["Django", "Flask", "FastAPI", "Spring Boot", "Express"],
        "databases": ["MySQL", "PostgreSQL", "MongoDB", "Redis"],
    },
    # ... 更多分类
}
```

---

## 五、开发步骤

### Phase 1: 基础架构（0.5 周）

| 步骤 | 内容 | 交付物 |
|------|------|--------|
| 1.1 | 创建 resume_parser 模块目录结构 | `app/services/resume_parser/` |
| 1.2 | 安装依赖：PyPDF2、python-docx | `pyproject.toml` 更新 |
| 1.3 | 实现文件验证中间件（格式/大小检查） | `resume_parser/validators.py` |
| 1.4 | 设计并实现 Pydantic 响应模型 | `app/schemas/resume.py` 更新 |

### Phase 2: 解析引擎（0.5 周）

| 步骤 | 内容 | 交付物 |
|------|------|--------|
| 2.1 | 实现 PDF 文本提取器（PyPDF2） | `resume_parser/pdf_parser.py` |
| 2.2 | 实现 Word 文本提取器（python-docx） | `resume_parser/docx_parser.py` |
| 2.3 | 实现段落/标题识别工具 | `resume_parser/text_processor.py` |
| 2.4 | 构建技能词典（中英文） | `resume_parser/skill_dictionary.py` |

### Phase 3: 信息提取（0.5 周）

| 步骤 | 内容 | 交付物 |
|------|------|--------|
| 3.1 | 实现教育背景提取算法 | `resume_parser/extractors/education.py` |
| 3.2 | 实现技能关键词提取算法 | `resume_parser/extractors/skills.py` |
| 3.3 | 实现项目经历提取算法 | `resume_parser/extractors/projects.py` |
| 3.4 | 实现置信度计算 | `resume_parser/confidence.py` |

### Phase 4: API 与前端集成（0.5 周）

| 步骤 | 内容 | 交付物 |
|------|------|--------|
| 4.1 | 实现 ResumeRouter 解析端点 | `app/routers/resume.py` 更新 |
| 4.2 | 前端上传组件（文件选择 + 拖拽） | `components/resume/ResumeUploader.tsx` |
| 4.3 | 前端解析结果展示与确认 | `components/resume/ParseResultReview.tsx` |
| 4.4 | 集成到简历编辑页面 | `pages/ResumePage.tsx` 更新 |

---

## 六、测试要点

### 6.1 单元测试

| 测试模块 | 测试要点 | 用例数 |
|----------|---------|--------|
| PDF 解析器 | 正常 PDF 提取、空 PDF、加密 PDF、扫描件 PDF | 5+ |
| Word 解析器 | 正常 docx、空文档、表格提取、段落提取 | 5+ |
| 教育提取 | 本科/硕士/博士、不同格式时间、中英文混合 | 10+ |
| 技能提取 | 纯英文、纯中文、中英混合、同义词识别 | 10+ |
| 项目提取 | 多个项目、单个项目、时间格式识别 | 5+ |
| 置信度计算 | 高置信/中置信/低置信场景 | 5+ |

### 6.2 集成测试

| 测试场景 | 测试要点 |
|----------|---------|
| 完整解析流程 | 上传 PDF → 提取 → 返回结构化数据 |
| 文件验证 | 格式错误、大小超限、空文件 |
| API 端点 | 请求/响应格式、鉴权、错误处理 |
| 前端集成 | 上传 → 展示 → 确认 → 保存全流程 |

### 6.3 样本测试集

准备 10 份样本简历用于验收测试：
| 样本 | 类型 | 特点 |
|------|------|------|
| 1 | PDF，标准格式 | 文本清晰，结构完整 |
| 2 | PDF，两栏布局 | 较复杂的排版 |
| 3 | PDF，扫描件 | 无文本层（应降级提示） |
| 4 | DOCX，标准格式 | 含表格和段落 |
| 5 | DOCX，项目经历丰富 | 5+ 项目经历 |
| 6 | PDF，英文简历 | 全英文内容 |
| 7 | PDF，中英混合 | 中英文混排 |
| 8 | DOCX，内容较少 | 应届生简版简历 |
| 9 | PDF，工作经历多 | 5+ 年工作经验 |
| 10 | 边界测试 | 空文件、超大文件、错误格式 |

### 6.4 验收指标

- PDF 文本提取准确率 ≥ 90%（以正确提取的字符数计）
- 技能关键词抽取准确率 ≥ 80%（与人工标注对比）
- 教育背景识别率 ≥ 70%（正确识别学历+学校）
- 所有错误场景有友好提示
- 文件大小限制生效（>5MB 拒绝）

---

## 七、注意事项与约束

### 7.1 安全与隐私

1. **原始文件不存储**：解析完成后立即从内存中释放，不写入磁盘
2. **日志脱敏**：日志中不打印简历内容、个人信息等敏感数据
3. **文件验证**：严格校验文件扩展名和 MIME 类型，防止恶意文件上传
4. **大小限制**：5MB 硬限制，防止大文件攻击

### 7.2 技术约束

1. **开源优先**：仅使用 PyPDF2、python-docx 等开源免费库
2. **禁止付费 OCR**：不引入任何付费 OCR 服务（宪法 P-06.1）
3. **扫描件不处理**：图片格式 PDF 直接返回提示，不做 OCR
4. **纯规则提取**：MVP 版本不依赖 AI，纯规则+词典匹配，保证可用性

### 7.3 降级策略

```
AI 辅助提取（可选增强）
    │
    ├─ 成功 → 优化提取结果，提高准确率
    └─ 失败/不可用 → 纯规则提取（保证基础功能可用）
```

### 7.4 兼容性

- 支持的 PDF 版本：1.4+（文本层格式）
- 支持的 Word 版本：.docx（Office 2007+），不支持 .doc 旧格式
- 编码：UTF-8 优先，自动检测常见编码

### 7.5 性能要求

- 单文件解析（1-5 页）：≤ 3 秒
- 内存占用：单文件峰值 ≤ 100MB
- 并发：支持 10 并发解析不超时

---

## 八、依赖与风险

### 8.1 依赖项

| 依赖 | 类型 | 说明 |
|------|------|------|
| PyPDF2 | Python 库 | PDF 文本提取 |
| python-docx | Python 库 | Word 文档解析 |
| 现有 Resume API | 后端 | 保存提取结果复用现有接口 |
| 现有 Resume 页面 | 前端 | 在简历编辑页添加上传入口 |

### 8.2 风险与缓解

| 风险 | 概率 | 影响 | 缓解措施 |
|------|------|------|---------|
| 简历格式多样，规则提取准确率低 | 高 | 中 | 提供手动编辑确认，规则持续优化 |
| 扫描件 PDF 无法识别用户困惑 | 中 | 低 | 明确提示支持的文件类型，引导手动录入 |
| PyPDF2 对复杂排版提取乱序 | 中 | 中 | 多算法尝试，提取文本后做顺序修正 |
| 英文简历识别率低 | 中 | 低 | 补充英文关键词词典 |
| 用户上传恶意文件 | 低 | 高 | 严格文件验证、不执行任何内容、内存中处理 |

---

## 九、相关文档

- 宪法 v1.1 §2.2.6 S-01 简历文件解析准确率验收标准
- AGENTS.md §7 技术决策：简历文件解析方案
- 立项规划与功能清单.md F1.3 简历解析功能
- 现有 ResumeService / ResumeRouter 代码
