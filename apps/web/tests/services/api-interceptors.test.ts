/**
 * api.ts 拦截器 + normalizeError + api.get 包装 单元测试
 *
 * 覆盖范围（补充 api.test.ts 的 withRetry 之外，让 api.ts 整体覆盖率达 80%+）：
 *  - 请求拦截器：Token 附加 / 无 Token 不附加
 *  - 响应拦截器 onFulfilled：滑动续期（x-new-token → setToken + dispatchEvent）/ 无续期直接返回
 *  - 响应拦截器 onRejected：cancel 不归一化 / normalizeError 全分支 / 401 事件 / skipAuthRedirect
 *  - normalizeError：无 response 超时 / 无 response 网络错误 / 5xx / 4xx 已知码 / 4xx 未知码兜底 / 非 axios error
 *  - api.get 包装：调用 api.get 触发 withRetry + originalGet
 *
 * Mock 策略（三个关键点）：
 *  1. vi.hoisted 声明 mockInstance + methodMocks：使 vi.mock('axios') 工厂内可访问
 *     （vi.mock 工厂被提升到文件顶部，普通 const 声明此时处于 TDZ）
 *  2. vi.mock('axios') 必须覆盖 default 导出的 create（而非命名导出 create）：
 *     `import axios from 'axios'` 取的是 default，其 .create 才是 api.ts 调用的方法
 *  3. methodMocks 单独保存方法引用：api.ts 加载时 `api.get = withRetry包装` 会覆盖
 *     mockInstance.get，但 originalGet = api.get.bind(api) 在覆盖前已捕获原始 vi.fn()；
 *     methodMocks.get 始终指向该原始 vi.fn()，供测试 mockReturnValue/assertCalled
 *
 * 设计取舍：normalizeError 是私有函数未导出，但响应拦截器调用它；通过直接调用拦截器
 * onRejected 间接覆盖 normalizeError 全分支，无需修改源码导出。
 */
import { describe, it, expect, vi, beforeAll, beforeEach } from 'vitest'
import type { AxiosResponse, InternalAxiosRequestConfig } from 'axios'

// ── vi.hoisted：声明 mockInstance + methodMocks（vi.mock 工厂提升后可访问） ──
const { mockInstance, methodMocks } = vi.hoisted(() => {
  const methodMocks = {
    get: vi.fn(),
    post: vi.fn(),
    put: vi.fn(),
    delete: vi.fn(),
  }
  const mockInstance = {
    ...methodMocks,
    interceptors: {
      request: { use: vi.fn() },
      response: { use: vi.fn() },
    },
  }
  return { mockInstance, methodMocks }
})

vi.mock('axios', async (importOriginal) => {
  const actual = await importOriginal<typeof import('axios')>()
  // 关键：`import axios from 'axios'` 取的是 default 导出（actual.default），
  // 其 .create 才是 api.ts 调用的方法；仅覆盖命名导出 create 不影响 default.create。
  // 故需在 default 上覆盖 create，并保留 isCancel/isAxiosError/CanceledError/AxiosError 等静态成员。
  const mockedDefault = {
    ...actual.default,
    create: vi.fn(() => mockInstance),
  } as typeof actual.default
  return {
    ...actual,
    default: mockedDefault,
    create: vi.fn(() => mockInstance),
  }
})

vi.mock('@/lib/auth', () => ({
  getToken: vi.fn(),
  setToken: vi.fn(),
}))

vi.mock('@/lib/auth-token', () => ({
  getAuthToken: vi.fn(),
  setAuthToken: vi.fn(),
}))

vi.mock('@/hooks/use-online-status', () => ({
  enqueueFailedRequest: vi.fn(),
}))

import axios from 'axios'
import { api, ApiError, AUTH_EVENTS, TOKEN_REFRESH_HEADER } from '@/services/api'
import { getToken, setToken } from '@/lib/auth'
import { getAuthToken, setAuthToken } from '@/lib/auth-token'
import {
  NETWORK_ERROR_MESSAGE,
  SERVER_ERROR_MESSAGE,
  TIMEOUT_ERROR_MESSAGE,
} from '@/lib/errorCodes'

