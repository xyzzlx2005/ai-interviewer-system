# 项目交接文档

> **交接日期**：2026-06-26
> **当前状态**：后端核心（Task 1-8）+ Web 用户门户（Task 10）已完成并通过验收，待启动小程序端与运维后台
> **最后验证**：`pnpm lint` 零 error ✅ ｜ `pnpm build` 成功 ✅ ｜ E2E 34/34 通过 ✅

---

## 1. 项目目标

构建零预算学生实践项目 **AI模拟面试官与职业规划系统**：伪 2D 数字人面试官（静态头像 + Edge TTS + 频谱动画，不做视频流），提供面试训练、简历优化、职业规划服务。双端支持：Web + 微信小程序。

---

## 2. 当前目录结构

```
AI模拟面试官与职业规划系统/
├── apps/
│   ├── api/                    # FastAPI 后端（已完成 ✅）
│   │   ├── app/{core,models,schemas,routers,services}/
│   │   ├── alembic/            # 数据库迁移
│   │   ├── scripts/seed_data.py
│   │   └── temp/audio/         # TTS 音频（运行时生成，不入库）
│   ├── web/                    # React 用户门户（已完成 ✅ Task10）
│   │   ├── src/{pages,routes,layouts,stores,services,components,hooks,types,lib}/
│   │   ├── e2e/                # Playwright 测试（4 spec，34 用例）
│   │   └── components.json     # shadcn/ui 配置
│   ├── admin/                  # React 运维后台（待开发）
│   └── wechat/                 # 微信小程序（待开发）
├── docs/
│   └── openapi.yaml            # API 契约（15 端点，前后端唯一事实来源）
├── .trae/
│   ├── rules/constitution.md   # Agent 宪法（最高行为准则）
│   └── specs/
│       ├── init-project-planning/{tasks.md,backend-design.md}
│       └── task10-web-portal/{spec.md,tasks.md,checklist.md,design-system.md}
├── AGENTS.md                   # 智能体协作规范 + 技术决策记录
└── 立项规划与功能清单.md        # 业务需求真源
```

---

## 3. 已完成的功能

### 后端 Task 1-8（FastAPI 单体应用）

| Task | 模块 | 核心交付 |
|------|------|---------|
| 1-2 | 项目初始化 + API 契约 | Monorepo 结构、`openapi.yaml`（15 端点）、统一错误码（6 类 23 码） |
| 3 | 后端基础架构 | FastAPI 骨架（6 Router）、SQLAlchemy 异步 ORM、Alembic、JWT 中间件、CORS/限流/日志 |
| 4 | 用户与认证 | `register`/`login`/`wx-login`/`me`，bcrypt 哈希，JWT 滑动窗口续期（<3 天自动续） |
| 5 | 简历录入 | `GET/PUT /api/resume`（upsert），异步触发 FAISS 索引更新 |
| 6 | 岗位库与题库 | `positions`/`questions` 列表+详情，种子数据 12 岗位 × 124 题，内存题库缓存（降级兜底） |
| 7 | AI 面试核心引擎 | 面试会话 CRUD + `next_question` + `end`，VectorService/DeepSeekService/ScoringService/InterviewService，DeepSeek 超时→内存题库降级 |
| 8 | 伪 2D 数字人 TTS | `POST /api/tts/generate`（Edge TTS），SHA256 文件名，本地存储，TTS 不可用→仅返回文本 |

### Web 端 Task 10（React 用户门户）

**技术栈**：React 18 + TypeScript + Vite + shadcn/ui + Tailwind CSS v4 + React Router v6 + axios + react-hook-form + zod + Playwright

| 模块 | 交付物 |
|------|--------|
| 项目骨架 | Vite + TS 严格模式 + 路径别名，22 个 shadcn/ui 组件，ESLint/Prettier 工具链 |
| 路由 | 7 页面 + ProtectedRoute 守卫（未登录→/login，已登录访问/login→/positions） |
| 状态管理 | AuthContext（useReducer + JWT 滑动续期 + localStorage 持久化） |
| API 服务层 | axios 实例 + 请求/响应拦截器 + 18 错误码中文映射 + 401 全局登出事件 |
| 业务页面 | 登录/注册（zod 校验）、简历录入（4 文本框 upsert）、岗位选择（Tab 筛选+创建面试）、模拟面试（状态机+数字人）、面试记录（列表+详情回放） |
| 数字人动画 | DigitalHuman + use-audio-analyser Hook，Web Audio API AnalyserNode 频谱驱动 scaleY，6 层降级策略 |
| E2E 测试 | 4 spec 文件 34 用例（auth 16 + resume 6 + positions 6 + interview 6），100% 通过 |
| 组件文档 | 8 个组件目录含 README（auth/resume/positions/interview/history/ui/layouts/hooks） |

**验收结果**（宪法 §2.2.2 前端验收标准，全部实际验证通过）：
- F-01 `pnpm lint` 零 error ✅
- F-02 E2E 34/34 通过（27.2s）✅
- F-03 8 个组件目录含 README ✅
- F-04 15 个端点与 openapi.yaml 一致 ✅

