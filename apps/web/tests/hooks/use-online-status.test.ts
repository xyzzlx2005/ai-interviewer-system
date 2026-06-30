/**
 * useOnlineStatus 单元测试（hooks/use-online-status.ts 的网络状态检测 + 失败队列）
 *
 * 覆盖范围（宪法 A-03 降级策略）：
 *  - 初始在线状态 / offline 事件 / online 事件 / 页面加载即断网
 *  - 失败队列 flush / 队列上限 10 FIFO / 重复 offline 不叠加 Toast
 *
 * Mock 策略：
 *  - vi.mock('sonner')：全模块 mock，error 返回固定 toastId 便于验证 dismiss
 *  - renderHook + act from @testing-library/react：渲染 hook 并同步 React 状态更新
 *  - window.dispatchEvent(new Event('offline' | 'online'))：触发事件，需 act() 包裹
 *  - failedQueue 是模块级单例：beforeEach 通过 render + online 事件 flush 清空残留
 *
 * 注意：failedQueue 不是导出的，无法直接重置；通过触发 online 事件间接 flush。
 * React 19 的 setState 异步，dispatchEvent 触发的状态更新必须用 act() 包裹，
 * 否则 result.current 不会同步反映新状态。
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { renderHook, act } from '@testing-library/react'

// 全模块 mock sonner：避免真实 toast 渲染到 DOM
// toast.error 返回固定 toastId，便于验证 online 时 dismiss 被传入正确 id
vi.mock('sonner', () => ({
  toast: {
    error: vi.fn().mockReturnValue('offline-toast-id'),
    success: vi.fn(),
    dismiss: vi.fn(),
  },
}))

import { toast } from 'sonner'
import { useOnlineStatus, enqueueFailedRequest } from '@/hooks/use-online-status'

const mockedToast = vi.mocked(toast)

/** 控制 navigator.onLine */
function setOnline(online: boolean): void {
  Object.defineProperty(navigator, 'onLine', {
    configurable: true,
    value: online,
    writable: true,
  })
}

describe('useOnlineStatus', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setOnline(true)
    // 清空模块级 failedQueue 单例残留：
    // 1. render hook 挂载 online/offline 监听
    // 2. dispatch online 事件触发 flushFailedQueue 清空队列（act 包裹同步状态）
    // 3. clearAllMocks 清除 flush 过程中产生的 toast 调用
    // 4. unmount 移除监听，避免影响后续测试
    const { unmount } = renderHook(() => useOnlineStatus())
    act(() => {
      window.dispatchEvent(new Event('online'))
    })
    vi.clearAllMocks()
    unmount()
  })

  it('初始在线状态：默认 isOnline === true', () => {
    setOnline(true)
    const { result } = renderHook(() => useOnlineStatus())

    expect(result.current.isOnline).toBe(true)
    expect(mockedToast.error).not.toHaveBeenCalled()
  })

  it('offline 事件触发：isOnline === false，Toast.error 被调用并持久化', () => {
    const { result } = renderHook(() => useOnlineStatus())

    act(() => {
      window.dispatchEvent(new Event('offline'))
    })

    expect(result.current.isOnline).toBe(false)
    expect(mockedToast.error).toHaveBeenCalledTimes(1)
    expect(mockedToast.error).toHaveBeenCalledWith('网络已断开，请检查网络连接', {
      duration: Infinity,
    })
  })

  it('online 事件触发：isOnline === true，Toast.success 被调用 + dismiss 之前 toastId', () => {
    const { result } = renderHook(() => useOnlineStatus())

    // 先 offline 产生 toastId
    act(() => {
      window.dispatchEvent(new Event('offline'))
    })
    // 再 online 恢复
    act(() => {
      window.dispatchEvent(new Event('online'))
    })

    expect(result.current.isOnline).toBe(true)
    // dismiss 应传入 offline 时返回的 toastId
    expect(mockedToast.dismiss).toHaveBeenCalledWith('offline-toast-id')
    expect(mockedToast.success).toHaveBeenCalledWith('网络已恢复', {
      duration: 2000,
    })
  })

  it('页面加载即断网：挂载时 navigator.onLine === false，立即触发 Toast.error', () => {
    setOnline(false)

    const { result } = renderHook(() => useOnlineStatus())

    expect(result.current.isOnline).toBe(false)
    // 挂载时检测到离线，立即展示持久 Toast（无需等待 offline 事件）
    expect(mockedToast.error).toHaveBeenCalledTimes(1)
    expect(mockedToast.error).toHaveBeenCalledWith('网络已断开，请检查网络连接', {
      duration: Infinity,
    })
  })

  it('失败队列 flush：offline 时入队 GET 重试，online 事件后队列被清空并执行重试', async () => {
    const retryFn = vi.fn().mockResolvedValue('ok')
    const { result } = renderHook(() => useOnlineStatus())

    enqueueFailedRequest(retryFn)
    // 触发 online 事件 flush 队列（async act 等待 flush 内 retry().catch 微任务完成）
    await act(async () => {
      window.dispatchEvent(new Event('online'))
    })

    expect(result.current.isOnline).toBe(true)
    // flush 已在 act 内执行，retryFn 应被调用 1 次
    expect(retryFn).toHaveBeenCalledTimes(1)
  })

  it('队列上限 10：入队 11 个，第 1 个被淘汰（FIFO）', async () => {
    const fns = Array.from({ length: 11 }, (_, i) => vi.fn().mockResolvedValue(`result-${i}`))
    const { unmount } = renderHook(() => useOnlineStatus())

    // 入队 11 个，超过上限 10，第 1 个应被 shift 淘汰
    fns.forEach((fn) => enqueueFailedRequest(fn))
    // 触发 online 事件 flush（async act 等待所有 retry 微任务完成）
    await act(async () => {
      window.dispatchEvent(new Event('online'))
    })

    // 第 1 个（index 0）被淘汰，未执行
    expect(fns[0]).not.toHaveBeenCalled()
    // 第 2-11 个（index 1-10）共 10 个被执行
    fns.slice(1).forEach((fn) => expect(fn).toHaveBeenCalledTimes(1))
    unmount()
  })

  it('重复 offline 事件不叠加 Toast：连续 2 次 offline 事件，Toast.error 只调用 1 次', () => {
    renderHook(() => useOnlineStatus())

    act(() => {
      window.dispatchEvent(new Event('offline'))
    })
    act(() => {
      window.dispatchEvent(new Event('offline'))
    })

    // toastIdRef 已持有 toastId，第二次 offline 不重复创建
    expect(mockedToast.error).toHaveBeenCalledTimes(1)
  })
})
