# Task5 + Task6 交付物文档

> **交付日期**：2026-06-25
> **交付范围**：Task5（简历手动录入模块）+ Task6（岗位库与题库）
> **验收依据**：[AGENTS.md](../AGENTS.md) §2.2.1 后端验收标准、[constitution.md](../.trae/rules/constitution.md) §2.2 验收标准

---

## 一、功能说明

### 1.1 Task5：简历手动录入模块

#### 1.1.1 功能边界

- **职责**：用户通过三个多行文本框手动录入简历内容（教育背景、项目经历、技能特长），支持后续更新
- **不做**：PDF/Word 文件解析（P-06 禁止），富文本编辑器（MVP 阶段降级）
- **数据模型**：每用户最多一份简历（user_id 唯一约束），upsert 语义

#### 1.1.2 API 端点

| 方法 | 路径 | 鉴权 | 描述 |
|------|------|------|------|
| GET | `/api/resume` | JWT | 获取当前用户简历，不存在返回 404（NOT_FOUND_002） |
| PUT | `/api/resume` | JWT | 更新/创建简历（upsert 语义），返回 200 |

#### 1.1.3 请求/响应模型

**ResumeUpdateRequest**（PUT 请求体）：

| 字段 | 类型 | 必填 | 约束 | 说明 |
|------|------|------|------|------|
| education | string | 是 | 1-5000 字符 | 教育背景（多行文本） |
| project_exp | string | 是 | 1-5000 字符 | 项目经历（多行文本） |
| skills | string | 是 | 1-5000 字符 | 技能特长（多行文本） |
| awards | string | 否 | ≤5000 字符 | 获奖情况（可选） |

**ResumeResponse**（响应体）：

| 字段 | 类型 | 说明 |
|------|------|------|
| id | int | 简历 ID |
| user_id | int | 用户 ID |
| education | string | 教育背景 |
| project_exp | string | 项目经历 |
| skills | string | 技能特长 |
| awards | string/null | 获奖情况 |
| updated_at | datetime | 更新时间（ISO 8601） |

#### 1.1.4 核心实现

- **Upsert 语义**：通过 `select` 查询判断简历是否存在，存在则更新字段，不存在则新建
- **异步 FAISS 触发**：简历更新后通过 `asyncio.create_task()` 异步触发向量索引更新，不阻塞用户请求；Task7 实现 VectorService 后启用
- **日志脱敏**：遵循 P-07，日志中仅打印 `resume_id` 和 `user_id`，不打印简历文本
- **归属校验**：通过 JWT 解析的 `current_user.user_id` 隐式完成，无需额外参数

---

### 1.2 Task6：岗位库与题库

#### 1.2.1 功能边界

- **职责**：提供岗位列表查询（按分类筛选）、岗位详情、题目列表查询（按岗位/难度/类型筛选）
- **公开访问**：3 个端点均无需登录
- **种子数据**：12 个岗位（5 个分类）× 8-11 道题 = 124 道题

#### 1.2.2 API 端点

| 方法 | 路径 | 鉴权 | 描述 |
|------|------|------|------|
| GET | `/api/positions` | 公开 | 获取岗位列表，支持 `category` 筛选 |
| GET | `/api/positions/{position_id}` | 公开 | 获取岗位详情，不存在返回 404（NOT_FOUND_003） |
| GET | `/api/questions` | 公开 | 按岗位获取题目，支持 `difficulty`/`question_type` 筛选 |

#### 1.2.3 查询参数

**GET /api/positions**

| 参数 | 类型 | 必填 | 枚举 | 说明 |
|------|------|------|------|------|
| category | string | 否 | 技术/产品/运营/市场/设计/全部 | 按分类筛选 |

**GET /api/questions**

| 参数 | 类型 | 必填 | 约束 | 说明 |
|------|------|------|------|------|
| position_id | int | 是 | - | 岗位 ID |
| difficulty | int | 否 | 1-5 | 难度等级 |
| question_type | string | 否 | 技术题/行为题/场景题/压力题 | 题目类型 |

#### 1.2.4 响应模型

**PositionItem**（列表项）：`id`、`title`、`category`、`icon`

**PositionDetail**（详情）：`id`、`title`、`category`、`description`、`icon`

**QuestionItem**（题目项）：`id`、`question_text`、`difficulty`、`question_type`、`keywords`

#### 1.2.5 种子数据覆盖

| 分类 | 岗位数 | 岗位名称 |
|------|--------|----------|
| 技术 | 4 | Python 后端工程师、前端工程师、全栈工程师、数据分析师 |
| 产品 | 2 | 产品经理、产品运营 |
| 运营 | 2 | 用户运营、内容运营 |
| 市场 | 2 | 市场专员、品牌策划 |
| 设计 | 2 | UI 设计师、视觉设计师 |

每岗位题目构成：行为题 4 + 场景题 2 + 压力题 2 + 技术题 2-3（技术岗位有专属题，其他岗位用通用题）。

