/**
 * 认证服务（与 openapi.yaml auth 标签端点一一对应）
 *
 * 契约对齐：
 *  - POST /api/auth/register → AuthResponse
 *  - POST /api/auth/login    → AuthResponse
 *  - POST /api/auth/wx-login → AuthResponse
 *  - GET  /api/auth/me       → UserResponse
 *
 * 说明：login / wxLogin 设置 skipAuthRedirect，因其 401 表示"凭证错误"
 * （AUTH_004），不应触发全局登出与跳转，由调用方自行提示。
 */
import { api } from './api'
import type {
  AuthResponse,
  LoginRequest,
  RegisterRequest,
  UserResponse,
  WxLoginRequest,
} from '@/types/auth'

/** Web 端用户名注册 */
export async function register(payload: RegisterRequest): Promise<AuthResponse> {
  const { data } = await api.post<AuthResponse>('/auth/register', payload)
  return data
}

/** Web 端用户名密码登录 */
export async function login(payload: LoginRequest): Promise<AuthResponse> {
  const { data } = await api.post<AuthResponse>('/auth/login', payload, {
    skipAuthRedirect: true,
  })
  return data
}

/** 小程序微信授权登录（Web 端一般不调用，保留契约一致性） */
export async function wxLogin(payload: WxLoginRequest): Promise<AuthResponse> {
  const { data } = await api.post<AuthResponse>('/auth/wx-login', payload, {
    skipAuthRedirect: true,
  })
  return data
}

/** 获取当前用户信息（需携带 Token） */
export async function getMe(): Promise<UserResponse> {
  const { data } = await api.get<UserResponse>('/auth/me')
  return data
}
