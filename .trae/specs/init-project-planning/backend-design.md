# 后端技术设计方案

> **本文档地位**：后端开发的唯一真源设计文档。所有后端代码实现必须遵循本文档定义的架构、模块边界、API 契约、数据流与异常处理规则。与 `docs/openapi.yaml` 冲突时，以 `openapi.yaml` 为准（契约优先原则）。
>
> **关联文档**：
> - [Agent 宪法](../../rules/constitution.md) — 最高行为准则
> - [AGENTS.md](../../../AGENTS.md) — 协作规范与技术决策
> - [立项规划与功能清单.md](../../../立项规划与功能清单.md) — 业务需求真源
> - [spec.md](./spec.md) — 需求规格说明
> - [tasks.md](./tasks.md) — 开发任务顺序
> - [checklist.md](./checklist.md) — 验收清单
> - [openapi.yaml](../../../docs/openapi.yaml) — API 契约（唯一事实来源）

---

## 1. 设计目标与约束

### 1.1 目标

基于零预算学生实践项目的约束，构建 FastAPI 单体后端，支撑 MVP 7 项端到端闭环：

1. 账号登录（用户名+密码 / 微信授权 / 后台固定账号）
2. 简历手动录入
3. 预置岗位库
4. 预置面试题库
5. AI 模拟面试交互（出题 → 作答 → 追问 → 评分）
6. 基础评分与反馈
7. 面试记录保存与回放

### 1.2 关键约束

| 约束项 | 具体内容 | 来源 |
|--------|---------|------|
| **零预算硬约束** | 禁止 Redis/Milvus/OSS/短信/邮件服务等任何付费依赖；Render + Supabase 免费层 | 宪法 P-04/P-05 |
| **单体架构** | FastAPI 单体应用 + 路由模块划分，不拆微服务 | AGENTS.md §7 |
| **契约优先** | `docs/openapi.yaml` 是前后端交互唯一事实来源 | 宪法原则 1 |
| **MVP 最小闭环** | 聚焦 7 项核心功能可端到端演示，非核心功能降级或后置 | 宪法原则 7 |
| **认证方式** | Web 端用户名+密码 + 小程序微信授权 + 后台固定账号，无短信验证码 | 立项规划 §反例 |
| **降级策略** | DeepSeek 超时 → 内存题库兜底；TTS 不可用 → 仅返回文本 | 立项规划 §降级策略 |
| **并发规模** | 演示级 2-3 人同时使用，无需高并发设计 | 立项规划 §关键约束 |

---

## 2. 整体架构

### 2.1 分层架构图

```
┌─────────────────────────────────────────────────────────────┐
│                    前端层（双端 + 运维后台）                  │
│   React Web门户  │  微信小程序  │  React Admin后台           │
└──────────────────────────┬──────────────────────────────────┘
                           │ HTTPS + JWT
┌──────────────────────────▼──────────────────────────────────┐
│                    FastAPI 中间件层                          │
│  CORS  │  限流  │  请求日志  │  JWT鉴权  │  异常统一处理     │
└──────────────────────────┬──────────────────────────────────┘
                           │
┌──────────────────────────▼──────────────────────────────────┐
│                    Router 层（5 个模块）                     │
│  ┌──────┐  ┌───────┐  ┌──────────┐  ┌───────┐  ┌───────┐   │
│  │ Auth │  │Content│  │Interview │  │Career │  │  TTS  │   │
│  │Router│  │Router │  │ Router   │  │Router │  │Router │   │
│  └──┬───┘  └───┬───┘  └────┬─────┘  └───┬───┘  └───┬───┘   │
└─────┼──────────┼───────────┼────────────┼──────────┼───────┘
      │          │           │            │          │
┌─────▼──────────▼───────────▼────────────▼──────────▼───────┐
│                    Service 层（业务逻辑）                    │
│  ┌────────────┐  ┌────────────┐  ┌─────────────────────┐   │
│  │ AuthService│  │ContentService│ │ InterviewEngine     │   │
│  │ (注册/登录) │  │ (岗位/题库) │ │ (抽题/评分/降级)    │   │
│  └────────────┘  └────────────┘  └──────────┬──────────┘   │
│                                              │              │
│  ┌────────────┐  ┌────────────┐  ┌──────────▼──────────┐   │
│  │  AIService │  │ TTSService │  │  VectorService      │   │
│  │ (DeepSeek) │  │ (Edge TTS) │  │  (FAISS 进程内索引) │   │
│  └────────────┘  └────────────┘  └─────────────────────┘   │
└──────────────────────────────┬──────────────────────────────┘
                               │
┌──────────────────────────────▼──────────────────────────────┐
│                    Data 层（零成本组合）                     │
│  PostgreSQL (Supabase)  │  FAISS 进程内索引  │  本地文件系统 │
│  (5张核心表)            │  (简历向量)        │  (TTS音频)    │
└─────────────────────────────────────────────────────────────┘
```

### 2.2 架构原则

1. **Router 层只做 HTTP 适配**：参数解析、权限校验、调用 Service、返回响应。不含业务逻辑。
2. **Service 层承载业务逻辑**：业务规则、状态流转、外部服务编排、降级策略。
3. **Model 层只定义数据结构**：SQLAlchemy ORM 模型，不含业务方法。
4. **横向关注点走中间件 / 依赖注入**：鉴权、日志、限流、数据库会话。
5. **外部服务通过 Service 封装**：DeepSeek、Edge TTS、微信 API 均有独立 Service 类，便于替换和降级。

---

## 3. 模块职责边界

### 3.1 Auth Router（认证模块）

**职责**：
- 用户注册（用户名+密码）
- 用户登录（用户名+密码 / 微信授权 / 后台固定账号）
- JWT Token 签发与校验
- 当前用户信息查询

**不做**：
- 短信验证码登录（P-02 禁止）
- 邮箱验证 / 密码找回（零预算无邮件服务）
- 第三方 OAuth（微信除外）

**对应文件**：`app/routers/auth.py`、`app/core/security.py`

### 3.2 Content Router（内容管理模块）

**职责**：
- 岗位列表查询（按分类筛选）
- 岗位详情查询
- 面试题库查询（按岗位/难度/类型筛选）

**不做**：
- 岗位/题库的增删改（MVP 阶段用种子数据，运维后台管理降为 P1）
- 内容审核（预置内容，无需审核）
- 行业数据、技巧库（P1，MVP 不做）

**对应文件**：`app/routers/content.py`

### 3.3 Interview Router（面试模块）

**职责**：
- 创建面试会话（选择岗位+难度，返回第一道题）
- 面试记录列表查询
- 面试详情查询（含完整对话日志回放）
- 提交回答并获取下一题/追问（核心交互）
- 结束面试并生成最终评分与反馈

**不做**：
- 实时音视频面试（P-01 禁止视频流数字人）
- 多人面试 / 面试官真实连线
- 面试录屏存档（P1）

**对应文件**：`app/routers/interview.py`、`app/services/ai_service.py`、`app/services/vector_service.py`

### 3.4 TTS Router（语音合成模块）

**职责**：
- 文本转语音（Edge TTS）
- 音频文件本地存储与 URL 返回
- TTS 不可用时降级为纯文本

**不做**：
- 流式 TTS（首字延迟优化，MVP 不需要）
- 语音克隆 / 多音色训练
- 自定义发音词典

**对应文件**：`app/routers/tts.py`、`app/services/tts_service.py`

