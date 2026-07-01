/**
 * useOnlineStatus — 全局网络在线状态检测 Hook（Req-5 子任务 5.4）
 *
 * 真源：
 *  - tasks-next.md §二 Req-5 网络降级基础设施
 *  - 宪法 P-07：日志不打印敏感数据
 *
 * 职责：
 *  - 监听 window online/offline 事件，暴露 isOnline 状态
 *  - 离线时触发持久 toast.error("网络已断开，请检查网络连接")，保存 toastId
 *  - 恢复时 toast.dismiss(toastId) + toast.success("网络已恢复", 2000ms)
 *  - 持有 failedQueue（上限 10，FIFO），网络恢复时依次重试最近的失败 GET 请求
 *  - 暴露 enqueueFailedRequest 供 services/api.ts 的 withRetry 在重试耗尽/离线时入队
 *
 * 设计取舍：
 *  - failedQueue 为模块级单例：多次调用 hook 共享同一份队列，避免重复挂载监听器。
 *    约定在 RootLayout 顶层调用一次即全局生效。
 *  - failedQueue 存储无参重试函数（闭包捕获原始请求参数），类型为 () => Promise<unknown>，
 *    不感知具体业务类型，保持通用。
 *  - 网络恢复时重试为 best-effort：原调用方的 Promise 已 reject，重试结果不再回投，
 *    仅用于触发请求（控制台证据 / 缓存刷新）。UI 自动刷新需各页面自行监听 online 事件。
 *  - 入队上限 10：FIFO 淘汰最旧，避免内存膨胀。
 *
 * 日志脱敏（宪法 P-07）：重试失败仅记录错误类型，不打印请求体 / URL 参数。
 */
import { useEffect, useRef, useState } from 'react'
import { toast } from 'sonner'

/** 离线持久 Toast 文案 */
const OFFLINE_MESSAGE = '网络已断开，请检查网络连接'
/** 在线恢复 Toast 文案 */
const ONLINE_MESSAGE = '网络已恢复'
/** 失败请求队列上限（FIFO 超出淘汰最旧） */
const MAX_FAILED_QUEUE_SIZE = 10
/** 在线恢复 Toast 持续时间（毫秒） */
const ONLINE_TOAST_DURATION = 2000

/** 失败请求重试函数类型（闭包捕获原始请求参数，无参返回 Promise） */
type RetryFn = () => Promise<unknown>

/** 模块级单例：失败请求重试队列（跨 hook 实例共享） */
const failedQueue: RetryFn[] = []

/**
 * 将失败请求入队，等待网络恢复时重试。
 *
 * 队列上限 10，FIFO 淘汰最旧。供 services/api.ts 的 withRetry 在以下场景调用：
 *  - GET 请求离线拦截时（待 online 事件重试）
 *  - GET 请求重试耗尽时（待 online 事件重试）
 * POST/PUT/DELETE 不入队（避免重复创建资源）。
 *
 * @param retry 无参重试函数（闭包捕获原始请求参数），返回 Promise
 */
export function enqueueFailedRequest(retry: RetryFn): void {
  if (failedQueue.length >= MAX_FAILED_QUEUE_SIZE) {
    failedQueue.shift()
  }
  failedQueue.push(retry)
}

/**
 * 清空失败请求队列（供测试环境使用）。
 *
 * 注意：仅用于测试隔离，生产代码不应调用。
 */
export function clearFailedQueue(): void {
  failedQueue.length = 0
}

/**
 * 网络恢复时依次重试队列中的失败 GET 请求（best-effort）。
 *
 * 重试结果不再回投原调用方（其 Promise 已 reject），仅触发请求；
 * 单次重试失败仅记录 warn，不再入队（避免无限循环）。
 */
function flushFailedQueue(): void {
  while (failedQueue.length > 0) {
    const retry = failedQueue.shift()
    if (retry) {
      retry().catch((err: unknown) => {
        // 仅记录错误类型（宪法 P-07，不打印敏感数据）
        const errName = err instanceof Error ? err.name : 'Unknown'
        console.warn('[online-status] 重试失败请求出错：', errName)
      })
    }
  }
}

interface UseOnlineStatusReturn {
  /** 当前是否在线 */
  isOnline: boolean
  /** 将失败 GET 请求入队（供 withRetry 调用） */
  enqueueFailedRequest: (retry: RetryFn) => void
  /** 清空失败请求队列（仅用于测试隔离） */
  clearFailedQueue: () => void
}

/**
 * 全局在线状态 Hook：在 RootLayout 顶层调用一次即可全局生效。
 *
 * 副作用：
 *  - 挂载 online/offline 事件监听
 *  - 挂载时若已离线（页面加载即断网，无 offline 事件触发），立即展示持久 Toast
 *  - 离线 → toast.error 持久提示（duration: Infinity，保存 toastId）
 *  - 恢复 → toast.dismiss(toastId) + toast.success + flushFailedQueue
 *
 * StrictMode 双挂载安全：toastIdRef 跨 effect 重建复用，重复 offline 不叠加 Toast。
 */
export function useOnlineStatus(): UseOnlineStatusReturn {
  const [isOnline, setIsOnline] = useState<boolean>(
    typeof navigator !== 'undefined' ? navigator.onLine : true,
  )
  // toastId 用 ref 持有，避免 rerender 丢失；StrictMode 双挂载复用同一 ref
  const toastIdRef = useRef<string | number | undefined>(undefined)

  useEffect(() => {
    // 挂载时若已离线（页面加载即断网，无 offline 事件触发），立即展示持久 Toast
    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      setIsOnline(false)
      if (toastIdRef.current === undefined) {
        toastIdRef.current = toast.error(OFFLINE_MESSAGE, { duration: Infinity })
      }
    }

    const handleOffline = (): void => {
      setIsOnline(false)
      // 仅在未展示时创建，避免重复 offline 事件叠加 Toast
      if (toastIdRef.current === undefined) {
        toastIdRef.current = toast.error(OFFLINE_MESSAGE, { duration: Infinity })
      }
    }

    const handleOnline = (): void => {
      setIsOnline(true)
      // 关闭离线持久 Toast
      if (toastIdRef.current !== undefined) {
        toast.dismiss(toastIdRef.current)
        toastIdRef.current = undefined
      }
      toast.success(ONLINE_MESSAGE, { duration: ONLINE_TOAST_DURATION })
      // 重试队列中的失败 GET 请求
      flushFailedQueue()
    }

    window.addEventListener('offline', handleOffline)
    window.addEventListener('online', handleOnline)

    return () => {
      window.removeEventListener('offline', handleOffline)
      window.removeEventListener('online', handleOnline)
    }
  }, [])

  return { isOnline, enqueueFailedRequest, clearFailedQueue }
}
