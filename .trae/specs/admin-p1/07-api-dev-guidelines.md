# API 接口规范与开发规范

> **文档**: API & Development Guidelines  
> **适用范围**: 运营管理后台全模块  
> **依从**: AGENTS.md §4.3, 宪法 §原则1(契约优先)

---

## 第一部分：API 接口规范

### 1.1 通用约定

#### URL 规范

| 项 | 规则 | 示例 |
|----|------|------|
| 前缀 | 所有后台接口使用 `/api/admin/` | `/api/admin/users` |
| 命名 | kebab-case（小写字母 + 连字符） | `/api/admin/operation-logs` |
| 资源 | 复数名词 | `/api/admin/articles` |
| 动作 | 避免动词，使用 HTTP 方法表达 | GET = 读取, POST = 创建 |

#### HTTP 方法使用

| 方法 | 用途 | 示例 |
|------|------|------|
| GET | 查询资源（单个或列表） | `GET /api/admin/articles/1` |
| POST | 创建资源 | `POST /api/admin/articles` |
| PUT | 完整更新资源 | `PUT /api/admin/articles/1` |
| PATCH | 部分更新资源 | `PATCH /api/admin/articles/1/status` |
| DELETE | 删除资源 | `DELETE /api/admin/articles/1` |

#### 状态码

| 状态码 | 含义 | 使用场景 |
|--------|------|---------|
| 200 OK | 成功 | GET 查询成功、PUT/PATCH 更新成功 |
| 201 Created | 创建成功 | POST 创建资源成功 |
| 204 No Content | 删除成功 | DELETE 删除成功 |
| 400 Bad Request | 参数错误 | 请求参数校验失败 |
| 401 Unauthorized | 未登录 | Token 缺失或无效 |
| 403 Forbidden | 无权限 | 角色不足，禁止访问 |
| 404 Not Found | 资源不存在 | ID 不存在或归属错误 |
| 409 Conflict | 冲突 | 唯一键重复（如用户名已存在） |
| 422 Unprocessable Entity | 业务校验失败 | 业务逻辑不允许的操作 |
| 500 Internal Server Error | 服务端错误 | 未捕获的异常 |
| 503 Service Unavailable | 降级/维护 | 外部服务不可用，已降级 |

### 1.2 统一响应格式

#### 成功响应

```json
{
  "code": 0,
  "message": "success",
  "data": { /* 数据主体 */ },
  "timestamp": 1234567890
}
```

#### 分页列表响应

```json
{
  "code": 0,
  "message": "success",
  "data": {
    "items": [ /* 数据列表 */ ],
    "total": 100,
    "page": 1,
    "page_size": 20,
    "total_pages": 5
  },
  "timestamp": 1234567890
}
```

#### 错误响应

```json
{
  "code": 40001,
  "message": "参数校验失败",
  "error_code": "INVALID_PARAM_001",
  "details": [
    {
      "field": "username",
      "message": "用户名不能为空"
    }
  ],
  "request_id": "req_abc123",
  "timestamp": 1234567890
}
```

### 1.3 错误码体系

| 类别 | 前缀 | 示例码 | 说明 |
|------|------|--------|------|
| 成功 | 0 | 0 | 操作成功 |
| 参数错误 | 400xx | 40001 | 请求参数不合法 |
| 认证错误 | 401xx | 40101 | Token 无效 / 过期 |
| 权限错误 | 403xx | 40301 | 角色不足 / 无操作权限 |
| 资源不存在 | 404xx | 40401 | 记录不存在 |
| 业务冲突 | 409xx | 40901 | 唯一键冲突 |
| 服务端错误 | 500xx | 50001 | 内部错误 |
| 外部服务 | 503xx | 50301 | AI 服务不可用 / 降级 |

### 1.4 分页与排序

#### 查询参数

| 参数 | 类型 | 默认值 | 说明 |
|------|------|--------|------|
| page | int | 1 | 页码，从 1 开始 |
| page_size | int | 20 | 每页条数，最大 100 |
| sort_by | string | created_at | 排序字段 |
| sort_order | string | desc | 排序方向：asc / desc |
| keyword | string | - | 搜索关键词 |

#### 示例

```
GET /api/admin/articles?page=1&page_size=20&sort_by=created_at&sort_order=desc&keyword=面试
```

### 1.5 鉴权机制

#### Token 传递

```
Authorization: Bearer <jwt_token>
```

#### Token 内容

```json
{
  "sub": 1,                 // 用户ID
  "username": "admin",
  "role": "super_admin",    // 角色
  "type": "admin",          // Token 类型：admin / user
  "exp": 1234567890,        // 过期时间
  "iat": 1234567890         // 签发时间
}
```

#### 滑动续期

- Token 有效期：7 天
- 剩余有效期 < 3 天时自动续期
- 续期后新 Token 在响应头返回：`X-New-Token: <new_token>`

---

## 第二部分：后端开发规范

### 2.1 目录结构