### 3.5 Career Router（职业规划模块）

**职责**：
- MVP 阶段仅占位，返回 NotImplemented
- 二期实现：霍兰德/MBTI 测评、职业路径图、简历优化等

**对应文件**：`app/routers/career.py`

---

## 4. API 设计总览（15 个 P0 端点）

> 详细契约见 `docs/openapi.yaml`，此处仅列出边界与校验规则摘要。

### 4.1 认证模块（4 端点）

| # | 方法 | 路径 | 涉及表 | 权限 | 核心参数校验 | 核心异常 |
|---|------|------|--------|------|-------------|---------|
| 1 | POST | `/api/auth/register` | users | 公开 | username: 3-20字符, 唯一; password: ≥6位; nickname: 可选 | 400: 用户名已存在/格式错误 |
| 2 | POST | `/api/auth/login` | users | 公开 | username: 必填; password: 必填 | 401: 用户名或密码错误 |
| 3 | POST | `/api/auth/wx-login` | users | 公开 | code: 必填, 非空 | 400: code无效/微信接口失败 |
| 4 | GET | `/api/auth/me` | users | JWT | 从 Token 解析 user_id | 401: Token无效/过期 |

**补充规则**：
- 运维后台固定账号登录复用 `/api/auth/login`，通过 `.env` 配置 `ADMIN_USERNAME` + `ADMIN_PASSWORD_HASH`
- 登录时若 username 匹配 admin，则走固定账号校验逻辑，不查 users 表
- JWT 有效期 7 天，payload 含 `sub: user_id` + `role: user/admin`

### 4.2 简历模块（2 端点）

| # | 方法 | 路径 | 涉及表 | 权限 | 核心参数校验 | 核心异常 |
|---|------|------|--------|------|-------------|---------|
| 5 | GET | `/api/resume` | resumes | JWT, 仅本人 | 从 Token 解析 user_id | 404: 简历不存在 |
| 6 | PUT | `/api/resume` | resumes | JWT, 仅本人 | education/project_exp/skills: 必填, 非空字符串 | 400: 字段缺失/内容为空 |

**补充规则**：
- GET 返回 404 时，前端引导用户录入简历
- PUT 为 upsert 语义（有则更新，无则创建）
- PUT 成功后异步触发 FAISS 索引更新（简历文本向量化）
- 日志中禁止打印简历文本内容（P-07 禁止敏感数据日志）

### 4.3 内容模块（3 端点）

| # | 方法 | 路径 | 涉及表 | 权限 | 核心参数校验 | 核心异常 |
|---|------|------|--------|------|-------------|---------|
| 7 | GET | `/api/positions` | positions | 公开 | category: 可选, 枚举[技术,产品,运营,市场,设计,全部] | — |
| 8 | GET | `/api/positions/{id}` | positions | 公开 | id: 正整数 | 404: 岗位不存在 |
| 9 | GET | `/api/questions` | question_bank | 公开 | position_id: 必填, 正整数; difficulty: 1-5可选; question_type: 枚举可选 | 400: position_id缺失 |

**补充规则**：
- 所有内容接口公开访问，无需登录
- 题目列表默认按难度升序排列
- MVP 阶段不分页（数据量小），返回全部匹配结果

### 4.4 面试模块（5 端点）

| # | 方法 | 路径 | 涉及表 | 权限 | 核心参数校验 | 核心异常 |
|---|------|------|--------|------|-------------|---------|
| 10 | POST | `/api/interview/sessions` | interview_sessions, positions | JWT, 仅本人 | position_id: 必填, 存在性校验; difficulty: 1-5, 默认3 | 400: 岗位不存在 |
| 11 | GET | `/api/interview/sessions` | interview_sessions, positions | JWT, 仅本人 | status: 可选枚举; limit: 默认20, 最大100 | — |
| 12 | GET | `/api/interview/sessions/{id}` | interview_sessions, positions | JWT, 仅本人 | id: 正整数; 归属校验 | 404: 会话不存在/无权限 |
| 13 | POST | `/api/interview/next_question` | interview_sessions | JWT, 仅本人 | session_id: 必填 + 存在性 + 归属 + "进行中"状态校验; question_id: 必填; answer: 必填, 非空 | 400: 会话已结束/回答为空 |
| 14 | POST | `/api/interview/sessions/{id}/end` | interview_sessions | JWT, 仅本人 | id: 正整数; 归属校验; 状态校验 | 400: 会话已结束 |

**补充规则**：
- **归属校验**：所有面试相关接口必须校验 `session.user_id == current_user.id`，防止越权访问
- **状态校验**：next_question 和 end 接口必须校验会话状态为"进行中"
- **降级策略**：
  - 创建会话：DeepSeek 可用则 AI 生成首题，否则从题库抽题
  - next_question：DeepSeek 超时 >5s 则从内存题库随机抽题兜底，不加追问
  - end：DeepSeek 可用则 AI 生成反馈，否则基于关键词匹配生成基础反馈

### 4.6 面试核心业务规则（详细）

#### 4.6.1 追问策略

| 规则 | 说明 |
|------|------|
| **追问触发条件** | 每道题库题答完后，AI 判断回答质量，决定是否追问 |
| **最大追问深度** | 每道原题最多追问 2 轮（即同一知识点最多 3 轮：原题 + 2 次追问） |
| **追问终止条件** | 达到 2 轮追问上限，或 AI 判断回答已足够深入，或用户主动要求下一题 |
| **追问评分** | 追问同样参与评分，计入单题得分（追问得分与原题得分加权平均，原题权重 0.6，追问平均权重 0.4） |
| **降级时无追问** | DeepSeek 不可用时，从内存题库抽题，直接进入下一题，无追问 |

#### 4.6.2 评分公式

**单题得分计算**：

```
题目基础分 = 关键词匹配分 × 0.4 + 回答完整度分 × 0.3 + AI 质量分 × 0.3
```

| 评分项 | 计算方式 | 分值范围 | 说明 |
|--------|---------|---------|------|
| 关键词匹配分 | `命中关键词数 / 总关键词数 × 100` | 0-100 | 基于题库预置的 keywords 字段 |
| 回答完整度分 | `回答有效字符数 / 期望字符数 × 100`（上限 100） | 0-100 | 期望字符数：技术题 200 字、行为题 300 字、场景题 400 字 |
| AI 质量分 | DeepSeek 评估（降级时取关键词匹配分） | 0-100 | AI 评估逻辑思维、表达清晰度、专业深度 |

**最终总分计算**：

```
最终总分 = Σ(每道题得分) / 总题数
```

- 追问的题目也计入总题数（每轮追问算一道独立题目）
- 维度得分（专业能力/逻辑思维/沟通表达/岗位匹配度）由 DeepSeek 在结束面试时一次性生成
- 降级时无 AI 维度得分，维度分取总分的近似值（专业=总分, 逻辑=总分×0.9, 沟通=总分×0.8, 匹配=总分×0.85）

#### 4.6.3 面试终止条件

满足以下任一条件，面试结束：

| 终止条件 | 说明 |
|---------|------|
| 用户主动结束 | 用户点击"结束面试"按钮，调用 end 接口 |
| 题目用完 | 达到预设题数上限（默认 8 题，含追问） |
| 时长上限 | 单场面试超过 30 分钟（后端记录开始时间，next_question 时检查） |
| 会话状态异常 | 检测到会话已被标记为"已结束"（防止重复提交） |

#### 4.6.4 对话日志结构

