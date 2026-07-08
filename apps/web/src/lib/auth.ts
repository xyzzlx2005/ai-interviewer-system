/**
 * 认证存储层（localStorage 持久化）
 *
 * 职责：Token / 用户信息的读写与清除，是认证状态的持久化真源。
 *
 * 演进说明：
 *  - Task 10.4：纯 localStorage 方案，供路由守卫与 Header 使用
 *  - Task 10.5：AuthContext 在本层之上构建响应式状态；本文件保持函数式 API
 *    不变，ProtectedRoute / SiteHeader 等已有调用方零改动，同时供 AuthContext
 *    做持久化（login/logout/续期均同步写入 localStorage + Context）
 *
 * 接口兼容：AuthUser 升级为 UserInfo 别名（username 字段仍在，SiteHeader 用的
 * user?.username 表达式无需改动）。
 *
 * 日志脱敏（宪法 P-07）：本文件不打印 Token / 用户敏感数据。
 */
import type { UserInfo } from '@/types/auth'

const TOKEN_KEY = 'ai_interview_token'
const USER_KEY = 'ai_interview_user'

/**
 * 已登录用户信息（兼容旧调用方，等价于 UserInfo）。
 * 保留命名以向后兼容；新代码应直接使用 UserInfo。
 */
export type AuthUser = UserInfo

/** 读取本地存储的 JWT Token */
export function getToken(): string | null {
  return localStorage.getItem(TOKEN_KEY)
}

/** 仅更新 Token（用于滑动续期，用户信息不变） */
export function setToken(token: string): void {
  localStorage.setItem(TOKEN_KEY, token)
}

/** 是否已登录（依据 Token 是否存在） */
export function isAuthenticated(): boolean {
  return getToken() !== null
}

/** 读取已登录用户信息 */
export function getUser(): AuthUser | null {
  const raw = localStorage.getItem(USER_KEY)
  if (!raw) return null
  try {
    return JSON.parse(raw) as AuthUser
  } catch {
    return null
  }
}

/** 写入会话（登录成功后调用） */
export function setSession(token: string, user: AuthUser): void {
  localStorage.setItem(TOKEN_KEY, token)
  localStorage.setItem(USER_KEY, JSON.stringify(user))
}

/** 清除会话（退出登录 / 401 失效） */
export function clearSession(): void {
  localStorage.removeItem(TOKEN_KEY)
  localStorage.removeItem(USER_KEY)
}
