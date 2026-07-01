# Task 17: 简历优化与求职材料生成系统 — 开发文档

> **Task 编号**：Task 17
> **优先级**：P2
> **对应功能**：F8 简历优化与求职材料生成
> **所属阶段**：二期完整版
> **依从文档**：宪法 v1.1 §2.2.6 S-04、AGENTS.md v0.7 §7 二期技术决策
> **预计工时**：2 周

---

## 一、功能需求说明

### 1.1 背景与目标

用户填写简历后，需要获得专业的优化建议，提升简历质量。Task 17 的目标是提供 AI 驱动的简历优化能力，支持：
- 简历措辞自动优化（AI 改写）
- 针对性求职信生成（按岗位定制）
- 面试自我介绍稿生成
- 优化前后对比展示
- 优化历史记录管理

### 1.2 核心功能需求

| 编号 | 功能点 | 优先级 | 详细说明 |
|------|--------|--------|---------|
| R1 | 简历内容优化 | P1 | AI 改写简历文本，提升专业度和吸引力 |
| R2 | 优化前后对比 | P1 | 左右对比展示，标注修改点，附改进说明 |
| R3 | 针对性求职信 | P1 | 根据目标岗位和个人简历生成定制化求职信 |
| R4 | 自我介绍稿生成 | P1 | 生成 1-3 分钟面试自我介绍文稿 |
| R5 | 优化历史记录 | P2 | 保存每次优化结果，支持查看和对比 |
| R6 | 多维度改进建议 | P2 | 从内容、结构、措辞、关键词等维度给出建议 |
| R7 | 一键应用优化 | P2 | 确认后一键将优化结果应用到个人简历 |

### 1.3 非功能需求

| 编号 | 需求 | 标准 |
|------|------|------|
| NFR1 | 优化效果 | AI 改写有明确改进点说明，3 份样本人工评估达标 |
| NFR2 | 响应时间 | 单次优化 ≤ 10 秒（含 AI 调用） |
| NFR3 | 降级可用 | AI 不可用时，提供规则模板化建议 |
| NFR4 | 历史保存 | 保留最近 10 次优化记录 |
| NFR5 | 内容安全 | 过滤不当内容，确保输出专业性 |

### 1.4 使用场景

**Scenario 1: 简历智能优化**
- GIVEN: 用户已登录，已填写个人简历，进入简历优化页面
- WHEN: 用户选择"智能优化"，选择目标岗位（可选）
- THEN:
  1. 系统调用 DeepSeek API，基于简历内容和目标岗位生成优化建议
  2. 以左右对比形式展示原文和优化后的文本
  3. 标注修改的段落和关键词，附改进理由
  4. 用户可逐条接受或拒绝修改
  5. 用户确认后可一键应用到个人简历

**Scenario 2: AI 不可用时的降级**
- GIVEN: DeepSeek API 超时或不可用
- WHEN: 用户发起简历优化请求
- THEN:
  1. 系统返回"AI 优化暂不可用，以下为基础优化建议"提示
  2. 展示规则模板化的改进建议（如关键词增强、量化描述等）
  3. 提供常见问题自查清单
  4. 用户仍可手动修改简历

**Scenario 3: 求职信生成**
- GIVEN: 用户选定目标岗位和职位描述
- WHEN: 用户点击"生成求职信"
- THEN:
  1. 系统结合个人简历 + 目标岗位 + 职位描述生成定制化求职信
  2. 支持复制到剪贴板
  3. 支持重新生成（换风格/侧重点）
  4. 可保存到历史记录

---

## 二、技术实现方案

### 2.1 技术选型

| 模块 | 技术方案 | 说明 |
|------|---------|------|
| AI 引擎 | DeepSeek API | 大语言模型生成优化内容 |
| Diff 对比 | diff-match-patch 或自定义 | 展示优化前后差异 |
| 历史存储 | PostgreSQL resume_history 表 | 保存优化记录 |
| 降级方案 | 规则模板 + 关键词增强建议 | 纯后端模板，不依赖 AI |
| 前端展示 | React + 自定义 Diff 组件 | 左右对比，高亮修改处 |

