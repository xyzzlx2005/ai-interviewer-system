/**
 * 全局认证状态（React Context + useReducer）
 *
 * 职责：
 *  - 维护 user / token / isAuthenticated 响应式状态
 *  - 提供 login / logout / refreshUser 方法
 *  - 应用启动从 localStorage 恢复会话（持久化真源为 lib/auth.ts）
 *  - 监听 services/api.ts 派发的 'auth:token-refresh' 事件实现滑动续期
 *
 * 设计取舍：
 *  - 本 Context 基于 lib/auth（localStorage 存储层）构建持久化，保持 lib/auth
 *    函数式 API 不变，ProtectedRoute / SiteHeader 等已有调用方零改动
 *  - 与 api.ts 解耦：通过 window 事件接收续期通知，不直接 import 拦截器
 *  - 状态一致性：login/logout/续期均同步写 localStorage + 更新 reducer，
 *    确保 Context 状态与 localStorage 始终一致
 *
 * 日志脱敏（宪法 P-07）：不打印 Token / 用户敏感数据。
 */
import { createContext, useContext, useEffect, useMemo, useReducer, type ReactNode } from 'react'

import { AUTH_EVENTS } from '@/services/api'
import * as authService from '@/services/authService'
import { clearSession, getToken, getUser, setSession } from '@/lib/auth'
import { setAuthToken } from '@/lib/auth-token'
import type { UserInfo } from '@/types/auth'

// ── State ───────────────────────────────────────────────────
interface AuthState {
  user: UserInfo | null
  token: string | null
  isAuthenticated: boolean
  /** 初始化完成（从 localStorage 恢复后置 true），用于避免首屏闪烁 */
  initialized: boolean
}

type AuthAction =
  | { type: 'INIT'; user: UserInfo | null; token: string | null }
  | { type: 'LOGIN'; user: UserInfo; token: string }
  | { type: 'LOGOUT' }
  | { type: 'UPDATE_TOKEN'; token: string }
  | { type: 'UPDATE_USER'; user: UserInfo }

const initialState: AuthState = {
  user: null,
  token: null,
  isAuthenticated: false,
  initialized: false,
}

function authReducer(state: AuthState, action: AuthAction): AuthState {
  switch (action.type) {
    case 'INIT':
      return {
        user: action.user,
        token: action.token,
        isAuthenticated: action.token !== null,
        initialized: true,
      }
    case 'LOGIN':
      return {
        user: action.user,
        token: action.token,
        isAuthenticated: true,
        initialized: true,
      }
    case 'LOGOUT':
      return { ...initialState, initialized: true }
    case 'UPDATE_TOKEN':
      // 续期：Token 更新，登录态保持（拦截器已同步 localStorage，此处仅更新内存）
      return { ...state, token: action.token, isAuthenticated: true }
    case 'UPDATE_USER':
      return { ...state, user: action.user }
    default:
      return state
  }
}

// ── Context 契约 ────────────────────────────────────────────
interface AuthContextValue {
  /** 当前用户信息（未登录为 null） */
  user: UserInfo | null
  /** 当前 JWT Token（未登录为 null） */
  token: string | null
  /** 是否已登录 */
  isAuthenticated: boolean
  /** 初始化是否完成 */
  initialized: boolean
  /** 登录：持久化会话并更新状态 */
  login: (token: string, user: UserInfo) => void
  /** 登出：清除会话并更新状态 */
  logout: () => void
  /** 刷新当前用户信息（调用 /auth/me） */
  refreshUser: () => Promise<void>
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined)

// ── Provider ────────────────────────────────────────────────
interface AuthProviderProps {
  children: ReactNode
}

export function AuthProvider({ children }: AuthProviderProps) {
  const [state, dispatch] = useReducer(authReducer, initialState)

  // 初始化：从 localStorage 恢复会话（持久化真源）
  useEffect(() => {
    const token = getToken()
    const user = getUser()
    setAuthToken(token)
    dispatch({ type: 'INIT', user, token })
  }, [])

  // 滑动续期：监听 api.ts 派发的 token-refresh 事件，更新内存状态
  // （localStorage 已由拦截器 setToken 更新，此处仅同步 Context）
  useEffect(() => {
    function handleTokenRefresh(event: Event) {
      const detail = (event as CustomEvent<{ token: string }>).detail
      if (detail?.token) {
        setAuthToken(detail.token)
        dispatch({ type: 'UPDATE_TOKEN', token: detail.token })
      }
    }
    window.addEventListener(AUTH_EVENTS.tokenRefresh, handleTokenRefresh)
    return () => {
      window.removeEventListener(AUTH_EVENTS.tokenRefresh, handleTokenRefresh)
    }
  }, [])

  const value = useMemo<AuthContextValue>(
    () => ({
      user: state.user,
      token: state.token,
      isAuthenticated: state.isAuthenticated,
      initialized: state.initialized,
      login: (token, user) => {
        setSession(token, user)
        setAuthToken(token)
        dispatch({ type: 'LOGIN', user, token })
      },
      logout: () => {
        clearSession()
        setAuthToken(null)
        dispatch({ type: 'LOGOUT' })
      },
      async refreshUser() {
        const user = await authService.getMe()
        dispatch({ type: 'UPDATE_USER', user })
      },
    }),
    [state.user, state.token, state.isAuthenticated, state.initialized],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

// ── Hook ────────────────────────────────────────────────────
/**
 * 获取认证上下文。必须在 AuthProvider 内部使用，否则抛错（早发现误用）。
 */
export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext)
  if (ctx === undefined) {
    throw new Error('useAuth 必须在 AuthProvider 内部使用')
  }
  return ctx
}