`dialogue_logs` JSON 数组每一项结构：

```json
{
  "question_id": 101,
  "question_text": "请介绍一下你最熟悉的一个项目",
  "answer": "在我的上一份实习中...",
  "score": 82,
  "is_follow_up": false,
  "parent_question_id": null,
  "source": "ai_generated",
  "timestamp": "2026-06-25T10:30:00Z"
}
```

| 字段 | 说明 |
|------|------|
| `question_id` | 题目 ID（AI 生成题使用负数 ID 或 UUID，区分题库题） |
| `is_follow_up` | 是否为追问 |
| `parent_question_id` | 原题 ID（追问时关联，原题为 null） |
| `source` | 题目来源：`question_bank`（题库题）/ `ai_generated`（AI生成）/ `fallback`（降级兜底题） |
| `timestamp` | 本题回答提交时间 |

### 4.5 TTS 模块（1 端点）

| # | 方法 | 路径 | 涉及表 | 权限 | 核心参数校验 | 核心异常 |
|---|------|------|--------|------|-------------|---------|
| 15 | POST | `/api/tts/generate` | 无（文件系统） | JWT | text: 必填, 1-500字符; voice: 可选, 默认 zh-CN-XiaoxiaoNeural | 400: 文本过长/为空 |

**补充规则**：
- TTS 失败时不返回 500，而是返回 200 + 空 audio_url（降级语义）
- 音频文件存于 `./temp/audio/`，文件名使用 UUID 避免冲突
- 通过 FastAPI StaticFiles 挂载 `/audio/` 路径提供访问
- MVP 阶段不做音频文件清理（演示级数据量可接受），二期加定时清理

---

## 5. 核心数据流设计

### 5.1 完整面试流程

```
用户(Web/小程序)                          后端                                外部服务
    │                                       │                                    │
    │ 1. 注册/登录                          │                                    │
    │──────────────────────────────────────>│                                    │
    │                                       │ 查 users 表 / 微信 code2session    │
    │    返回 JWT + 用户信息                │                                    │
    │<──────────────────────────────────────│                                    │
    │                                       │                                    │
    │ 2. 录入简历                           │                                    │
    │──────────────────────────────────────>│                                    │
    │                                       │ upsert resumes 表                  │
    │                                       │ ──> 异步: FAISS 索引更新           │
    │    返回简历信息                        │                                    │
    │<──────────────────────────────────────│                                    │
    │                                       │                                    │
    │ 3. 选择岗位 + 创建会话                │                                    │
    │──────────────────────────────────────>│                                    │
    │                                       │ 查 positions 表                    │
    │                                       │ 插入 interview_sessions 表          │
    │                                       │ 抽第一道题 + TTS 合成               │
    │    返回 session_id + 第一题 + 音频     │<──────────────────────────────────>│
    │<──────────────────────────────────────│                                    │
    │                                       │                                    │
    │ 4. 提交回答 + 取下一题                │                                    │
    │──────────────────────────────────────>│                                    │
    │                                       │ 查 session + 归属校验               │
    │                                       │ 评分（关键词匹配基础分）            │
    │                                       │ 调用 DeepSeek 生成追问/下一题       │
    │                                       │   ├─ 成功: AI生成题目               │
    │                                       │   └─ 超时: 从内存题库随机抽题(降级) │
    │                                       │ TTS 合成(成功则返回, 失败则降级)    │
    │                                       │ 更新 dialogue_logs                  │
    │    返回下一题 + 当前得分 + 音频        │<──────────────────────────────────>│
    │<──────────────────────────────────────│                                    │
    │                                       │                                    │
    │ 5. 结束面试                           │                                    │
    │──────────────────────────────────────>│                                    │
    │                                       │ 计算总分 + DeepSeek生成反馈         │
    │                                       │   └─ 失败: 关键词评分直接反馈(降级) │
    │                                       │ 更新 session 状态=已结束            │
    │    返回最终得分 + 反馈 + 维度分        │<──────────────────────────────────>│
    │<──────────────────────────────────────│                                    │
```

### 5.2 微信小程序登录流

```
小程序                     后端                   微信服务器
  │                         │                        │
  │ 1. wx.login() 获取 code │                        │
  │───────────              │                        │
  │          │              │                        │
  │ 2. 提交 code            │                        │
  │────────────────────────>│                        │
  │                         │ 3. code2session        │
  │                         │───────────────────────>│
  │                         │                        │
  │                         │ 4. 返回 openid         │
  │                         │<───────────────────────│
  │                         │                        │
  │                         │ 5. openid 查 users 表   │
  │                         │    ├─ 存在: 直接登录    │
  │                         │    └─ 不存在: 创建新用户│
  │                         │    签发 JWT             │
  │    6. 返回 JWT + 用户信息│                        │
  │<────────────────────────│                        │
```

---

## 6. 技术选型详解

### 6.1 后端框架：Python + FastAPI

**选型理由**：

| 维度 | 说明 | 对项目的价值 |
|------|------|-------------|
| 开发速度 | 自动生成 Swagger 文档、Pydantic 参数校验、依赖注入 | 学生项目时间紧，减少样板代码 |
| 类型安全 | Python 3.11+ 类型提示 + Pydantic 运行时校验 | 减少低级 bug，代码可读性高 |
| 异步原生 | async/await + ASGI | 适合 AI API 调用等 I/O 密集场景 |
| AI 生态 | Python 是 AI 首选语言 | DeepSeek / FAISS / Edge-TTS 均有 Python SDK |
| 部署成本 | Render 一键部署 Python 项目 | 零预算，免费层够用 |
| 学习曲线 | Flask 风格，上手快 | 学生团队容易掌握 |

### 6.2 框架自带能力（开箱即用）

| 能力 | 说明 | 在项目中的使用 |
|------|------|---------------|
| APIRouter 路由模块化 | 按业务领域划分路由 | auth/content/interview/career/tts 5 个模块 |
| Pydantic 参数校验 | 请求体/查询参数/路径参数自动校验 | 所有接口的参数校验，自动返回 422 |
| Depends 依赖注入 | 可复用的依赖函数 | get_current_user、get_db、rate limiter |
| Swagger UI / ReDoc | 自动生成交互式 API 文档 | `/docs` 供前后端联调使用 |
| 异常处理器 | @app.exception_handler 统一处理 | 自定义 HTTP 异常、全局 500 兜底 |
| CORSMiddleware | 跨域资源共享 | 配置 Web 端和小程序域名白名单 |
| StaticFiles | 静态文件服务 | 挂载 TTS 音频文件目录 |
| OpenAPI 自动生成 | 从代码自动生成 openapi.json | 注意：我们是契约优先，代码对齐 docs/openapi.yaml |

### 6.3 额外引入的 SDK / 库

