<!-- AGENTS.md metadata
version: 0.8.0
last_updated: 2026-07-01
maintainer: 架构师 Agent
status: active
depends_on: .trae/rules/constitution.md
current_phase: 二期完整版（用户门户基本完成，启动运营管理后台）
-->

# AGENTS.md - AI 智能体团队全局协作指南

## 1. 文档目的

本文档是 `AI模拟面试官与职业规划系统` 项目中所有 AI 智能体的全局协作指南与行为规范。所有智能体在执行任务前应阅读并遵循本指南，以确保产出物格式一致、接口兼容、协作顺畅。

---

## 2. 项目基本信息

- **项目名称**：AI模拟面试官与职业规划系统
- **项目性质**：学生教学实践项目，零预算，禁止用于生产或商业环境
- **目标**：构建一个支持伪 2D 数字人面试官的 AI 模拟面试训练平台
- **双端**：用户门户 Web + 微信小程序（原生开发）；运维管理后台 Web
- **技术栈**：FastAPI（单体应用）+ DeepSeek API + TTS（Edge TTS 主选 / 百度智能云 TTS 备选）+ React + 微信小程序原生 + PostgreSQL(Supabase) + FAISS/Chroma
- **部署**：Render（免费层）+ Supabase（免费 500MB PostgreSQL）
- **数字人方案**：伪 2D 数字人（静态头像 + Edge TTS 语音合成 + 音频驱动头像动效）。Web端 AnalyserNode 频谱驱动唇部缩放，小程序端录音音量回调驱动头像整体缩放。100% 不做视频流，不做第三方数字人 SDK

---

## 3. 智能体角色与职责

| 智能体角色 | 负责端 | 核心职责 | 产出物标准（可验证） |
|------------|--------|----------|------------|
| 架构师 Agent | 全局 | 1. 编写符合 OpenAPI 3.0+ 规范的 `docs/openapi.yaml`<br>2. 系统模块边界划分与依赖关系定义<br>3. 制定 Git 分支管理策略<br>4. 设计单体应用内路由模块划分 | 1. `docs/openapi.yaml` 存在且通过 `@redocly/cli lint docs/openapi.yaml` 零 error<br>2. Monorepo 目录结构文档与实际一致<br>3. 分支策略文档 |
| UI/UX Agent | Web + 移动 | 1. 生成 WCAG 2.1 设计 Token<br>2. 产出高保真交互原型<br>3. 确保 Web 与小程序交互一致性 | 1. `docs/design-tokens.css` 或 `design-tokens.json` 文件存在<br>2. Figma 原型链接可访问<br>3. 交互规范说明书含手势/反馈定义 |
| Web 端开发 Agent | 门户 Web | 1. 基于 React 构建用户门户与运维后台<br>2. 实现复杂数据表格与可视化图表<br>3. 构建运维监控仪表盘 | 1. `pnpm lint` 零 error<br>2. E2E 通过率 ≥ 90%；Vitest 单元测试覆盖率 ≥ 80%<br>3. 组件目录含 README |
| 移动端开发 Agent | 微信小程序 | 1. 适配小屏设备交互<br>2. 实现语音输入与数字人动画<br>3. 离线数据缓存机制 | 1. 微信开发者工具预览无报错<br>2. 真机测试报告（至少 2 设备）<br>3. 缓存策略文档 |
| 后端开发 Agent | 后端 | 1. 按 `docs/openapi.yaml` 契约实现 FastAPI 接口<br>2. 编写 SQL 与数据库优化<br>3. 对接 DeepSeek API 与 Edge TTS | 1. `ruff check .` 零 error<br>2. 所有 API 端点与 openapi.yaml 一一对应<br>3. P95 ≤ 5s（含 AI 调用链路）；`ruff check .` 零 error |
| AI 工程师 Agent | AI 端 | 1. Prompt 工程与 RAG 实现（FAISS 进程内索引）<br>2. DeepSeek API 调用封装<br>3. 降级策略实现（缓存题库兜底） | 1. Prompt 模板文件存在且可复用<br>2. FAISS 索引构建脚本可独立运行<br>3. 降级策略有单元测试覆盖 |
| 测试 Agent | 全员 | 1. 基于 `docs/openapi.yaml` 生成接口测试<br>2. 执行 UI 自动化遍历测试<br>3. 性能与兼容性测试 | 1. 接口测试覆盖率 ≥ 80%<br>2. Vitest 单元测试覆盖率 ≥ 80%；E2E 通过率 ≥ 90%；降级路径有单元测试覆盖（宪法 A-03）<br>3. Bug 单含复现步骤与严重程度 |

