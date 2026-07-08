# AI 模拟面试官与职业规划系统 — 二期开发工作交接文档

> **文档版本**：v1.0
> **交接日期**：2026-07-01
> **当前阶段**：二期完整版（v1.1）— 专注 Web 端应用开发
> **文档性质**：系统设计级工作交接，含架构现状、任务进度、技术债与下一步规划
> **依从文档**：宪法 v1.1、AGENTS.md v0.7、立项规划与功能清单.md

---

## 1. 问题重述与目标

**目标**：为接手二期开发的团队提供一份系统设计级的工作交接文档，清晰呈现当前项目状态、已完成模块的架构与实现、未完成任务的缺口分析、技术债清单，以及下一步开发的优先级与依赖关系，确保团队能够无缝衔接并高质量推进剩余工作。

---

## 2. 关键约束与假设

### 2.1 硬约束（不可变更）

| 编号 | 约束 | 来源 | 影响范围 |
|------|------|------|---------|
| C-01 | 零预算，禁止任何付费第三方服务 | 宪法原则 4 | 所有技术选型 |
| C-02 | 伪 2D 数字人方案，禁止视频流 | 宪法 P-01 | 数字人模块 |
| C-03 | FastAPI 单体架构，禁止微服务拆分 | 宪法 P-03 | 后端架构 |
| C-04 | 不引入 Redis/Milvus/OSS 等外部中间件 | 宪法 P-05 | 缓存/向量/存储 |
| C-05 | 不存储用户原始录音文件 | 宪法 P-08 | ASR/面试模块 |
| C-06 | 契约优先：API 必须先定义再实现 | 宪法 P-10 | 前后端协作 |
| C-07 | 专注 Web 端，不含小程序和运营后台 | 宪法 v1.1 | 二期范围 |
| C-08 | 简历解析仅用开源库，禁止付费 OCR | 宪法 P-06.1 | Task 14 |

### 2.2 假设

1. 接手团队熟悉 React + TypeScript + FastAPI 技术栈
2. DeepSeek API Key 已配置且可用，免费层额度充足
3. 开发环境已配置（Python 3.11+、Node.js 18+、pnpm）
4. Supabase  PostgreSQL 数据库已初始化且可访问
5. 团队理解并认同宪法中的所有禁止性原则与验收标准

---

## 3. 项目状态总览

### 3.1 整体进度雷达

```
二期功能完成度（按功能点估算）：

已完成（4项）：
  ████████████ Task 15 职业测评系统  ████████ 100%
  ████████████ Task 18 技巧库系统    ████████ 100%
  ████████████ Task 17 简历优化      ████████ 100%
  ████████████ Task 19 评估报告      ████████ 100%

进行中（2项）：
  ████████░░░░ Task 14 简历解析      ████░░░░  60%
  ██████████░░ Task 16 职业路径图    ██████░░  70%

未开始（1项）：
  ░░░░░░░░░░░░ Task 12 行业数据      ░░░░░░░░   0%
```

### 3.2 任务状态明细表

| Task | 名称 | 优先级 | 计划工时 | 完成度 | 状态 | 核心缺口 |
|------|------|--------|---------|--------|------|---------|
| **Task 14** | 简历文件解析系统 | P2 | 2 周 | **60%** | 进行中 | S-01 准确率验证、前端集成未完成 |
| **Task 16** | 职业路径图与技能路线图 | P1 | 3 周 | **70%** | 进行中 | 后端路由层未集成、前端联调未完成 |
| **Task 12** | 行业数据与趋势 | P1 | - | **0%** | 未启动 | 无规格文档、无实现代码 |
| Task 15 | 职业测评系统 | P1 | 2 周 | 100% | 已完成 | - |
| Task 17 | 简历优化助手 | P2 | 2 周 | 100% | 已完成 | - |
| Task 18 | 面试技巧库 | P2 | 1.5 周 | 100% | 已完成 | - |
| Task 19 | AI 多维度评估报告 | P1 | 2 周 | 100% | 已完成 | - |
| Task 20 | 安卓 App 评估 | P3 | 评估 | 0% | 未启动 | 仅评估，不开发 |

---

## 4. 进行中任务深度分析

### 4.1 Task 14：简历文件解析系统（60%）

#### 4.1.1 已完成部分

**后端架构（完整度 80%）**：

```
apps/api/app/services/resume_parser/
├── __init__.py
├── resume_parser_service.py      ✅ 统一入口，调度各子模块
├── pdf_parser.py                 ✅ PDF 文本提取（PyPDF2）
├── docx_parser.py                ✅ Word 文本提取（python-docx）
├── text_processor.py             ✅ 文本清洗 + 章节分段
├── confidence.py                 ✅ 置信度计算
├── skill_dictionary.py           ✅ 技能词典（中英文）
└── extractors/
    ├── __init__.py
    ├── education.py              ✅ 教育背景提取
    ├── skills.py                 ✅ 技能关键词提取
    └── projects.py               ✅ 项目经历提取
```

