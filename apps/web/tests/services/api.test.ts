/**
 * withRetry 单元测试（services/api.ts 的网络降级核心）
 *
 * 覆盖范围（宪法 A-03 降级策略 + T-01 接口覆盖率）：
 *  - GET 成功首次 / 网络错误重试 / 5xx 重试 / 重试耗尽入队
 *  - 4xx 不重试 / POST 不重试 / 离线拦截 / 退避间隔 / 请求取消不重试
 *
 * Mock 策略：
 *  - vi.mock('@/hooks/use-online-status')：隔离 enqueueFailedRequest 模块单例
 *  - Object.defineProperty(navigator, 'onLine')：控制在线状态
 *  - vi.useFakeTimers() + advanceTimersByTimeAsync：精确控制退避延迟
 *  - vi.spyOn(Math, 'random').mockReturnValue(0.5)：消除 ±100ms 抖动（jitter=0）
 *
 * 不实际调用 axios：fn 作为 vi.fn() 直接注入 withRetry，验证重试调度逻辑。
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import axios from 'axios'
import { withRetry, ApiError, OfflineError } from '@/services/api'

// 隔离 failedQueue 模块单例：mock enqueueFailedRequest 避免污染真实队列
vi.mock('@/hooks/use-online-status', () => ({
  enqueueFailedRequest: vi.fn(),
}))

import { enqueueFailedRequest } from '@/hooks/use-online-status'

const mockedEnqueue = vi.mocked(enqueueFailedRequest)

/** 控制 navigator.onLine（jsdom 默认 onLine=true，且为只读 getter，需 defineProperty 覆盖） */
function setOnline(online: boolean): void {
  Object.defineProperty(navigator, 'onLine', {
    configurable: true,
    value: online,
    writable: true,
  })
}

/**
 * 构造一个 rejected promise 并附加 noop catch。
 *
 * 必要性：fake timers 下 Node.js 的 unhandled rejection 检测与 await handler 注册
 * 存在时序竞争 —— mockRejectedValue 立即返回 Promise.reject，而 withRetry 的 await
 * 在微任务中注册 handler，Node 可能在 handler 注册前就标记为 unhandled（虽最终被
 * handled，但 vitest 仍报 error）。
 *
 * 原理：同一 promise 可挂多个 handler，附加 noop catch 后 Node 检测时已有 handler，
 * 不报 unhandled；withRetry 的 await catch 仍能正常捕获（handler 互不消耗）。
 * 不影响测试对重试次数与错误传播的验证。
 */
function rejectOnce<T>(error: unknown): Promise<T> {
  const p = Promise.reject(error) as Promise<T>
  p.catch(() => {})
  return p
}

