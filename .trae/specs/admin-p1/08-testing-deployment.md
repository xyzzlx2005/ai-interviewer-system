# 测试策略与部署方案

> **文档**: Testing & Deployment Strategy  
> **适用范围**: 运营管理后台全模块  
> **依从**: 宪法 §2.2(验收标准), AGENTS.md §3

---

## 第一部分：测试策略

### 1.1 测试分层

```
┌─────────────────────────────────────┐
│         E2E 测试 (10%)              │  ← Playwright
│    端到端业务流程、关键路径          │
├─────────────────────────────────────┤
│       集成测试 (20%)                 │  ← pytest + testclient
│    API 层测试、模块间交互            │
├─────────────────────────────────────┤
│       单元测试 (70%)                 │  ← pytest / Vitest
│    函数、组件、Service 层            │
└─────────────────────────────────────┘
```

### 1.2 测试类型与工具

| 测试类型 | 后端工具 | 前端工具 | 覆盖率目标 |
|---------|---------|---------|-----------|
| 单元测试 | pytest + pytest-cov | Vitest + @testing-library/react | ≥ 80% |
| 集成测试 | pytest + FastAPI TestClient | - | - |
| API 契约测试 | Dredd / schemathesis | - | 100% 端点覆盖 |
| 组件测试 | - | Vitest + Testing Library | ≥ 70% |
| E2E 测试 | - | Playwright | 核心流程 100% |
| 性能测试 | locust / wrk | Lighthouse | P95 ≤ 5s |
| 安全测试 | bandit | ESLint security rules | 高危 0 |

### 1.3 后端测试策略

#### 单元测试范围

| 模块 | 测试重点 |
|------|---------|
| Service 层 | 业务逻辑、边界条件、错误处理 |
| 工具函数 | 输入输出、异常场景 |
| 权限校验 | 角色校验、归属校验 |
| 密码安全 | 哈希、验证逻辑 |

#### 集成测试范围

| 模块 | 测试重点 |
|------|---------|
| Router 层 | HTTP 状态码、请求/响应格式 |
| 数据库操作 | CRUD 正确性、事务回滚 |
| 鉴权中间件 | Token 校验、角色拦截 |
| 完整 API 链路 | 从请求到响应的端到端 |

#### 测试目录结构

```
apps/api/tests/
├── unit/
│   ├── test_auth_service.py
│   ├── test_user_service.py
│   ├── test_content_service.py
│   └── ...
├── integration/
│   ├── test_auth_api.py
│   ├── test_users_api.py
│   ├── test_content_api.py
│   └── ...
├── conftest.py
└── fixtures/
    ├── user_fixtures.py
    └── ...
```

#### 测试数据

- 使用 pytest fixtures 管理测试数据
- 每个测试用例独立，互不影响
- 测试数据库与开发数据库分离
- 测试结束后自动清理数据

### 1.4 前端测试策略

#### 单元测试（组件测试）

| 测试对象 | 测试重点 |
|---------|---------|
| 通用组件 | Props 渲染、事件回调、边界状态 |
| 工具函数 | 输入输出、异常处理 |
| Custom Hooks | 状态逻辑、依赖变化 |
| 表单验证 | 各字段校验规则 |

#### E2E 测试

| 测试模块 | 测试场景 |
|---------|---------|
| 登录 | 正常登录、错误密码、Token 过期 |
| 仪表盘 | 数据加载、统计卡片、图表渲染 |
| 用户管理 | 列表查询、筛选、禁用/启用 |
| 内容管理 | 文章 CRUD、分类管理、标签管理 |
| 题库管理 | 题目 CRUD、批量导入 |
| 操作日志 | 列表查询、筛选 |

#### E2E 测试目录

```
apps/admin/e2e/
├── auth.spec.ts
├── dashboard.spec.ts
├── users.spec.ts
├── content.spec.ts
├── questions.spec.ts
├── interviews.spec.ts
├── logs.spec.ts
└── fixtures/
    └── mock-data.ts
```

#### Mock 策略

- API 请求使用 Playwright page.route 拦截 mock
- 不依赖真实后端服务
- Mock 数据与真实 API 格式一致

### 1.5 性能测试

#### 后端性能指标

| 指标 | 目标 |
|------|------|
| P95 响应时间 | ≤ 5 秒（含 AI 调用链路） |
| 纯接口 P95 | ≤ 500ms |
| 并发用户数 | ≥ 50 |
| 错误率 | < 1% |

#### 前端性能指标

| 指标 | 目标 |
|------|------|
| 首屏加载 | ≤ 3s |
| LCP | ≤ 2.5s |
| FID | ≤ 100ms |
| CLS | ≤ 0.1 |
| 包体积 | gzip ≤ 300KB |