---

## 4. 正在开发的功能

**无正在进行的开发任务**。Task 10 已于 2026-06-26 完成最终验证并交付。

---

## 5. 关键技术栈

**后端**：Python 3.11+ / FastAPI / SQLAlchemy 2.0（异步）/ Alembic / Pydantic 2 / python-jose（JWT）/ passlib+bcrypt / openai SDK（DeepSeek）/ edge-tts / faiss-cpu / numpy

**前端**：React 18 + TypeScript / Vite / shadcn/ui（Radix UI + Tailwind v4）/ React Router v6 / axios / react-hook-form + zod / sonner（Toast）/ Playwright

**数据库**：SQLite（本地开发）/ PostgreSQL 15+（Supabase 免费层，生产）

**部署**：Render（免费层后端托管）+ Supabase（免费 500MB PostgreSQL）

---

## 6. 重要文件说明

| 文件 | 用途 |
|------|------|
| `docs/openapi.yaml` | **API 契约，前后端交互唯一事实来源**（15 端点，变更必须同步） |
| `.trae/rules/constitution.md` | **Agent 宪法**（7 基本原则 + 10 禁止性原则 + 验收标准，最高行为准则） |
| `AGENTS.md` | 智能体角色职责、协作规范、技术决策记录（§7） |
| `.trae/specs/init-project-planning/backend-design.md` | 后端技术设计真源（数据模型、错误码、权限矩阵） |
| `.trae/specs/task10-web-portal/design-system.md` | Web 端设计规范（WCAG 2.1 合规，10 章节） |
| `apps/api/app/main.py` | FastAPI 入口（lifespan 管理，启动时加载 FAISS 索引） |
| `apps/api/app/core/security.py` | JWT 签发与校验 |
| `apps/api/app/core/exceptions.py` | 统一异常处理（6 类 23 错误码） |
| `apps/api/app/services/interview_service.py` | 面试引擎核心编排 |
| `apps/api/app/services/ai_service.py` | DeepSeek 封装（含 60s 熔断器） |
| `apps/api/scripts/seed_data.py` | 种子数据（12 岗位 124 题） |
| `apps/web/src/stores/AuthContext.tsx` | 前端全局状态（JWT 续期 + 登出事件） |
| `apps/web/src/services/api.ts` | axios 实例 + 拦截器 + 错误码映射 |
| `apps/web/src/hooks/use-audio-analyser.ts` | Web Audio API 频谱分析（数字人动画核心） |

---

## 7. 已知问题

### 7.1 技术债务

| 问题 | 影响 | 优先级 | 缓解措施 |
|------|------|--------|---------|
| 向量化语义弱 | RAG 检索准确性低 | P2 | 后续升级 sentence-transformers |
| 对话日志 JSON 膨胀 | 单会话数据量增长 | P2 | Task13 设置清理策略 |
| 全量索引重建 | 简历更新性能开销 | P2 | 数据量大时改增量更新 |
| AI 评分波动 | 评分可能不稳定 | P2 | DeepSeek 多轮评分取平均 |

### 7.2 契约缺陷（前端已容错，待后端修复）

- `SessionDetail` 响应缺 `dimension_scores` 字段（前端容错处理）
- `SessionDetail` 响应缺 `current_question` 字段（前端容错处理）
- 部分错误响应结构与 `ErrorResponse` schema 不完全一致

### 7.3 已知 Bug

无。后端测试 38 个 + Web E2E 34 个，共 72 个全通过。

---

## 8. 下一步要做什么

### 优先级 1：Task 9 - 微信小程序端（原生开发）

**启动条件**：Task 8 完成 ✅（后端 `/api/auth/wx-login` 已就绪）
**预计工期**：3-5 天

核心任务：
1. 小程序项目骨架与页面路由
2. 微信授权登录（wx.login + 后端 code2session）
3. 简历录入（三个多行文本框）
4. 岗位选择
5. 数字人面试舱（语音输入 + 录音音量回调驱动头像缩放）
6. 面试记录与结果

验收标准（宪法 §2.2.3）：
- 微信开发者工具预览无报错
- 至少 2 台设备真机测试无崩溃
- 音频播放时头像可见缩放/动效（RMS 音量回调）
- 录音 → ASR 转文本 → 提交回答 完整链路可用

### 优先级 2：Task 11 - 运维管理后台（React）

**启动条件**：Task 10 完成 ✅
**预计工期**：2-3 天

核心任务：管理后台骨架 + 固定账号登录（.env ADMIN_USERNAME/PASSWORD_HASH）+ 用户管理列表 + 数据看板统计

### 优先级 3：Task 12-13 - 行业数据展示 + 部署与测试

**预计工期**：3-5 天

核心任务：`industry_data.json` 静态数据底座 + DeepSeek 动态分析 + Render/Supabase 部署 + API 接口测试（覆盖率 ≥80%）+ 真机/Web 端测试

