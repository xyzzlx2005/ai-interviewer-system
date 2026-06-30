# AGENTS.md 文档系统性改进 Spec

## Why

`AGENTS.md` 作为项目所有 AI 智能体的全局协作指南，当前存在**技术决策记录缺失 6 项**、**变更日志含实现细节**、**产出物标准不可验证**、**契约校验工具过时**、**缺少关键技术约束清单**、**缺少文档体系地图**、**缺少结构化元数据**等问题。近期对话历史中沉淀的关键决策（网络降级、测试框架、E2E 策略、数字人状态机、评分公式、JWT 续期）尚未登记，AI 可读性不足。需系统性改进，确保文档**清晰、专业、可操作、机器可读**。

## What Changes

- **MODIFIED §3 智能体角色与职责**：产出物标准全部可验证化（补充具体数值/工具命令），测试 Agent 新增单元测试职责
- **MODIFIED §4.3 API 契约优先**：校验工具从 `swagger-cli validate` 升级为 `@redocly/cli lint`，补充公开端点 `security: []` 强制声明、错误响应规范、`error_code` 字段统一
- **MODIFIED §4.4 文档维护**：补充文档同步检查流程（引用宪法 C-03）、引用 `.trae/specs/` spec 文档体系、新增语义化版本控制
- **MODIFIED §7 技术决策记录**：补充 6 项缺失决策（网络降级 / 单元测试 / E2E 测试 / 数字人状态机 / 评分公式 / JWT 续期）
- **MODIFIED §8 变更日志**：精简 v0.4（移除组件名实现细节），新增 v0.5（网络降级 + 测试框架）、v0.6（本文档系统性改进）
- **ADDED §9 关键技术约束清单**：从对话历史与 project_memory 提取的硬约束（后端/前端/面试引擎三类）
- **ADDED §10 文档体系地图**：AI 可读的文档索引表（路径 + 用途 + 维护者 + 依从关系）
- **ADDED 文档顶部结构化元数据**：version / last_updated / maintainer / status / depends_on

## Impact

- Affected specs: `.trae/rules/constitution.md`（引用 P-01/P-05/P-07/P-08/P-10、D-01/D-03/D-04、C-03）、`.trae/specs/ui-ux-complete-design-system/spec.md`、`.trae/specs/interview-experience-optimization/spec.md`
- Affected code: 无代码变更，仅文档变更
- Affected docs: `AGENTS.md`（主变更对象）、`docs/openapi.yaml`（被引用）、`apps/api/app/core/exceptions.py`（错误码体系被引用）

---

## MODIFIED Requirements

### Requirement: §3 产出物标准可验证化

`AGENTS.md §3` 智能体角色表"产出物标准"列 SHALL 全部满足可独立验证标准（含具体数值/工具命令/文件路径），禁止使用"符合性能指标""合规"等模糊词汇。

#### 修改明细

| 角色 | 现状（不可验证） | 改进后（可验证） |
|------|-----------------|-----------------|
| 架构师 Agent | `swagger-cli validate` 校验 | `@redocly/cli lint docs/openapi.yaml` 零 error |
| 后端开发 Agent | "接口响应时间符合性能指标" | "P95 ≤ 5s（含 AI 调用链路）；`ruff check .` 零 error" |
| Web 端开发 Agent | "E2E 测试脚本覆盖核心流程且通过" | "E2E 通过率 ≥ 90%；`pnpm lint` 零 error；Vitest 单元测试覆盖率 ≥ 80%" |
| 测试 Agent | 仅"接口测试覆盖率 ≥ 80%" | 补充"Vitest 单元测试覆盖率 ≥ 80%；E2E 通过率 ≥ 90%；降级路径有单元测试覆盖（宪法 A-03）" |

#### Scenario: 产出物标准可独立验证
- **GIVEN** 测试 Agent 验收后端开发 Agent 产出
- **WHEN** 执行 `ruff check .` 与性能测试
- **THEN** `ruff check .` 零 error，P95 ≤ 5s，无需依赖产出方主观判断

---

### Requirement: §4.3 API 契约优先工具与规范升级

`AGENTS.md §4.3` SHALL 升级 openapi.yaml 校验工具为 `@redocly/cli lint`，补充公开端点 `security: []` 强制声明、错误响应规范、`error_code` 字段统一要求。

#### 修改明细

1. 校验工具：`swagger-cli validate` → `@redocly/cli lint`（零 error）
2. 新增条款："公开 API 端点（如 `/api/positions` GET）必须显式声明 `security: []`，避免被全局 security 定义隐式保护"
3. 新增条款："每个 API 端点必须定义至少 2 种错误响应：400（客户端错误）+ 500/503（服务端错误/降级），引用宪法 D-03"
4. 新增条款："API 错误响应统一使用 `error_code` 字段（6 类 23 码），与 `apps/api/app/core/exceptions.py` 一致"

