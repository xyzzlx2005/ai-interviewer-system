# 运营管理后台初始化（P0 模块）规格说明

> **Task 编号**：Admin-Init（P0）
> **优先级**：P0
> **对应功能**：后台认证体系 + 数据看板 + 用户管理
> **负责人**：后端开发 Agent
> **依从文档**：宪法 v1.2 §2.2.7（A-01~A-07）、§3.5 P-04、AGENTS.md v0.8.0、backend-design.md
> **创建日期**：2026-07-01

---

## 1. Requirement（需求定义）

### 1.1 背景与目标

现有系统仅面向用户端，缺乏运营管理能力。运营管理后台初始化（P0）的目标是建立后台基础架构，包括：独立的认证体系（与用户端隔离）、数据看板（核心指标监控）、用户管理（账号状态控制）。这是后续所有后台功能（内容管理、题库管理、面试记录）的基础。

### 1.2 核心需求

**R1：后台独立认证体系（A-01 / A-07）**
- 管理员账号存储在 users 表中，通过 `role` 字段区分（user/admin），bcrypt 哈希存储密码（salt rounds=12）
- 初始管理员账号通过环境变量配置，应用启动时自动检查并创建（幂等）
- 独立的后台登录接口 `/api/admin/auth/login`，与用户端 `/api/auth/login` 分离
- JWT Token 中包含 `role` 字段，所有 `/api/admin/*` 接口必须校验 `role == "admin"`
- 支持修改密码、登出、获取当前管理员信息
- 普通用户 Token 调用后台接口返回 403（PERM_001 / AUTH_005）
- 前端路由守卫：未登录或非管理员跳转登录页

**R2：数据看板（A-05）**
- 核心指标统计卡片：总用户数、今日新增用户、总面试次数、今日面试数、平均完成率、技巧库文章总数
- 趋势数据：用户增长趋势（近 7/30 天）、面试次数趋势（近 7/30 天）
- 热门岗位排行：按面试次数排名的 TOP 10 岗位
- 数据来源：后端聚合查询，无需实时计算，允许 5 分钟内的延迟

**R3：用户管理（A-02）**
- 用户列表：分页展示，支持按用户名/昵称搜索，按状态（正常/禁用）筛选，按注册时间排序
- 用户详情：基本信息、简历概览、面试记录列表
- 用户操作：禁用/启用账号、重置密码（生成随机密码）
- 敏感数据保护：列表页不返回密码哈希，敏感操作需记录操作日志
- 禁用用户无法登录，但数据保留（软禁用，非删除）

**R4：操作日志（基础能力）**
- 记录所有后台敏感操作：管理员登录、用户禁用/启用、重置密码、内容修改等
- 日志内容：操作人 ID、操作类型、操作对象类型、操作对象 ID、操作详情（JSON）、IP 地址、操作时间
- 日志只追加不修改，操作人从 JWT 中获取，不可伪造

**R5：架构一致性**
- 后台接口统一使用 `/api/admin/` 前缀，与用户端 `/api/` 完全隔离
- 复用现有技术栈：FastAPI + SQLAlchemy 2.x + Alembic + Pydantic
- 复用现有三层架构：Router → Service → Model
- 复用现有异常体系、日志体系、限流中间件
- 符合宪法契约优先、设计优先、架构优先三大原则

---

## 2. Scenario（场景定义）

### Scenario 1: 管理员首次登录成功（成功路径）

- **GIVEN** 系统已初始化，环境变量配置了 ADMIN_INIT_USERNAME=admin 和 ADMIN_INIT_PASSWORD=admin123
- **WHEN** 管理员在后台登录页输入用户名 admin 和密码 admin123，点击登录
- **THEN**
  1. 后端调用 `/api/admin/auth/login`，验证用户名密码
  2. 验证通过，生成包含 `role: "admin"` 的 JWT Token
  3. 返回 Token 和管理员基本信息（id、username、nickname、role）
  4. 前端存储 Token，跳转至数据看板页
  5. 操作日志表记录一条"管理员登录"记录

### Scenario 2: 普通用户 Token 访问后台接口（失败路径 - 权限不足）