| 库 | 用途 | 零预算 | 说明 |
|----|------|--------|------|
| **SQLAlchemy 2.x** | 异步 ORM | ✅ 开源 | 数据模型定义与数据库操作 |
| **asyncpg** | PostgreSQL 异步驱动 | ✅ 开源 | Supabase PostgreSQL 连接 |
| **aiosqlite** | SQLite 异步驱动 | ✅ 开源 | 本地开发环境使用 |
| **alembic** | 数据库迁移 | ✅ 开源 | schema 版本管理，正向/反向迁移 |
| **python-jose[cryptography]** | JWT 签发与校验 | ✅ 开源 | 比 PyJWT 功能更全，支持多算法 |
| **passlib[bcrypt]** | 密码哈希 | ✅ 开源 | bcrypt, salt rounds=12 |
| **pydantic-settings** | 环境变量管理 | ✅ 开源 | 从 .env 加载配置，类型安全 |
| **httpx** | 异步 HTTP 客户端 | ✅ 开源 | 调用 DeepSeek API、微信 code2session |
| **faiss-cpu** | 进程内向量索引 | ✅ 开源 | CPU 版本，零 GPU 依赖 |
| **edge-tts** | Edge TTS 语音合成 | ✅ 免费 | 微软 Edge 浏览器同款 TTS |
| **slowapi** | 限流中间件 | ✅ 开源 | 防止接口被刷，基于内存限流器 |
| **uvicorn** | ASGI 服务器 | ✅ 开源 | FastAPI 标配运行时 |

### 6.4 待确认取舍：文本向量化方案

sentence-transformers 模型体积较大（~100MB+），可能超 Render 免费层磁盘限制。提供两个备选：

| 方案 | 优点 | 缺点 | 推荐度 |
|------|------|------|--------|
| **A. sentence-transformers (all-MiniLM-L6-v2)** | 语义检索质量高 | 模型体积 ~80MB，可能超磁盘限制 | ⭐⭐⭐ |
| **B. TF-IDF + 关键词匹配 + FAISS 稀疏向量** | 零额外模型依赖，纯 Python 实现 | 语义匹配能力弱，只能关键词匹配 | ⭐⭐⭐⭐ |
| **C. 调用 DeepSeek embedding API** | 质量高，不占本地磁盘 | 增加 API 调用成本（DeepSeek embedding 价格极低） | ⭐⭐⭐⭐⭐ |

**推荐方案 C**：使用 DeepSeek 的 embedding API 生成向量，既保证质量又不占磁盘，且 DeepSeek embedding 费用极低（百万 token 约 0.2 元），学生项目完全可以承受。

---

## 7. 数据模型设计

### 7.1 核心表清单（5 张 MVP 表）

| 表名 | 模型文件 | 核心字段 | 说明 |
|------|---------|---------|------|
| users | `app/models/user.py` | id, openid, email, username, hashed_password, nickname, avatar_url, created_at | 统一用户表（双端） |
| resumes | `app/models/resume.py` | id, user_id, education, project_exp, skills, awards, updated_at | 手动录入简历 |
| positions | `app/models/position.py` | id, title, category, description, icon | 岗位字典 |
| question_bank | `app/models/question.py` | id, position_id, question_text, difficulty, question_type, keywords | 面试题库 |
| interview_sessions | `app/models/interview.py` | id, user_id, position_id, status, dialogue_logs, final_score, feedback, start_time, end_time | 面试会话 |

### 7.2 设计说明

1. **dialogue_logs 存 JSON 数组**：每轮包含 `{ question_id, question_text, answer, score, is_follow_up }`，避免频繁联表查询。
2. **keywords 存 JSON 数组**：用于基础评分时的关键词匹配。
3. **user_id 外键 + 归属校验**：所有用户数据通过 user_id 隔离，接口层必须校验归属。
4. **email / username / openid 均为 nullable + unique**：支持三种登录方式并存。
5. **不引入软删除**：学生项目无需数据恢复，硬删除即可。

### 7.3 多端账号体系设计

**MVP 阶段：独立账号，不做绑定**

| 登录方式 | 唯一标识 | users 表字段 | 说明 |
|---------|---------|-------------|------|
| Web 用户名注册 | username | `username` + `hashed_password` | 用户名唯一，密码 bcrypt 哈希 |
| 小程序微信授权 | openid | `openid` | openid 唯一，首次登录自动创建用户 |
| 运维后台固定账号 | 配置项 | 不存 users 表，走环境变量 | 独立鉴权逻辑 |

**MVP 阶段规则**：
- 三种登录方式产生**独立账号**，互不关联
- 一个用户用微信登录和用用户名登录是两个不同账号
- 原因：MVP 阶段用户量极小，账号绑定复杂度 > 收益

**二期扩展（账号绑定，预留设计）**：
- 预留 email 字段（nullable），二期可通过邮箱验证绑定多端账号
- 数据模型无需改动，仅需增加绑定逻辑和 `bind_tokens` 表（二期再建）

### 7.4 归属校验机制

**校验层级**：Service 层统一做归属校验，Router 层只做认证（是否登录）

```
请求 → Router 层 → 解析 JWT → 获取 current_user
                → 调用 Service 方法（传入 current_user.id）
                → Service 层 → 查询数据 → 校验 user_id 匹配
                → 不匹配 → 抛出 404（"资源不存在"，不暴露存在性）
                → 匹配 → 执行业务逻辑
```

**设计原则**：
- 归属校验在 Service 层做，确保复用（Router 不直接查库）
- 校验失败返回 404 而非 403，防止"枚举攻击"（通过不同状态码判断资源是否存在）
- 统一封装 `get_owned_resource(db, model, resource_id, user_id)` 工具函数

---

## 8. 安全设计

### 8.1 安全措施清单

| 风险项 | 措施 | 实现位置 |
|--------|------|---------|
| 密码存储 | bcrypt 哈希，salt rounds=12 | `app/core/security.py` |
| 认证鉴权 | JWT Token，有效期 7 天，HS256 算法 | `app/core/security.py` |
| 传输加密 | Render 自动签发 HTTPS，小程序强制 HTTPS | 部署层 |
| SQL 注入 | SQLAlchemy ORM 参数化查询 | 全部数据库操作 |
| XSS | 响应 Content-Type 为 application/json，前端负责转义 | 前后端协作 |
| 敏感数据日志 | 日志脱敏，不打印密码、Token、简历文本 | `app/core/logging.py` |
| 越权访问 | 所有用户数据接口必须校验归属（user_id 匹配） | Service 层 |
| 接口限流 | slowapi 内存限流器，防止暴力破解 | 中间件 / 依赖注入 |
| 密码强度 | 最少 6 位（MVP 宽松，二期可加强） | Pydantic 校验 |

### 8.3 bcrypt 异步化处理

**问题**：bcrypt 是 CPU 密集型操作（~100-200ms/次），同步调用会阻塞 FastAPI 事件循环。

**解决方案**：使用 `asyncio.to_thread()` 将 bcrypt 放到线程池中执行：

```python
import asyncio
from passlib.context import CryptContext

pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")

async def get_password_hash(password: str) -> str:
    """异步生成密码哈希（线程池执行，不阻塞事件循环）"""
    return await asyncio.to_thread(pwd_context.hash, password)

async def verify_password(plain_password: str, hashed_password: str) -> bool:
    """异步验证密码（线程池执行）"""
    return await asyncio.to_thread(pwd_context.verify, plain_password, hashed_password)
```

**适用场景**：注册、登录、修改密码等所有涉及 bcrypt 的操作。

### 8.4 JWT 续期机制

**问题**：Token 有效期 7 天，如果用户第 7 天正在面试中 Token 过期，体验很差。

**解决方案**：滑动窗口续期（Silent Refresh）

| 机制 | 说明 |
|------|------|
| **有效期** | Access Token 有效期 7 天 |
| **续期触发** | 每次请求校验 Token 时，如果剩余有效期 < 3 天，自动在响应头中返回新 Token |
| **响应头** | `X-New-Token: <new_jwt>`，前端检测到此头则替换本地存储的 Token |
| **面试中续期** | next_question 接口也会续期，确保面试过程不中断 |
| **不做 refresh token** | MVP 简化，不引入 refresh token 体系（减少复杂度） |