describe('withRetry', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setOnline(true)
  })

  afterEach(() => {
    // 还原 Math.random spy + 真实定时器，避免污染后续测试
    vi.useRealTimers()
    vi.restoreAllMocks()
  })

  it('GET 成功首次：不重试，直接返回结果', async () => {
    const fn = vi.fn().mockResolvedValue('ok')

    const result = await withRetry(fn, { method: 'GET' })

    expect(result).toBe('ok')
    expect(fn).toHaveBeenCalledTimes(1)
    expect(mockedEnqueue).not.toHaveBeenCalled()
  })

  it('GET 网络错误重试成功：第 1 次抛网络错误，第 2 次成功，验证重试 1 次', async () => {
    vi.useFakeTimers()
    // jitter = (0.5 * 2 - 1) * 100 = 0，退避精确为 1000ms
    vi.spyOn(Math, 'random').mockReturnValue(0.5)

    const networkErr = new ApiError({ status: 0, message: 'network' })
    const fn = vi
      .fn<() => Promise<string>>()
      .mockImplementationOnce(() => rejectOnce<string>(networkErr))
      .mockResolvedValueOnce('recovered')

    const promise = withRetry(fn, { method: 'GET' })
    // 推进 1s 退避，触发第 2 次尝试
    await vi.advanceTimersByTimeAsync(1000)

    const result = await promise
    expect(result).toBe('recovered')
    expect(fn).toHaveBeenCalledTimes(2)
    expect(mockedEnqueue).not.toHaveBeenCalled()
  })

  it('GET 5xx 重试成功：第 1 次返回 503，第 2 次成功', async () => {
    vi.useFakeTimers()
    vi.spyOn(Math, 'random').mockReturnValue(0.5)

    const serverErr = new ApiError({ status: 503, message: 'server' })
    const fn = vi
      .fn<() => Promise<string>>()
      .mockImplementationOnce(() => rejectOnce<string>(serverErr))
      .mockResolvedValueOnce('ok')

    const promise = withRetry(fn, { method: 'GET' })
    await vi.advanceTimersByTimeAsync(1000)

    const result = await promise
    expect(result).toBe('ok')
    expect(fn).toHaveBeenCalledTimes(2)
  })

  it('GET 重试耗尽：3 次都失败，验证抛出最后错误 + GET 入队', async () => {
    vi.useFakeTimers()
    vi.spyOn(Math, 'random').mockReturnValue(0.5)

    const err = new ApiError({ status: 0, message: 'network' })
    const fn = vi.fn().mockImplementation(() => rejectOnce(err))

    const promise = withRetry(fn, { method: 'GET', maxRetries: 3 })
    // 防 withRetry 最终 rejection 在 expect 处理前被 Node 标记 unhandled：
    // 同步附加 noop handler，expect(promise).rejects 仍能二次接收
    promise.catch(() => {})
    // 依次推进 1s / 2s / 4s 触发 3 次重试
    await vi.advanceTimersByTimeAsync(1000)
    await vi.advanceTimersByTimeAsync(2000)
    await vi.advanceTimersByTimeAsync(4000)

    await expect(promise).rejects.toThrow('network')
    // attempt 0（首次）+ attempt 1/2/3（3 次重试）= 4 次
    expect(fn).toHaveBeenCalledTimes(4)
    // 重试耗尽后 GET 入队等待 online 事件
    expect(mockedEnqueue).toHaveBeenCalledTimes(1)
  })

  it('GET 4xx 不重试：返回 400，立即抛出，不重试', async () => {
    const clientErr = new ApiError({ status: 400, message: 'bad request' })
    const fn = vi.fn().mockRejectedValue(clientErr)

    await expect(withRetry(fn, { method: 'GET' })).rejects.toThrow('bad request')
    expect(fn).toHaveBeenCalledTimes(1)
    expect(mockedEnqueue).not.toHaveBeenCalled()
  })

  it('POST 不重试：POST 失败，立即抛出，不重试', async () => {
    const err = new ApiError({ status: 503, message: 'server' })
    const fn = vi.fn().mockRejectedValue(err)

    await expect(withRetry(fn, { method: 'POST' })).rejects.toThrow('server')
    expect(fn).toHaveBeenCalledTimes(1)
    expect(mockedEnqueue).not.toHaveBeenCalled()
  })

  it('离线拦截：navigator.onLine === false，抛 OfflineError，不发请求', async () => {
    setOnline(false)
    const fn = vi.fn().mockResolvedValue('ok')

    await expect(withRetry(fn, { method: 'GET' })).rejects.toBeInstanceOf(OfflineError)
    expect(fn).not.toHaveBeenCalled()
    // GET 离线时入队等待 online 事件重试
    expect(mockedEnqueue).toHaveBeenCalledTimes(1)
  })

  it('离线时 POST 不入队：抛 OfflineError，但 enqueueFailedRequest 不被调用', async () => {
    setOnline(false)
    const fn = vi.fn().mockResolvedValue('ok')

    await expect(withRetry(fn, { method: 'POST' })).rejects.toBeInstanceOf(OfflineError)
    expect(fn).not.toHaveBeenCalled()
    // POST/PUT/DELETE 不入队，避免重复创建资源
    expect(mockedEnqueue).not.toHaveBeenCalled()
  })

  it('退避间隔验证：1s / 2s / 4s 间隔（jitter=0）', async () => {
    vi.useFakeTimers()
    vi.spyOn(Math, 'random').mockReturnValue(0.5)

    const err = new ApiError({ status: 0, message: 'network' })
    const fn = vi.fn().mockImplementation(() => rejectOnce(err))

    const promise = withRetry(fn, { method: 'GET', maxRetries: 3 })
    // 防 withRetry 最终 rejection 在 expect 处理前被 Node 标记 unhandled
    promise.catch(() => {})

    // 初始微任务：attempt 0 执行并失败，注册 1s timer
    await vi.advanceTimersByTimeAsync(0)
    expect(fn).toHaveBeenCalledTimes(1)

    // 推进 999ms：1s 未到，attempt 1 不触发
    await vi.advanceTimersByTimeAsync(999)
    expect(fn).toHaveBeenCalledTimes(1)

    // 推进 1ms（累计 1000ms）：1s 到，attempt 1 触发并失败，注册 2s timer
    await vi.advanceTimersByTimeAsync(1)
    expect(fn).toHaveBeenCalledTimes(2)

    // 推进 1999ms：2s 未到
    await vi.advanceTimersByTimeAsync(1999)
    expect(fn).toHaveBeenCalledTimes(2)

    // 推进 1ms（累计 2000ms）：2s 到，attempt 2 触发，注册 4s timer
    await vi.advanceTimersByTimeAsync(1)
    expect(fn).toHaveBeenCalledTimes(3)

    // 推进 3999ms：4s 未到
    await vi.advanceTimersByTimeAsync(3999)
    expect(fn).toHaveBeenCalledTimes(3)

    // 推进 1ms（累计 4000ms）：4s 到，attempt 3 触发并失败，break
    await vi.advanceTimersByTimeAsync(1)
    expect(fn).toHaveBeenCalledTimes(4)

    await expect(promise).rejects.toThrow('network')
  })

  it('请求取消不重试：axios.isCancel 返回 true，不重试', async () => {
    // axios 1.x 的 CanceledError 携带 __CANCEL__ 标记，isCancel 识别后不重试
    const cancelErr = new axios.CanceledError('request canceled')
    const fn = vi.fn().mockRejectedValue(cancelErr)

    await expect(withRetry(fn, { method: 'GET' })).rejects.toBe(cancelErr)
    expect(fn).toHaveBeenCalledTimes(1)
    expect(mockedEnqueue).not.toHaveBeenCalled()
  })
})
