# Task 17: 简历优化与求职材料生成系统

> **Task 编号**：Task 17
> **优先级**：P2
> **对应功能**：F8 简历优化与求职材料生成
> **所属阶段**：二期完整版
> **依从文档**：宪法 v1.1 §2.2.6 S-04、AGENTS.md v0.7 §7 二期技术决策
> **预计工时**：2 周

---

## 1. Requirement（需求定义）

### 1.1 背景与目标

用户填写简历后，需要获得专业的优化建议，提升简历质量。Task 17 的目标是提供 AI 驱动的简历优化能力，支持简历措辞自动优化、针对性求职信生成、面试自我介绍稿生成，并展示优化前后对比。

### 1.2 核心需求

**R1: 简历内容智能优化**
- AI 改写简历文本（教育背景、技能特长、项目经历），提升专业度和吸引力
- 支持按目标岗位定制化优化（可选）
- 优化类型可选：full（全部）/ skills（仅技能）/ projects（仅项目）
- 使用 STAR 法则优化项目描述，量化成果，添加行业专业术语

**R2: 优化前后对比展示**
- 左右分栏对比展示原文和优化后文本
- 标注修改的段落和关键词，附改进理由
- 改进类型分类：量化描述、结构优化、措辞改进、关键词增强
- 支持逐条接受或拒绝修改

**R3: 针对性求职信生成**
- 根据目标岗位、职位描述和个人简历生成定制化求职信
- 字数控制在 300-500 字
- 支持多种风格：专业型、热情型、简洁型
- 支持重新生成（换风格/侧重点）
- 支持一键复制到剪贴板

**R4: 自我介绍稿生成**
- 生成 1-3 分钟面试自我介绍文稿
- 结合个人简历亮点和目标岗位要求
- 支持不同时长版本（1分钟/2分钟/3分钟）
- 支持一键复制

**R5: 优化历史记录管理**
- 保存每次优化结果，支持历史查看
- 每个用户最多保留最近 10 条优化记录
- 支持查看历史优化详情和对比
- 支持一键应用优化结果到个人简历

**R6: 多维度改进建议**
- 从内容、结构、措辞、关键词等维度给出总体建议
- 每条建议包含：改进点、具体说明、预期效果
- 提供简历常见问题自查清单

**R7: 降级策略**
- AI 不可用时，提供规则模板化建议
- 展示关键词增强建议（按岗位类型）
- 提供量化描述模板和 STAR 法则应用指南
- 明确提示用户"AI 优化暂不可用"

---

## 2. Scenario（场景定义）

### Scenario 1: 简历智能优化（成功路径）

- **GIVEN** 用户已登录，已填写个人简历，进入简历优化页面
- **WHEN** 用户选择"智能优化"，选择目标岗位（可选），点击开始优化
- **THEN**
  1. 系统调用 DeepSeek API，基于简历内容和目标岗位生成优化建议
  2. 以左右对比形式展示原文和优化后的文本
  3. 标注修改的段落和关键词，附改进理由
  4. 用户可逐条接受或拒绝修改
  5. 用户确认后可一键应用到个人简历
  6. 优化结果保存到历史记录

### Scenario 2: AI 不可用时的降级（失败路径）

- **GIVEN** DeepSeek API 超时或不可用（熔断器已打开）
- **WHEN** 用户发起简历优化请求
- **THEN**
  1. 系统返回"AI 优化暂不可用，以下为基础优化建议"提示
  2. 展示规则模板化的改进建议（关键词增强、量化描述等）
  3. 提供常见问题自查清单
  4. 用户仍可手动修改简历
  5. 降级状态以黄色警告条明确提示

### Scenario 3: 求职信生成（成功路径）

- **GIVEN** 用户已填写简历，选定目标岗位和职位描述
- **WHEN** 用户点击"生成求职信"，选择风格（专业型/热情型/简洁型）
- **THEN**
  1. 系统结合个人简历 + 目标岗位 + 职位描述生成定制化求职信
  2. 展示求职信正文，字数统计
  3. 支持复制到剪贴板
  4. 支持重新生成（换风格/侧重点）
  5. 可保存到历史记录