**实现位置**：`get_current_user` 依赖函数中检查 Token 剩余时间，需要续期时在 response header 中注入新 Token。

### 8.5 限流策略

| 接口 | 限流规则 | 说明 |
|------|---------|------|
| `/api/auth/login` | 10 次/分钟/IP | 防止暴力破解密码 |
| `/api/auth/register` | 5 次/分钟/IP | 防止批量注册垃圾账号 |
| `/api/auth/wx-login` | 20 次/分钟/IP | 微信登录相对安全，放宽限制 |
| `/api/interview/next_question` | 30 次/分钟/用户 | 防止高频调用刷爆 DeepSeek 额度 |
| 其他接口 | 60 次/分钟/用户 | 通用限流，防止滥用 |

**实现方式**：slowapi + 内存存储（零预算，不引入 Redis）
**注意**：多进程部署时内存限流不共享，但 MVP 单进程够用。

### 8.2 不做的安全措施（MVP 简化）

- 字段级加密（简历文本等）— 学生项目无入侵风险
- 登录失败次数锁定 / 验证码 — 演示级用户量，无攻击风险
- CSRF 防护 — 前后端分离 + JWT，不使用 Cookie 认证
- IP 白名单 / 黑名单 — 复杂度过高
- refresh token 体系 — MVP 用滑动窗口续期替代

### 8.6 统一错误码体系

**设计原则**：
- 错误码格式：`{类别}_{3位数字}`，如 `AUTH_001`
- 同一类错误使用相同前缀，便于前端统一处理
- 错误信息面向开发者（中文），前端根据 error_code 做 i18n

#### 错误码分类

| 前缀 | 类别 | HTTP 状态码范围 | 说明 |
|------|------|---------------|------|
| `PARAM_` | 参数错误 | 400 | 请求参数缺失、格式错误、值不合法 |
| `AUTH_` | 认证错误 | 401 / 403 | 未登录、Token 无效、权限不足 |
| `NOT_FOUND_` | 资源不存在 | 404 | 数据不存在、接口不存在 |
| `BUSINESS_` | 业务错误 | 400 / 409 | 业务规则不满足（如会话已结束） |
| `RATE_LIMIT_` | 限流错误 | 429 | 接口调用频率超限 |
| `SERVER_` | 服务端错误 | 500 / 503 | 内部错误、外部服务不可用 |

#### 详细错误码表

| 错误码 | HTTP 状态码 | 说明 | 触发场景示例 |
|--------|------------|------|-------------|
| `PARAM_001` | 400 | 参数缺失 | 必填字段未提供 |
| `PARAM_002` | 400 | 参数格式错误 | 类型不匹配、格式不合法（如邮箱格式错） |
| `PARAM_003` | 400 | 参数值越界 | 数值超出范围、字符串超长 |
| `PARAM_004` | 400 | 参数值重复 | 用户名已存在、唯一键冲突 |
| `AUTH_001` | 401 | Token 缺失 | 请求头无 Authorization |
| `AUTH_002` | 401 | Token 无效 | Token 格式错误、签名验证失败 |
| `AUTH_003` | 401 | Token 已过期 | Token 超过有效期 |
| `AUTH_004` | 401 | 用户名或密码错误 | 登录验证失败 |
| `AUTH_005` | 403 | 权限不足 | 普通用户访问管理员接口 |
| `AUTH_006` | 400 | 微信登录失败 | code 无效或微信接口错误 |
| `NOT_FOUND_001` | 404 | 用户不存在 | — |
| `NOT_FOUND_002` | 404 | 简历不存在 | 用户未录入简历 |
| `NOT_FOUND_003` | 404 | 岗位不存在 | position_id 无效 |
| `NOT_FOUND_004` | 404 | 面试会话不存在 | session_id 无效或不属于当前用户 |
| `BUSINESS_001` | 400 | 会话已结束 | 对已结束的会话调用 next_question |
| `BUSINESS_002` | 400 | 回答内容为空 | 提交空答案 |
| `BUSINESS_003` | 400 | 面试题已用完 | 达到最大题数限制 |
| `BUSINESS_004` | 400 | 面试超时 | 单场面试超过 30 分钟 |
| `RATE_LIMIT_001` | 429 | 接口调用频率超限 | 触发限流规则 |
| `SERVER_001` | 500 | 服务器内部错误 | 未捕获的异常 |
| `SERVER_002` | 503 | 数据库连接失败 | 数据库不可用 |
| `SERVER_003` | 503 | AI 服务不可用 | DeepSeek 熔断（注意：一般降级不报错，仅极端情况返回） |

#### 统一响应格式

```json
{
  "error_code": "AUTH_004",
  "message": "用户名或密码错误",
  "details": {
    "field": "username"
  }
}
```

- `details` 为可选字段，用于提供额外错误上下文（如哪个字段错了）
- 所有错误响应均返回 200 的 HTTP 状态码 + 错误体？**不**——保持 RESTful 语义，用正确的 HTTP 状态码（400/401/403/404/429/500）

### 8.7 权限矩阵

**角色定义**：

| 角色 | 说明 | 标识方式 |
|------|------|---------|
| `guest` | 未登录访客 | 无 Token |
| `user` | 普通用户（Web 注册 / 微信登录） | JWT payload 中 `role=user` |
| `admin` | 运维管理员 | JWT payload 中 `role=admin`（固定账号登录） |

**权限表**：

| 接口 | guest | user | admin | 说明 |
|------|-------|------|-------|------|
| `POST /api/auth/register` | ✅ | ✅ | ✅ | 注册公开，admin 也可注册（但不推荐） |
| `POST /api/auth/login` | ✅ | ✅ | ✅ | 登录公开，自动识别角色 |
| `POST /api/auth/wx-login` | ✅ | ✅ | ❌ | 微信登录仅生成 user 角色 |
| `GET /api/auth/me` | ❌ | ✅（本人） | ✅（本人） | 只能获取自己的信息 |
| `GET /api/resume` | ❌ | ✅（本人） | ✅（本人） | 只能获取自己的简历 |
| `PUT /api/resume` | ❌ | ✅（本人） | ✅（本人） | 只能修改自己的简历 |
| `GET /api/positions` | ✅ | ✅ | ✅ | 岗位列表公开 |
| `GET /api/positions/{id}` | ✅ | ✅ | ✅ | 岗位详情公开 |
| `GET /api/questions` | ✅ | ✅ | ✅ | 题库公开 |
| `POST /api/interview/sessions` | ❌ | ✅（本人） | ✅（本人） | 只能创建自己的会话 |
| `GET /api/interview/sessions` | ❌ | ✅（本人） | ✅（全部） | admin 可看所有用户的会话（运维） |
| `GET /api/interview/sessions/{id}` | ❌ | ✅（本人） | ✅（全部） | admin 可看所有会话详情 |
| `POST /api/interview/next_question` | ❌ | ✅（本人） | ❌ | admin 不走面试流程 |
| `POST /api/interview/sessions/{id}/end` | ❌ | ✅（本人） | ✅（全部） | admin 可强制结束会话 |
| `POST /api/tts/generate` | ❌ | ✅ | ✅ | 登录用户均可使用 |
| （二期）用户管理接口 | ❌ | ❌ | ✅ | 仅管理员 |
| （二期）岗位/题库 CRUD | ❌ | ❌ | ✅ | 仅管理员 |

