# Task 15: 职业测评系统（霍兰德 + MBTI + AI 分析报告）

> **Task 编号**：Task 15
> **优先级**：P1
> **对应功能**：F7.1 霍兰德职业兴趣测评问卷 + F7.2 MBTI 性格测评问卷 + F7.3 测评结果报告与职业倾向分析
> **负责人**：Web 端开发 Agent + AI 工程师 Agent + 后端开发 Agent
> **预计工时**：3 周
> **依从文档**：宪法 v1.1 §2.2.6 S-02、AGENTS.md v0.7 §7 二期技术决策、立项规划与功能清单.md

---

## 1. Requirement（需求定义）

### 1.1 背景与目标

现有 MVP 版本仅提供模拟面试训练，缺乏职业方向指导能力。Task 15 的目标是构建一套完整的职业测评系统，包含霍兰德职业兴趣测评（60 题）和 MBTI 性格测评（93 题）两种标准化量表，结合 AI 生成个性化分析报告，帮助用户了解自身职业倾向，为职业规划和岗位选择提供科学依据。

### 1.2 核心需求

**R1: 霍兰德职业兴趣测评（Holland Code）**
- 标准 60 题量表（R 现实型 / I 研究型 / A 艺术型 / S 社会型 / E 企业型 / C 常规型）
- 每题采用 5 级李克特量表（非常不喜欢 / 不喜欢 / 一般 / 喜欢 / 非常喜欢）
- 计分规则：每个维度 10 题，单题 1-5 分，维度得分 10-50 分
- 结果输出：3 字母霍兰德代码（得分最高的前 3 个维度）+ 6 维度得分分布

**R2: MBTI 性格类型测评**
- 标准 93 题量表（4 维度：E/I、S/N、T/F、J/P，每题对应一个维度两极）
- 每题采用二选一迫选格式
- 计分规则：每个维度两极各自计分，取高分端作为类型字母
- 结果输出：16 种 MBTI 类型代码（如 INTJ、ENFP）+ 各维度偏好程度百分比

**R3: AI 个性化分析报告**
- 基于测评结果 + 用户简历画像（如有），由 DeepSeek 生成 300-500 字个性化分析
- 报告内容：性格特点概述、职业优势与盲点、推荐职业方向、发展建议
- 支持 3 种报告模式：仅霍兰德报告 / 仅 MBTI 报告 / 综合报告（两者均完成后生成）

**R4: 答题体验设计**
- 支持单题逐题作答 + 进度条显示
- 支持上一题/下一题导航
- 支持中途退出保存进度，下次进入继续作答
- 支持作答后修改答案
- 完成后自动提交并生成结果

**R5: 测评历史与结果对比**
- 记录每次测评的时间、得分、类型
- 支持查看历史测评报告
- 支持同类型测评多次结果对比（展示得分变化趋势）

**R6: 降级策略**
- DeepSeek API 不可用时，使用模板化静态报告降级
- 降级报告内容：基于类型代码的标准描述 + 通用建议
- 降级状态需明确提示用户"AI 深度分析暂不可用，展示标准分析报告"
- 量表计分逻辑在前端本地计算，不依赖后端（纯数学公式，零外部依赖）

---

## 2. Scenario（场景定义）

### Scenario 1: 用户首次完成霍兰德测评（成功路径 + AI 报告）

- **GIVEN** 用户已登录，首次进入职业测评页面，选择霍兰德测评
- **WHEN** 用户依次完成 60 道题，点击"提交并查看结果"，后端成功调用 DeepSeek API
- **THEN**
  1. 前端本地计算 6 维度得分，生成霍兰德代码
  2. 后端保存测评记录，异步调用 DeepSeek 生成个性化分析
  3. 结果页展示：6 维度得分柱状图 + 霍兰德代码徽章 + AI 分析报告 + 推荐职业方向
  4. 测评数据持久化到数据库，可在历史记录中查看

### Scenario 2: AI 服务不可用时的降级（失败路径）

- **GIVEN** 用户完成 MBTI 测评，但 DeepSeek API 超时/返回 5xx 错误
- **WHEN** 后端尝试 3 次调用 DeepSeek 均失败，触发熔断器
- **THEN**
  1. 后端使用预定义的 16 型人格标准描述模板生成报告
  2. 报告页顶部显示黄色警告："AI 深度分析暂不可用，展示标准分析报告"
  3. 报告内容为该 MBTI 类型的通用描述，无个性化定制内容
  4. is_degraded 标记为 true，用户可在 AI 恢复后手动重新生成分析