### 2.2 整体架构

```
用户发起优化请求
      │
      ▼
┌──────────────────────────────┐
│ ResumeOptimizeController     │
│  - 验证请求参数               │
│  - 调用优化服务               │
└────────────┬─────────────────┘
             │
    ┌────────┴────────┐
    ▼                 ▼
┌─────────┐     ┌───────────┐
│ AIService│     │Template   │
│ DeepSeek │     │Optimizer  │
│  (主路径)│     │  (降级)   │
└────┬────┘     └─────┬─────┘
     │                │
     └────────┬───────┘
              ▼
    ┌─────────────────────┐
    │ DiffGenerator       │
    │  - 生成差异对比      │
    │  - 标注修改类型      │
    └────────┬────────────┘
             ▼
    ┌─────────────────────┐
    │ HistoryService      │
    │  - 保存优化记录      │
    │  - 历史查询          │
    └─────────────────────┘
```

### 2.3 AI Prompt 设计

#### 简历优化 Prompt

```markdown
# 角色
你是一位资深的简历优化专家，精通互联网行业招聘标准和 ATS（申请者跟踪系统）优化。

# 任务
请优化以下简历内容，使其更专业、更有吸引力、更符合目标岗位要求。

# 目标岗位
{position_name}

# 原始简历内容
教育背景：
{education}

技能特长：
{skills}

项目经历：
{project_exp}

# 优化要求
1. 保持事实真实性，不编造不存在的经历
2. 使用 STAR 法则优化项目描述
3. 量化成果，添加具体数据（如"提升30%"、"负责5人团队"）
4. 使用行业专业术语和动作动词
5. 优化整体结构和逻辑
6. 确保与目标岗位的关键词匹配

# 输出格式
请以 JSON 格式返回：
{
  "optimized_education": "优化后的教育背景",
  "optimized_skills": "优化后的技能描述",
  "optimized_projects": "优化后的项目经历",
  "improvements": [
    {
      "section": "项目经历",
      "original": "原文片段",
      "optimized": "优化后片段",
      "reason": "改进说明，具体说明为什么这样改更好"
    }
  ],
  "overall_suggestions": ["总体建议1", "总体建议2"]
}
```

#### 求职信生成 Prompt

```markdown
# 角色
你是一位专业的求职信撰写专家，了解各行业招聘偏好。

# 任务
根据以下信息，为求职者撰写一封针对性的求职信。

# 目标岗位
{position_name}
{job_description}

# 个人背景
{resume_summary}

# 要求
1. 字数控制在 300-500 字
2. 开头吸引注意力，表达对岗位的热情
3. 中间展示 2-3 个匹配点（技能/项目/经验）
4. 结尾表达期待和感谢
5. 语气专业但不生硬，真诚有个性
6. 避免使用模板化套话

# 输出
直接输出求职信正文。
```

### 2.4 降级模板设计

当 AI 不可用时，使用规则模板提供基础建议：

```python
# 关键词增强建议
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
}

# 量化描述模板
QUANTIFY_TEMPLATES = [
    "将'负责项目开发'改为'主导 XX 项目开发，提升 XX 效率 XX%'",
    "将'参与团队工作'改为'作为核心成员参与 XX 人团队，完成 XX 功能'",
    "添加具体数据支撑：用户量、性能提升、代码覆盖率等",
]
```

---

## 三、接口设计

### 3.1 API 端点列表

| 方法 | 路径 | 说明 | 鉴权 |
|------|------|------|------|
| POST | `/api/resume/optimize` | 发起简历优化 | 是 |
| GET | `/api/resume/optimize/history` | 获取优化历史列表 | 是 |
| GET | `/api/resume/optimize/{id}` | 获取单条优化详情 | 是 |
| POST | `/api/resume/optimize/{id}/apply` | 应用优化结果到简历 | 是 |
| POST | `/api/resume/cover-letter` | 生成求职信 | 是 |
| POST | `/api/resume/self-intro` | 生成自我介绍稿 | 是 |