**API 端点（完整度 90%）**：
- `POST /api/resume/parse` 端点已实现
- 支持 PDF 和 DOCX 格式
- 文件大小限制 5MB
- 内存处理，不持久化原始文件（符合 P-07）
- 日志脱敏处理

**数据模型（完整度 100%）**：
- `ParseResumeResponse`、`ExtractedData`、`PersonalInfo`、`ConfidenceScores` Pydantic 模型已定义
- 不新增数据库表（解析结果不持久化，用户确认后复用现有 resume 接口）

#### 4.1.2 未完成部分

| 模块 | 缺口描述 | 工作量估算 | 优先级 |
|------|---------|-----------|--------|
| **准确率验证** | 尚未用 10 份样本简历验证 S-01 验收标准（PDF 文本提取 ≥ 90%，关键词抽取 ≥ 80%） | 1-2 天 | 高 |
| **前端集成** | 前端简历页面尚未添加上传入口与解析结果确认组件 | 2-3 天 | 中 |
| **扫描件处理** | 扫描件 PDF（无文本层）的降级提示与用户引导需测试 | 0.5 天 | 低 |
| **边界测试** | 空文件、加密 PDF、损坏 DOCX 等异常场景测试 | 0.5 天 | 中 |

#### 4.1.3 代码质量观察

**优点**：
- 模块化清晰，职责单一，符合单一职责原则
- CPU 密集任务通过 `asyncio.to_thread` 卸载到线程池，不阻塞事件循环
- 错误处理分层明确（PDFNoTextLayerError / PDFParseError / DOCXParseError）
- 日志脱敏，不打印简历内容（符合 P-07）

**潜在问题/技术债**：
- `_extract_name`、`_extract_phone`、`_extract_email` 方法内使用 `import re`（局部导入），应统一提升到模块顶部
- 置信度计算算法偏简单，可能需要更多样本调优
- 教育背景提取仅基于关键词匹配，复杂格式简历识别率可能偏低

#### 4.1.4 关键文件索引

