import axios from 'axios'
import { getAdminToken, clearAdminAuth } from '@/lib/auth'

export const AUTH_EVENTS = {
  unauthorized: 'admin:auth:unauthorized',
} as const

export class ApiError extends Error {
  readonly status: number
  readonly code: string | null

  constructor(params: { status: number; code?: string | null; message: string }) {
    super(params.message)
    this.name = 'ApiError'
    this.status = params.status
    this.code = params.code ?? null
  }
}

const api = axios.create({
  baseURL: '/api/admin',
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json',
  },
})

api.interceptors.request.use((config) => {
  const token = getAdminToken()
  if (token) {
    config.headers.set('Authorization', `Bearer ${token}`)
  }
  return config
})

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const skipRedirect =
      axios.isAxiosError(error) && error.config?.skipAuthRedirect === true

    if (axios.isAxiosError(error) && error.response?.status === 401 && !skipRedirect) {
      clearAdminAuth()
      window.dispatchEvent(new CustomEvent(AUTH_EVENTS.unauthorized))
    }

    if (axios.isAxiosError(error)) {
      const status = error.response?.status ?? 0
      const data = error.response?.data as { error_code?: string; message?: string } | undefined
      throw new ApiError({
        status,
        code: data?.error_code ?? null,
        message: data?.message ?? error.message ?? '请求失败',
      })
    }

    throw error
  },
)

declare module 'axios' {
  interface AxiosRequestConfig {
    skipAuthRedirect?: boolean
  }
}

export { api }
export default api