### 3.2 接口详细设计

#### POST /api/resume/optimize

**请求体**：
```json
{
  "target_position_id": 3,
  "optimize_type": "full"
}
```

| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| target_position_id | Integer | 否 | 目标岗位 ID |
| optimize_type | String | 否 | 优化类型：full（全部）/ skills（仅技能）/ projects（仅项目） |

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

---

## 四、数据结构设计

### 4.1 数据库表设计

**表名：resume_optimizations**

| 字段 | 类型 | 约束 | 说明 |
|------|------|------|------|
| id | Integer | PK, auto_increment | 优化记录 ID |
| user_id | Integer | FK → users.id | 用户 ID |
| target_position_id | Integer | FK → positions.id, nullable | 目标岗位 ID |
| optimize_type | String(20) | NOT NULL | 优化类型 |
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
| user_id | Integer | FK | 用户 ID |
| position_id | Integer | FK, nullable | 目标岗位 |
| content | TEXT | NOT NULL | 求职信内容 |
| job_description | TEXT | NULL | 职位描述原文 |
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
    optimized_content: ResumeContent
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
```

---

## 五、开发步骤

### Phase 1: 数据模型与基础服务（0.5 周）

| 步骤 | 内容 | 交付物 |
|------|------|--------|
| 1.1 | 设计并创建 resume_optimizations 表 | Alembic 迁移脚本 |
| 1.2 | 设计并创建 cover_letter_records 表 | Alembic 迁移脚本 |
| 1.3 | 实现 Pydantic 请求/响应模型 | `schemas/resume.py` 更新 |
| 1.4 | 创建 ResumeOptimizeService 骨架 | `services/resume_optimize_service.py` |

### Phase 2: AI 集成与优化引擎（0.5 周）

| 步骤 | 内容 | 交付物 |
|------|------|--------|
| 2.1 | 设计并实现简历优化 Prompt 模板 | `services/prompts.py` 更新 |
| 2.2 | 实现 AI 简历优化逻辑 | ResumeOptimizeService |
| 2.3 | 实现求职信生成逻辑 | ResumeOptimizeService |
| 2.4 | 实现自我介绍稿生成逻辑 | ResumeOptimizeService |
| 2.5 | 实现降级模板（规则建议） | `services/optimize_templates.py` |

### Phase 3: Diff 对比与历史管理（0.5 周）

| 步骤 | 内容 | 交付物 |
|------|------|--------|
| 3.1 | 实现文本差异对比算法 | DiffService |
| 3.2 | 实现优化记录 CRUD | ResumeOptimizeService |
| 3.3 | 实现求职信记录管理 | ResumeOptimizeService |
| 3.4 | 实现"应用优化结果"功能 | ResumeOptimizeService |

### Phase 4: API 与前端集成（0.5 周）

| 步骤 | 内容 | 交付物 |
|------|------|--------|
| 4.1 | 实现 ResumeRouter 优化相关端点 | `routers/resume.py` 更新 |
| 4.2 | 前端优化页面（左右对比视图） | `pages/ResumeOptimizePage.tsx` |
| 4.3 | 前端求职信生成页面 | `pages/CoverLetterPage.tsx` |
| 4.4 | 历史记录列表与详情组件 | `components/resume/OptimizeHistory.tsx` |
| 4.5 | 导航入口与路由配置 | 路由文件更新 |

---

## 六、测试要点

### 6.1 单元测试

| 测试模块 | 测试要点 | 用例数 |
|----------|---------|--------|
| Prompt 构造 | 不同岗位类型、不同简历内容的 Prompt 生成 | 5+ |
| AI 响应解析 | 正常响应、字段缺失、格式错误 | 5+ |
| 降级模板 | AI 不可用时的规则建议生成 | 5+ |
| Diff 对比 | 相同文本、少量修改、大量修改 | 5+ |
| 历史管理 | 保存、查询、应用优化结果 | 5+ |

### 6.2 集成测试

| 测试场景 | 测试要点 |
|----------|---------|
| 完整优化流程 | 发起优化 → AI 生成 → 展示对比 → 应用到简历 |
| 降级流程 | AI 失败 → 返回规则建议 → 用户可操作 |
| 求职信生成 | 传入岗位描述 → 生成求职信 → 保存历史 |
| 历史记录 | 列表查询、详情查看、分页 |

### 6.3 人工评估（验收指标 S-04）

准备 3 份样本简历进行人工评估：
| 样本 | 类型 | 评估维度 |
|------|------|---------|
| 样本 1 | 应届生简历 | 优化前后专业度提升、措辞改进 |
| 样本 2 | 1-3 年经验 | 项目描述量化、STAR 法则应用 |
| 样本 3 | 5+ 年经验 | 结构优化、亮点突出、管理层表述 |

评估标准：
- 优化前后对比可清晰展示
- AI 改写有明确改进点说明
- 整体专业度有可感知的提升
- 不编造虚假经历和数据

---

## 七、注意事项与约束

### 7.1 内容安全

1. **事实真实性**：AI 优化时明确要求"不编造不存在的经历"，优化基于原文改写
2. **内容审核**：对 AI 输出做基础过滤，避免不当内容
3. **用户确认**：所有优化结果需用户确认后才应用，不自动替换
4. **日志脱敏**：日志中不打印简历内容和优化详情

### 7.2 AI 降级策略

```
AI 优化请求
   │
   ├─ 成功（< 10s）→ 返回 AI 优化结果
   ├─ 超时（> 10s）→ 返回降级模板建议 + 提示"AI 繁忙"
   └─ 失败（API 报错）→ 返回降级模板建议 + 提示"AI 暂不可用"