```
apps/api/app/
├── main.py                    # FastAPI 入口
├── core/                      # 核心配置
│   ├── config.py              # 配置
│   ├── security.py            # JWT/密码
│   ├── exceptions.py          # 异常与错误码
│   └── middleware/            # 中间件
├── models/                    # SQLAlchemy 模型
│   ├── user.py
│   ├── article.py
│   └── ...
├── routers/                   # 路由
│   ├── admin/                 # 后台路由
│   │   ├── __init__.py
│   │   ├── auth.py            # /api/admin/auth
│   │   ├── dashboard.py       # /api/admin/dashboard
│   │   ├── users.py           # /api/admin/users
│   │   ├── content.py         # /api/admin/content
│   │   ├── question_bank.py   # /api/admin/questions
│   │   ├── interviews.py      # /api/admin/interviews
│   │   ├── settings.py        # /api/admin/settings
│   │   └── logs.py            # /api/admin/logs
│   └── ...
├── services/                  # 业务逻辑
│   ├── admin/
│   │   ├── auth_service.py
│   │   ├── user_service.py
│   │   ├── content_service.py
│   │   └── ...
│   └── ...
├── schemas/                   # Pydantic Schema
│   ├── admin/
│   │   ├── auth.py
│   │   ├── user.py
│   │   └── ...
│   └── ...
└── db/                        # 数据库
    └── database.py
```

### 2.2 代码分层

| 层 | 职责 | 禁止 |
|----|------|------|
| Router | 参数校验、调用 Service、返回响应 | 直接操作数据库、写业务逻辑 |
| Service | 业务逻辑、事务管理、权限校验 | 处理 HTTP 请求/响应 |
| Model | 数据模型定义 | 包含业务逻辑 |
| Schema | 请求/响应数据结构 | 数据库操作 |

### 2.3 命名规范

| 类型 | 规范 | 示例 |
|------|------|------|
| 模块/文件 | snake_case | `user_service.py` |
| 类 | PascalCase | `UserService` |
| 函数/方法 | snake_case | `get_user_by_id` |
| 变量 | snake_case | `user_list` |
| 常量 | UPPER_SNAKE_CASE | `MAX_RETRY_COUNT` |
| 路由路径 | kebab-case | `/api/admin/operation-logs` |
| 数据库表 | snake_case 复数 | `admin_operation_logs` |
| 环境变量 | UPPER_SNAKE_CASE | `DATABASE_URL` |

### 2.4 代码质量

| 检查项 | 工具 | 通过标准 |
|--------|------|---------|
| 代码风格 | ruff | `ruff check .` 零 error |
| 类型检查 | - | （P2 引入 mypy） |
| 测试覆盖率 | pytest + pytest-cov | ≥ 80% |
| 注释密度 | - | 公共函数必须有 docstring |

### 2.5 日志规范

```python
# 正确：仅打印错误类型和请求 ID
logger.error(f"[REQ:{request_id}] Authentication failed: {e.error_code}")

# 错误：打印敏感数据
logger.error(f"Login failed for user: {username}, password: {password}")
```

### 2.6 数据库迁移

- 所有表结构变更必须通过 Alembic 迁移
- 迁移脚本必须支持正向（upgrade）和反向（downgrade）
- 命名：`{版本号}_{描述}.py`，如 `008_add_user_role.py`
- 执行：`alembic upgrade head`

---

## 第三部分：前端开发规范

### 3.1 目录结构

```
apps/admin/src/
├── main.tsx                   # 入口
├── App.tsx                    # 根组件
├── contexts/                  # Context 状态
│   └── AdminAuthContext.tsx
├── pages/                     # 页面
│   ├── LoginPage.tsx
│   ├── DashboardPage.tsx
│   ├── UsersPage.tsx
│   ├── content/               # 内容管理
│   │   ├── ArticleListPage.tsx
│   │   ├── ArticleEditPage.tsx
│   │   ├── CategoryPage.tsx
│   │   └── TagPage.tsx
│   ├── question-bank/         # 题库管理
│   ├── interviews/            # 面试记录
│   ├── settings/              # 系统设置
│   ├── profile/               # 个人中心
│   └── LogsPage.tsx
├── components/                # 通用组件
│   ├── layout/                # 布局组件
│   │   ├── AdminLayout.tsx
│   │   ├── Sidebar.tsx
│   │   ├── Header.tsx
│   │   └── Breadcrumb.tsx
│   ├── charts/                # 图表组件
│   │   ├── BaseChart.tsx
│   │   ├── StatCard.tsx
│   │   ├── LineChart.tsx
│   │   ├── BarChart.tsx
│   │   ├── PieChart.tsx
│   │   └── RadarChart.tsx
│   ├── common/                # 基础组件
│   │   ├── DataTable.tsx
│   │   ├── SearchBar.tsx
│   │   ├── StatusBadge.tsx
│   │   └── ConfirmDialog.tsx
│   └── forms/                 # 表单组件
├── services/                  # API 服务
│   ├── api.ts                 # Axios 实例
│   ├── auth.ts
│   ├── users.ts
│   ├── content.ts
│   └── ...
├── types/                     # TypeScript 类型
│   ├── api.ts
│   ├── user.ts
│   └── ...
├── hooks/                     # 自定义 Hooks
│   ├── usePagination.ts
│   ├── useDebounce.ts
│   └── ...
├── utils/                     # 工具函数
│   ├── format.ts
│   ├── storage.ts
│   └── ...
├── lib/                       # 第三方库封装
│   ├── echarts.ts
│   └── ...
└── styles/                    # 全局样式
    └── globals.css
```