const mockedGetToken = vi.mocked(getToken)
const mockedSetToken = vi.mocked(setToken)
const mockedGetAuthToken = vi.mocked(getAuthToken)
const mockedSetAuthToken = vi.mocked(setAuthToken)

type RequestInterceptor = (
  config: InternalAxiosRequestConfig,
) => InternalAxiosRequestConfig | Promise<InternalAxiosRequestConfig>
type ResponseFulfilled = (response: AxiosResponse) => AxiosResponse | Promise<AxiosResponse>
type ResponseRejected = (error: unknown) => unknown

// ── beforeAll 提取拦截器：模块加载时注册一次，后续 mockReset 不影响提取结果 ─
let requestInterceptor: RequestInterceptor
let responseFulfilled: ResponseFulfilled
let responseRejected: ResponseRejected

beforeAll(() => {
  const reqCalls = mockInstance.interceptors.request.use.mock.calls as unknown as Array<
    [RequestInterceptor]
  >
  requestInterceptor = reqCalls[0][0]

  const resCalls = mockInstance.interceptors.response.use.mock.calls as unknown as Array<
    [ResponseFulfilled, ResponseRejected]
  >
  ;[responseFulfilled, responseRejected] = resCalls[0]
})

/**
 * 构造 axios 错误（用真实 AxiosError 构造器，保证 axios.isAxiosError 识别为 true）。
 *
 * 不用手拼对象：真实 isAxiosError 在某些版本会校验原型链，用 new axios.AxiosError 最稳妥。
 * config 通过 unknown 中转断言（仅携带 skipAuthRedirect 标记）。
 */
function makeAxiosError(opts: {
  response?: { status: number; data?: unknown }
  code?: string
  config?: { skipAuthRedirect?: boolean }
}): axios.AxiosError {
  return new axios.AxiosError(
    'request failed',
    opts.code,
    opts.config as unknown as InternalAxiosRequestConfig,
    undefined,
    opts.response as unknown as AxiosResponse,
  )
}

/** 构造带 headers.set 的请求 config（请求拦截器调用 config.headers.set） */
function makeRequestConfig(): InternalAxiosRequestConfig {
  return {
    headers: {
      set: vi.fn(),
    },
  } as unknown as InternalAxiosRequestConfig
}

/**
 * 捕获 onRejected 返回的 rejection，附加 noop catch 防 Node 标记 unhandled。
 *
 * 与 api.test.ts 的 rejectOnce 同理：onRejected 返回 Promise.reject(normalized)，
 * 在 expect(...).rejects 注册 handler 前可能被 Node 微任务检查点标记 unhandled。
 */
function captureRejection(p: unknown): Promise<unknown> {
  const promise = p as Promise<unknown>
  if (promise && typeof promise.catch === 'function') {
    promise.catch(() => {})
  }
  return promise
}