---

## 4. 协作规范

### 4.1 通用规则

- 所有智能体必须遵守本 `AGENTS.md` 中定义的规则与流程。
- 架构师 Agent 产出的 `docs/openapi.yaml` 与目录结构为其他 Agent 的工作基础，变更需经过评审。
- 各 Agent 产出物需符合指定格式与质量标准，并提交至项目指定目录。
- 测试 Agent 需对所有其他 Agent 的产出物进行验证。

### 4.2 代码规范

- 后端代码使用 Python 3.11+，遵循 PEP 8，使用 `ruff` 进行格式化与检查。
- 前端代码使用 React 18+，遵循 ESLint 配置，`pnpm lint` 零 error。
- 小程序代码遵循微信官方开发规范。
- 所有代码变更应通过 Git 分支管理，禁止直接提交到 `main` 分支。

### 4.3 API 契约优先

- 架构师 Agent **必须**产出 `docs/openapi.yaml` 文件，作为前后端协作的唯一契约。
- 后端实现必须严格遵循 `docs/openapi.yaml` 中的接口定义。
- 前端调用必须与 API 契约保持一致。
- 任何 API 变更需由架构师 Agent 更新 `docs/openapi.yaml` 并通知相关 Agent。
- 测试 Agent 基于 `docs/openapi.yaml` 生成自动化测试用例。
- openapi.yaml 校验工具使用 `@redocly/cli lint`（零 error），替代 swagger-cli validate。
- 公开 API 端点（如 `/api/positions` GET）必须显式声明 `security: []`，避免被全局 security 定义隐式保护。
- 每个 API 端点必须定义至少 2 种错误响应：400（客户端错误）+ 500/503（服务端错误/降级），引用宪法 D-03。
- API 错误响应统一使用 `error_code` 字段（6 类 23 码），与 `apps/api/app/core/exceptions.py` 一致。

### 4.4 文档维护

- `AGENTS.md` 由架构师 Agent 负责维护与更新。
- 当新增智能体角色或调整职责时，需同步更新本文档。
- 所有重大变更需通知相关智能体并记录变更日志。

#### 文档同步检查流程

代码变更必须按宪法 C-03 三级判定链同步文档：

- 代码变更影响 API 接口 → 同步更新 `docs/openapi.yaml`
- 代码变更影响数据模型 → 同步更新 `立项规划与功能清单.md`
- 代码变更影响功能行为 → 同步更新对应 `.trae/specs/<change-id>/spec.md`

检查项：代码审查时，Reviewer 必须验证上述文档同步链。未同步文档的 PR 直接拒绝。

#### spec 文档体系

所有功能开发遵循 `.trae/specs/` 下的 spec 驱动开发三件套流程：

1. `spec.md`：定义 Requirement（含 GIVEN/WHEN/THEN Scenario）与变更范围
2. `tasks.md`：将 Requirement 拆解为可执行 Task 与 SubTask
3. `checklist.md`：验收检查清单，每项可独立验证

#### 文档版本控制

AGENTS.md 采用语义化版本（主版本.次版本.修订号）：

- 重大决策变更（如禁止性原则调整）→ 主版本 +1.0.0
- 新增章节或新增决策项 → 次版本 +0.1.0
- 文案修订、错别字修正 → 修订号 +0.0.1

---

## 5. Git 分支管理策略（学生项目简化版）

```text
main      生产就绪分支，仅接受合并请求
  │
  └── feature/xxx   功能分支，从 main 切出
```

- 功能分支从 `main` 切出，完成后通过 PR 合并回 `main`。
- 不设 develop / release / hotfix 分支（学生项目无需此复杂度）。
- PR 合并前需通过测试 Agent 的自动化测试。
- 分支命名规范：`feature/<模块>-<功能>`，如 `feature/auth-wx-login`。

---

## 6. 项目目录结构

