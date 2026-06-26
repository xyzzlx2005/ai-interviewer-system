import { Navigate, Outlet, useLocation } from 'react-router-dom'

import { isAuthenticated } from '@/lib/auth'

/**
 * 受保护路由守卫
 *
 * 未登录（本地无 Token）时重定向到 /login，并通过 location.state 记录来源路径，
 * 以便登录成功后回跳。已登录时渲染子路由（Outlet）。
 *
 * 用法：<Route element={<ProtectedRoute />}> <Route element={<RootLayout />}> ... </Route> </Route>
 */
export function ProtectedRoute() {
  const location = useLocation()

  if (!isAuthenticated()) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />
  }

  return <Outlet />
}
