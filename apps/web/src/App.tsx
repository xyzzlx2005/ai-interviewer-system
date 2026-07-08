import { BrowserRouter } from 'react-router-dom'

import { AuthEventListener } from '@/components/auth/AuthEventListener'
import { ErrorBoundary } from '@/components/ui/error-boundary'
import { Toaster } from '@/components/ui/sonner'
import { AuthProvider } from '@/stores/AuthContext'

import { AppRoutes } from '@/routes'

/**
 * 应用根组件
 *
 * 组件层级（外→内）：
 *  - AuthProvider：全局认证状态（Context），供 useAuth 消费
 *  - ErrorBoundary：全局错误边界，捕获渲染异常防止白屏
 *  - BrowserRouter：路由，AuthEventListener 需在其内以使用 useNavigate
 *  - AuthEventListener：监听 401 事件，执行登出 + 提示 + 跳转（无 UI）
 *  - AppRoutes：业务路由
 *  - Toaster：全局 Toast 容器（sonner）
 */
function App() {
  return (
    <AuthProvider>
      <ErrorBoundary>
        <BrowserRouter
          future={{
            v7_startTransition: true,
            v7_relativeSplatPath: true,
          }}
        >
          <AuthEventListener />
          <AppRoutes />
          <Toaster />
        </BrowserRouter>
      </ErrorBoundary>
    </AuthProvider>
  )
}

export default App