### 1.6 测试执行流程

```
开发提交代码
    │
    ▼
CI 流水线自动触发
    │
    ├── 代码规范检查 (ruff / eslint)
    ├── 类型检查 (tsc)
    ├── 单元测试 (pytest / vitest)
    ├── 集成测试 (pytest)
    ├── E2E 测试 (playwright)
    └── 覆盖率报告
    │
    ▼
全部通过 → 允许合并
有失败 → 阻止合并 + 通知开发者
```

---

## 第二部分：部署方案

### 2.1 部署架构

```
┌─────────────────────────────────────────────────┐
│                    Render (免费层)               │
│                                                   │
│  ┌──────────┐    ┌──────────┐    ┌──────────┐   │
│  │ 用户门户  │    │ 运营后台  │    │ API 服务  │   │
│  │  React   │    │  React   │    │ FastAPI  │   │
│  │  Static  │    │  Static  │    │  Gunicorn│   │
│  └────┬─────┘    └────┬─────┘    └────┬─────┘   │
│       │               │               │         │
│       └───────────────┴───────────────┘         │
│                       │                          │
│                       ▼                          │
│              ┌────────────────┐                  │
│              │  Supabase      │                  │
│              │  PostgreSQL    │                  │
│              │  (免费 500MB)  │                  │
│              └────────────────┘                  │
│                                                   │
└─────────────────────────────────────────────────┘
                    │
                    ▼
           外部 AI 服务
           (DeepSeek API)
```

### 2.2 部署环境

| 环境 | 用途 | 地址 |
|------|------|------|
| 本地开发 | 开发调试 | localhost:5173 (admin), localhost:8001 (api) |
| 测试环境 | 测试验证 | test-xxx.onrender.com |
| 生产环境 | 正式上线 | admin.xxx.com |

### 2.3 后端部署

#### 技术选型

| 项 | 方案 | 说明 |
|----|------|------|
| 平台 | Render 免费层 | 零预算约束 |
| Web 服务器 | Uvicorn + Gunicorn | 生产级 ASGI |
| 数据库 | Supabase PostgreSQL | 免费 500MB |
| CI/CD | Render 自动部署 | 关联 GitHub 分支 |

#### 环境变量

```env
# 运行环境
ENV=production

# 数据库
DATABASE_URL=postgresql://user:pass@host:5432/db

# 安全
SECRET_KEY=your-secret-key
JWT_ALGORITHM=HS256
ACCESS_TOKEN_EXPIRE_DAYS=7

# AI 服务
DEEPSEEK_API_KEY=sk-xxx
DEEPSEEK_BASE_URL=https://api.deepseek.com

# TTS
EDGE_TTS_ENABLED=true

# 限流
RATE_LIMIT_PER_MINUTE=60
```

#### 部署命令

```bash
# 安装依赖
pip install -r requirements.txt

# 数据库迁移
alembic upgrade head

# 启动服务
gunicorn app.main:app -w 2 -k uvicorn.workers.UvicornWorker -b 0.0.0.0:8000
```

### 2.4 前端部署

#### 构建配置

| 项 | 配置 |
|----|------|
| 构建工具 | Vite |
| 输出目录 | dist/ |
| 静态托管 | Render Static Site |
| 路由模式 | History 模式（需配置 fallback） |

#### 环境变量

```env
# API 地址
VITE_API_BASE_URL=https://api.example.com

# 应用名称
VITE_APP_NAME=AI模拟面试运营后台
```

#### 构建命令

```bash
# 安装依赖
pnpm install

# 构建
pnpm build

# 预览
pnpm preview
```

### 2.5 数据库部署

#### Supabase 配置

| 项 | 值 |
|----|---|
| 计划 | Free Tier |
| 存储空间 | 500MB |
| 并发连接 | 50 |
| 备份 | 每日自动备份 |

#### 初始化流程

```
1. 在 Supabase 创建项目
2. 配置 DATABASE_URL 环境变量
3. 执行 alembic upgrade head 初始化表结构
4. 执行 python -m scripts.seed_admin 初始化管理员账号
5. 验证连接和数据
```

### 2.6 CI/CD 流程

```
代码推送到 main 分支
    │
    ▼
GitHub Actions 触发
    │
    ├── 后端测试
    │   ├── ruff check
    │   ├── pytest (单元+集成)
    │   └── 覆盖率检查
    │
    ├── 前端测试
    │   ├── eslint
    │   ├── tsc 类型检查
    │   ├── vitest 单元测试
    │   └── 覆盖率检查
    │
    └── E2E 测试
        └── Playwright
    │
    ▼
全部通过 → Render 自动部署
    │
    ▼
部署完成 → 发送通知
```