#### 1.2.6 内存题库缓存（降级兜底）

- **加载时机**：应用启动时通过 `QuestionBankCache.load_from_db()` 全量加载
- **数据结构**：`dict[position_id, list[Question]]`
- **用途**：DeepSeek API 不可用时，通过 `pick_random_question()` 随机抽题兜底
- **去重机制**：支持 `exclude_ids` 参数，避免连续抽到同一题

---

## 二、测试报告

### 2.1 测试环境

- **操作系统**：Windows
- **Python**：3.11
- **数据库**：SQLite（开发环境）
- **测试方式**：HTTP 接口测试（httpx），16 个测试用例

### 2.2 测试用例与结果

| # | 测试场景 | 期望 | 实际 | 结果 |
|---|----------|------|------|------|
| 1 | 注册新用户 | 201 + token | 201 + token | ✅ |
| 2 | 获取简历（不存在） | 404 + NOT_FOUND_002 | 404 + NOT_FOUND_002 | ✅ |
| 3 | 创建简历（首次 PUT） | 200 + id | 200 + id=3 | ✅ |
| 4 | 获取简历（创建后） | 200 + education="本科" | 200 + education="本科" | ✅ |
| 5 | 更新简历（upsert 语义） | 200 + id 不变 + education="硕士" | 200 + id=3 + education="硕士" | ✅ |
| 6 | 无 Token 访问 | 401 + AUTH_001 | 401 + AUTH_001 | ✅ |
| 7 | 获取全部岗位 | 200 + 12 个 | 200 + 12 个 | ✅ |
| 8 | 按分类筛选（技术） | 200 + 4 个 + 全为"技术" | 200 + 4 个 + 全为"技术" | ✅ |
| 9 | 岗位详情 | 200 + title 非空 | 200 + title="Python 后端工程师" | ✅ |
| 10 | 岗位不存在 | 404 + NOT_FOUND_003 | 404 + NOT_FOUND_003 | ✅ |
| 11 | 按岗位获取题目 | 200 + ≥8 道 | 200 + 11 道 | ✅ |
| 12 | 按难度筛选（difficulty=3） | 200 + 全为 3 | 200 + 4 道 + 全为 3 | ✅ |
| 13 | 按类型筛选（技术题） | 200 + 全为"技术题" | 200 + 3 道 + 全为"技术题" | ✅ |
| 14 | 缺 position_id 参数 | 400 + PARAM_002 | 400 + PARAM_002 | ✅ |
| 15 | 参数越界（difficulty=6） | 400 + PARAM_002 | 400 + PARAM_002 | ✅ |
| 16 | 简历字段校验失败（空 education） | 400 + PARAM_002 | 400 + PARAM_002 | ✅ |

### 2.3 测试结论

- **通过率**：16/16 = 100%
- **覆盖维度**：成功路径（1-5, 7-9, 11-13）+ 失败路径（2, 6, 10, 14-16）
- **关键验证点**：
  - ✅ Upsert 语义：同一用户多次 PUT，简历 id 不变（测试 3 vs 5）
  - ✅ 错误码一致性：所有错误响应符合统一错误码体系
  - ✅ 参数校验：缺参、越界、空值均返回 PARAM_002
  - ✅ 鉴权：无 Token 返回 AUTH_001
  - ✅ 种子数据：12 岗位 124 题全部可查

### 2.4 代码规范检查

- **ruff check .**：`All checks passed!`（零 error）
- **命名规范**：符合 Q-02（snake_case 文件/函数、PascalCase 类、kebab-case API 路径）
- **分层规范**：Router 层只做参数解析，Service 层处理业务逻辑，无跨层调用

---

## 三、使用文档

### 3.1 环境准备

#### 3.1.1 依赖安装

```bash
cd apps/api
pip install -e .
```

#### 3.1.2 环境变量

复制 `.env.example` 为 `.env`，关键配置：

```env
DATABASE_URL=sqlite+aiosqlite:///./dev.db
JWT_SECRET_KEY=your-secret-key
JWT_ALGORITHM=HS256
JWT_EXPIRE_DAYS=7
TTS_OUTPUT_DIR=temp/audio
```

### 3.2 数据库初始化

#### 3.2.1 建表（Alembic 迁移）

```bash
cd apps/api
alembic upgrade head
```

#### 3.2.2 导入种子数据

```bash
cd apps/api
python -m scripts.seed_data
```

**输出示例**：

```
清空旧数据...
插入 12 个岗位...
插入 124 道题目...
种子数据导入完成：12 岗位，124 题
```

**幂等性**：脚本先清空 positions 和 question_bank 表再插入，可重复执行。

### 3.3 启动服务

```bash
cd apps/api
uvicorn app.main:app --host 127.0.0.1 --port 8000
```

**启动日志验证点**：

```
INFO | 正在启动 AI模拟面试官与职业规划系统 v0.1.0
INFO | 数据库初始化完成
INFO | 内存题库缓存加载完成: 124 道题, 12 个岗位
INFO | 已清空 TTS 音频目录: temp\audio
INFO | Uvicorn running on http://127.0.0.1:8000
```