```text
AI模拟面试官与职业规划系统/
├── AGENTS.md                          # 本文件
├── 立项规划与功能清单.md               # 项目规划
├── pnpm-lock.yaml                     # 前端依赖锁文件
├── docker-compose.yml                 # 本地开发环境（PostgreSQL）
├── apps/
│   ├── web/                           # 用户门户 Web（React）
│   ├── admin/                         # 运维管理后台（React）
│   ├── wechat/                        # 微信小程序（原生开发）
│   ├── api/                           # FastAPI 后端（单体应用）
│   │   ├── app/
│   │   │   ├── __init__.py
│   │   │   ├── main.py                # FastAPI 入口
│   │   │   ├── core/                  # 配置、安全、中间件
│   │   │   ├── models/               # SQLAlchemy 数据模型
│   │   │   ├── routers/              # 路由模块（auth/content/interview/career）
│   │   │   └── services/             # AI 服务、TTS 服务、RAG 服务
│   │   ├── alembic/                  # 数据库迁移
│   │   ├── .env.example              # 环境变量示例
│   │   └── pyproject.toml            # Python 项目配置
│   └── ai/                            # AI 数据处理脚本与 Prompt 模板
├── docs/                              # 设计文档与 API 契约
│   ├── openapi.yaml                   # OpenAPI 3.0+ 契约文档（必需）
│   └── design-tokens.json             # 设计 Token
├── .trae/specs/                       # Spec 驱动开发文档
└── README.md
```

---

## 7. 技术决策记录

| 决策项 | 最终方案 | 决策日期 |
|--------|---------|---------|
| 数字人 | 伪 2D（静态头像 + Edge TTS + 频谱动画），不做视频 | 2026-06-22 |
| 小程序技术栈 | 微信小程序原生开发，不用 Taro | 2026-06-22 |
| 后端架构 | FastAPI 单体应用 + 路由模块，不用微服务 | 2026-06-22 |
| 数据库 | SQLite（开发）+ PostgreSQL/Supabase（部署） | 2026-06-22 |
| 向量检索 | FAISS/Chroma 进程内索引，不用 Milvus | 2026-06-22 |
| 登录方式 | 小程序微信授权 + Web 用户名密码 + 后台固定账号，不用短信验证码/邮箱验证 | 2026-06-25 |
| 简历录入 | MVP 手动录入，不做文件解析 | 2026-06-22 |
| 部署 | Render 免费层 + Supabase 免费层 | 2026-06-22 |
| 网关 | 不设独立网关层，鉴权/限流由 FastAPI 中间件承担 | 2026-06-22 |
| 对象存储 | 不引入 OSS，TTS 音频存本地 `./temp/audio/` | 2026-06-22 |
| 语音识别 (ASR) | Mock 优先（confidence=0.0 降级语义）+ 预留百度智能云 ASR 免费层接口（5万次/日免费），不引入付费 SDK | 2026-06-27 |
| 网络降级策略 | `withRetry` 高阶函数（GET 重试 3 次，1s/2s/4s 指数退避）+ `OfflineError` 离线拦截 + `useOnlineStatus` 队列重放 | 2026-06-27 |
| 单元测试框架 | Vitest 3 + @testing-library/react 16 + jsdom 25 + @vitest/coverage-v8，覆盖率门槛 80% | 2026-06-27 |
| E2E 测试策略 | Playwright + 系统 Chrome（channel: 'chrome'）+ page.route mock，不依赖真实后端 | 2026-06-27 |
| 数字人状态机 | 5 态（idle/listening/thinking/speaking/ended）+ 全双工打断（speaking→listening） | 2026-06-22 |
| 评分公式 | 关键词匹配 × 0.4 + 答案完整度 × 0.3 + AI 质量分 × 0.3 | 2026-06-22 |
| JWT 续期策略 | 滑动窗口续期（剩余有效期 <3 天自动续期），无状态认证 | 2026-06-25 |

---

## 8. 变更日志