- **GIVEN** 普通用户已登录，持有 role="user" 的 JWT Token
- **WHEN** 该用户尝试调用 `/api/admin/dashboard/summary` 接口
- **THEN**
  1. 后端 `get_current_admin` 依赖校验 Token 中的 role 字段
  2. 发现 role="user" != "admin"，抛出权限不足异常
  3. 返回 403 状态码，错误码 `AUTH_005`，消息"权限不足"
  4. 前端路由守卫检测到 403，清除本地 Token，跳转登录页

### Scenario 3: 数据看板加载（成功路径）

- **GIVEN** 管理员已登录，进入数据看板页面
- **WHEN** 页面加载时调用 `/api/admin/dashboard/summary` 和 `/api/admin/dashboard/trends`
- **THEN**
  1. summary 接口返回：总用户数、今日新增、总面试数、今日面试数、完成率、文章总数
  2. trends 接口返回：近 30 天每日用户新增数、每日面试次数
  3. 前端渲染指标卡片组（6 张卡片）和趋势折线图（2 条线）
  4. 所有数据均为聚合查询结果，P95 响应时间 < 500ms

### Scenario 4: 禁用用户账号（成功路径 + 操作日志）

- **GIVEN** 管理员在用户管理页面，查看用户列表
- **WHEN** 管理员点击某用户的"禁用"按钮，二次确认后提交
- **THEN**
  1. 后端调用 `/api/admin/users/{id}/status`，设置 status=disabled（或 is_active=false）
  2. 操作成功后，异步记录操作日志：操作人=当前管理员，操作类型=update，对象类型=user，对象 ID=用户 ID
  3. 返回操作成功
  4. 前端刷新用户列表，该用户状态显示为"已禁用"
  5. 该用户后续尝试登录时，返回账号已禁用错误

### Scenario 5: Token 过期（失败路径 - 认证失效）

- **GIVEN** 管理员已登录，但 Token 已超过 7 天有效期
- **WHEN** 管理员刷新页面或调用任何后台接口
- **THEN**
  1. JWT 解码检测到过期，抛出 AUTH_003（Token 已过期）
  2. 返回 401 状态码
  3. 前端拦截到 401，清除本地 Token，跳转登录页
  4. 登录页显示提示："登录已过期，请重新登录"

### Scenario 6: 初始管理员账号自动创建（幂等性）

- **GIVEN** 环境变量配置了 ADMIN_INIT_USERNAME 和 ADMIN_INIT_PASSWORD
- **WHEN** 应用启动（lifespan 事件），执行初始化逻辑
- **THEN**
  1. 查询 users 表是否存在 username=ADMIN_INIT_USERNAME 且 role=admin 的记录
  2. 如果不存在：创建管理员账号，密码 bcrypt 哈希，role="admin"
  3. 如果已存在：不做任何操作（幂等）
  4. 日志记录初始化结果
  5. 不影响正常用户注册流程

---

## 3. 模块边界与职责

### 3.1 后端模块

| 模块 | 职责 | 输入 | 输出 | 依赖 | 失败模式 |
|------|------|------|------|------|---------|
| **AdminAuthService** | 后台认证：登录、登出、修改密码、Token 校验 | 用户名、密码、旧密码、新密码 | AuthResult、Token、管理员信息 | User 模型、security.py | 密码错误 → AUTH_004；权限不足 → AUTH_005 |
| **AdminService** | 通用后台业务：操作日志记录、权限校验 | 操作数据、当前管理员 | 操作结果、日志记录 | OperationLog 模型 | 数据库写入失败 → 不阻塞主流程（fire-and-forget） |
| **DashboardService** | 数据看板：指标统计、趋势分析、热门排行 | 时间范围（days=7/30） | 指标数据、趋势数据、排行数据 | User/InterviewSession/Position/Article 模型 | 查询超时 → 返回缓存或空数据 |
| **UserAdminService** | 用户管理：列表/搜索/筛选、详情、禁用/启用、重置密码 | 分页参数、搜索关键词、用户 ID、操作类型 | 用户列表、用户详情、操作结果 | User/Resume/InterviewSession 模型 | 用户不存在 → NOT_FOUND_001；禁用自己 → 业务错误 |
| **OperationLogService** | 操作日志：记录、查询 | 日志条目、查询条件 | 记录结果、日志列表 | OperationLog 模型 | 写入失败 → 仅记录日志错误，不影响主流程 |
| **Admin Routers** | 后台 API 路由层：认证/看板/用户管理/日志 | HTTP 请求 | API 响应 | 各 Service + get_current_admin 依赖 | 参数错误 → 400；认证失败 → 401；权限不足 → 403 |