### 3.4 API 调用示例

#### 3.4.1 注册并获取 Token

```bash
curl -X POST http://127.0.0.1:8000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"username":"demo","password":"123456","nickname":"演示用户"}'
```

响应：

```json
{
  "access_token": "eyJ...",
  "token_type": "bearer",
  "user": {"id": 1, "username": "demo", "nickname": "演示用户"}
}
```

#### 3.4.2 创建/更新简历

```bash
curl -X PUT http://127.0.0.1:8000/api/resume \
  -H "Authorization: Bearer <token>" \
  -H "Content-Type: application/json" \
  -d '{
    "education": "本科 计算机科学与技术\nXX大学 2018-2022",
    "project_exp": "AI 面试系统开发\n- 技术栈：FastAPI + React\n- 职责：后端架构设计",
    "skills": "Python, FastAPI, SQLAlchemy, PostgreSQL",
    "awards": "校级编程竞赛一等奖"
  }'
```

#### 3.4.3 获取简历

```bash
curl http://127.0.0.1:8000/api/resume \
  -H "Authorization: Bearer <token>"
```

#### 3.4.4 查询岗位列表

```bash
# 全部岗位
curl http://127.0.0.1:8000/api/positions

# 按分类筛选
curl "http://127.0.0.1:8000/api/positions?category=技术"
```

#### 3.4.5 查询岗位详情

```bash
curl http://127.0.0.1:8000/api/positions/1
```

#### 3.4.6 查询题目列表

```bash
# 按岗位查询全部题目
curl "http://127.0.0.1:8000/api/questions?position_id=1"

# 按难度筛选
curl "http://127.0.0.1:8000/api/questions?position_id=1&difficulty=3"

# 按类型筛选
curl "http://127.0.0.1:8000/api/questions?position_id=1&question_type=技术题"
```

### 3.5 错误响应格式

所有错误响应遵循统一格式：

```json
{
  "error_code": "NOT_FOUND_002",
  "message": "简历不存在",
  "details": {}
}
```

**Task5/Task6 相关错误码**：

| 错误码 | HTTP | 说明 |
|--------|------|------|
| AUTH_001 | 401 | Token 缺失 |
| NOT_FOUND_002 | 404 | 简历不存在 |
| NOT_FOUND_003 | 404 | 岗位不存在 |
| PARAM_002 | 400 | 参数格式错误（含缺参、越界、空值） |

### 3.6 交互式 API 文档

启动服务后访问：

- **Swagger UI**：http://127.0.0.1:8000/docs
- **ReDoc**：http://127.0.0.1:8000/redoc

### 3.7 文件清单

| 文件 | 说明 |
|------|------|
| [schemas/resume.py](../apps/api/app/schemas/resume.py) | 简历请求/响应模型 |
| [schemas/content.py](../apps/api/app/schemas/content.py) | 内容模块响应模型 |
| [services/resume_service.py](../apps/api/app/services/resume_service.py) | 简历服务（upsert + 异步 FAISS 触发） |
| [services/content_service.py](../apps/api/app/services/content_service.py) | 内容服务 + 内存题库缓存 |
| [routers/resume.py](../apps/api/app/routers/resume.py) | 简历路由（2 端点） |
| [routers/content.py](../apps/api/app/routers/content.py) | 内容路由（3 端点） |
| [scripts/seed_data.py](../apps/api/app/scripts/../scripts/seed_data.py) | 种子数据脚本（12 岗位 124 题） |
| [main.py](../apps/api/app/main.py) | 应用入口（lifespan 加载缓存 + 清空音频目录） |

---

## 四、验收对照

### 4.1 后端验收标准（B-xx）

| 编号 | 验收项 | 通过标准 | 结果 |
|------|--------|---------|------|
| B-01 | 代码规范 | `ruff check .` 零 error | ✅ All checks passed |
| B-02 | API 契约一致性 | 端点与 openapi.yaml 一一对应 | ✅ 5 端点全部实现 |
| B-04 | 降级策略 | 内存题库缓存已加载 | ✅ 124 题加载完成 |
| B-05 | 密码安全 | bcrypt 哈希（Task4 已实现） | ✅ |

### 4.2 禁止性原则对照

| 编号 | 禁止行为 | 遵守情况 |
|------|---------|----------|
| P-06 | 不引入文件解析 | ✅ 仅多行文本框录入 |
| P-07 | 不打印敏感数据 | ✅ 日志仅打印 resume_id/user_id |

### 4.3 设计优先原则对照

| 规则 | 要求 | 结果 |
|------|------|------|
| D-01 | spec.md 有 Requirement | ✅ |
| D-02 | Scenario 含 GIVEN/WHEN/THEN | ✅ |
| D-03 | 每端点至少 2 种错误响应 | ✅ 400 + 404/401 |