**权限校验层级**：
1. **Router 层**：通过 Depends(get_current_user) 校验是否登录 + 角色
2. **Service 层**：校验数据归属（user_id 匹配），防止越权
3. **admin 全量访问**：admin 角色跳过归属校验（可看所有数据）

**实现方式**：
- 定义两个依赖函数：
  - `get_current_user()` — 普通用户级校验（返回 user 对象）
  - `get_current_admin()` — 管理员级校验（验证 role == "admin"）

---

## 9. 降级策略设计

### 9.1 降级判定标准

| 外部服务 | 超时时间 | 失败判定 | 熔断器阈值 | 恢复策略 |
|---------|---------|---------|-----------|---------|
| DeepSeek API | 5 秒（httpx timeout=5.0） | HTTP 5xx / 超时 / 连接错误 | 连续 3 次失败 → 熔断 60 秒 | 60 秒后尝试恢复，成功则关闭熔断 |
| Edge TTS | 8 秒 | 连接错误 / 超时 / 生成失败 | 连续 5 次失败 → 熔断 120 秒 | 120 秒后尝试恢复 |
| 微信 code2session | 3 秒 | HTTP 非 200 / errcode != 0 | 不设熔断（登录是关键路径） | 每次重试 1 次，仍失败则返回错误 |
| 向量索引（FAISS） | 不适用 | 索引为空 / 索引构建失败 | 不设熔断（跳过 RAG 即可） | 下次简历更新时重建索引 |

### 9.2 熔断器设计

- **实现方式**：内存计数器 + 时间窗口，不引入 Redis（零预算约束）
- **状态机**：
  - `CLOSED`：正常状态，所有请求走外部服务
  - `OPEN`：熔断状态，所有请求直接降级，不调用外部服务
  - `HALF_OPEN`：半开状态，放 1 个探测请求，成功则关闭，失败则继续熔断
- **每个外部服务独立熔断器**：DeepSeek 挂了不影响 TTS，反之亦然
- **实现位置**：`app/services/` 中各 Service 类内部维护熔断器状态

### 9.3 降级标识字段

所有可能降级的接口，响应中必须包含降级标识，方便前端区分：

| 接口 | 降级标识字段 | 正常值 | 降级值 |
|------|-------------|--------|--------|
| next_question | `next_question.source` | `ai_generated` | `fallback` |
| 结束面试 | — | 有维度分 + AI 反馈 | 无维度分 + 基础反馈（关键词评分） |
| TTS 生成 | `audio_url` | 非空字符串 | 空字符串 `""` |
| 创建会话首题 | `current_question.source` | `ai_generated` / `question_bank` | `fallback` |

> **设计原则**：降级不报错（不返回 500），正常返回但数据质量降低，前端根据标识调整展示。

### 9.4 降级矩阵

| 场景 | 触发条件 | 降级行为 | 用户感知 |
|------|---------|---------|---------|
| DeepSeek 超时 | API 调用 >5s 或返回 5xx | 从内存题库随机抽题，不加追问 | "AI 思考超时，为您抽取题库题目" |
| DeepSeek 完全不可用 | 连续 3 次失败 → 熔断 60s | 全程走内存题库抽题模式 | 面试仍可进行，少了个性化追问 |
| Edge TTS 不可用 | TTS 调用失败 / 超时 / 熔断 | 返回空 audio_url，前端仅展示文字 | 看到文字，但没有语音播报 |
| 向量索引未就绪 | FAISS 索引为空（首次启动） | 跳过 RAG 检索，直接用通用 Prompt | AI 回答不引用简历上下文 |
| 数据库连接失败 | Supabase 连接超时 | 返回 503 + 友好提示 | "服务繁忙，请稍后重试" |
| 微信 API 失败 | code2session 调用失败 | 返回 400 + 错误信息 | 小程序端提示"登录失败，请重试" |

### 9.5 内存题库缓存设计

- **加载时机**：应用启动时（FastAPI startup event），从 question_bank 表全量加载到内存
- **数据结构**：`dict[position_id, list[Question]]`，按岗位分组
- **更新时机**：MVP 阶段不更新（静态数据），二期可加定时刷新
- **兜底抽题策略**：按 position_id 找到对应题目列表，`random.choice()` 随机抽取
- **降级时的题目去重**：记录当前会话已出题 ID，避免连续抽到同一题

### 9.6 降级测试开关

- **环境变量 `DEEPSEEK_MOCK_FAILURE`**：设为 `true` 时，DeepSeek Service 直接返回失败（模拟降级）
- **环境变量 `TTS_MOCK_FAILURE`**：设为 `true` 时，TTS Service 直接返回失败
- **用途**：开发测试、演示降级效果、CI 自动化测试

---

## 10. 性能设计（演示级）

### 10.1 性能指标

| 指标 | 目标值 | 测量方式 |
|------|--------|---------|
| 纯数据库接口响应 | P95 ≤ 200ms | 不含 AI 调用的接口 |
| DeepSeek API 调用 | ≤ 3s | 含网络延迟 |
| Edge TTS 音频生成 | ≤ 1.5s | 200 字以内文本 |
| API 整体响应（含 AI） | P95 ≤ 5s | next_question 等接口 |
| 并发支持 | 2-3 人同时使用 | 演示级 |

### 10.2 性能优化手段

1. **内存题库缓存**：避免每次抽题都查数据库
2. **FAISS 进程内索引**：向量检索内存计算，毫秒级返回
3. **TTS 音频缓存**：相同文本不重复合成（基于 text hash 做简单缓存）
4. **数据库索引**：user_id、position_id、openid、username 均建索引
5. **异步 I/O**：所有外部 API 调用、数据库操作用 async/await，不阻塞事件循环

### 10.3 FAISS 并发安全设计

**问题**：FAISS 索引是进程内共享对象，读取（面试时 RAG 检索）和写入（用户更新简历）并发时可能不安全。

**解决方案**：读写锁（`asyncio.Lock`）

| 操作 | 锁策略 | 说明 |
|------|--------|------|
| 向量检索（读） | 共享锁（读多写少，MVP 用互斥锁即可） | 面试时高频读 |
| 索引更新（写） | 排他锁 | 简历更新时低频写 |

**简化方案（MVP）**：
- 使用单把 `asyncio.Lock` 互斥锁（读写都加锁）
- 理由：MVP 用户量极小，简历更新频率极低，锁竞争几乎不存在
- 实现位置：`VectorService` 类内部维护一把锁

**索引重建策略**：
- 应用启动时：从数据库全量加载所有简历，构建 FAISS 索引
- 用户更新简历时：先删除旧向量，再添加新向量（或全量重建，MVP 数据量小可接受）
- 索引为空时：跳过 RAG 检索，走降级逻辑

### 10.4 TTS 音频文件管理

**存储路径**：`./temp/audio/{uuid}.mp3`

**缓存策略**：
- 基于 `text + voice` 的 MD5 哈希作为缓存键
- 相同文本+音色不重复合成，直接返回已有的音频 URL
- 缓存大小：内存中维护 LRU 字典（最多 500 条）

**清理策略（MVP 简化）**：
- 应用启动时：清空 `./temp/audio/` 目录（简单粗暴，演示级够用）
- 运行时：不主动清理，依赖重启清理
- 估算：500 个音频 × 平均 20KB = ~10MB，远低于 Render 免费层磁盘限制

**二期优化**：定时任务清理超过 24 小时的音频文件。

