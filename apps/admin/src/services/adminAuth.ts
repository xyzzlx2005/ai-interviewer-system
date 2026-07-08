import api from './api'
import type { AdminUserInfo } from '@/lib/auth'

export interface AdminLoginRequest {
  username: string
  password: string
}

export interface AdminAuthResponse {
  access_token: string
  token_type: string
  user: AdminUserInfo
}

export async function adminLogin(data: AdminLoginRequest): Promise<AdminAuthResponse> {
  const response = await api.post<AdminAuthResponse>('/auth/login', data, {
    skipAuthRedirect: true,
  })
  return response.data
}

export async function adminLogout(): Promise<void> {
  await api.post('/auth/logout')
}

export async function getCurrentAdmin(): Promise<AdminUserInfo> {
  const response = await api.get<AdminUserInfo>('/auth/me')
  return response.data
}