#### Scenario: 公开端点隐式保护防护
- **GIVEN** 架构师 Agent 新增公开端点 `/api/positions` GET
- **WHEN** 执行 `@redocly/cli lint docs/openapi.yaml`
- **THEN** 若未显式声明 `security: []`，lint 报错阻断合并

#### Scenario: 错误响应完整性校验
- **GIVEN** 后端开发 Agent 实现新端点
- **WHEN** 测试 Agent 核对 openapi.yaml
- **THEN** 每个端点至少定义 400 + 500/503 两种错误响应 Schema，否则拒绝合并

---

### Requirement: §4.4 文档维护流程补充

`AGENTS.md §4.4` SHALL 补充文档同步检查流程（引用宪法 C-03），引用 `.trae/specs/` spec 驱动开发文档体系，新增语义化版本控制。

#### 修改明细

1. 新增"文档同步检查流程"（引用宪法 C-03 三级判定链）：
   - 代码变更影响 API 接口 → 同步更新 `docs/openapi.yaml`
   - 代码变更影响数据模型 → 同步更新 `立项规划与功能清单.md`
   - 代码变更影响功能行为 → 同步更新对应 `.trae/specs/<change-id>/spec.md`
2. 新增"spec 文档体系引用"：所有功能开发遵循 `.trae/specs/` 下的 spec.md → tasks.md → checklist.md 三件套流程
3. 新增"文档版本控制"：AGENTS.md 采用语义化版本（主版本.次版本.修订号），重大决策变更 +1.0.0

#### Scenario: 代码变更文档同步
- **GIVEN** 后端 Agent 修改 `/api/interview/next_question` 响应字段（新增 `degraded`）
- **WHEN** 提交 PR
- **THEN** PR 必须同时包含 `docs/openapi.yaml` 更新，否则 Reviewer 拒绝合并（宪法 C-03）

---

### Requirement: §7 技术决策记录补全 6 项

`AGENTS.md §7` SHALL 补充以下 6 项从对话历史与 project_memory 中沉淀的关键技术决策。

#### 新增决策行

| 决策项 | 最终方案 | 决策日期 |
|--------|---------|---------|
| 网络降级策略 | `withRetry` 高阶函数（GET 重试 3 次，1s/2s/4s 指数退避）+ `OfflineError` 离线拦截 + `useOnlineStatus` 队列重放 | 2026-06-27 |
| 单元测试框架 | Vitest 3 + @testing-library/react 16 + jsdom 25 + @vitest/coverage-v8，覆盖率门槛 80% | 2026-06-27 |
| E2E 测试策略 | Playwright + 系统 Chrome（channel: 'chrome'）+ page.route mock，不依赖真实后端 | 2026-06-27 |
| 数字人状态机 | 5 态（idle/listening/thinking/speaking/ended）+ 全双工打断（speaking→listening） | 2026-06-22 |
| 评分公式 | 关键词匹配 × 0.4 + 答案完整度 × 0.3 + AI 质量分 × 0.3 | 2026-06-22 |
| JWT 续期策略 | 滑动窗口续期（剩余有效期 <3 天自动续期），无状态认证 | 2026-06-25 |

#### Scenario: 决策记录可追溯
- **GIVEN** 新成员 Agent 加入项目
- **WHEN** 查阅 §7 技术决策记录
- **THEN** 能找到所有关键技术选型与决策日期，无"幽灵依赖"（代码中存在但决策记录未声明）

---

### Requirement: §8 变更日志精简与补全

`AGENTS.md §8` SHALL 精简 v0.4 条目（移除实现细节），新增 v0.5（网络降级 + 测试框架）、v0.6（本文档系统性改进）。

#### 修改明细

1. **v0.4 精简**：移除 `useMicrophone/useVad/useAudioRecorder/asrService 四件套` 等实现细节，保留"ASR 选型决策 + 端点契约 + 错误码"决策语义
2. **新增 v0.5**：网络降级基础设施（withRetry + OfflineError）+ Vitest 单元测试框架（41 用例，覆盖率 98.23%）+ E2E 修复（41 passed / 1 skipped）
3. **新增 v0.6**：AGENTS.md 系统性改进（§3 可验证化 + §4.3 工具升级 + §7 补 6 项决策 + §9/§10 新增章节）

#### Scenario: 变更日志语义清晰
- **GIVEN** 任意 Agent 查阅 §8 变更日志
- **WHEN** 阅读 v0.4 条目
- **THEN** 理解"变更了什么决策"，无需阅读组件级实现细节（实现细节在 spec.md / tasks.md 中）

---

## ADDED Requirements

### Requirement: §9 关键技术约束清单

`AGENTS.md` SHALL 新增 §9 章节，登记从对话历史与 project_memory 提取的关键技术硬约束，所有 Agent 必须遵守。

#### 约束清单内容