### Scenario 3: 中途退出后继续作答（进度保存）

- **GIVEN** 用户正在进行霍兰德测评，已答完 35 题，因意外关闭页面
- **WHEN** 用户再次登录，进入职业测评页面，选择霍兰德测评
- **THEN**
  1. 系统检测到未完成的测评记录，提示"检测到未完成的测评，是否继续？"
  2. 用户点击"继续作答"，从第 36 题开始
  3. 已答题目答案已预填，用户可修改

### Scenario 4: 综合报告生成（两种测评均完成）

- **GIVEN** 用户已完成霍兰德测评和 MBTI 测评各一次
- **WHEN** 用户进入职业测评主页，点击"生成综合报告"
- **THEN**
  1. 系统加载两次测评的结果数据
  2. AI 结合霍兰德代码 + MBTI 类型 + 简历画像，生成综合职业分析报告
  3. 报告页展示：双测评结果摘要 + 综合分析 + 职业方向推荐 + 发展路径建议

---

## 3. 模块边界与职责

### 3.1 后端模块

| 模块 | 职责 | 输入 | 输出 | 依赖 | 失败模式 |
|------|------|------|------|------|---------|
| **AssessmentService** | 测评记录管理、进度保存、结果查询 | 用户 ID、测评类型、答题数据 | 测评记录 ID、测评结果 | PostgreSQL | 数据库连接失败 → 返回错误 |
| **ScoringService（扩展）** | 测评量表计分（霍兰德/MBTI） | 答题数据数组 | 维度得分、类型代码 | 计分规则配置 | 数据缺失 → 返回错误 |
| **AIService（扩展）** | AI 生成测评分析报告 | 测评结果 + 用户画像 | AI 生成的分析文本 | DeepSeek API | 超时/5xx → 降级模板 |
| **CareerRouter** | 职业规划 API 端点路由 | HTTP 请求 | API 响应 | AssessmentService | 参数错误 → 400 |

### 3.2 前端模块

| 模块 | 职责 | 输入 | 输出 | 依赖 | 失败模式 |
|------|------|------|------|------|---------|
| **AssessmentHomePage** | 测评入口页、历史记录列表、类型选择 | 无 | 测评主页 UI | assessmentService API | 加载失败 → 错误状态 |
| **QuestionPlayer 组件** | 通用答题器（支持两种量表） | 题目列表、当前进度 | 答题交互 UI | 无 | 数据异常 → 空状态 |
| **HollandResult 组件** | 霍兰德结果展示 | 6 维度得分、霍兰德代码 | 结果页（柱状图 + 类型描述） | 无 | - |
| **MbtiResult 组件** | MBTI 结果展示 | 16 型代码、维度百分比 | 结果页（类型卡片 + 维度条） | 无 | - |
| **ReportContent 组件** | AI 分析报告展示 | 报告文本内容 | 富文本展示 | 无 | - |
| **HistoryList 组件** | 测评历史列表 | 历史记录数组 | 历史记录卡片列表 | 无 | - |

---

## 4. 数据流设计

```
用户进入测评页
    │
    ▼
GET /api/career/assessments
    │
    └─→ AssessmentService.list_user_assessments(user_id)
         └─→ 返回用户测评历史列表 + 未完成进度

用户开始测评
    │
    ▼
POST /api/career/assessments/start
    │
    └─→ AssessmentService.create(user_id, type)
         └─→ 返回 assessment_id + 题目列表（从配置加载）

用户答题（自动保存进度）
    │
    ▼
PUT /api/career/assessments/{id}/progress
    │
    └─→ AssessmentService.save_progress(assessment_id, answers)
         └─→ 返回保存成功状态

用户提交测评
    │
    ▼
POST /api/career/assessments/{id}/submit
    │
    ├─→ ScoringService.calculate(assessment_type, answers)
    │    └─→ 返回 维度得分 + 类型代码
    ├─→ AssessmentService.complete(assessment_id, scores, type_code)
    │    └─→ 更新状态为 completed
    └─→ AssessmentService: 异步触发生成 AI 报告（线程池）
         │
         ├─→ 成功路径:
         │    ├─→ AIService.generate_assessment_report(测评结果, 用户画像)
         │    └─→ AssessmentService.save_report(assessment_id, report)
         │
         └─→ 失败路径（降级）:
              ├─→ 从模板库加载该类型的标准描述
              └─→ AssessmentService.save_report(assessment_id, report, is_degraded=true)

用户查看结果
    │
    ▼
GET /api/career/assessments/{id}
    │
    ├─→ AssessmentService.get_by_id(assessment_id, user_id)
    ├─→ 归属校验：非本人 → 404
    ├─→ 报告生成中 → 返回 generating 状态
    └─→ 报告完成 → 返回完整结果 + 报告内容
```