### Scenario 4: 优化历史查看（成功路径）

- **GIVEN** 用户历史上有多次简历优化记录
- **WHEN** 用户进入优化历史页面
- **THEN**
  1. 展示历史优化记录列表（按时间倒序）
  2. 每条记录显示：优化类型、是否 AI 生成、是否已应用、优化时间
  3. 点击某条记录可查看详情（优化前后对比、改进点说明）
  4. 支持将历史优化结果再次应用到简历

---

## 3. 模块边界与职责

### 3.1 后端模块

| 模块 | 职责 | 输入 | 输出 | 依赖 | 失败模式 |
|------|------|------|------|------|---------|
| **ResumeOptimizeService** | 简历优化调度、历史管理、应用优化 | 用户 ID、优化类型、目标岗位 | 优化结果、历史记录 | ResumeService、AIService | AI 调用超时 → 降级模板 |
| **AIService（扩展）** | AI 简历优化、求职信生成、自我介绍生成 | Prompt 模板 + 简历数据 | AI 生成的文本内容 | DeepSeek API | 超时/5xx → 降级模板 |
| **TemplateOptimizer** | 规则模板降级优化 | 简历内容、岗位类型 | 模板化建议 | 内置规则库 | 无（纯本地逻辑） |

### 3.2 前端模块

| 模块 | 职责 | 输入 | 输出 | 依赖 | 失败模式 |
|------|------|------|------|------|---------|
| **ResumeOptimizePage** | 优化主页面（左右对比视图） | 简历数据、优化结果 | 用户操作（接受/拒绝/应用） | API 服务 | API 失败 → 展示错误提示 |
| **DiffViewer** | 优化前后对比展示 | 原文、优化后文本 | 高亮差异 | diff 算法 | 内容过长 → 虚拟滚动 |
| **CoverLetterPage** | 求职信生成页面 | 岗位信息、简历摘要 | 求职信内容 | API 服务 | API 失败 → 降级提示 |
| **OptimizeHistory** | 历史记录列表与详情 | 历史记录数据 | 用户操作（查看/应用） | API 服务 | 加载失败 → 重试按钮 |

---

## 4. 数据模型设计

### 4.1 数据库表设计

**表名：resume_optimizations**

| 字段 | 类型 | 约束 | 说明 |
|------|------|------|------|
| id | Integer | PK, auto_increment | 优化记录 ID |
| user_id | Integer | FK → users.id, NOT NULL | 用户 ID |
| target_position_id | Integer | FK → positions.id, nullable | 目标岗位 ID |
| optimize_type | String(20) | NOT NULL | 优化类型：full/skills/projects |
| original_content | JSON | NOT NULL | 原始内容快照 |
| optimized_content | JSON | NOT NULL | 优化后内容 |
| improvements | JSON | NULL | 改进点列表 |
| overall_suggestions | JSON | NULL | 总体建议 |
| is_ai_generated | Boolean | DEFAULT true | 是否 AI 生成 |
| is_applied | Boolean | DEFAULT false | 是否已应用到简历 |
| created_at | DateTime | DEFAULT now() | 创建时间 |

**表名：cover_letter_records**

| 字段 | 类型 | 约束 | 说明 |
|------|------|------|------|
| id | Integer | PK | 记录 ID |
| user_id | Integer | FK → users.id, NOT NULL | 用户 ID |
| position_id | Integer | FK → positions.id, nullable | 目标岗位 |
| content | TEXT | NOT NULL | 求职信内容 |
| job_description | TEXT | NULL | 职位描述原文 |
| style | String(20) | DEFAULT 'professional' | 风格类型 |
| is_ai_generated | Boolean | DEFAULT true | 是否 AI 生成 |
| created_at | DateTime | DEFAULT now() | 创建时间 |

### 4.2 Pydantic 模型