| 文件 | 路径 | 作用 |
|------|------|------|
| 路由层 | [resume.py](file:///d:/IDEA专业版/项目/AI模拟面试官与职业规划系统/apps/api/app/routers/resume.py#L105-L170) | `/parse` 端点定义 |
| 服务层入口 | [resume_parser_service.py](file:///d:/IDEA专业版/项目/AI模拟面试官与职业规划系统/apps/api/app/services/resume_parser/resume_parser_service.py) | 解析流程调度 |
| 技术设计文档 | [Task14.md](file:///d:/IDEA专业版/项目/AI模拟面试官与职业规划系统/.trae/specs/Task14.md) | 完整技术方案 |

---

### 4.2 Task 16：职业路径图与技能路线图（70%）

#### 4.2.1 已完成部分

**后端 Service 层（完整度 95%）**：

[pathway_service.py](file:///d:/IDEA专业版/项目/AI模拟面试官与职业规划系统/apps/api/app/services/pathway_service.py) 已实现完整功能：

| 功能模块 | 方法 | 状态 |
|---------|------|------|
| 路径列表 | `get_pathway_list()` | ✅ 已完成，含种子数据初始化 |
| 路径详情 | `get_pathway_detail()` | ✅ 已完成，含用户进度合并 |
| 技能树 | `get_skill_tree()` | ✅ 已完成，递归合并进度 |
| AI 个性化触发 | `trigger_personalize()` | ✅ 已完成，异步生成 + 幂等检查 |
| AI 建议获取 | `get_advice()` | ✅ 已完成，三态（generating/completed/failed） |
| 技能进度保存 | `update_skill_progress()` | ✅ 已完成，自动计算汇总 |
| 整体进度 | `get_overall_progress()` | ✅ 已完成 |
| 降级模板 | `_generate_fallback_advice()` | ✅ 已完成，5 条通用建议 |
| 种子数据 | `_init_seed_data()` | ✅ 已完成，自动创建岗位 + 路径 |

**数据模型（完整度 100%）**：

[career.py](file:///d:/IDEA专业版/项目/AI模拟面试官与职业规划系统/apps/api/app/models/career.py) 中定义了 3 张新表：

| 表名 | 用途 | 状态 |
|------|------|------|
| `career_pathways` | 职业路径模板（静态种子数据） | ✅ 已定义 |
| `user_pathway_progress` | 用户路径进度 + AI 建议状态 | ✅ 已定义 |
| `user_skill_progress` | 用户技能学习进度（细粒度） | ✅ 已定义 |

**模板数据（完整度 90%）**：

[pathway_templates.py](file:///d:/IDEA专业版/项目/AI模拟面试官与职业规划系统/apps/api/app/services/pathway_templates.py) 中已预置：
- 前端开发工程师路径（3 阶段 + 多节点 + 技能树）
- 预计还有后端、产品等岗位模板待补充

**API 契约（完整度 100%）**：

[openapi.yaml](file:///d:/IDEA专业版/项目/AI模拟面试官与职业规划系统/docs/openapi.yaml) 中已定义 7 个端点：

| 方法 | 路径 | 说明 |
|------|------|------|
| GET | `/api/career/pathways` | 获取路径列表 |
| GET | `/api/career/pathways/{position_id}` | 获取路径详情 |
| GET | `/api/career/pathways/{position_id}/skills` | 获取技能树 |
| POST | `/api/career/pathways/{position_id}/personalize` | 触发 AI 个性化 |
| GET | `/api/career/pathways/{position_id}/advice` | 获取 AI 建议 |
| PUT | `/api/career/pathways/{position_id}/skill-progress` | 保存技能进度 |
| GET | `/api/career/pathways/{position_id}/progress` | 获取整体进度 |

**前端页面（完整度 60%）**：

- [PathwayPage.tsx](file:///d:/IDEA专业版/项目/AI模拟面试官与职业规划系统/apps/web/src/pages/PathwayPage.tsx) 主页面已搭建
- [PathwayMap.tsx](file:///d:/IDEA专业版/项目/AI模拟面试官与职业规划系统/apps/web/src/components/pathway/PathwayMap.tsx) 路径图组件
- [SkillTree.tsx](file:///d:/IDEA专业版/项目/AI模拟面试官与职业规划系统/apps/web/src/components/pathway/SkillTree.tsx) 技能树组件
- [PathwayDetail.tsx](file:///d:/IDEA专业版/项目/AI模拟面试官与职业规划系统/apps/web/src/components/pathway/PathwayDetail.tsx) 详情面板
- [pathwayService.ts](file:///d:/IDEA专业版/项目/AI模拟面试官与职业规划系统/apps/web/src/services/pathwayService.ts) 前端 API 封装
- [pathway.ts](file:///d:/IDEA专业版/项目/AI模拟面试官与职业规划系统/apps/web/src/types/pathway.ts) 类型定义

#### 4.2.2 核心缺口：路由层未集成

**问题**：[career.py](file:///d:/IDEA专业版/项目/AI模拟面试官与职业规划系统/apps/api/app/routers/career.py) 路由文件中**仅有测评相关端点（6 个），完全没有 pathway 相关的 7 个端点**。

```
career router 当前状态：
├── GET  /assessments           ✅ 测评列表
├── POST /assessments/start     ✅ 开始测评
├── GET  /assessments/{id}      ✅ 测评详情
├── PUT  /assessments/{id}/progress ✅ 保存进度
├── POST /assessments/{id}/submit   ✅ 提交测评
└── POST /assessments/{id}/report/regenerate ✅ 重生成报告

缺失（7个端点）：
├── GET  /pathways              ❌ 路径列表
├── GET  /pathways/{id}         ❌ 路径详情
├── GET  /pathways/{id}/skills  ❌ 技能树
├── POST /pathways/{id}/personalize ❌ 触发个性化
├── GET  /pathways/{id}/advice  ❌ 获取建议
├── PUT  /pathways/{id}/skill-progress ❌ 保存进度
└── GET  /pathways/{id}/progress ❌ 整体进度
```

**影响分析**：
- 前端调用 API 会返回 404
- PathwayService 代码无法被外部访问
- 种子数据初始化逻辑无法被触发
- 前端联调完全阻塞

**修复工作量**：1-2 天（将 Service 层方法包装为路由端点，约 200-300 行代码）

**实现要点**：
1. 在 `career.py` 中新增 7 个路由函数
2. 每个函数调用 `PathwayService` 对应方法
3. 遵循现有模式：参数解析 → Service 调用 → 返回响应
4. 确保鉴权正确（所有端点需要 JWT 认证）
5. 归属校验在 Service 层已实现，路由层无需额外处理
6. 错误处理复用现有 `AppException` 体系

#### 4.2.3 其他未完成项

| 模块 | 缺口描述 | 工作量估算 | 优先级 |
|------|---------|-----------|--------|
| **路由层集成** | 7 个 pathway 端点未接入 career router | 1-2 天 | 🔴 最高 |
| **前端联调** | 前端 API 路径需与后端对齐，测试数据流 | 2-3 天 | 高 |
| **SVG 交互完善** | 路径图缩放、平移、节点点击动画需验证 | 1-2 天 | 中 |
| **模板数据扩充** | 仅前端工程师路径完整，需补充后端/产品等 | 1 天 | 中 |
| **AI 联动测试** | 与简历/测评/面试评估的数据联动需测试 | 1 天 | 中 |
| **进度持久化测试** | 用户技能进度保存与回显端到端测试 | 0.5 天 | 中 |

#### 4.2.4 架构设计亮点

**静态模板 + AI 增量架构**：
- 基础路径为预置静态模板（质量可控，降级友好）
- AI 仅生成个性化调整增量（节点标记、技能优先级、发展建议）
- 降级时完整保留标准路径，用户体验不受影响
- 符合宪法 P-03 降级策略要求

**异步生成 + 轮询状态**：
- `asyncio.create_task()` 后台生成，不阻塞请求
- 状态机：none → generating → completed / failed
- 前端轮询间隔 2 秒，最多 10 次
- 与 Task 19 评估报告架构模式一致，便于维护

**进度数据模型设计**：
- `user_pathway_progress` 存粗粒度进度（节点完成、阶段进度）
- `user_skill_progress` 存细粒度技能进度（独立表，便于查询）
- 避免大 JSON 字段的频繁更新和并发问题

#### 4.2.5 关键文件索引

| 层级 | 文件 | 路径 | 作用 |
|------|------|------|------|
| 规格 | spec.md | [task16-career-pathway/spec.md](file:///d:/IDEA专业版/项目/AI模拟面试官与职业规划系统/.trae/specs/task16-career-pathway/spec.md) | 完整需求设计 |
| 后端模型 | career.py | [apps/api/app/models/career.py](file:///d:/IDEA专业版/项目/AI模拟面试官与职业规划系统/apps/api/app/models/career.py) | 3 张数据表定义 |
| 后端服务 | pathway_service.py | [apps/api/app/services/pathway_service.py](file:///d:/IDEA专业版/项目/AI模拟面试官与职业规划系统/apps/api/app/services/pathway_service.py) | 核心业务逻辑 |
| 后端模板 | pathway_templates.py | [apps/api/app/services/pathway_templates.py](file:///d:/IDEA专业版/项目/AI模拟面试官与职业规划系统/apps/api/app/services/pathway_templates.py) | 静态路径模板 |
| 后端路由 | career.py | [apps/api/app/routers/career.py](file:///d:/IDEA专业版/项目/AI模拟面试官与职业规划系统/apps/api/app/routers/career.py) | ⚠️ 缺 pathway 端点 |
| API 契约 | openapi.yaml | [docs/openapi.yaml](file:///d:/IDEA专业版/项目/AI模拟面试官与职业规划系统/docs/openapi.yaml) | 7 个端点已定义 |
| 前端页面 | PathwayPage.tsx | [apps/web/src/pages/PathwayPage.tsx](file:///d:/IDEA专业版/项目/AI模拟面试官与职业规划系统/apps/web/src/pages/PathwayPage.tsx) | 主页面 |
| 前端组件 | pathway/ | [apps/web/src/components/pathway/](file:///d:/IDEA专业版/项目/AI模拟面试官与职业规划系统/apps/web/src/components/pathway/) | 3 个核心组件 |
| 前端服务 | pathwayService.ts | [apps/web/src/services/pathwayService.ts](file:///d:/IDEA专业版/项目/AI模拟面试官与职业规划系统/apps/web/src/services/pathwayService.ts) | API 封装 |
| 前端类型 | pathway.ts | [apps/web/src/types/pathway.ts](file:///d:/IDEA专业版/项目/AI模拟面试官与职业规划系统/apps/web/src/types/pathway.ts) | TypeScript 类型 |

---

## 5. 未启动任务分析

### 5.1 Task 12：行业数据与趋势（0%）

#### 5.1.1 需求背景

根据立项规划，F5 行业洞察模块提供：
- 行业发展趋势数据
- 岗位薪资水平分布
- 技能需求热度排行
- 人才市场供需分析

#### 5.1.2 当前状态评估

| 维度 | 状态 | 说明 |
|------|------|------|
| 规格文档 | ❌ 不存在 | 无独立的 spec.md |
| API 契约 | ❌ 未定义 | openapi.yaml 中无相关端点 |
| 数据模型 | ❌ 未设计 | 无对应数据库表 |
| 后端代码 | ❌ 无 | 无实现代码 |
| 前端代码 | ❌ 无 | 无页面和组件 |

#### 5.1.3 优先级评估

**结论**：P1 但非二期核心，建议先补规格文档再排期开发。

**理由**：
1. 二期核心目标（P1）是 Task 15/16/19，Task 12 不在核心路径上
2. 行业数据需要真实数据源，零预算下获取高质量数据难度大
3. 可考虑用静态模拟数据 + 可视化图表的方式实现 MVP
4. 需要先明确数据来源（爬虫？手动维护？AI 生成？）和更新机制

#### 5.1.4 建议的前置工作

启动 Task 12 前需要先明确：
1. **数据来源方案**：零预算下如何获取行业数据（建议：公开数据 + 静态模拟 + AI 辅助生成）
2. **功能范围**：展示哪些维度的数据，图表类型有哪些
3. **更新频率**：静态数据还是定期更新
4. **与现有模块的关联**：如何与岗位库、职业路径联动

---

## 6. 延迟任务根因分析与影响评估

### 6.1 延迟任务汇总表

| Task | 延迟原因分类 | 影响等级 | 建议行动 | 预计修复工时 |
|------|-------------|---------|---------|-------------|
| **Task 16** | 实现断层：Service 完成但 Router 未接入 | 🟡 中 | 立即实现路由层集成 | 1-2 天 |
| **Task 14** | 验证缺失：端点可用但未做准确率验收 | 🟢 低 | P2 优先级，可后置 | 2-3 天 |
| **Task 12** | 未规划：无规格文档，无启动计划 | 🟢 低 | 先补规格，再排期 | 1 周（规格+开发） |

### 6.2 Task 16 延迟深度分析

**根因**：
- 前后端开发不同步，后端 Service 层与前端先行开发，但路由层被遗漏
- 可能是开发者假设路由层由他人实现，形成责任真空

**影响范围**：
- 前端页面无法获取真实数据，只能用 mock
- 路径图、技能树的交互无法端到端验证
- AI 个性化功能完全不可用
- 用户进度保存功能无法测试

**风险等级**：中
- 不阻塞其他 Task 的开发
- 但 Task 16 是 P1 优先级，延迟会影响二期整体交付
- 修复成本低（1-2 天），应优先解决

**推荐行动**：
1. 立即在 `career.py` 中实现 7 个 pathway 路由端点
2. 完成后端自测（API 契约测试）
3. 启动前端联调，验证数据流完整性
4. 补充 2-3 个岗位的路径模板数据

---

## 7. 开发优先级与路线图

### 7.1 下一步开发优先级排序

基于「价值-工作量」矩阵的优先级排序：

```
高价值
  │
  │  P0: Task 16 路由层集成
  │      （高价值/低工作量，阻塞联调）
  │
  │  P1: Task 16 前端联调 + 交互完善
  │      （高价值/中工作量，P1 核心功能）
  │
  │  P2: Task 14 准确率验证 + 前端集成
  │      （中价值/中工作量，P2 功能）
  │
  │  P3: Task 12 规格文档编写
  │      （不确定价值/低工作量，先明确需求）
  │
低价值 ──────────────────────────────── 低工作量
                    高工作量
```

### 7.2 建议的开发序列

```
Phase 1：打通阻塞点（2-3 天）
├── Day 1-2：Task 16 路由层集成 + 后端自测
│   └── 实现 7 个 pathway 端点，验证 API 契约一致性
└── Day 3：前端联调基础数据流
    └── 路径列表、详情、技能树数据联通

Phase 2：完善 Task 16（5-7 天）
├── Day 4-5：AI 个性化功能联调
│   └── 触发 → 轮询 → 展示 完整链路
├── Day 6-7：技能进度保存 + 进度统计
│   └── 标记学习状态 → 保存 → 回显 完整链路
└── Day 8-9：SVG 交互优化 + 多岗位模板补充

Phase 3：Task 14 收尾（3-5 天，P2 可并行）
├── Day 1-2：10 份样本简历准确率测试
│   └── 验证 S-01 验收标准，优化提取规则
├── Day 3-4：前端上传组件 + 解析结果确认
│   └── 上传 → 解析 → 展示 → 确认 → 保存 完整链路
└── Day 5：边界测试 + 异常处理完善

Phase 4：Task 12 预研（可选，1 周）
├── Day 1-2：需求规格文档编写
│   └── 明确数据来源、功能范围、展示形式
├── Day 3-5：静态数据 + 图表 MVP 实现
└── Day 6-7：与岗位库/路径图联动集成
```

### 7.3 任务依赖关系图

```
Task 16 路由层集成
    │
    ├──→ Task 16 前端联调
    │       │
    │       ├──→ AI 个性化功能测试
    │       ├──→ 技能进度保存测试
    │       └──→ SVG 交互优化
    │
Task 14 准确率验证
    │
    └──→ Task 14 前端集成

Task 12 规格文档
    │
    └──→ Task 12 MVP 开发
```

**关键路径**：Task 16 路由集成 → 前端联调 → 交互完善（P1 核心路径，约 9 天）

**可并行**：Task 14 相关工作可与 Task 16 并行（P2，约 5 天）

---

## 8. 技术交接细节

### 8.1 代码库结构与关键模块

```
AI模拟面试官与职业规划系统/
├── apps/
│   ├── api/                          # FastAPI 后端（单体）
│   │   └── app/
│   │       ├── routers/              # 路由层（5 个模块）
│   │       │   ├── auth.py           # 认证相关
│   │       │   ├── career.py         # 职业测评 + ⚠️ 缺路径端点
│   │       │   ├── content.py        # 内容/岗位
│   │       │   ├── interview.py      # 面试相关
│   │       │   ├── resume.py         # 简历 + 解析 + 优化
│   │       │   └── tts.py            # 语音合成
│   │       ├── services/             # 服务层（业务逻辑）
│   │       │   ├── resume_parser/    # Task 14 简历解析模块
│   │       │   ├── pathway_service.py # Task 16 路径服务
│   │       │   ├── pathway_templates.py # Task 16 路径模板
│   │       │   ├── assessment_service.py # Task 15 测评服务
│   │       │   ├── resume_optimize_service.py # Task 17 简历优化
│   │       │   ├── report_service.py # Task 19 评估报告
│   │       │   └── content_service.py # Task 18 技巧库
│   │       ├── models/               # 数据模型（SQLAlchemy）
│   │       │   ├── career.py         # 测评 + 路径模型
│   │       │   ├── article.py        # 技巧库文章模型
│   │       │   └── ...
│   │       └── core/                 # 核心设施
│   │           ├── database.py       # 数据库连接
│   │           ├── dependencies.py   # 依赖注入
│   │           ├── exceptions.py     # 异常体系（23 个错误码）
│   │           └── logging.py        # 日志配置
│   └── web/                          # React 前端
│       └── src/
│           ├── pages/                # 页面组件
│           │   ├── PathwayPage.tsx   # Task 16 职业路径页
│           │   ├── ResumePage.tsx    # 简历页（Task 14 需集成）
│           │   ├── TipsListPage.tsx  # Task 18 技巧库
│           │   └── ...
│           ├── components/           # 可复用组件
│           │   ├── pathway/          # Task 16 路径组件
│           │   ├── article/          # Task 18 文章组件
│           │   └── ...
│           ├── services/             # API 封装
│           │   ├── pathwayService.ts # Task 16 API
│           │   └── ...
│           └── types/                # TypeScript 类型
│               └── pathway.ts        # Task 16 类型
├── docs/
│   └── openapi.yaml                  # API 契约（唯一事实来源）
└── .trae/specs/                      # Spec 驱动开发文档
    ├── task14-career-pathway/        # Task 16 规格
    ├── task15-career-assessment/     # Task 15 规格
    └── Task14.md                     # Task 14 技术文档
```

### 8.2 数据库表现状

| 表名 | 所属 Task | 状态 | 说明 |
|------|----------|------|------|
| users | 基础 | ✅ | 用户表 |
| positions | 基础 | ✅ | 岗位表 |
| resumes | 基础 | ✅ | 简历表 |
| interviews | Task 1-8 | ✅ | 面试会话表 |
| dialogue_logs | Task 1-8 | ✅ | 对话记录表 |
| career_assessments | Task 15 | ✅ | 职业测评表 |
| career_pathways | Task 16 | ✅ | 路径模板表 |
| user_pathway_progress | Task 16 | ✅ | 用户路径进度表 |
| user_skill_progress | Task 16 | ✅ | 用户技能进度表 |
| resume_optimizations | Task 17 | ✅ | 简历优化历史表 |
| cover_letters | Task 17 | ✅ | 求职信表 |
| article_categories | Task 18 | ✅ | 文章分类表 |
| article_tags | Task 18 | ✅ | 文章标签表 |
| articles | Task 18 | ✅ | 文章表 |
| article_views | Task 18 | ✅ | 文章浏览记录表 |
| interview_reports | Task 19 | ✅ | 面试评估报告表 |

**⚠️ 注意**：需确认 Alembic 迁移脚本是否包含新增表。建议运行 `alembic upgrade head` 验证。

### 8.3 API 端点清单

#### 已实现并验证的端点

| 模块 | 端点数量 | 状态 |
|------|---------|------|
| Auth | 3（注册/登录/刷新） | ✅ 已验证 |
| Resume | 2（获取/更新） | ✅ 已验证 |
| Interview | 6（创建/状态/发送/结束等） | ✅ 已验证 |
| Content | 4（岗位列表/详情等） | ✅ 已验证 |
| TTS | 1（合成） | ✅ 已验证 |
| Career 测评 | 6（列表/开始/详情/进度/提交/重生成） | ✅ 已验证 |
| Resume 优化 | 7（优化/历史/详情/应用/求职信等） | ✅ 已验证 |
| Tips 技巧库 | 12（分类/标签/列表/详情/搜索/浏览） | ✅ 已验证 |

#### 待实现的端点（Task 16）

| 端点 | 契约定义 | Service 实现 | Router 实现 | 状态 |
|------|---------|-------------|------------|------|
| GET /career/pathways | ✅ | ✅ | ❌ | 阻塞 |
| GET /career/pathways/{id} | ✅ | ✅ | ❌ | 阻塞 |
| GET /career/pathways/{id}/skills | ✅ | ✅ | ❌ | 阻塞 |
| POST /career/pathways/{id}/personalize | ✅ | ✅ | ❌ | 阻塞 |
| GET /career/pathways/{id}/advice | ✅ | ✅ | ❌ | 阻塞 |
| PUT /career/pathways/{id}/skill-progress | ✅ | ✅ | ❌ | 阻塞 |
| GET /career/pathways/{id}/progress | ✅ | ✅ | ❌ | 阻塞 |

### 8.4 开发环境与访问信息

| 项目 | 地址/命令 | 说明 |
|------|----------|------|
| 后端启动 | `cd apps/api ; uvicorn app.main:app --reload` | 端口 8000 |
| 前端启动 | `cd apps/web ; pnpm dev` | 端口 5173 |
| API 文档 | http://127.0.0.1:8000/docs | Swagger UI |
| OpenAPI 校验 | `npx @redocly/cli lint docs/openapi.yaml` | 零 error |
| 后端代码检查 | `cd apps/api ; ruff check .` | 零 error |
| 前端代码检查 | `cd apps/web ; pnpm lint` | 零 error |
| 数据库 | Supabase PostgreSQL（免费 500MB） | 配置在 .env |
| AI 服务 | DeepSeek API | 配置 DEEPSEEK_API_KEY |

### 8.5 已知技术债清单

| 编号 | 模块 | 技术债描述 | 影响 | 建议修复时机 |
|------|------|-----------|------|-------------|
| TD-01 | Task 14 | `_extract_name/phone/email` 局部 import re | 代码规范 | 下次修改时 |
| TD-02 | Task 16 | 仅前端工程师路径模板完整 | 内容丰富度 | 联调完成后 |
| TD-03 | 全局 | 部分模块缺少单元测试 | 质量保障 | 功能稳定后补充 |
| TD-04 | 前端 | PathwayMap SVG 缩放性能未做压测 | 用户体验 | 多节点时验证 |
| TD-05 | Task 14 | 置信度算法偏简单，需更多样本调优 | 准确率 | 样本测试后优化 |
| TD-06 | 全局 | Alembic 迁移脚本完整性待确认 | 部署风险 | 上线前全面验证 |

---

## 9. 验收标准与质量保证体系

### 9.1 各 Task 验收标准汇总

#### Task 14：简历文件解析（S-01）

| 验收项 | 通过标准 | 验证方式 |
|--------|---------|---------|
| PDF 文本提取准确率 | ≥ 90%（字符级） | 10 份样本简历人工核对 |
| 关键词抽取准确率 | ≥ 80%（与人工标注对比） | 10 份样本简历人工核对 |
| 支持格式 | PDF (.pdf)、Word (.docx) | 功能测试 |
| 文件大小限制 | ≤ 5MB | 边界测试 |
| 隐私保护 | 原始文件不持久化，日志脱敏 | 代码审查 |
| 降级处理 | 扫描件 PDF 返回友好提示 | 功能测试 |
| 前端集成 | 上传 → 解析 → 确认 → 保存 完整链路 | E2E 测试 |

#### Task 16：职业路径图（S-03）

| 验收项 | 通过标准 | 验证方式 |
|--------|---------|---------|
| 路径图可交互 | 支持缩放、节点点击查看详情、阶段切换 | 手动操作验证 |
| 技能树 | 支持展开/收起、学习状态标记、进度统计 | 手动操作验证 |
| AI 个性化 | 触发 → 生成 → 展示 完整链路 | 功能测试 |
| 降级策略 | AI 不可用时展示标准模板，有降级提示 | 模拟失败测试 |
| 进度持久化 | 技能学习进度保存后刷新页面仍可见 | 功能测试 |
| API 一致性 | 7 个端点与 openapi.yaml 完全一致 | 契约测试 |
| 种子数据 | 至少 3 个岗位路径模板完整 | 数据审查 |
| 响应时间 | 路径详情 P95 ≤ 500ms（不含 AI 生成） | 性能测试 |

### 9.2 通用质量门禁

| 层级 | 检查项 | 通过标准 | 执行命令 |
|------|--------|---------|---------|
| 后端 | 代码规范 | ruff check 零 error | `ruff check .` |
| 前端 | 代码规范 | pnpm lint 零 error | `pnpm lint` |
| API | 契约合规 | @redocly/cli lint 零 error | `npx @redocly/cli lint docs/openapi.yaml` |
| 全局 | 敏感信息 | .env 不提交，日志脱敏 | 代码审查 |
| 后端 | 归属校验 | Service 层校验，失败返回 404 | 代码审查 + 测试 |
| 前端 | 网络降级 | withRetry + OfflineError 处理 | 功能测试 |

### 9.3 测试策略建议

| 测试类型 | 覆盖范围 | 工具 | 优先级 |
|---------|---------|------|--------|
| 接口契约测试 | Task 16 新增 7 个端点 | Playwright + 契约比对 | 🔴 高 |
| 集成测试 | Task 16 端到端数据流 | Playwright E2E | 🟡 中 |
| 准确率测试 | Task 14 样本简历测试 | 人工评测 + 自动化脚本 | 🟡 中 |
| 降级测试 | AI 不可用时的降级路径 | Mock + 单元测试 | 🟡 中 |
| 性能测试 | 路径详情响应时间 | 压测脚本（可选） | 🟢 低 |

---

## 10. 取舍（Trade-off）分析

### 10.1 已做的关键架构决策及取舍

| 决策 | 选择 | 放弃 | 理由 |
|------|------|------|------|
| 数字人方案 | 伪 2D（静态图 + 音频驱动） | 视频流 / 3D 模型 | 零预算 + 性能 + P-01 约束 |
| 后端架构 | FastAPI 单体 | 微服务 | 团队规模小 + 复杂度低 + P-03 约束 |
| 向量检索 | FAISS 进程内 | Milvus / Redis | 零预算 + 数据量小 + P-05 约束 |
| 简历解析 | 规则 + 词典匹配 | 付费 OCR / AI 解析 | 零预算 + P-06.1 约束 |
| 路径图可视化 | 原生 SVG | ECharts / G6 / D3.js | 零额外依赖 + 完全可控 + 节点少 |
| AI 生成模式 | 异步 + 轮询 | 同步等待 / SSE | 用户体验好 + 架构简单 + 与 Task 19 一致 |
| 路径数据架构 | 静态模板 + AI 增量 | AI 完整生成 | 质量可控 + 降级友好 + 成本低 |

### 10.2 待决策的取舍点

| 问题 | 选项 A | 选项 B | 建议 |
|------|--------|--------|------|
| Task 12 行业数据 | 静态模拟数据（低成本） | 爬虫 + AI 生成（高成本） | 选 A，先验证需求价值 |
| Task 14 准确率目标 | 90% 严格达标 | 80% 可用即上线 | 选 A，但允许分阶段优化 |
| 路径模板数量 | 3 个核心岗位 | 5-8 个岗位全覆盖 | 选 A，保证质量而非数量 |

---

## 11. 风险与缓解措施

| 风险项 | 概率 | 影响 | 缓解措施 |
|--------|------|------|---------|
| Task 16 路由集成引入新 Bug | 中 | 高 | 对照 openapi.yaml 逐一验证，写接口测试 |
| Task 14 准确率达不到 90% | 中 | 中 | 优化规则 + 扩充词典 + 提供手动编辑兜底 |
| DeepSeek API 额度耗尽 | 低 | 高 | 降级方案已就绪，熔断机制已实现 |
| Alembic 迁移脚本缺失 | 中 | 高 | 启动前全面验证迁移脚本完整性 |
| 前端 SVG 性能问题 | 低 | 中 | 节点数控制在 20 以内，必要时虚拟化 |

---

## 12. 下一步行动清单

### 立即执行（本周内）

- [ ] **P0**：在 `career.py` 中实现 7 个 pathway 路由端点
- [ ] **P0**：验证端点与 openapi.yaml 契约一致性
- [ ] **P1**：启动前端联调，打通基础数据流
- [ ] **P1**：验证 Alembic 迁移脚本包含 Task 16 新增表

### 短期执行（2 周内）

- [ ] **P1**：Task 16 AI 个性化功能联调
- [ ] **P1**：Task 16 技能进度保存与回显测试
- [ ] **P1**：补充 2-3 个岗位的路径模板数据
- [ ] **P2**：Task 14 样本简历准确率测试
- [ ] **P2**：Task 14 前端上传组件 + 结果确认

### 中期规划（1 个月内）

- [ ] **P2**：Task 14 边界测试与异常处理完善
- [ ] **P3**：Task 12 需求规格文档编写
- [ ] **P3**：补充单元测试，提升覆盖率
- [ ] **P3**：技术债清理（TD-01 ~ TD-06）

---

## 13. 附录：关键文档索引

| 文档 | 路径 | 用途 |
|------|------|------|
| Agent 宪法 | [constitution.md](file:///d:/IDEA专业版/项目/AI模拟面试官与职业规划系统/.trae/rules/constitution.md) | 最高行为准则 |
| 全局协作指南 | [AGENTS.md](file:///d:/IDEA专业版/项目/AI模拟面试官与职业规划系统/AGENTS.md) | 团队协作规范 |
| API 契约 | [openapi.yaml](file:///d:/IDEA专业版/项目/AI模拟面试官与职业规划系统/docs/openapi.yaml) | 前后端唯一事实来源 |
| 后端设计真源 | [backend-design.md](file:///d:/IDEA专业版/项目/AI模拟面试官与职业规划系统/.trae/specs/init-project-planning/backend-design.md) | 后端技术规范 |
| Task 14 技术文档 | [Task14.md](file:///d:/IDEA专业版/项目/AI模拟面试官与职业规划系统/.trae/specs/Task14.md) | 简历解析详细方案 |
| Task 16 规格文档 | [spec.md](file:///d:/IDEA专业版/项目/AI模拟面试官与职业规划系统/.trae/specs/task16-career-pathway/spec.md) | 职业路径完整需求 |
| 项目立项规划 | [立项规划与功能清单.md](file:///d:/IDEA专业版/项目/AI模拟面试官与职业规划系统/立项规划与功能清单.md) | 原始需求总览 |

---

**文档结束**

> 本文档为系统设计级工作交接，基于 2026-07-01 代码库状态编写。如有疑问，对照具体代码文件和提交记录核实。
