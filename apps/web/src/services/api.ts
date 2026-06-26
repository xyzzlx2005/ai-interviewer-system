/**
 * Axios 实例与拦截器（API 服务层核心）
 *
 * 职责：
 *  - 创建统一 axios 实例（baseURL /api，经 Vite 代理转发后端）
 *  - 请求拦截器：自动附加 Authorization Bearer Token
 *  - 响应拦截器：成功响应检测 X-New-Token 触发滑动续期；错误响应统一归一化
 *    为 ApiError，并通过 window 自定义事件与 React 层解耦通信
 *
 * 解耦契约（事件，与 stores/AuthContext.tsx 约定）：
 *  - 'auth:token-refresh' { detail: { token } }：检测到新 Token，需更新会话状态
 *  - 'auth:unauthorized'：401 失效，需上层清除会话并跳转登录页
 *
 * 设计取舍：api.ts 处于非 React 层，不直接依赖 Context/Hook，改用 window 事件
 * 通信。优点是 api 可独立测试、无循环依赖；代价是事件名需在此处集中定义并保持一致。
 *
 * 日志脱敏（宪法 P-07）：拦截器仅记录错误码与状态码，不打印 Token / 请求体。
 */
import axios from 'axios'

import { getToken, setToken } from '@/lib/auth'
import {
  NETWORK_ERROR_MESSAGE,
  SERVER_ERROR_MESSAGE,
  TIMEOUT_ERROR_MESSAGE,
  getErrorMessage,
} from '@/lib/errorCodes'
import type { ErrorResponse } from '@/types/errors'

/** 扩展 axios 配置：标记跳过 401 全局重定向（登录类接口使用） */
declare module 'axios' {
  interface AxiosRequestConfig {
    /**
     * 为 true 时，401 不触发全局登出与跳转。
     * 用于 login / wxLogin：这些接口的 401 表示"凭证错误"而非"会话失效"。
     */
    skipAuthRedirect?: boolean
  }
}

/** 滑动续期响应头名（与后端约定，axios 收到后会小写化） */
export const TOKEN_REFRESH_HEADER = 'x-new-token'

/** 与 React 层通信的事件名（集中定义，避免字面量散落不一致） */
export const AUTH_EVENTS = {
  tokenRefresh: 'auth:token-refresh',
  unauthorized: 'auth:unauthorized',
} as const

/** Token 续期事件携带的数据 */
export interface TokenRefreshDetail {
  token: string
}

/**
 * 业务错误（统一抛出，供调用方 catch 消费）。
 *
 * 调用方可通过 isUnauthorized 判断是否为会话失效（已被全局处理，通常无需重复提示）。
 */
export class ApiError extends Error {
  /** HTTP 状态码（0 表示网络异常 / 超时） */
  readonly status: number
  /** 后端 error_code（可能为 null） */
  readonly code: string | null
  /** 错误详情（可选，如具体字段名） */
  readonly details?: Record<string, unknown>
  /** 是否为未认证（401） */
  readonly isUnauthorized: boolean

  constructor(params: {
    status: number
    code?: string | null
    message: string
    details?: Record<string, unknown>
  }) {
    super(params.message)
    this.name = 'ApiError'
    this.status = params.status
    this.code = params.code ?? null
    this.details = params.details
    this.isUnauthorized = params.status === 401
  }
}

/** axios 实例（baseURL /api 经 Vite 代理转发后端，契约优先：前后端解耦） */
const api = axios.create({
  baseURL: '/api',
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
  },
})

// ── 请求拦截器：自动附加 Authorization Bearer Token ────────────
api.interceptors.request.use((config) => {
  const token = getToken()
  if (token) {
    config.headers.set('Authorization', `Bearer ${token}`)
  }
  return config
})

// ── 响应拦截器：滑动续期 + 统一错误归一化 ───────────────────────
api.interceptors.response.use(
  (response) => {
    // 滑动续期：后端在 Token 即将过期时下发新 Token，用户无感更新
    const newToken = response.headers?.[TOKEN_REFRESH_HEADER]
    if (typeof newToken === 'string' && newToken.length > 0) {
      setToken(newToken)
      window.dispatchEvent(
        new CustomEvent<TokenRefreshDetail>(AUTH_EVENTS.tokenRefresh, {
          detail: { token: newToken },
        }),
      )
    }
    return response
  },
  (error) => {
    const normalized = normalizeError(error)
    // 401：通知上层清除会话并跳转登录。login/wxLogin 接口豁免（其 401 表示凭证错误）。
    const skipRedirect = axios.isAxiosError(error) && error.config?.skipAuthRedirect === true
    if (normalized.isUnauthorized && !skipRedirect) {
      window.dispatchEvent(new CustomEvent(AUTH_EVENTS.unauthorized))
    }
    return Promise.reject(normalized)
  },
)

/**
 * 将 axios 原始错误归一化为 ApiError（统一错误形态供业务层消费）。
 *
 * 归一化规则：
 *  - 无 response（超时 / 断网）：status=0，超时给超时提示，否则网络提示
 *  - 5xx：优先用错误码映射，兜底用 SERVER_ERROR_MESSAGE
 *  - 其他：优先用错误码映射，兜底用后端 message
 */
function normalizeError(error: unknown): ApiError {
  if (axios.isAxiosError(error)) {
    // 无 response：超时或断网
    if (!error.response) {
      const message = error.code === 'ECONNABORTED' ? TIMEOUT_ERROR_MESSAGE : NETWORK_ERROR_MESSAGE
      return new ApiError({ status: 0, message })
    }

    const { status, data } = error.response
    const body = (data ?? {}) as Partial<ErrorResponse>
    const message =
      status >= 500
        ? getErrorMessage(body.error_code, SERVER_ERROR_MESSAGE)
        : getErrorMessage(body.error_code, body.message)
    return new ApiError({
      status,
      code: body.error_code ?? null,
      message,
      details: body.details,
    })
  }

  // 非 axios 错误（如代码抛出的原生 Error）
  if (error instanceof Error) {
    return new ApiError({ status: 0, message: error.message })
  }
  return new ApiError({ status: 0, message: SERVER_ERROR_MESSAGE })
}

export { api }
export default api