```python
class OptimizeResumeRequest(BaseModel):
    target_position_id: int | None = None
    optimize_type: Literal["full", "skills", "projects"] = "full"

class ImprovementItem(BaseModel):
    section: str
    original_text: str
    optimized_text: str
    improvement_type: str  # quantification / structure / wording / keyword
    reason: str

class OptimizeResumeResponse(BaseModel):
    optimization_id: int
    optimize_type: str
    is_ai_generated: bool
    optimized_content: dict
    improvements: list[ImprovementItem]
    overall_suggestions: list[str]
    created_at: datetime

class CoverLetterRequest(BaseModel):
    position_id: int | None = None
    job_description: str | None = None
    style: Literal["professional", "passionate", "concise"] = "professional"

class CoverLetterResponse(BaseModel):
    record_id: int
    content: str
    is_ai_generated: bool

class SelfIntroRequest(BaseModel):
    position_id: int | None = None
    duration: Literal["1min", "2min", "3min"] = "2min"

class SelfIntroResponse(BaseModel):
    content: str
    is_ai_generated: bool
```

---

## 5. API 接口设计（详细）

| 序号 | 方法 | 路径 | 说明 | 权限 |
|------|------|------|------|------|
| 1 | POST | `/api/resume/optimize` | 发起简历优化 | 登录 |
| 2 | GET | `/api/resume/optimize/history` | 获取优化历史列表 | 登录 |
| 3 | GET | `/api/resume/optimize/{id}` | 获取单条优化详情 | 登录 |
| 4 | POST | `/api/resume/optimize/{id}/apply` | 应用优化结果到简历 | 登录 |
| 5 | POST | `/api/resume/cover-letter` | 生成求职信 | 登录 |
| 6 | POST | `/api/resume/self-intro` | 生成自我介绍稿 | 登录 |
| 7 | GET | `/api/resume/cover-letter/history` | 获取求职信历史 | 登录 |

### 5.1 POST /api/resume/optimize - 发起简历优化

**请求体**：
```json
{
  "target_position_id": 3,
  "optimize_type": "full"
}
```

**成功响应（200）**：
```json
{
  "optimization_id": 12,
  "optimize_type": "full",
  "is_ai_generated": true,
  "optimized_content": {
    "education": "优化后的教育背景...",
    "skills": "优化后的技能...",
    "project_exp": "优化后的项目经历..."
  },
  "improvements": [
    {
      "section": "project_exp",
      "original_text": "负责前端开发",
      "optimized_text": "主导 5 人前端团队完成 XX 系统重构，首屏加载速度提升 40%",
      "improvement_type": "quantification",
      "reason": "添加了团队规模和具体成果数据，更有说服力"
    }
  ],
  "overall_suggestions": [
    "建议补充更多项目中的量化成果",
    "技能描述可按熟练程度排序"
  ],
  "created_at": "2026-06-30T10:00:00Z"
}
```

**错误响应**：
- 400: 参数错误（INVALID_PARAM_001）
- 503: AI 服务不可用（降级返回，is_ai_generated=false）

### 5.2 GET /api/resume/optimize/history - 获取优化历史

**查询参数**：
- `page`: 页码（默认 1）
- `page_size`: 每页数量（默认 10，最大 20）

**成功响应（200）**：
```json
{
  "items": [
    {
      "id": 12,
      "optimize_type": "full",
      "is_ai_generated": true,
      "is_applied": false,
      "target_position": "前端工程师",
      "created_at": "2026-06-30T10:00:00Z"
    }
  ],
  "total": 5,
  "page": 1,
  "page_size": 10
}
```

---

## 6. 关键技术决策

### 6.1 纯前端 Diff 对比方案

**选择**：不引入第三方 diff 库，使用自定义轻量 diff 算法

**原因**：
- 零预算约束：不引入付费 diff 服务
- 轻量需求：仅需段落级别的差异对比，无需精确到字符
- 自定义可控：可根据简历优化场景定制高亮规则
- 减小 bundle 体积：避免引入完整 diff 库（如 diff-match-patch 约 20KB）