---

## 5. API 接口设计（概要）

详见 `docs/openapi.yaml` 中 career tag 下新增端点：

| 方法 | 路径 | 说明 |
|------|------|------|
| GET | `/api/career/assessments` | 获取用户测评历史列表 |
| POST | `/api/career/assessments/start` | 开始新测评（指定类型） |
| GET | `/api/career/assessments/{id}` | 获取测评详情（含结果/报告） |
| PUT | `/api/career/assessments/{id}/progress` | 保存答题进度 |
| POST | `/api/career/assessments/{id}/submit` | 提交测评并计算结果 |
| POST | `/api/career/assessments/{id}/report/regenerate` | 重新生成 AI 分析报告 |
| GET | `/api/career/assessments/combined-report` | 生成综合报告（霍兰德 + MBTI） |

---

## 6. 数据模型设计（概要）

### 新增表：career_assessments（职业测评记录表）

| 字段 | 类型 | 说明 |
|------|------|------|
| id | Integer | 测评记录 ID |
| user_id | Integer | 用户 ID（外键） |
| assessment_type | String(20) | 测评类型：holland / mbti |
| status | String(20) | 状态：in_progress / completed / failed |
| current_question | Integer | 当前答题进度（第 N 题） |
| answers | JSON | 答题数据数组 `[{question_id, answer_value}]` |
| scores | JSON | 各维度得分 `{dim1: score, dim2: score, ...}` |
| type_code | String(10) | 类型代码（霍兰德 3 字母 / MBTI 4 字母） |
| report_content | TEXT | AI 生成的分析报告文本 |
| is_degraded | BOOLEAN | 是否为降级生成（AI 不可用时） |
| report_status | String(20) | 报告状态：none / generating / completed / failed |
| completed_at | TIMESTAMP | 完成时间 |
| created_at | TIMESTAMP | 创建时间 |
| updated_at | TIMESTAMP | 更新时间 |

### 配置数据（静态种子数据，非用户数据）

- **霍兰德题目表**：60 题，含维度映射（R/I/A/S/E/C）
- **MBTI 题目表**：93 题，含维度映射（E/I、S/N、T/F、J/P）
- **霍兰德类型描述模板**：常见代码组合的标准描述
- **MBTI 16 型描述模板**：16 种类型的标准描述

---

## 7. 与现有 MVP 功能的集成点

1. **用户体系**：复用现有 JWT 认证，测评数据与用户账号绑定
2. **简历画像**：AI 报告生成时可结合用户已录入的简历信息进行个性化分析
3. **首页导航**：在主导航栏增加"职业测评"入口
4. **面试推荐**：（后续可扩展）根据测评结果推荐适合的面试岗位方向

---

## 8. 技术约束与决策

### 8.1 前端约束
- 不引入第三方图表库，柱状图/进度条使用 CSS 或 SVG 原生实现
- 量表计分逻辑在前端本地计算（纯数学），同时后端也需独立计算（双重验证）
- 答题进度自动保存（防抖 3 秒，或每题切换时保存）

### 8.2 后端约束
- 静态题目数据使用种子数据脚本初始化，不做 CMS 后台管理
- AI 报告生成异步执行，前端轮询或等待
- 归属校验在 Service 层，失败返回 404（不暴露存在性）

### 8.3 AI 降级策略
- AI 不可用时 → 使用该类型的标准描述模板
- 模板内容预置在代码或静态 JSON 中
- 用户可在 AI 恢复后手动重新生成分析

---

## 9. 验收标准（Checklist 概要）

- [ ] 霍兰德 60 题完整量表，计分规则与标准一致
- [ ] MBTI 93 题完整量表，计分规则与标准一致
- [ ] 答题体验流畅：进度保存、导航、修改答案
- [ ] AI 个性化分析报告生成正常
- [ ] 降级策略可正常触发，降级状态有明确提示
- [ ] 测评历史记录可查看，支持多次结果对比
- [ ] 综合报告功能正常（两种测评均完成后）
- [ ] `ruff check .` 零 error
- [ ] `pnpm lint` 零 error
- [ ] E2E 测试覆盖测评完整流程
