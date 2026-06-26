/**
 * 认证事件监听器（无 UI 渲染）
 *
 * 职责：监听 services/api.ts 派发的 'auth:unauthorized' 事件，在 Router 上下文
 * 内执行统一处理——登出 + 提示 + 跳转登录页。
 *
 * 必须置于 <BrowserRouter> 内部以使用 useNavigate，同时置于 AuthProvider 内部
 * 以使用 useAuth（App.tsx 中 AuthProvider 包裹 BrowserRouter，二者均满足）。
 *
 * 设计取舍：将 401 处理放在 React 组件而非拦截器，是为了使用 SPA 路由跳转
 * （navigate）避免页面刷新丢失 Toast，并复用 useAuth 的 logout 同步 Context。
 */
import { useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { toast } from 'sonner'

import { AUTH_EVENTS } from '@/services/api'
import { useAuth } from '@/stores/AuthContext'

export function AuthEventListener() {
  const navigate = useNavigate()
  const { logout } = useAuth()

  useEffect(() => {
    // 防止并发 401（如多个请求同时失效）导致重复跳转 / 重复 Toast
    let redirecting = false

    function handleUnauthorized() {
      if (redirecting) return
      redirecting = true
      logout()
      toast.info('登录已过期，请重新登录')
      navigate('/login', { replace: true })
    }

    window.addEventListener(AUTH_EVENTS.unauthorized, handleUnauthorized)
    return () => {
      window.removeEventListener(AUTH_EVENTS.unauthorized, handleUnauthorized)
    }
  }, [logout, navigate])

  return null
}
