# 认证模块组件（auth）

认证相关组件群，负责全局认证事件的 React 层处理（无 UI 渲染）。

> 设计规范真源：`.trae/specs/task10-web-portal/design-system.md`
> API 契约真源：`docs/openapi.yaml` auth 标签

---

## 1. 目录结构

```text
components/auth/
└── AuthEventListener.tsx   认证事件监听器（无 UI，监听 401 事件并执行登出 + 跳转）

stores/
└── AuthContext.tsx         全局认证状态（Context + useReducer），提供 useAuth Hook

services/
└── authService.ts          认证服务（register / login / wxLogin / getMe）
```

---

## 2. AuthEventListener 组件

### 2.1 职责

无 UI 渲染组件，监听 `services/api.ts` 派发的 `auth:unauthorized` 自定义事件，在 Router 上下文内执行统一处理：

1. 调用 `useAuth().logout()` 清除会话（同步 Context + localStorage）
2. `toast.info('登录已过期，请重新登录')` 提示用户
3. `navigate('/login', { replace: true })` 跳转登录页（SPA 路由，不刷新页面）

### 2.2 为什么是 React 组件而非拦截器内处理

`api.ts` 处于非 React 层，无法直接使用 `useNavigate`（需 Router 上下文）和 `useAuth`（需 AuthProvider 上下文）。将 401 处理放在 React 组件内：

- 使用 SPA 路由跳转（`navigate`）避免页面刷新丢失 Toast
- 复用 `useAuth` 的 `logout` 同步 Context 状态
- 通过 `window` 自定义事件解耦，`api.ts` 可独立测试无循环依赖

### 2.3 组件层级要求

```
AuthProvider              ← useAuth 依赖
  └─ BrowserRouter         ← useNavigate 依赖
       └─ AuthEventListener  ← 必须在二者内部
            └─ AppRoutes
```

`App.tsx` 中 `AuthProvider` 包裹 `BrowserRouter`，二者均满足。

### 2.4 Props API

无 Props。组件内部通过 `useAuth` 和 `useNavigate` 获取依赖。

### 2.5 使用示例

无需手动使用，已在 `App.tsx` 全局挂载：

```tsx
// App.tsx
function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <AuthEventListener /> {/* 全局挂载，监听 401 */}
        <AppRoutes />
        <Toaster />
      </BrowserRouter>
    </AuthProvider>
  )
}
```

### 2.6 并发 401 防抖

多个请求同时失效（如并发请求）可能触发多个 `auth:unauthorized` 事件。组件内使用 `redirecting` 标志位防抖，仅第一次事件执行登出 + 跳转，避免重复 Toast 与重复跳转。

```ts
let redirecting = false
function handleUnauthorized() {
  if (redirecting) return // 防并发
  redirecting = true
  logout()
  toast.info('登录已过期，请重新登录')
  navigate('/login', { replace: true })
}
```

---

## 3. 事件契约（与 services/api.ts 约定）

`api.ts` 通过 `window` 自定义事件与 React 层通信，事件名集中定义在 `AUTH_EVENTS` 常量：

| 事件名               | 携带数据                | 触发时机                                        | 消费方                             |
| -------------------- | ----------------------- | ----------------------------------------------- | ---------------------------------- |
| `auth:token-refresh` | `{ detail: { token } }` | 响应头检测到 `X-New-Token`（滑动续期）          | `AuthContext`（更新内存 Token）    |
| `auth:unauthorized`  | 无                      | 401 响应且未豁免（`skipAuthRedirect !== true`） | `AuthEventListener`（登出 + 跳转） |

### 豁免场景

`login` / `wxLogin` 接口设置 `skipAuthRedirect: true`，因其 401 表示「凭证错误」（`AUTH_004`）而非「会话失效」，不应触发全局登出与跳转，由调用方自行提示。

```ts
// authService.ts
await api.post('/auth/login', payload, { skipAuthRedirect: true })
```

---

## 4. 关联 API 调用（openapi.yaml auth 标签）

| 方法 | 端点                 | 用途             | 调用位置                  | 401 处理               |
| ---- | -------------------- | ---------------- | ------------------------- | ---------------------- |
| POST | `/api/auth/register` | 注册             | `RegisterPage`            | 豁免（其错误为 400）   |
| POST | `/api/auth/login`    | 用户名密码登录   | `LoginPage`               | 豁免（401 = 凭证错误） |
| POST | `/api/auth/wx-login` | 微信授权登录     | 小程序端                  | 豁免                   |
| GET  | `/api/auth/me`       | 获取当前用户信息 | `AuthContext.refreshUser` | 不豁免（会话失效）     |