### 2.7 监控与告警

| 监控项 | 工具 | 方式 |
|--------|------|------|
| 服务状态 | Render Dashboard | 可视化 |
| 应用日志 | Render Logs | 实时查看 |
| 数据库 | Supabase Dashboard | 性能监控 |
| 错误追踪 | - | （P3 引入 Sentry 替代方案） |
| 接口响应 | - | （P3 引入 UptimeRobot 免费监控） |

### 2.8 回滚策略

| 场景 | 回滚方式 |
|------|---------|
| 代码问题 | Git revert + 重新部署 |
| 数据库迁移问题 | alembic downgrade -1 |
| 配置问题 | 环境变量回滚 + 重启服务 |
| 严重故障 | Render 手动回滚到上一个版本 |

---

## 第三部分：开发环境搭建

### 3.1 前置要求

| 工具 | 版本要求 |
|------|---------|
| Python | 3.11+ |
| Node.js | 18+ |
| pnpm | 8+ |
| PostgreSQL | 14+（或 Docker） |
| Git | 最新 |

### 3.2 后端环境搭建

```bash
# 1. 进入后端目录
cd apps/api

# 2. 创建虚拟环境
python -m venv venv
venv\Scripts\activate  # Windows

# 3. 安装依赖
pip install -r requirements.txt

# 4. 配置环境变量
cp .env.example .env
# 编辑 .env 文件

# 5. 启动数据库（Docker）
docker-compose up -d postgres

# 6. 执行迁移
alembic upgrade head

# 7. 初始化管理员
python -m scripts.seed_admin

# 8. 启动开发服务器
uvicorn app.main:app --reload --port 8001
```

### 3.3 前端环境搭建

```bash
# 1. 进入后台目录
cd apps/admin

# 2. 安装依赖
pnpm install

# 3. 配置环境变量
cp .env.example .env

# 4. 启动开发服务器
pnpm dev
# 访问 http://localhost:5173
```

### 3.4 默认账号

| 角色 | 用户名 | 密码 |
|------|--------|------|
| 超级管理员 | admin | admin123 |

> ⚠️ 首次登录后强制修改密码

### 3.5 开发工具推荐

| 工具 | 用途 |
|------|------|
| VS Code | 代码编辑器 |
| Postman / Apifox | API 调试 |
| DBeaver / pgAdmin | 数据库管理 |
| React DevTools | 前端调试 |
| Redux DevTools | 状态调试 |

---

## 第四部分：验收标准

### 4.1 功能验收

| 模块 | 验收项 | 通过标准 |
|------|--------|---------|
| 登录 | 登录、登出、Token 续期 | 流程完整，无报错 |
| 仪表盘 | 数据统计、图表展示 | 数据正确，图表渲染正常 |
| 用户管理 | CRUD、筛选、禁用 | 操作成功，数据同步 |
| 内容管理 | 文章/分类/标签 CRUD | 完整 CRUD，富编辑器可用 |
| 题库管理 | 题目 CRUD、批量导入 | 导入正确，校验有效 |
| 面试记录 | 列表、详情、报告 | 数据准确，查看正常 |
| 操作日志 | 列表、筛选 | 记录完整，查询正常 |
| 系统设置 | 配置修改、管理员管理 | 配置生效，权限正确 |
| 个人中心 | 信息修改、密码修改 | 修改成功，验证有效 |

### 4.2 性能验收

| 指标 | 目标 |
|------|------|
| 页面首屏加载 | ≤ 3s |
| 列表页加载 | ≤ 1s |
| API 响应（纯接口） | P95 ≤ 500ms |
| API 响应（含 AI） | P95 ≤ 5s |

### 4.3 安全验收

| 检查项 | 通过标准 |
|--------|---------|
| 后台鉴权 | 未登录访问返回 401 |
| 权限控制 | 普通管理员无法访问系统设置 |
| 密码安全 | bcrypt 哈希存储 |
| 输入校验 | SQL 注入 / XSS 防护 |
| 敏感数据 | 日志脱敏，不泄露密码/Token |
| 操作日志 | 所有关键操作有记录 |

### 4.4 兼容性验收

| 浏览器 | 版本 | 支持 |
|--------|------|------|
| Chrome | 最新版 | ✅ 主要支持 |
| Edge | 最新版 | ✅ 主要支持 |
| Firefox | 最新版 | ✅ 兼容 |
| Safari | 最新版 | ⚠️ 基本兼容 |
| IE | 所有版本 | ❌ 不支持 |