### 10.5 CPU 密集型任务处理

所有 CPU 密集型操作必须放到线程池中执行，避免阻塞事件循环：

| 任务 | 类型 | 处理方式 |
|------|------|---------|
| bcrypt 密码哈希/验证 | CPU 密集 | `asyncio.to_thread()` |
| FAISS 索引构建 | CPU 密集 | `asyncio.to_thread()` |
| 关键词匹配评分 | CPU 密集（轻量） | 直接执行（<1ms，可忽略） |
| TTS 音频合成 | I/O 为主 | edge-tts 异步库原生支持 |

**原则**：凡是可能阻塞超过 10ms 的同步操作，都丢到线程池里。

---

## 11. 代码组织规范

### 11.1 目录结构（已存在的文件标记 ✅）

```
apps/api/
├── app/
│   ├── __init__.py
│   ├── main.py                        ✅ FastAPI 入口
│   ├── core/
│   │   ├── __init__.py
│   │   ├── config.py                  ✅ Pydantic Settings 配置
│   │   ├── security.py                ✅ JWT + bcrypt
│   │   ├── exceptions.py              ✅ 自定义异常
│   │   ├── logging.py                 ✅ 日志配置（脱敏）
│   │   ├── middleware.py              ✅ CORS + 限流 + 请求日志
│   │   └── database.py                ✅ SQLAlchemy 异步引擎
│   ├── models/
│   │   ├── __init__.py                ✅ 导出所有模型
│   │   ├── user.py                    ✅ 用户模型
│   │   ├── resume.py                  ✅ 简历模型
│   │   ├── position.py                ✅ 岗位模型
│   │   ├── question.py                ✅ 题库模型
│   │   └── interview.py               ✅ 面试会话模型
│   ├── routers/
│   │   ├── __init__.py                ✅
│   │   ├── auth.py                    ✅ 认证路由（待实现）
│   │   ├── content.py                 ✅ 内容路由（待实现）
│   │   ├── resume.py                  ✅ 简历路由（待实现）
│   │   ├── interview.py               ✅ 面试路由（待实现）
│   │   ├── tts.py                         TTS 路由（待创建）
│   │   └── career.py                  ✅ 职业规划路由（占位）
│   ├── services/
│   │   ├── __init__.py                ✅
│   │   ├── ai_service.py              ✅ DeepSeek 封装（待实现）
│   │   ├── tts_service.py             ✅ Edge TTS（待实现）
│   │   ├── vector_service.py          ✅ FAISS（待实现）
│   │   └── content_service.py             内容服务（待创建）
│   └── schemas/                           Pydantic 请求/响应模型（待创建）
│       ├── __init__.py
│       ├── auth.py
│       ├── resume.py
│       ├── content.py
│       ├── interview.py
│       └── tts.py
├── alembic/                           ✅ 数据库迁移
├── scripts/                               脚本目录（待创建）
│   └── seed_data.py                       种子数据导入脚本
├── temp/
│   └── audio/                             TTS 音频文件（运行时生成）
├── pyproject.toml                      ✅ Python 项目配置
├── .env.example                        ✅ 环境变量示例
└── Dockerfile                          ✅ Render 部署
```

### 11.2 分层编码规范

| 层 | 可以做什么 | 不可以做什么 |
|----|-----------|-------------|
| **Router** | 参数解析、调用 Service、返回响应、HTTP 状态码映射 | 直接操作数据库、编写业务规则 |
| **Service** | 业务逻辑、状态流转、外部服务编排、事务控制 | 直接返回 HTTP 响应、操作 Request/Response 对象 |
| **Model** | 定义数据结构、字段约束、关系映射 | 包含业务方法、访问外部服务 |
| **Schema** | 定义请求/响应数据结构、校验规则 | 包含业务逻辑 |
| **Core** | 配置、安全、数据库连接、中间件、异常、日志 | 包含业务逻辑 |

---

## 12. 环境变量规范

### 12.1 MVP 必需环境变量

| 变量名 | 说明 | 必填 | 示例 |
|--------|------|------|------|
| `DATABASE_URL` | 数据库连接串 | ✅ | `postgresql+asyncpg://user:pass@host:5432/db` |
| `SECRET_KEY` | JWT 签名密钥 | ✅ | 随机字符串，生产环境需强保密 |
| `ALGORITHM` | JWT 算法 | ❌ 默认 HS256 | `HS256` |
| `ACCESS_TOKEN_EXPIRE_DAYS` | Token 有效期（天） | ❌ 默认 7 | `7` |
| `DEEPSEEK_API_KEY` | DeepSeek API 密钥 | ✅ | `sk-xxxx` |
| `DEEPSEEK_BASE_URL` | DeepSeek API 地址 | ❌ | `https://api.deepseek.com` |
| `DEEPSEEK_TIMEOUT` | DeepSeek 超时时间（秒） | ❌ 默认 5 | `5` |
| `WECHAT_APPID` | 微信小程序 AppID | ✅（小程序用） | `wx1234567890` |
| `WECHAT_SECRET` | 微信小程序 AppSecret | ✅（小程序用） | `abcdef123456` |
| `ADMIN_USERNAME` | 运维后台固定账号用户名 | ✅ | `admin` |
| `ADMIN_PASSWORD_HASH` | 运维后台固定账号密码哈希 | ✅ | bcrypt 哈希值 |
| `TTS_AUDIO_DIR` | TTS 音频存储目录 | ❌ 默认 `./temp/audio` | `./temp/audio` |
| `CORS_ORIGINS` | CORS 允许的源（逗号分隔） | ❌ | `http://localhost:3000,http://localhost:5173` |

---

## 13. 取舍与风险

### 13.1 核心取舍

| 取舍项 | 选择 | 放弃 | 理由 |
|--------|------|------|------|
| 认证方式 | 用户名+密码 + 微信授权 + 固定后台账号 | 邮箱注册+验证+找回 | 零预算下邮件服务不可行，半残功能不如不做 |
| 向量方案 | FAISS 进程内索引 + DeepSeek embedding API | Milvus/Chroma 独立向量库 | 零预算 + 单体架构，进程内足够用 |
| 内容管理 | 种子数据脚本预置 | 运维后台 CRUD 界面 | MVP 阶段内容不变，后台管理降为 P1 |
| TTS 存储 | 本地文件系统 + StaticFiles | OSS 对象存储 | 零预算，演示级数据量本地够用 |
| 评分方式 | 关键词匹配基础分 + AI 增强评分 | 纯 AI 评分 | AI 评分不稳定，基础分做兜底校准 |
| 行业数据 | 静态 JSON + DeepSeek 动态分析 | 实时爬虫 + 数据仓库 | 合规风险 + 开发量大，MVP 静态足够 |

### 13.2 潜在风险与缓解

| 风险 | 概率 | 影响 | 缓解措施 |
|------|------|------|---------|
| Render 免费实例休眠 | 高 | 中 | 15 分钟不活动休眠，首次请求延迟 15-30s；答辩前提前唤醒 |
| Supabase 免费层 500MB 限制 | 低 | 中 | 对话日志 JSON 可能膨胀；设置单用户会话上限；定期清理 |
| DeepSeek API 免费额度用尽 | 中 | 高 | 内存题库兜底降级；申请多个 API Key 轮换 |
| Edge TTS 不稳定/被封 | 中 | 中 | 百度智能云 TTS 备选；降级为纯文字 |
| FAISS 进程内索引重启丢失 | 高 | 低 | 应用启动时从数据库全量重建索引 |
| 微信小程序需要企业资质 | 高 | 高 | 个人主体小程序也能开发，code2session 个人号可用 |
| embedding API 成本 | 低 | 低 | DeepSeek embedding 价格极低（百万 token ~0.2 元） |