### 3.2 组件规范

#### 文件命名

- 组件文件：`PascalCase.tsx`，如 `UserList.tsx`
- 工具/Hook 文件：`camelCase.ts`，如 `usePagination.ts`

#### 组件结构

```tsx
interface UserListProps {
  // Props 定义
}

export function UserList({ /* props */ }: UserListProps) {
  // 1. State
  // 2. Hooks
  // 3. 计算属性
  // 4. 事件处理
  // 5. 渲染
  return <div>...</div>
}
```

### 3.3 命名规范

| 类型 | 规范 | 示例 |
|------|------|------|
| 组件 | PascalCase | `ArticleList` |
| Hook | camelCase, use 开头 | `usePagination` |
| 函数 | camelCase | `formatDate` |
| 常量 | UPPER_SNAKE_CASE | `PAGE_SIZE` |
| 类型/接口 | PascalCase, I 前缀可选 | `User`, `IArticle` |
| 样式类 | kebab-case | `.sidebar-item` |

### 3.4 状态管理

| 场景 | 方案 |
|------|------|
| 组件内状态 | `useState` / `useReducer` |
| 跨组件共享（全局） | React Context（Auth、Theme） |
| 服务端状态缓存 | React Query / SWR（P2 引入） |
| URL 参数 | React Router useSearchParams |
| 本地偏好 | localStorage |

### 3.5 代码质量

| 检查项 | 工具 | 通过标准 |
|--------|------|---------|
| Lint | ESLint | `pnpm lint` 零 error |
| 类型检查 | TypeScript | `pnpm build` 无类型错误 |
| 格式化 | Prettier | 统一格式化 |
| 组件测试 | Vitest + Testing Library | 覆盖率 ≥ 80% |
| E2E 测试 | Playwright | 核心流程通过 |

### 3.6 表单约定

- 表单验证使用 `react-hook-form` + `zod`
- 必填字段标 `*`
- 错误提示在字段下方红色显示
- 提交按钮 loading 状态防重复提交

---

## 第四部分：数据库规范

### 4.1 表设计原则

| 原则 | 说明 |
|------|------|
| 主键 | 使用自增 ID（BIGSERIAL / INTEGER） |
| 时间戳 | 所有表必须有 `created_at`, `updated_at` |
| 软删除 | 重要数据使用 `is_deleted` 软删除 |
| 索引 | 外键、查询过滤字段、排序字段加索引 |
| 注释 | 表和字段必须有 COMMENT |
| 命名 | 小写 + 下划线，表名用复数 |

### 4.2 通用字段

| 字段 | 类型 | 说明 |
|------|------|------|
| id | BIGSERIAL PK | 主键 |
| created_at | TIMESTAMP | 创建时间 |
| updated_at | TIMESTAMP | 更新时间 |
| created_by | INTEGER | 创建人 ID |
| updated_by | INTEGER | 更新人 ID |
| is_deleted | BOOLEAN | 是否删除（软删除表） |

### 4.3 事务边界

- 单一表操作：隐式事务
- 多表关联操作：显式事务（Service 层）
- 事务内不包含外部服务调用（AI API、TTS 等）

---

## 第五部分：安全规范

### 5.1 认证安全

- 密码使用 bcrypt 哈希，salt rounds = 12
- JWT Token 存储在 HTTPOnly Cookie 或 localStorage
- Token 黑名单机制（登出、修改密码时失效）
- 登录失败 5 次锁定 15 分钟

### 5.2 权限控制

- 后台接口统一校验 admin 角色
- super_admin 才能访问系统设置、管理员管理
- 操作前校验数据归属（防止越权）
- 敏感操作需二次确认

### 5.3 输入安全

- 所有用户输入做参数校验（Pydantic / Zod）
- SQL 注入防护：使用 ORM，禁止拼接 SQL
- XSS 防护：富文本内容做 sanitize
- CSRF 防护：JWT 模式天然免疫

### 5.4 日志安全

- 不记录密码、Token、简历内容等敏感数据
- 敏感数据脱敏显示（如邮箱：a**@example.com）
- 操作日志记录 IP、操作人、操作时间

---

## 第六部分：Git 规范

### 6.1 分支管理

```
main
  └── feature/admin-content     # 功能分支
  └── feature/admin-questions   # 功能分支
```

### 6.2 提交规范

Conventional Commits：

```
<type>(<scope>): <subject>

类型:
  feat:    新功能
  fix:     修复
  docs:    文档
  style:   格式
  refactor:重构
  test:    测试
  chore:   构建/工具

示例:
  feat(admin): add content management module
  fix(admin): fix user list pagination
  docs: update API specification
```

### 6.3 PR 规范

- PR 标题：`[模块] 功能简述`
- PR 描述：变更内容、测试方式、截图
- 至少通过 CI 检查后才能合并
- 合并方式：Squash Merge（功能分支）