```

降级方案内容：
- 关键词增强建议（按岗位类型）
- 量化描述模板和示例
- STAR 法则应用指南
- 简历常见问题自查清单

### 7.3 性能与成本

1. **AI 调用控制**：每人每天最多 5 次免费优化（防滥用）
2. **响应时间**：AI 调用超时设置 10 秒，超时即降级
3. **缓存策略**：相同简历 + 相同岗位的优化结果，1 小时内可复用
4. **历史限制**：每个用户最多保留 10 条优化记录，超出自动清理最旧的

### 7.4 前端 UX 注意事项

1. **加载状态**：AI 生成过程中显示骨架屏和进度提示
2. **对比展示**：左右分栏对比，修改处高亮显示
3. **逐条接受**：支持逐条接受或拒绝修改，灵活度高
4. **一键复制**：求职信和自我介绍稿支持一键复制

---

## 八、依赖与风险

### 8.1 依赖项

| 依赖 | 类型 | 说明 |
|------|------|------|
| DeepSeek API | 外部服务 | AI 内容生成 |
| Resume 模块 | 现有功能 | 读写简历数据 |
| Position 模块 | 现有功能 | 目标岗位信息 |
| AIService | 现有服务 | 统一封装的 AI 调用 |

### 8.2 风险与缓解

| 风险 | 概率 | 影响 | 缓解措施 |
|------|------|------|---------|
| AI 生成内容质量不稳定 | 中 | 中 | 提供降级模板 + 用户编辑确认 |
| AI 编造虚假经历 | 低 | 高 | Prompt 严格约束 + 用户确认机制 |
| 调用成本超预算 | 中 | 中 | 每日调用次数限制 + 降级方案 |
| 响应时间过长 | 中 | 中 | 超时降级 + 异步生成通知 |
| 用户隐私泄露 | 低 | 高 | 日志脱敏 + 数据加密 + 权限控制 |

---

## 九、相关文档

- 宪法 v1.1 §2.2.6 S-04 简历优化效果验收标准
- 宪法 §3.5 P-03 功能降级策略
- 立项规划与功能清单.md F8 简历优化与求职材料生成
- 现有 ResumeService / ResumeRouter / AIService 代码
