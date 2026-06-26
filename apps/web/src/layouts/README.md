# 布局组件（layouts）

用户门户 Web 端全局布局组件群，提供受保护页面的统一 Header + Main + Footer 结构。

> 设计规范真源：`.trae/specs/task10-web-portal/design-system.md` §6 全局布局

---

## 1. 目录结构

```text
layouts/
├── RootLayout.tsx     全局布局（Header + Main 容器 + Footer）
├── SiteHeader.tsx     顶部导航栏（品牌 + 主导航 + 用户菜单）
└── SiteFooter.tsx     页脚（版权与项目信息）

routes/
├── index.tsx          路由配置（受保护路由嵌套 RootLayout）
└── ProtectedRoute.tsx 路由守卫（未登录重定向 /login）
```

---

## 2. RootLayout 全局布局

### 2.1 职责

受保护路由的统一布局骨架：`SiteHeader` + `<main>`（最大宽度 1280px 容器，`max-w-7xl`）+ `SiteFooter`，通过 `<Outlet />` 渲染子路由。

### 2.2 布局结构

```
┌─────────────────────────────────────────┐
│              SiteHeader (sticky)        │
├─────────────────────────────────────────┤
│                                         │
│   <main>  max-w-7xl, px-4, py-6         │
│      <Outlet />  ← 业务页面              │
│                                         │
├─────────────────────────────────────────┤
│              SiteFooter                 │
└─────────────────────────────────────────┘
```

### 2.3 使用示例

无需手动使用，通过路由配置嵌套：

```tsx
// routes/index.tsx
<Route element={<ProtectedRoute />}>
  {' '}
  {/* 守卫 */}
  <Route element={<RootLayout />}>
    {' '}
    {/* 布局 */}
    <Route path="/positions" element={<PositionsPage />} />
    <Route path="/resume" element={<ResumePage />} />
    <Route path="/interview/:id" element={<InterviewPage />} />
    <Route path="/history" element={<HistoryPage />} />
    <Route path="/history/:id" element={<HistoryDetailPage />} />
  </Route>
</Route>
```

### 2.4 设计取舍

- 仅用于受保护路由；公开页面（登录/注册）不使用此布局，以获得全屏表单体验。
- `<main>` 使用 `flex-1` 撑满高度，`min-h-screen` 保证 Footer 始终位于视口底部（即使内容不足）。

---

## 3. SiteHeader 顶部导航栏

### 3.1 职责

固定顶部导航栏（`sticky top-0`），包含三部分：

- **品牌标识**：SparklesIcon + 「AI 模拟面试官」（移动端隐藏文字）
- **主导航**：岗位选择（`/positions`）、我的简历（`/resume`）、面试记录（`/history`），`NavLink` 高亮当前页
- **用户菜单**：Avatar（用户名首字大写）+ DropdownMenu（显示用户名 + 退出登录）

### 3.2 Props API

无 Props。组件内部通过 `useNavigate` 跳转、`getUser()` 读取用户信息。

### 3.3 退出登录逻辑

```ts
function handleLogout() {
  clearSession() // 清除 localStorage Token + 用户信息
  navigate('/login', { replace: true }) // 跳转登录页
}
```

> 注：`SiteHeader` 直接使用 `lib/auth` 的 `clearSession` + `getUser`，未经过 `AuthContext`（因 Header 在 `RootLayout` 内，Context 状态更新不会触发 Header 重渲染用户名，故直接读 localStorage）。`AuthEventListener` 处理 401 时会通过 `AuthContext.logout` 清除，二者均同步 localStorage，状态一致。

### 3.4 主导航项

| 路径         | 标签     |
| ------------ | -------- |
| `/positions` | 岗位选择 |
| `/resume`    | 我的简历 |
| `/history`   | 面试记录 |

---

## 4. SiteFooter 页脚

### 4.1 职责

页脚版权与项目信息，移动端居中、桌面端两端对齐。

### 4.2 显示内容

- 左：「AI 模拟面试官与职业规划系统」
- 右：「© {当前年份} 教学实践项目 · 零预算方案」

### 4.3 Props API

无 Props。年份通过 `new Date().getFullYear()` 动态获取。

---

## 5. 响应式与可访问性

- Header 高度固定 `h-14`（56px），`backdrop-blur` + `bg-background/95` 半透明毛玻璃效果。
- 品牌文字与用户名在移动端（`sm:` 断点以下）隐藏，仅显示图标与 Avatar，节省横向空间。
- 导航使用 `NavLink` 的 `isActive` 状态切换 `bg-muted` 高亮，焦点环可见。
- 用户菜单使用 `DropdownMenu`，支持键盘导航。

---

## 6. 关联文件

| 文件                      | 职责                                               |
| ------------------------- | -------------------------------------------------- |
| `@/lib/auth`              | Token / 用户信息的 localStorage 读写（持久化真源） |
| `@/stores/AuthContext`    | 全局认证状态（Context），提供 `useAuth` Hook       |
| `@/routes/ProtectedRoute` | 路由守卫，未登录重定向 `/login` 并记录来源路径     |