**实现方式**：
- 按行/段落分割文本
- 基于字符串相似度（编辑距离）判断修改类型
- 使用 CSS 高亮显示新增/删除/修改部分

### 6.2 AI 调用降级策略

**架构**：同步调用 + 超时降级（不同于 Task 16/19 的异步生成）

**原因**：
- 简历优化是同步操作，用户期望即时看到结果
- 优化内容长度可控（简历文本约 1000-3000 字）
- 超时时间 10 秒，超时即降级
- 降级方案丰富：规则模板 + 关键词建议 + 自查清单

**降级触发条件**：
1. DeepSeek API 调用超时（>10s）
2. DeepSeek API 返回 5xx 错误
3. 熔断器打开（连续失败 3 次）

### 6.3 历史记录数量限制

**策略**：每个用户最多保留 10 条优化记录，超出自动清理最旧的

**原因**：
- 零预算约束：数据库存储空间有限（Supabase 免费 500MB）
- 实用性：用户通常只关心最近几次的优化结果
- 性能：避免历史记录过多导致查询变慢
- 实现简单：新增记录时自动检查并清理旧记录

---

## 7. 降级策略详细设计

### 7.1 降级触发流程

```
AI 优化请求
   │
   ├─ 成功（< 10s）→ 返回 AI 优化结果
   ├─ 超时（> 10s）→ 返回降级模板建议 + 提示"AI 繁忙"
   └─ 失败（API 报错）→ 返回降级模板建议 + 提示"AI 暂不可用"
```

### 7.2 降级内容模板

**关键词增强建议（按岗位类型）**：
```python
SKILL_SUGGESTIONS = {
    "frontend": [
        "建议添加具体的前端框架版本（如 React 18、Vue 3）",
        "补充构建工具和工程化经验（Webpack/Vite）",
        "添加性能优化和兼容性处理经验",
    ],
    "backend": [
        "建议添加具体的数据库优化经验",
        "补充高并发/分布式系统经验",
        "添加系统设计和架构能力说明",
    ],
    "product": [
        "建议添加具体的产品数据指标（DAU、转化率等）",
        "补充用户研究和需求分析方法论",
        "添加跨团队协作和项目管理经验",
    ],
}
```

**量化描述模板**：
```python
QUANTIFY_TEMPLATES = [
    "将'负责项目开发'改为'主导 XX 项目开发，提升 XX 效率 XX%'",
    "将'参与团队工作'改为'作为核心成员参与 XX 人团队，完成 XX 功能'",
    "添加具体数据支撑：用户量、性能提升、代码覆盖率等",
]
```

**STAR 法则指南**：
- Situation（情境）：项目背景和挑战
- Task（任务）：你的具体职责和目标
- Action（行动）：你采取了什么具体行动
- Result（结果）：取得了什么成果，最好有数据支撑

---

## 8. 性能与安全约束

### 8.1 性能约束

| 约束项 | 标准 |
|--------|------|
| 单次优化响应时间 | ≤ 10 秒（含 AI 调用） |
| 历史列表加载 | ≤ 1 秒 |
| AI 调用超时 | 10 秒硬超时 |
| 每日调用限制 | 每人每天最多 5 次免费优化 |

### 8.2 安全约束

| 约束项 | 要求 |
|--------|------|
| 内容真实性 | AI 优化时明确要求"不编造不存在的经历" |
| 用户确认 | 所有优化结果需用户确认后才应用，不自动替换 |
| 日志脱敏 | 日志中不打印简历内容和优化详情（P-07） |
| 权限控制 | 只能查看和操作自己的优化记录 |
| 内容审核 | 对 AI 输出做基础过滤，避免不当内容 |

---

## 9. 相关文档

- 宪法 v1.1 §2.2.6 S-04 简历优化效果验收标准
- 宪法 §3.5 P-03 功能降级策略
- 立项规划与功能清单.md F8 简历优化与求职材料生成
- 现有 ResumeService / ResumeRouter / AIService 代码
- Task 16 职业路径图文档模式参考