describe('api.ts 拦截器与 normalizeError', () => {
  beforeEach(() => {
    // 仅 reset methodMocks（原始 vi.fn() 引用，不受 api.ts 覆盖 mockInstance.get 影响）；
    // 不 reset interceptors.*.use，保留 beforeAll 已提取的拦截器可用
    mockedGetToken.mockReset()
    mockedSetToken.mockReset()
    mockedGetAuthToken.mockReset()
    mockedSetAuthToken.mockReset()
    methodMocks.get.mockReset()
    methodMocks.post.mockReset()
    methodMocks.put.mockReset()
    methodMocks.delete.mockReset()
  })

  // ── 请求拦截器 ─────────────────────────────────────────────
  describe('请求拦截器', () => {
    it('有 Token 时附加 Authorization Bearer', async () => {
      mockedGetAuthToken.mockReturnValue('mock-token')
      const config = makeRequestConfig()

      const result = await requestInterceptor(config)

      expect(result).toBe(config)
      expect(config.headers?.set).toHaveBeenCalledWith('Authorization', 'Bearer mock-token')
    })

    it('无 Token 时不附加 Authorization', async () => {
      mockedGetAuthToken.mockReturnValue(null)
      const config = makeRequestConfig()

      await requestInterceptor(config)

      expect(config.headers?.set).not.toHaveBeenCalled()
    })
  })

  // ── 响应拦截器 onFulfilled（滑动续期） ───────────────────────
  describe('响应拦截器 onFulfilled（滑动续期）', () => {
    it('检测到 x-new-token 头：setToken + 派发 tokenRefresh 事件', async () => {
      const response = {
        headers: { [TOKEN_REFRESH_HEADER]: 'new-token-xyz' },
        data: {},
        status: 200,
      } as AxiosResponse

      const tokenHandler = vi.fn()
      window.addEventListener(AUTH_EVENTS.tokenRefresh, tokenHandler)

      const result = await responseFulfilled(response)

      expect(result).toBe(response)
      expect(mockedSetToken).toHaveBeenCalledWith('new-token-xyz')
      expect(mockedSetAuthToken).toHaveBeenCalledWith('new-token-xyz')
      expect(tokenHandler).toHaveBeenCalledTimes(1)
      const event = tokenHandler.mock.calls[0][0] as CustomEvent
      expect(event.detail).toEqual({ token: 'new-token-xyz' })

      window.removeEventListener(AUTH_EVENTS.tokenRefresh, tokenHandler)
    })

    it('无 x-new-token 头：直接返回 response，不续期', async () => {
      const response = {
        headers: {},
        data: {},
        status: 200,
      } as AxiosResponse

      const result = await responseFulfilled(response)

      expect(result).toBe(response)
      expect(mockedSetToken).not.toHaveBeenCalled()
      expect(mockedSetAuthToken).not.toHaveBeenCalled()
    })
  })

  // ── 响应拦截器 onRejected（cancel + 401 事件） ────────────────
  describe('响应拦截器 onRejected', () => {
    it('请求被取消（axios.isCancel=true）：原样 reject，不归一化为 ApiError', async () => {
      // isCancel 返回 true 时 onRejected 直接 return Promise.reject(error)，不走 normalizeError
      const cancelErr = new axios.CanceledError('request canceled')

      const promise = captureRejection(responseRejected(cancelErr))
      await expect(promise).rejects.toBe(cancelErr)
    })

    it('401 非 skipAuthRedirect：归一化为 ApiError 并派发 unauthorized 事件', async () => {
      const error = makeAxiosError({
        response: { status: 401, data: { error_code: 'AUTH_002', message: '登录状态无效' } },
      })

      const handler = vi.fn()
      window.addEventListener(AUTH_EVENTS.unauthorized, handler)

      const promise = captureRejection(responseRejected(error))
      await expect(promise).rejects.toMatchObject({
        status: 401,
        isUnauthorized: true,
      })
      expect(handler).toHaveBeenCalledTimes(1)

      window.removeEventListener(AUTH_EVENTS.unauthorized, handler)
    })

    it('401 + skipAuthRedirect=true：归一化但不派发 unauthorized 事件（登录接口豁免）', async () => {
      const error = makeAxiosError({
        response: { status: 401, data: { error_code: 'AUTH_004', message: '用户名或密码错误' } },
        config: { skipAuthRedirect: true },
      })

      const handler = vi.fn()
      window.addEventListener(AUTH_EVENTS.unauthorized, handler)

      const promise = captureRejection(responseRejected(error))
      await expect(promise).rejects.toMatchObject({ status: 401 })
      expect(handler).not.toHaveBeenCalled()

      window.removeEventListener(AUTH_EVENTS.unauthorized, handler)
    })
  })

  // ── normalizeError 全分支（通过 onRejected 间接覆盖） ──────────
  describe('normalizeError 错误归一化', () => {
    it('无 response + ECONNABORTED：status=0，超时提示', async () => {
      const error = makeAxiosError({ code: 'ECONNABORTED' })

      const promise = captureRejection(responseRejected(error))
      await expect(promise).rejects.toMatchObject({
        status: 0,
        message: TIMEOUT_ERROR_MESSAGE,
      })
    })

    it('无 response + 非超时：status=0，网络错误提示', async () => {
      const error = makeAxiosError({ code: 'ERR_NETWORK' })

      const promise = captureRejection(responseRejected(error))
      await expect(promise).rejects.toMatchObject({
        status: 0,
        message: NETWORK_ERROR_MESSAGE,
      })
    })

    it('5xx 无 error_code：status=503，服务端错误提示（走兜底）', async () => {
      const error = makeAxiosError({
        response: { status: 503, data: { message: 'internal error' } },
      })

      const promise = captureRejection(responseRejected(error))
      await expect(promise).rejects.toMatchObject({
        status: 503,
        message: SERVER_ERROR_MESSAGE,
      })
    })

    it('5xx + 已知 error_code（SERVER_002）：status=503，错误码映射提示', async () => {
      const error = makeAxiosError({
        response: { status: 503, data: { error_code: 'SERVER_002', message: 'fallback' } },
      })

      const promise = captureRejection(responseRejected(error))
      await expect(promise).rejects.toMatchObject({
        status: 503,
        code: 'SERVER_002',
        message: '服务暂时不可用，请稍后重试',
      })
    })

    it('4xx + 已知 error_code（PARAM_001）：status=400，错误码映射提示', async () => {
      const error = makeAxiosError({
        response: { status: 400, data: { error_code: 'PARAM_001', message: 'fallback' } },
      })

      const promise = captureRejection(responseRejected(error))
      await expect(promise).rejects.toMatchObject({
        status: 400,
        code: 'PARAM_001',
        message: '请填写所有必填字段',
      })
    })

    it('4xx + 未知 error_code：status=400，兜底用后端 message', async () => {
      const error = makeAxiosError({
        response: { status: 400, data: { error_code: 'UNKNOWN_CODE', message: '后端自定义提示' } },
      })

      const promise = captureRejection(responseRejected(error))
      await expect(promise).rejects.toMatchObject({
        status: 400,
        message: '后端自定义提示',
      })
    })

    it('4xx + 无 error_code + 无 message：status=400，默认错误提示', async () => {
      const error = makeAxiosError({ response: { status: 400, data: {} } })

      const promise = captureRejection(responseRejected(error))
      await expect(promise).rejects.toMatchObject({
        status: 400,
        message: '操作失败，请稍后重试',
      })
    })

    it('非 axios error（原生 Error）：status=0，用 error.message', async () => {
      const error = new Error('native error')

      const promise = captureRejection(responseRejected(error))
      await expect(promise).rejects.toMatchObject({
        status: 0,
        message: 'native error',
      })
    })

    it('非 axios error 且非 Error 实例（如字符串）：status=0，服务端错误兜底', async () => {
      const promise = captureRejection(responseRejected('something went wrong'))
      await expect(promise).rejects.toMatchObject({
        status: 0,
        message: SERVER_ERROR_MESSAGE,
      })
    })
  })

  // ── api.get 包装（withRetry 注入） ──────────────────────────
  describe('api.get 包装', () => {
    it('调用 api.get 触发 withRetry 包装的 originalGet（在线成功路径）', async () => {
      // methodMocks.get 是 originalGet 绑定源（api.ts 加载时捕获，覆盖 mockInstance.get 前的 vi.fn()）
      const mockResponse = { data: { ok: true }, status: 200 } as AxiosResponse
      methodMocks.get.mockResolvedValueOnce(mockResponse)

      const result = await api.get('/test-url')

      expect(result).toBe(mockResponse)
      // originalGet 内部调用 methodMocks.get（被 withRetry 包裹的 fn）
      expect(methodMocks.get).toHaveBeenCalledTimes(1)
      expect(methodMocks.get).toHaveBeenCalledWith('/test-url', undefined)
    })
  })

  // ── ApiError 类 ─────────────────────────────────────────────
  describe('ApiError', () => {
    it('isUnauthorized 仅在 status===401 时为 true', () => {
      const e401 = new ApiError({ status: 401, message: 'unauthorized' })
      const e403 = new ApiError({ status: 403, message: 'forbidden' })
      const e500 = new ApiError({ status: 500, message: 'server' })
      const e0 = new ApiError({ status: 0, message: 'network' })

      expect(e401.isUnauthorized).toBe(true)
      expect(e403.isUnauthorized).toBe(false)
      expect(e500.isUnauthorized).toBe(false)
      expect(e0.isUnauthorized).toBe(false)
    })

    it('code 默认为 null，details 可选，name 为 ApiError', () => {
      const err = new ApiError({ status: 400, message: 'bad' })
      expect(err.code).toBeNull()
      expect(err.details).toBeUndefined()
      expect(err.name).toBe('ApiError')
    })
  })
})