---

## 14. 备选方案（Plan B）

| 场景 | 备选方案 | 触发条件 |
|------|---------|---------|
| FastAPI 不够用 | 换 Flask + Flask-RESTX | 几乎不可能，除非团队完全不会 async |
| PostgreSQL 免费层不够 | 切回 SQLite 单文件 | 单用户演示完全够用 |
| DeepSeek 用不了 | 换通义千问/文心一言免费额度 | 代码层 AIService 抽象，切换实现类即可 |
| Edge TTS 用不了 | 百度智能云 TTS（实名认证后免费） | 代码层 TTSService 抽象，切换实现类即可 |
| 微信小程序审核不过 | 转 H5 页面（Web 端移动适配版） | 功能不受影响，少了微信授权 |
| FAISS 安装失败 | 用 Python 原生 list + 暴力计算余弦相似度 | MVP 数据量小，性能可接受 |

---

## 15. 可测试性设计

### 15.1 外部服务 Mock 机制

**原则**：所有外部服务（DeepSeek、Edge TTS、微信 API）必须通过 Service 类抽象，测试时可替换为 Mock 实现。

| 外部服务 | Service 类 | Mock 方式 |
|---------|-----------|-----------|
| DeepSeek API | `AIService` | 环境变量 `DEEPSEEK_MOCK_FAILURE=true` 或注入 Mock 类 |
| Edge TTS | `TTSService` | 环境变量 `TTS_MOCK_FAILURE=true` 或注入 Mock 类 |
| 微信 code2session | `WechatService` | 环境变量 `WECHAT_MOCK=true`，返回固定 openid |
| 数据库 | SQLAlchemy | 测试用 SQLite 内存数据库 |

**测试架构**：
- 单元测试：直接测试 Service 层，Mock 外部依赖
- 接口测试：使用 TestClient（FastAPI 自带），测试完整 HTTP 链路
- 降级测试：通过环境变量触发降级，验证降级逻辑

### 15.2 测试配置

| 配置项 | 测试环境值 | 说明 |
|--------|-----------|------|
| `DATABASE_URL` | `sqlite+aiosqlite:///:memory:` | 内存数据库，每次测试干净 |
| `SECRET_KEY` | `test-secret-key` | 测试用固定密钥 |
| `DEEPSEEK_API_KEY` | `test-key` | 走 Mock，不需要真实 Key |
| `DEEPSEEK_MOCK_FAILURE` | `false` | 可按需设为 true 测试降级 |

### 15.3 CI 集成

| 检查项 | 工具 | 触发时机 |
|--------|------|---------|
| 代码规范 | `ruff check .` | 每次提交 |
| 类型检查 | `mypy`（可选，MVP 不强制） | 可选 |
| 单元测试 | `pytest` | 每次 PR |
| 接口测试 | `pytest + TestClient` | 每次 PR |
| 数据库迁移测试 | `alembic upgrade head + downgrade base` | 每次迁移 |
| OpenAPI 契约校验 | `swagger-cli validate` | openapi.yaml 变更时 |

### 15.4 覆盖率要求

- **目标**：核心业务逻辑测试覆盖率 ≥ 80%
- **重点覆盖**：认证、面试核心流程、降级策略、归属校验
- **不强制覆盖**：外部 Service 实现类（Mock 为主）、配置类

---

## 16. 宪法合规与契约变更流程

### 16.1 宪法合规检查清单

| 宪法条款 | 检查方式 | 责任人 |
|---------|---------|--------|
| P-01 禁止视频流数字人 | 代码审查：无 WebRTC/视频相关代码 | 后端开发 Agent |
| P-02 禁止短信验证码 | 代码审查：无短信服务 SDK | 后端开发 Agent |
| P-03 禁止微服务 | 架构审查：单体应用，无服务注册发现 | 架构师 Agent |
| P-04 禁止独立网关 | 架构审查：FastAPI 中间件承担 | 架构师 Agent |
| P-05 禁止 Redis/Milvus/OSS | 依赖审查：pyproject.toml 无相关依赖 | 后端开发 Agent |
| P-06 禁止 PDF/Word 解析 | 功能审查：简历录入仅手动文本 | 后端开发 Agent |
| P-07 禁止打印敏感数据 | 代码审查：日志中无密码/Token/简历文本 | 后端开发 Agent |
| P-08 禁止存储原始录音 | 数据模型审查：无音频二进制字段 | 后端开发 Agent |
| P-09 禁止直推 main | 分支策略：仅 PR 合并 | 全员 |
| P-10 禁止无契约编码 | 流程检查：先更新 openapi.yaml 再写代码 | 架构师 Agent |

### 16.2 API 契约变更流程

> **契约优先原则**：任何 API 变更必须先改 `docs/openapi.yaml`，再改代码。

```
提出变更需求 → 更新 docs/openapi.yaml → swagger-cli validate 校验
        → 通知前后端/测试 Agent → 更新 backend-design.md
        → 各端按新契约开发 → 测试 Agent 验证契约一致性
```

**变更类型与审批**：

| 变更类型 | 说明 | 审批要求 |
|---------|------|---------|
| 新增端点 | 新增 API 接口 | 架构师 Agent 审核 |
| 字段新增 | 响应体新增可选字段 | 架构师 Agent 备案 |
| 字段删除 | 响应体删除字段 | 架构师 Agent 审核，需前端确认 |
| 字段修改 | 字段名/类型变更 | 架构师 Agent 审核，全端同步 |
| 语义变更 | 接口行为变化（如返回值含义改变） | 全端评审 |

### 16.3 文档同步检查

任何代码 PR 必须同步检查以下文档是否需要更新：

| 代码变更类型 | 需要同步的文档 |
|-------------|---------------|
| API 接口变更 | `docs/openapi.yaml` + `backend-design.md` §4 |
| 数据模型变更 | `backend-design.md` §7 + `立项规划与功能清单.md` |
| 降级策略变更 | `backend-design.md` §9 |
| 新增外部依赖 | `AGENTS.md` §7 技术决策记录 + `backend-design.md` §6 |
| 安全策略变更 | `backend-design.md` §8 + 宪法相关条款 |

---

## 变更日志

| 日期 | 版本 | 变更内容 | 维护者 |
|------|------|---------|--------|
| 2026-06-25 | v1.0 | 初始创建：架构设计、模块边界、API 总览、数据流、选型、安全、降级、风险 | 后端开发 Agent |
| 2026-06-25 | v1.1 | 拷打修复：同步 openapi.yaml 契约（email→username）、补充面试核心业务规则（追问/评分/终止）、完善降级策略（熔断器/降级标识/判定标准）、补充数据模型（多端账号体系/归属校验层）、增强安全设计（bcrypt异步化/JWT续期/限流策略）、补充性能并发设计（FAISS锁/TTS清理/CPU密集型处理）、新增可测试性设计、新增宪法合规与契约变更流程 | 后端开发 Agent |
| 2026-06-25 | v1.2 | 补充统一错误码体系（6大类23个错误码）、补充权限矩阵（3角色×15接口）、同步 openapi.yaml ErrorResponse 描述 | 后端开发 Agent |
