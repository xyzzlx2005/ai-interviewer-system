# Task 19: 多维度AI评估报告 — 任务拆解

> **Task 编号**：Task 19
> **优先级**：P1
> **总工时**：3 周
> **状态**：待启动

---

## 任务拆解

### Phase 1: 契约与数据模型（0.5 周）

| 子任务 | 内容 | 负责人 | 交付物 | 状态 |
|--------|------|--------|--------|------|
| T19.1 | 编写 spec.md 需求文档 | 架构师 Agent | spec.md | ✅ 完成 |
| T19.2 | 更新 openapi.yaml 添加报告相关端点 | 架构师 Agent | openapi.yaml | ⏳ 待开始 |
| T19.3 | 设计 interview_reports 数据模型 + Alembic 迁移 | 后端开发 Agent | migration 脚本 | ⏳ 待开始 |

### Phase 2: 后端实现（1 周）

| 子任务 | 内容 | 负责人 | 交付物 | 状态 |
|--------|------|--------|--------|------|
| T19.4 | 创建 ReportService（生成调度/状态管理/持久化） | 后端开发 Agent | report_service.py | ⏳ 待开始 |
| T19.5 | 扩展 ScoringService（5 维度评分计算） | 后端开发 Agent | scoring_service.py 更新 | ⏳ 待开始 |
| T19.6 | 扩展 AIService（报告生成 Prompt + 调用封装） | AI 工程师 Agent | ai_service.py 更新 + prompts/ | ⏳ 待开始 |
| T19.7 | 实现降级策略（模板化评语 + 评分公式兜底） | 后端开发 Agent | report_service.py 降级分支 | ⏳ 待开始 |
| T19.8 | 添加 API Router（GET/POST report 端点） | 后端开发 Agent | routers/interview.py 更新 | ⏳ 待开始 |
| T19.9 | 后端单元测试 | 测试 Agent | 单元测试用例 | ⏳ 待开始 |

### Phase 3: 前端实现（1 周）

| 子任务 | 内容 | 负责人 | 交付物 | 状态 |
|--------|------|--------|--------|------|
| T19.10 | 创建 AssessmentReportPage 页面 | Web 端 Agent | pages/AssessmentReportPage.tsx | ⏳ 待开始 |
| T19.11 | 实现 RadarChart SVG 雷达图组件 | Web 端 Agent | components/report/RadarChart.tsx | ⏳ 待开始 |
| T19.12 | 实现 DimensionScore 维度得分卡片组件 | Web 端 Agent | components/report/DimensionScore.tsx | ⏳ 待开始 |
| T19.13 | 实现 QuestionReview 逐题点评组件 | Web 端 Agent | components/report/QuestionReview.tsx | ⏳ 待开始 |
| T19.14 | 实现 ImprovementTips 改进建议组件 | Web 端 Agent | components/report/ImprovementTips.tsx | ⏳ 待开始 |
| T19.15 | 集成到面试结果页（查看完整报告按钮） | Web 端 Agent | InterviewResult.tsx 更新 | ⏳ 待开始 |
| T19.16 | 集成到历史记录（报告入口） | Web 端 Agent | SessionList.tsx / SessionDetail.tsx 更新 | ⏳ 待开始 |
| T19.17 | 添加路由配置 | Web 端 Agent | routes/index.tsx 更新 | ⏳ 待开始 |
| T19.18 | 前端单元测试 + E2E 测试 | 测试 Agent | 测试用例 | ⏳ 待开始 |

### Phase 4: 联调与验收（0.5 周）

| 子任务 | 内容 | 负责人 | 交付物 | 状态 |
|--------|------|--------|--------|------|
| T19.19 | 前后端联调 | 后端 + 前端 | 端到端可运行 | ⏳ 待开始 |
| T19.20 | 降级策略验证 | 测试 Agent | 降级场景验证通过 | ⏳ 待开始 |
| T19.21 | 代码质量检查（ruff + lint） | 全员 | 零 error | ⏳ 待开始 |
| T19.22 | 最终验收 | 架构师 Agent | checklist.md 全勾选 | ⏳ 待开始 |

---

## 依赖关系

```
T19.1 ──→ T19.2 ──→ T19.3 ──→ T19.4~T19.8（后端并行）
                            │
                            └──→ T19.10~T19.17（前端并行）
                                       │
                                       ▼
                               T19.19 联调
                                       │
                                       ▼
                               T19.20~T19.22 验收
```