**后端约束**：
- 所有中间件必须使用 async/await，禁止 callback 风格
- CPU 密集任务（>10ms，如 bcrypt、FAISS 索引构建）必须卸载到线程池
- JWT 滑动窗口续期（剩余 <3 天自动续期）
- 敏感数据（密码、Token、简历文本）日志脱敏，仅打印错误类型与请求 ID
- API 错误响应统一使用 `error_code` 字段（6 类 23 码）
- 归属校验在 Service 层，失败返回 404（不暴露存在性）

**前端约束**：
- withRetry 仅对 GET 请求重试（POST/PUT/DELETE 不重试，避免重复提交）
- 离线时拦截请求抛出 `OfflineError`，不进入 error 态（保持当前内容可见）
- ASR 失败计数器使用 `useRef`（避免不必要的 rerender）
- DigitalHuman 组件必须 useEffect 监听状态变化，speaking→listening 时停止 TTS
- 全双工打断数据流：VAD onSpeechStart → onUserInterrupt → setAvatarStatus('listening') → DigitalHuman stop TTS

**面试引擎约束**：
- 追问策略：每道原题最多 2 次追问，追问得分权重 0.4
- 面试终止条件：用户主动结束 / 题目用完（默认 8 题）/ 时长上限（30 分钟）
- 评分公式：关键词匹配 × 0.4 + 答案完整度 × 0.3 + AI 质量分 × 0.3
- DeepSeek 超时降级：内存题库兜底 + 60s 熔断器

#### Scenario: 约束清单作为开发前置检查
- **GIVEN** 任意 Agent 开始新功能开发
- **WHEN** 编写代码前查阅 §9 关键技术约束清单
- **THEN** 能在 1 分钟内确认相关约束，避免违反硬约束导致返工

---

### Requirement: §10 文档体系地图

`AGENTS.md` SHALL 新增 §10 章节，提供 AI 可读的文档索引，包含路径、用途、维护者、依从关系。

#### 文档体系地图内容

| 文档 | 路径 | 用途 | 维护者 | 依从关系 |
|------|------|------|--------|---------|
| Agent 宪法 | `.trae/rules/constitution.md` | 所有 Agent 最高行为准则（7 原则 + 10 禁止 + 6 验收 + 10 操作规则） | 架构师 Agent | 本文件依从宪法 |
| AGENTS.md | `AGENTS.md`（本文件） | 全局协作指南与角色职责 | 架构师 Agent | 依从宪法 |
| OpenAPI 契约 | `docs/openapi.yaml` | 前后端唯一事实来源 | 架构师 Agent | 依从宪法 P-10 |
| 后端设计真源 | `.trae/specs/init-project-planning/backend-design.md` | 后端技术设计详细规范 | 后端开发 Agent | 依从宪法 |
| UI/UX 设计规范 | `.trae/specs/ui-ux-complete-design-system/spec.md` | 完整界面模型设计规范 | UI/UX Agent | 依从宪法 |
| AI 原生界面协议 | `.trae/specs/ui-ux-complete-design-system/ai-native-ui-protocol.md` | AI 读取 UI 的语义层规范 | UI/UX Agent | 依从 spec.md |
| 面试体验优化方案 | `.trae/specs/interview-experience-optimization/spec.md` | 5 项问题改进方案（Opt-1~5） | 资深设计师 | 依从宪法 |
| 项目规划 | `立项规划与功能清单.md` | 12 项原始需求与数据模型 | 架构师 Agent | - |

#### Scenario: AI Agent 文档定位
- **GIVEN** 新 Agent 加入项目，需查找后端设计规范
- **WHEN** 查阅 §10 文档体系地图
- **THEN** 1 次查询定位到 `backend-design.md` 路径与维护者，无需全仓库搜索

---

### Requirement: 文档顶部结构化元数据

`AGENTS.md` 顶部 SHALL 新增结构化元数据块，包含版本号、最后更新时间、维护者、文档状态、依从文件，便于 AI Agent 快速识别文档时效性。

#### 元数据格式

```markdown
<!-- AGENTS.md metadata
version: 0.6.0
last_updated: 2026-06-28
maintainer: 架构师 Agent
status: active
depends_on: .trae/rules/constitution.md
-->
```

#### Scenario: AI 识别文档时效性
- **GIVEN** AI Agent 读取 AGENTS.md
- **WHEN** 解析顶部元数据
- **THEN** 能识别版本号 0.6.0、最后更新时间、依从的宪法文件，决定是否需要重新加载上下文

---

## 与宪法对齐检查

| 宪法条款 | 本 spec 对齐方式 |
|---------|-----------------|
| 原则 1 契约优先 | §4.3 升级契约校验工具与规范 |
| 原则 5 可验证交付 | §3 产出物标准全部可验证化 |
| 原则 6 文档即代码 | §4.4 补充文档同步检查流程 |
| P-10 契约优先 | §4.3 引用 |
| D-01 Requirement + Scenario | 本 spec 全部 Requirement 含 Scenario |
| D-03 错误响应 | §4.3 引用 |
| C-03 文档同步检查 | §4.4 引用 |
