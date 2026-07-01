import { useCallback, useRef } from 'react'

/**
 * 管理 AbortController 的 Hook，用于组件卸载时取消异步请求。
 *
 * 替代 mountedRef 反模式：真正取消请求，而不是忽略结果。
 *
 * 使用方式：
 *   const { newController, abort } = useAbortController()
 *   const controller = newController() // 创建新的 controller（自动取消上一个）
 *   fetch(url, { signal: controller.signal })
 *   // 组件卸载时自动 abort
 */
export function useAbortController() {
  const controllerRef = useRef<AbortController | null>(null)

  /** 取消当前 controller */
  const abort = useCallback(() => {
    if (controllerRef.current) {
      controllerRef.current.abort()
      controllerRef.current = null
    }
  }, [])

  /** 创建新的 controller，自动取消上一个 */
  const newController = useCallback(() => {
    abort()
    controllerRef.current = new AbortController()
    return controllerRef.current
  }, [abort])

  return { newController, abort }
}