---

## 9. 不能改动/需要注意的约束

### 9.1 硬性约束（违反即拒绝合并，宪法 §2.1）

| 约束 | 说明 |
|------|------|
| **零预算** | 禁止 Redis/Milvus/OSS/短信/邮件等任何付费依赖（P-02/P-05） |
| **契约优先** | `docs/openapi.yaml` 是前后端唯一事实来源，先定义契约再写代码（P-10） |
| **伪 2D 数字人** | 静态头像 + Edge TTS + 频谱动画，100% 不做视频流（P-01） |
| **单体架构** | FastAPI 单体 + 路由模块，不拆微服务，不设独立网关（P-03/P-04） |
| **无文件解析** | MVP 仅手动录入简历，不做 PDF/Word 解析（P-06） |
| **无原始录音存储** | 仅存储 ASR 识别后文本（P-08） |
| **日志脱敏** | 不打印简历文本、对话内容、密码、Token（P-07） |
| **不直提交 main** | 通过 feature/xxx 分支 + PR 合并（P-09） |

### 9.2 安全与架构约定

- 密码哈希：bcrypt（salt rounds=12），不存明文
- JWT 滑动窗口续期：剩余 <3 天自动续期（`X-New-Token` 响应头）
- 归属校验：Service 层校验 user_id，失败返回 404（不暴露资源存在性）
- 权限两层防护：Router 层依赖注入 + Service 层归属校验
- 评分公式：关键词匹配 ×0.4 + 完整度 ×0.3 + AI 质量 ×0.3
- 追问策略：每原始题最多 2 次追问，追问得分权重 0.4
- 面试终止：用户主动 / 题目用完（默认 8 题）/ 时间限制（30 分钟）

### 9.3 代码规范

- 后端：`ruff check .` 零 error
- 前端：`pnpm lint` 零 error
- 命名：snake_case 文件/函数，PascalCase 类，kebab-case API 路径
- 分层：Router 层只做参数解析，Service 层处理业务逻辑
- 测试覆盖率：≥ 80%

### 9.4 降级策略

| 场景 | 触发条件 | 降级行为 |
|------|---------|---------|
| DeepSeek 超时 | API >5s 或 5xx | 内存题库抽题，不加追问 |
| DeepSeek 熔断 | 连续 3 次失败 | 全程内存题库模式（60s 熔断器） |
| 向量索引未就绪 | FAISS 索引为空 | 跳过 RAG，用通用 Prompt |
| Edge TTS 不可用 | 网络异常/依赖缺失 | 返回 `audio_url=""`，仅返回文本 |

### 9.5 性能指标

| 验收项 | 通过标准 |
|--------|---------|
| DeepSeek API 调用 | ≤3s（超时 5s） |
| API 整体响应 P95 | ≤5s |
| FAISS 索引检索 | ≤100ms |
| Edge TTS 生成 | ≤1.5s |

### 9.6 Git 分支策略

```
main      生产就绪分支，仅接受合并请求
  │
  └── feature/<模块>-<功能>   功能分支，从 main 切出
```

PR 合并前需通过测试 Agent 自动化测试，禁止直接提交 main。

---

## 快速启动

### 后端

```bash
cd apps/api
pip install -e .
cp .env.example .env  # 填入 DATABASE_URL/JWT_SECRET_KEY/DEEPSEEK_API_KEY 等
alembic upgrade head
python -m scripts.seed_data
uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload
# Swagger: http://127.0.0.1:8000/docs
```

### Web 端

```bash
cd apps/web
pnpm install
pnpm dev          # http://localhost:5173（Vite 代理 /api → 127.0.0.1:8000）
pnpm lint         # 代码规范检查
pnpm build        # 生产构建
npx playwright test  # E2E 测试（Mock 模式，无需后端）
```

### 降级模式测试

```powershell
$env:DEEPSEEK_MOCK_FAILURE="true"
uvicorn app.main:app --port 8000
```

---

## 关键 API 端点（15 个 P0，详见 `docs/openapi.yaml`）

| 鉴权 | 端点 |
|------|------|
| 公开 | `POST /api/auth/register`、`POST /api/auth/login`、`POST /api/auth/wx-login`、`GET /api/positions`、`GET /api/positions/{id}`、`GET /api/questions` |
| JWT | `GET /api/auth/me`、`GET|PUT /api/resume`、`POST /api/interview/sessions`、`GET /api/interview/sessions`、`GET /api/interview/sessions/{id}`、`POST /api/interview/next_question`、`POST /api/interview/sessions/{id}/end`、`POST /api/tts/generate` |

统一错误码 6 类 23 码（详见 `apps/api/app/core/exceptions.py`）：PARAM_001~004 / AUTH_001~006 / NOT_FOUND_001~004 / BUSINESS_001~004 / RATE_LIMIT_001 / SERVER_001~003

---

**交接完成**。新会话可基于本文档继续开发 Task 9（微信小程序端）或 Task 11（运维管理后台）。
