# 运营管理后台 - 开发文档

## 1. 项目概述

运营管理后台是 AI 模拟面试与职业规划系统的管理端，用于管理员管理用户、内容、题库和查看系统数据。

### 技术栈

| 技术 | 版本 | 说明 |
|------|------|------|
| React | 19.x | UI 框架 |
| TypeScript | 6.x | 类型系统 |
| Vite | 8.x | 构建工具 |
| Tailwind CSS | 4.x | CSS 框架 |
| React Router | 6.x | 路由管理 |
| Axios | 1.x | HTTP 客户端 |
| Sonner | 2.x | Toast 通知 |
| Lucide React | 1.x | 图标库 |
| shadcn/ui | - | 组件库（base-nova 风格） |

### 项目位置

```
apps/admin/
├── src/
│   ├── components/ui/     # shadcn/ui 组件
│   ├── contexts/          # React Context（认证等）
│   ├── guards/            # 路由守卫
│   ├── layouts/           # 布局组件
│   ├── lib/               # 工具函数
│   ├── pages/             # 页面组件
│   └── services/          # API 服务层
├── index.html
├── package.json
├── vite.config.ts
└── tsconfig.json
```

---

## 2. 快速开始

### 安装依赖

```bash
cd apps/admin
pnpm install
```

### 启动开发服务器

```bash
pnpm dev
```

开发服务器默认运行在 `http://localhost:5174`

### 构建生产版本

```bash
pnpm build
```

### 预览生产构建

```bash
pnpm preview
```

---

## 3. 环境配置

### Vite 代理配置

后端 API 通过 Vite 代理转发（开发环境）：

| 路径 | 目标地址 | 说明 |
|------|---------|------|
| `/api` | `http://127.0.0.1:8001` | 后端 FastAPI 服务 |

配置文件：`vite.config.ts`

### 后端服务端口

确保后端服务运行在 `8001` 端口：

```bash
cd apps/api
uvicorn app.main:app --port 8001
```

---

## 4. 认证体系

### 认证流程

```
用户输入账号密码 → 调用 /api/admin/auth/login → 获取 JWT Token
  → Token 存储到 localStorage → 请求自动携带 Authorization Header
  → 401 时自动清除 Token 并跳转登录页
```

### Token 存储

| Key | 说明 | 存储位置 |
|-----|------|---------|
| `admin_token` | JWT 访问令牌 | localStorage |
| `admin_user` | 当前管理员信息（JSON） | localStorage |

### 认证上下文

- **Provider**: `AdminAuthProvider` - 包裹根组件
- **Hook**: `useAdminAuth()` - 获取认证状态和方法

```tsx
import { useAdminAuth } from '@/contexts/AdminAuthContext'

function MyComponent() {
  const { user, isAuthenticated, login, logout } = useAdminAuth()
  // ...
}
```

### 路由守卫

| 守卫 | 用途 |
|------|------|
| `AdminGuard` | 保护需要登录的路由，未登录跳转登录页 |
| `GuestGuard` | 保护登录页，已登录跳转仪表盘 |

---

## 5. API 服务层

### 目录结构

```
src/services/
├── api.ts           # Axios 实例与拦截器
├── adminAuth.ts     # 认证相关 API
├── dashboard.ts     # 仪表盘 API
├── users.ts         # 用户管理 API
└── logs.ts          # 操作日志 API
```

### API 基址

所有 admin API 的 baseURL 为 `/api/admin`，通过 Vite 代理转发到后端。

### 请求拦截器

- 自动从 localStorage 读取 Token
- 自动添加 `Authorization: Bearer <token>` 请求头

### 响应拦截器

- 401 未认证：清除本地 Token，触发 `admin:auth:unauthorized` 事件
- 错误统一包装为 `ApiError`，包含 `status`、`code`、`message`

### 使用示例

```tsx
import { getUserList } from '@/services/users'

async function loadUsers() {
  const result = await getUserList({ page: 1, page_size: 20 })
  console.log(result.items, result.total)
}
```

---

## 6. 页面说明

### 6.1 登录页

**路径**: `/login`

**功能**:
- 用户名密码登录
- 错误提示
- 登录成功跳转来源页面或仪表盘
- 默认账号提示：`admin / admin123`

**对接接口**: `POST /api/admin/auth/login`

### 6.2 数据看板

**路径**: `/dashboard`

**功能**:
- 核心指标卡片（用户总数、面试总次数、简历总数、文章总数）
- 趋势指标（今日新增、7日活跃、平均时长）
- 图表占位区域

**对接接口**: `GET /api/admin/dashboard/summary`

### 6.3 用户管理

**路径**: `/users`

**功能**:
- 用户列表分页展示
- 搜索（用户名/昵称）
- 状态筛选（已启用/已禁用）
- 角色筛选（普通用户/管理员）
- 启用/禁用用户
- 查看详情（待开发）

**对接接口**:
- `GET /api/admin/users` - 用户列表
- `PATCH /api/admin/users/{id}/status` - 切换用户状态

### 6.4 操作日志

