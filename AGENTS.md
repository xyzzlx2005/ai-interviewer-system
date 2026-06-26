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
| 架构师 Agent | 全局 | 1. 编写符合 OpenAPI 3.0+ 规范的 `docs/openapi.yaml`<br>2. 系统模块边界划分与依赖关系定义<br>3. 制定 Git 分支管理策略<br>4. 设计单体应用内路由模块划分 | 1. `docs/openapi.yaml` 存在且通过 `swagger-cli validate` 校验<br>2. Monorepo 目录结构文档与实际一致<br>3. 分支策略文档 |
| UI/UX Agent | Web + 移动 | 1. 生成 WCAG 2.1 设计 Token<br>2. 产出高保真交互原型<br>3. 确保 Web 与小程序交互一致性 | 1. `docs/design-tokens.css` 或 `design-tokens.json` 文件存在<br>2. Figma 原型链接可访问<br>3. 交互规范说明书含手势/反馈定义 |
| Web 端开发 Agent | 门户 Web | 1. 基于 React 构建用户门户与运维后台<br>2. 实现复杂数据表格与可视化图表<br>3. 构建运维监控仪表盘 | 1. `pnpm lint` 零 error<br>2. E2E 测试脚本覆盖核心流程且通过<br>3. 组件目录含 README |
| 移动端开发 Agent | 微信小程序 | 1. 适配小屏设备交互<br>2. 实现语音输入与数字人动画<br>3. 离线数据缓存机制 | 1. 微信开发者工具预览无报错<br>2. 真机测试报告（至少 2 设备）<br>3. 缓存策略文档 |
| 后端开发 Agent | 后端 | 1. 按 `docs/openapi.yaml` 契约实现 FastAPI 接口<br>2. 编写 SQL 与数据库优化<br>3. 对接 DeepSeek API 与 Edge TTS | 1. `ruff check .` 零 error<br>2. 所有 API 端点与 openapi.yaml 一一对应<br>3. 接口响应时间符合性能指标 |
| AI 工程师 Agent | AI 端 | 1. Prompt 工程与 RAG 实现（FAISS 进程内索引）<br>2. DeepSeek API 调用封装<br>3. 降级策略实现（缓存题库兜底） | 1. Prompt 模板文件存在且可复用<br>2. FAISS 索引构建脚本可独立运行<br>3. 降级策略有单元测试覆盖 |
| 测试 Agent | 全员 | 1. 基于 `docs/openapi.yaml` 生成接口测试<br>2. 执行 UI 自动化遍历测试<br>3. 性能与兼容性测试 | 1. 接口测试覆盖率 ≥ 80%<br>2. 测试报告含通过率/覆盖率/性能指标<br>3. Bug 单含复现步骤与严重程度 |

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

### 4.4 文档维护

- `AGENTS.md` 由架构师 Agent 负责维护与更新。
- 当新增智能体角色或调整职责时，需同步更新本文档。
- 所有重大变更需通知相关智能体并记录变更日志。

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

---

## 8. 变更日志

| 日期 | 版本 | 变更内容 | 维护者 |
|------|------|---------|--------|
| 2026-06-22 | v0.1 | 初始创建 AGENTS.md，定义团队角色与协作规范 | 架构师 Agent |
| 2026-06-22 | v0.2 | 根据拷打审查同步全部技术决策：伪 2D 数字人、原生小程序、单体架构、简化分支、openapi.yaml 强制产出、可验证产出物标准 | 架构师 Agent |
| 2026-06-25 | v0.3 | 更新登录方式决策：Web 端从邮箱密码改为用户名密码（零预算下邮件服务不可行）；新增 backend-design.md 后端技术设计真源文档 | 后端开发 Agent |
