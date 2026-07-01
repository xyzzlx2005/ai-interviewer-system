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
import type { AxiosRequestConfig, AxiosResponse } from 'axios'

import { enqueueFailedRequest } from '@/hooks/use-online-status'
import { setToken } from '@/lib/auth'
import { getAuthToken, setAuthToken } from '@/lib/auth-token'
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
  const token = getAuthToken()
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
      setAuthToken(newToken)
      window.dispatchEvent(
        new CustomEvent<TokenRefreshDetail>(AUTH_EVENTS.tokenRefresh, {
          detail: { token: newToken },
        }),
      )
    }
    return response
  },
  (error) => {
    // 请求被取消（axios ERR_CANCELED）：原样抛出，不归一化为 ApiError，
    // 供 withRetry 识别后不重试（保持 normalizeError 现有转换逻辑不变）
    if (axios.isCancel(error)) {
      return Promise.reject(error)
    }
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

// ── 网络降级：离线检测 + 指数退避重试（Req-5） ─────────────────

/** 重试退避基数（毫秒）：1s → 2s → 4s */
const RETRY_BASE_DELAY_MS = 1000
/** 重试抖动范围（±毫秒），避免客户端同步重试雪崩 */
const RETRY_JITTER_MS = 100
/** 默认最大重试次数（GET 请求，attempt=0 为首次请求） */
const DEFAULT_MAX_RETRIES = 3

/**
 * 离线错误：navigator.onLine === false 时由 withRetry 抛出，不发请求。
 *
 * 与 ApiError 区分：调用方可据此跳过 error 态切换（如 InterviewPage 保持当前题目可见，
 * 由并行 Agent 在 InterviewPage 内通过 `err instanceof OfflineError` 识别）。
 */
export class OfflineError extends Error {
  constructor(message = '网络已断开，请检查网络连接') {
    super(message)
    this.name = 'OfflineError'
  }
}

/** withRetry 配置 */
interface WithRetryOptions {
  /** HTTP 方法：仅 GET 自动重试，POST/PUT/DELETE 不重试（避免重复创建） */
  method: 'GET' | 'POST' | 'PUT' | 'DELETE'
  /** 最大重试次数（默认 3） */
  maxRetries?: number
}

/** 指数退避延迟：base * 2^attempt ± jitter（attempt=0→1s, 1→2s, 2→4s） */
function getRetryDelay(attempt: number): number {
  const base = RETRY_BASE_DELAY_MS * 2 ** attempt
  const jitter = (Math.random() * 2 - 1) * RETRY_JITTER_MS
  return Math.max(0, base + jitter)
}

/** setTimeout 的 Promise 包装 */
function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

/**
 * 判断错误是否可重试。
 *
 * 可重试：网络错误（status=0 非取消）/ 超时 / 5xx 服务端错误。
 * 不重试：4xx 客户端错误、请求被取消、OfflineError、未知错误。
 */
function isRetryableError(error: unknown): boolean {
  if (error instanceof OfflineError) return false
  if (axios.isCancel(error)) return false
  if (error instanceof ApiError) {
    if (error.status >= 500) return true
    if (error.status >= 400 && error.status < 500) return false
    // status === 0：网络错误 / 超时（非取消）
    return true
  }
  // 未知错误类型：保守不重试
  return false
}

/**
 * withRetry — 请求重试高阶函数（Req-5 子任务 5.1）。
 *
 * 策略：
 *  - 离线（navigator.onLine === false）：直接抛 OfflineError，不发请求；
 *    GET 请求入队 failedQueue，待 online 事件自动重试（上限 10）。
 *  - 非幂等请求（POST/PUT/DELETE）：不重试，直接执行 fn。
 *  - GET 请求：指数退避重试 maxRetries 次（默认 3，间隔 1s/2s/4s ±100ms），
 *    仅对网络错误/超时/5xx 重试；4xx/取消/OfflineError 立即抛出。
 *  - GET 重试耗尽：入队 failedQueue，待 online 事件重试（best-effort）。
 *
 * 日志脱敏（宪法 P-07）：仅记录错误类型与重试计数，不打印请求体 / URL 参数。
 *
 * @param fn      返回 Promise 的无参函数（通常为 `() => api.get(url, config)`）
 * @param options 方法与重试次数配置
 */
export async function withRetry<T>(fn: () => Promise<T>, options: WithRetryOptions): Promise<T> {
  const { method, maxRetries = DEFAULT_MAX_RETRIES } = options

  // 离线拦截：不发请求，直接抛 OfflineError
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    // GET 入队等待恢复重试；POST/PUT/DELETE 不入队（避免重复创建资源）
    if (method === 'GET') {
      enqueueFailedRequest(() => fn())
    }
    throw new OfflineError()
  }

  // 非幂等请求：不重试，直接执行
  if (method !== 'GET') {
    return fn()
  }

  // GET 请求：指数退避重试（attempt=0 为首次请求，1..maxRetries 为重试）
  let lastError: unknown
  for (let attempt = 0; attempt <= maxRetries; attempt += 1) {
    try {
      return await fn()
    } catch (error) {
      lastError = error

      // 不可重试错误：立即抛出（4xx / 取消 / OfflineError / 未知）
      if (!isRetryableError(error)) {
        throw error
      }

      // 已达最大重试次数：跳出，入队等待 online 事件
      if (attempt === maxRetries) {
        break
      }

      // warn 级别日志：仅错误类型 + 重试计数（宪法 P-07，不打印敏感数据）
      const errName = error instanceof Error ? error.name : 'Unknown'
      console.warn(
        `[api] GET 请求失败，第 ${attempt + 1}/${maxRetries} 次重试，错误类型：${errName}`,
      )

      await delay(getRetryDelay(attempt))
    }
  }

  // 重试耗尽：GET 入队等待 online 事件重试（best-effort，结果不再回投原调用方）
  enqueueFailedRequest(() => fn())
  throw lastError
}

// ── 包装 api.get 注入 withRetry（不修改各 service 文件） ────────
// 保留原始 get 引用（绑定 this），覆盖后所有现有 `api.get(...)` 调用自动获得
// 离线检测 + 指数退避重试能力。POST/PUT/DELETE 由各 service 直接调用原方法，不受影响。
const originalGet = api.get.bind(api) as <T>(
  url: string,
  config?: AxiosRequestConfig,
) => Promise<AxiosResponse<T>>

api.get = ((url: string, config?: AxiosRequestConfig): Promise<AxiosResponse<unknown>> =>
  withRetry(() => originalGet<unknown>(url, config), {
    method: 'GET',
  })) as typeof api.get

export { api }
export default api