### 3.2 设计约束

1. **分层严格**：Router 层只做 HTTP 适配，不含业务逻辑；Service 层承载业务规则；Model 层只定义数据结构
2. **异步优先**：所有数据库操作使用异步 SQLAlchemy，CPU 密集型（bcrypt）丢线程池
3. **日志脱敏**：操作日志中的敏感字段（密码、Token）必须脱敏或省略
4. **归属校验**：用户管理模块不涉及归属（管理员可看所有用户），但操作需记录日志
5. **幂等设计**：初始管理员创建、状态切换等操作需保证幂等

---

## 4. 数据流设计

```
管理员登录流程
    │
    ▼
POST /api/admin/auth/login
    │
    ├─→ AdminAuthService.login(username, password)
    │    ├─→ 查询 users 表（role=admin）
    │    ├─→ bcrypt 验证密码（线程池）
    │    ├─→ 生成 JWT（含 role=admin）
    │    └─→ 异步记录登录日志（fire-and-forget）
    │
    └─→ 返回 { access_token, user: {id, username, role, nickname} }


数据看板加载
    │
    ▼
GET /api/admin/dashboard/summary
    │
    ├─→ get_current_admin 依赖（校验 role=admin）
    ├─→ DashboardService.get_summary()
    │    ├─→  COUNT(users) → 总用户数
    │    ├─→  COUNT(users WHERE created_at >= today) → 今日新增
    │    ├─→  COUNT(interview_sessions) → 总面试数
    │    ├─→  COUNT(interview_sessions WHERE created_at >= today) → 今日面试数
    │    ├─→  AVG(completed interview_sessions) → 完成率
    │    └─→  COUNT(articles WHERE status=published) → 文章总数
    │
    └─→ 返回汇总数据


禁用用户
    │
    ▼
PATCH /api/admin/users/{id}/status
    │
    ├─→ get_current_admin 依赖
    ├─→ UserAdminService.update_status(user_id, is_active)
    │    ├─→ 查询用户是否存在
    │    ├─→ 更新用户 is_active 字段
    │    └─→ 异步记录操作日志（操作人、被操作用户、操作类型）
    │
    └─→ 返回 { success: true, user_id, is_active }
```

---

## 5. 数据模型设计

### 5.1 users 表修改（新增 role 和 is_active 字段）

| 字段 | 类型 | 说明 | 默认值 |
|------|------|------|--------|
| role | String(20) | 角色：user / admin | user（server_default） |
| is_active | Boolean | 是否启用 | true |

**迁移要点**：
- 新增 `role` 字段，默认值 `"user"`，所有现有用户自动标记为 user
- 新增 `is_active` 字段，默认值 `true`，所有现有用户自动标记为启用
- 为 `role` 字段添加索引（后台登录时按 role + username 查询）

### 5.2 新增表：admin_operation_logs（操作日志表）

| 字段 | 类型 | 说明 | 索引 |
|------|------|------|------|
| id | Integer | 主键 | PK |
| admin_id | Integer | 操作人 ID（管理员用户 ID） | idx |
| operation_type | String(50) | 操作类型：login / update / delete / create | idx |
| target_type | String(50) | 操作对象类型：user / article / question / position | idx |
| target_id | Integer | 操作对象 ID | idx |
| detail | Text(JSON 格式字符串) | 操作详情（JSON 序列化，敏感字段脱敏） | - |
| ip_address | String(50) | 操作 IP 地址 | - |
| user_agent | String(500) | 浏览器 UA（可选） | - |
| created_at | DateTime(timezone=True) | 操作时间 | idx（按时间查询/排序） |

**设计要点**：
- 日志只追加（INSERT ONLY），不支持 UPDATE / DELETE
- detail 字段存储 JSON 字符串，便于灵活扩展
- 敏感字段（密码、Token）在写入前必须脱敏
- 按 admin_id、operation_type、target_type、created_at 建索引，支持多种查询维度

---