**路径**: `/logs`

**功能**:
- 操作日志列表分页展示
- 操作类型筛选
- 操作对象筛选
- 操作人、IP、时间展示

**对接接口**: `GET /api/admin/logs`

---

## 7. 布局与导航

### 侧边栏菜单

| 菜单项 | 路径 | 状态 |
|--------|------|------|
| 数据看板 | `/dashboard` | ✅ 已实现 |
| 用户管理 | `/users` | ✅ 已实现 |
| 内容管理 | `/content` | 🔜 待开发 |
| 题库管理 | `/questions` | 🔜 待开发 |
| 操作日志 | `/logs` | ✅ 已实现 |
| 系统设置 | `/settings` | 🔜 待开发 |

### 布局组件

- **AdminLayout**: 后台主布局（侧边栏 + 顶部导航 + 内容区）
- 侧边栏可折叠（点击菜单按钮）
- 底部显示当前用户信息和退出登录按钮

---

## 8. UI 组件库

### shadcn/ui 组件

项目使用 shadcn/ui 的 base-nova 风格组件，手动维护在 `src/components/ui/` 目录下。

### 已实现组件

| 组件 | 路径 |
|------|------|
| Button | `components/ui/button.tsx` |
| Input | `components/ui/input.tsx` |
| Card | `components/ui/card.tsx` |
| Label | `components/ui/label.tsx` |
| Badge | `components/ui/badge.tsx` |
| Table | `components/ui/table.tsx` |
| Select | `components/ui/select.tsx` |

### 工具函数

```tsx
import { cn } from '@/lib/utils'

// 合并 className（clsx + tailwind-merge）
cn('bg-red-500', condition && 'text-white', className)
```

---

## 9. 类型定义

### 用户类型

```typescript
interface UserItem {
  id: number
  username?: string | null
  nickname: string
  email?: string | null
  avatar_url?: string | null
  role: string      // 'user' | 'admin'
  is_active: boolean
  created_at: string
}
```

### 操作日志类型

```typescript
interface OperationLogItem {
  id: number
  admin_id: number
  admin_username: string
  operation_type: string
  target_type?: string | null
  target_id?: number | null
  detail?: string | null
  ip_address?: string | null
  created_at: string
}
```

### 分页响应

```typescript
interface ListResponse<T> {
  items: T[]
  total: number
  page: number
  page_size: number
  count: number
}
```

---

## 10. 默认账号

| 用户名 | 密码 | 角色 | 说明 |
|--------|------|------|------|
| admin | admin123 | admin | 初始管理员账号 |

> **注意**: 生产环境请务必修改默认密码！

---

## 11. 与后端对接清单

| 页面 | 接口 | 状态 |
|------|------|------|
| 登录 | `POST /api/admin/auth/login` | ✅ |
| 登录 | `POST /api/admin/auth/logout` | ✅ |
| 登录 | `GET /api/admin/auth/me` | ✅ |
| 仪表盘 | `GET /api/admin/dashboard/summary` | ✅ |
| 用户管理 | `GET /api/admin/users` | ✅ |
| 用户管理 | `GET /api/admin/users/{id}` | ✅ |
| 用户管理 | `PATCH /api/admin/users/{id}/status` | ✅ |
| 操作日志 | `GET /api/admin/logs` | ✅ |
| 内容管理 | - | 🔜 待开发 |
| 题库管理 | - | 🔜 待开发 |

---

## 12. 开发规范

### 命名规范

| 类型 | 规范 | 示例 |
|------|------|------|
| 组件文件 | PascalCase | `UserList.tsx` |
| 工具函数文件 | camelCase | `formatDate.ts` |
| 组件 | PascalCase | `<UserCard />` |
| 函数/变量 | camelCase | `getUserList` |
| 常量 | UPPER_SNAKE_CASE | `MAX_PAGE_SIZE` |
| CSS 类 | kebab-case | `.user-card` |

### 导入顺序

1. React 相关
2. 第三方库
3. 内部模块（@/ 开头）
4. 样式文件

### 错误处理

- API 调用使用 try/catch
- 用户可见的错误使用 Sonner toast 提示
- 401 由拦截器全局处理，无需每个页面单独处理

---

## 13. 后续开发计划

### P0 已完成

- ✅ 项目初始化（Vite + React + TS）
- ✅ 认证体系（登录、Token 管理、路由守卫）
- ✅ 后台布局（侧边栏、顶部导航）
- ✅ 登录页
- ✅ 数据看板
- ✅ 用户管理
- ✅ 操作日志

### P1 待开发

- 🔲 内容管理（文章、分类、标签 CRUD）
- 🔲 题库管理（题目、分类、批量导入）
- 🔲 面试记录管理
- 🔲 图表组件（ECharts 集成）
- 🔲 系统设置
- 🔲 管理员个人中心

### P2 优化

- 🔲 ESLint 配置
- 🔲 单元测试（Vitest）
- 🔲 E2E 测试（Playwright）
- 🔲 权限精细化控制
- 🔲 操作日志详情弹窗