| 日期 | 版本 | 变更内容 | 维护者 |
|------|------|---------|--------|
| 2026-06-22 | v0.1 | 初始创建 AGENTS.md，定义团队角色与协作规范 | 架构师 Agent |
| 2026-06-22 | v0.2 | 根据拷打审查同步全部技术决策：伪 2D 数字人、原生小程序、单体架构、简化分支、openapi.yaml 强制产出、可验证产出物标准 | 架构师 Agent |
| 2026-06-25 | v0.3 | 更新登录方式决策：Web 端从邮箱密码改为用户名密码（零预算下邮件服务不可行）；新增 backend-design.md 后端技术设计真源文档 | 后端开发 Agent |
| 2026-06-27 | v0.4 | 补充 ASR 选型决策：Mock 优先 + 预留百度智能云 ASR 免费层；新增 /api/interview/asr 端点契约与错误码 INVALID_AUDIO_001/ASR_001/ASR_002 | 后端开发 Agent |
| 2026-06-28 | v0.5 | 网络降级基础设施（withRetry + OfflineError）+ Vitest 单元测试框架（41 用例，覆盖率 98.23%）+ E2E 修复（41 passed / 1 skipped） | 后端开发 Agent |
| 2026-06-28 | v0.6 | AGENTS.md 系统性改进：§3 产出物标准可验证化、§4.3 契约工具升级为 @redocly/cli lint、§7 补 6 项技术决策、§8 变更日志精简、§9 关键技术约束清单、§10 文档体系地图、顶部结构化元数据 | 架构师 Agent |

---

## 9. 关键技术约束清单

> 所有 Agent 在编码前必须查阅本清单，避免违反硬约束导致返工。

### 后端约束

- 所有中间件必须使用 async/await，禁止 callback 风格
- CPU 密集任务（>10ms，如 bcrypt、FAISS 索引构建）必须卸载到线程池
- JWT 滑动窗口续期（剩余有效期 <3 天自动续期）
- 敏感数据（密码、Token、简历文本）日志脱敏，仅打印错误类型与请求 ID（宪法 P-07）
- API 错误响应统一使用 `error_code` 字段（6 类 23 码）
- 归属校验在 Service 层，失败返回 404（不暴露存在性）

### 前端约束

- `withRetry` 仅对 GET 请求重试（POST/PUT/DELETE 不重试，避免重复提交）
- 离线时拦截请求抛出 `OfflineError`，不进入 error 态（保持当前内容可见）
- ASR 失败计数器使用 `useRef`（避免不必要的 rerender）
- `DigitalHuman` 组件必须 `useEffect` 监听状态变化，speaking→listening 时停止 TTS
- 全双工打断数据流：VAD `onSpeechStart` → `onUserInterrupt` → `setAvatarStatus('listening')` → DigitalHuman stop TTS

### 面试引擎约束

- 追问策略：每道原题最多 2 次追问，追问得分权重 0.4
- 面试终止条件：用户主动结束 / 题目用完（默认 8 题）/ 时长上限（30 分钟）
- 评分公式：关键词匹配 × 0.4 + 答案完整度 × 0.3 + AI 质量分 × 0.3
- DeepSeek 超时降级：内存题库兜底 + 60s 熔断器

---

## 10. 文档体系地图

> AI Agent 可通过本表快速定位项目文档，无需全仓库搜索。

| 文档 | 路径 | 用途 | 维护者 | 依从关系 |
|------|------|------|--------|---------|
| Agent 宪法 | `.trae/rules/constitution.md` | 所有 Agent 最高行为准则（7 原则 + 11 禁止 + 8 类验收 + 14 操作规则）v1.2 | 架构师 Agent | 本文件依从宪法 |
| AGENTS.md | `AGENTS.md`（本文件） | 全局协作指南与角色职责 | 架构师 Agent | 依从宪法 |
| OpenAPI 契约 | `docs/openapi.yaml` | 前后端唯一事实来源 | 架构师 Agent | 依从宪法 P-10 |
| 后端设计真源 | `.trae/specs/init-project-planning/backend-design.md` | 后端技术设计详细规范 | 后端开发 Agent | 依从宪法 |
| UI/UX 设计规范 | `.trae/specs/ui-ux-complete-design-system/spec.md` | 完整界面模型设计规范 | UI/UX Agent | 依从宪法 |
| AI 原生界面协议 | `.trae/specs/ui-ux-complete-design-system/ai-native-ui-protocol.md` | AI 读取 UI 的语义层规范 | UI/UX Agent | 依从 spec.md |
| 面试体验优化方案 | `.trae/specs/interview-experience-optimization/spec.md` | 5 项问题改进方案（Opt-1~5） | 资深设计师 | 依从宪法 |
| 项目规划 | `立项规划与功能清单.md` | 20 项原始需求与数据模型 | 架构师 Agent | - |
| 任务进度报告 | `7-1项目进度.md` | 阶段性项目进度与任务完成情况 | 架构师 Agent | - |
