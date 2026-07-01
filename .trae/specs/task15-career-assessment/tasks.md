# Task 15: 职业测评系统 — 任务拆解

> **Task 编号**：Task 15
> **优先级**：P1
> **总工时**：3 周
> **状态**：待启动

---

## 任务拆解

### Phase 1: 契约与数据模型（0.5 周）

| 子任务 | 内容 | 负责人 | 交付物 | 状态 |
|--------|------|--------|--------|------|
| T15.1 | 编写 spec.md 需求文档 | 架构师 Agent | spec.md | ⏳ 待开始 |
| T15.2 | 更新 openapi.yaml 添加职业测评相关端点 | 架构师 Agent | openapi.yaml | ⏳ 待开始 |
| T15.3 | 设计 career_assessments 数据模型 + Alembic 迁移 | 后端开发 Agent | migration 脚本 | ⏳ 待开始 |
| T15.4 | 准备测评量表种子数据（霍兰德 60 题 + MBTI 93 题 + 描述模板） | 后端开发 Agent | 种子数据脚本 + JSON | ⏳ 待开始 |

### Phase 2: 后端实现（1 周）

| 子任务 | 内容 | 负责人 | 交付物 | 状态 |
|--------|------|--------|--------|------|
| T15.5 | 创建 AssessmentService（记录管理/进度保存/结果查询） | 后端开发 Agent | assessment_service.py | ⏳ 待开始 |
| T15.6 | 扩展 ScoringService（霍兰德/MBTI 计分逻辑） | 后端开发 Agent | scoring_service.py 更新 | ⏳ 待开始 |
| T15.7 | 扩展 AIService（测评报告 Prompt + 调用封装） | AI 工程师 Agent | ai_service.py 更新 + prompts/ | ⏳ 待开始 |
| T15.8 | 实现降级策略（模板化标准描述 + 类型模板库） | 后端开发 Agent | assessment_service.py 降级分支 + 模板数据 | ⏳ 待开始 |
| T15.9 | 实现 CareerRouter（7 个端点） | 后端开发 Agent | routers/career.py 更新 | ⏳ 待开始 |
| T15.10 | 后端单元测试 | 测试 Agent | 单元测试用例 | ⏳ 待开始 |

### Phase 3: 前端实现（1 周）

| 子任务 | 内容 | 负责人 | 交付物 | 状态 |
|--------|------|--------|--------|------|
| T15.11 | 创建职业测评主页（AssessmentHomePage） | Web 端 Agent | pages/AssessmentHomePage.tsx | ⏳ 待开始 |
| T15.12 | 实现通用答题器组件（QuestionPlayer） | Web 端 Agent | components/assessment/QuestionPlayer.tsx | ⏳ 待开始 |
| T15.13 | 实现霍兰德结果展示组件（HollandResult） | Web 端 Agent | components/assessment/HollandResult.tsx | ⏳ 待开始 |
| T15.14 | 实现 MBTI 结果展示组件（MbtiResult） | Web 端 Agent | components/assessment/MbtiResult.tsx | ⏳ 待开始 |
| T15.15 | 实现测评结果详情页（AssessmentResultPage） | Web 端 Agent | pages/AssessmentResultPage.tsx | ⏳ 待开始 |
| T15.16 | 实现测评历史列表（HistoryList） | Web 端 Agent | components/assessment/HistoryList.tsx | ⏳ 待开始 |
| T15.17 | 添加路由配置 + 导航入口 | Web 端 Agent | routes/index.tsx + SiteHeader 更新 | ⏳ 待开始 |
| T15.18 | 前端服务层封装（assessmentService.ts） | Web 端 Agent | services/assessmentService.ts | ⏳ 待开始 |
| T15.19 | 前端单元测试 + E2E 测试 | 测试 Agent | 测试用例 | ⏳ 待开始 |

### Phase 4: 联调与验收（0.5 周）

| 子任务 | 内容 | 负责人 | 交付物 | 状态 |
|--------|------|--------|--------|------|
| T15.20 | 前后端联调（霍兰德完整流程） | 后端 + 前端 | 端到端可运行 | ⏳ 待开始 |
| T15.21 | 前后端联调（MBTI 完整流程） | 后端 + 前端 | 端到端可运行 | ⏳ 待开始 |
| T15.22 | 综合报告功能联调 | 后端 + 前端 | 综合报告功能可用 | ⏳ 待开始 |
| T15.23 | 降级策略验证 | 测试 Agent | 降级场景验证通过 | ⏳ 待开始 |
| T15.24 | 代码质量检查（ruff + lint） | 全员 | 零 error | ⏳ 待开始 |
| T15.25 | 最终验收 | 架构师 Agent | checklist.md 全勾选 | ⏳ 待开始 |

---

## 依赖关系

```
T15.1 ──→ T15.2 ──→ T15.3/T15.4（并行）
                   │
                   └──→ T15.5~T15.9（后端并行）
                            │
                            └──→ T15.11~T15.18（前端并行）
                                       │
                                       ▼
                               T15.20~T15.22 联调
                                       │
                                       ▼
                               T15.23~T15.25 验收
```

---

## 关键路径说明

1. **数据准备先行**：量表题目数据（T15.4）是前后端开发的基础，需优先完成
2. **后端先于前端**：前端开发依赖后端 API 契约（T15.2），但可用 mock 数据并行开发
3. **两种测评共享组件**：QuestionPlayer 答题器组件为通用组件，先开发霍兰德再适配 MBTI
4. **综合报告最后**：依赖霍兰德和 MBTI 均完成后才能验证

---

## 里程碑

| 里程碑 | 时间点 | 交付标准 |
|--------|--------|---------|
| M1: 契约就绪 | 第 0.5 周末 | spec.md + openapi.yaml + 数据模型 + 种子数据全部就绪 |
| M2: 后端完成 | 第 1.5 周末 | 所有 API 端点实现，单元测试通过，可通过 Postman 调用 |
| M3: 前端完成 | 第 2.5 周末 | 所有页面和组件实现，lint/build 通过 |
| M4: 验收通过 | 第 3 周末 | checklist.md 全勾选，E2E 测试通过 |