## 6. API 接口清单（概要）

详见 `docs/openapi.yaml` 中 admin tag 下的端点定义：

### 6.1 认证模块

| 方法 | 路径 | 说明 | 鉴权 |
|------|------|------|------|
| POST | `/api/admin/auth/login` | 后台登录 | 否 |
| POST | `/api/admin/auth/logout` | 后台登出 | 是（admin） |
| GET | `/api/admin/auth/me` | 获取当前管理员信息 | 是（admin） |
| PUT | `/api/admin/auth/password` | 修改密码 | 是（admin） |

### 6.2 数据看板

| 方法 | 路径 | 说明 | 鉴权 |
|------|------|------|------|
| GET | `/api/admin/dashboard/summary` | 核心指标统计 | 是（admin） |
| GET | `/api/admin/dashboard/trends` | 趋势数据（用户/面试） | 是（admin） |
| GET | `/api/admin/dashboard/top-positions` | 热门岗位排行 TOP10 | 是（admin） |

### 6.3 用户管理

| 方法 | 路径 | 说明 | 鉴权 |
|------|------|------|------|
| GET | `/api/admin/users` | 用户列表（分页/搜索/筛选） | 是（admin） |
| GET | `/api/admin/users/{id}` | 用户详情 | 是（admin） |
| PATCH | `/api/admin/users/{id}/status` | 禁用/启用用户 | 是（admin） |
| POST | `/api/admin/users/{id}/reset-password` | 重置密码 | 是（admin） |

### 6.4 操作日志（P1，本期仅实现写入能力）

| 方法 | 路径 | 说明 | 鉴权 |
|------|------|------|------|
| GET | `/api/admin/operation-logs` | 操作日志列表 | 是（admin） |

---

## 7. 安全设计

### 7.1 认证与授权

- **JWT 隔离**：后台 Token 与用户端 Token 使用相同签名密钥，但通过 `role` 字段区分，后台接口强制校验 `role == "admin"`
- **密码安全**：bcrypt 哈希（salt rounds=12），密码最小长度 8 位，复杂度要求（字母+数字）
- **登录限流**：同一 IP 登录失败 5 次后锁定 30 分钟（防止暴力破解）
- **Token 有效期**：7 天，滑动窗口续期（剩余 <3 天自动续期），与用户端一致

### 7.2 数据安全

- **敏感字段脱敏**：用户列表/详情接口不返回 `hashed_password` 字段
- **操作日志脱敏**：密码重置等操作的 detail 中不包含明文密码
- **SQL 注入防护**：统一使用 SQLAlchemy 参数化查询，禁止字符串拼接 SQL
- **越权防护**：所有后台接口必须经过 `get_current_admin` 依赖校验

### 7.3 操作审计

- 所有写操作（创建/修改/删除/状态变更）必须记录操作日志
- 操作日志包含操作人、时间、IP、操作类型、操作对象、详情
- 日志不可删除、不可修改，仅支持查询

---

## 8. 降级策略

- **数据库查询降级**：看板数据查询超时（>3s）时，返回最近一次缓存数据或空数据，不阻塞页面渲染
- **操作日志降级**：日志写入失败不影响主业务流程（fire-and-forget 模式），仅记录错误日志
- **管理员账号降级**：如果数据库中无 admin 账号且环境变量未配置，后台登录功能不可用，但用户端功能不受影响

---

## 9. 验收标准（概要）

详细验收项见 [checklist.md](./checklist.md)

- [ ] users 表成功新增 role 和 is_active 字段，迁移可正向/反向执行
- [ ] admin_operation_logs 表创建成功
- [ ] 初始管理员账号自动创建（幂等）
- [ ] 后台登录接口正常，返回 role=admin 的 Token
- [ ] 普通用户 Token 调用后台接口返回 403
- [ ] 数据看板三个接口返回正确数据
- [ ] 用户管理 CRUD 操作正常（列表/详情/禁用/启用/重置密码）
- [ ] 操作日志记录正确，敏感字段脱敏
- [ ] `ruff check .` 零 error
- [ ] `docs/openapi.yaml` 包含所有后台端点并通过 @redocly/cli lint
- [ ] 符合宪法 §2.2.7 A-01/A-02/A-05/A-07 验收标准
