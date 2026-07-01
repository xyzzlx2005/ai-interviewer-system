import { useEffect, useRef, useCallback } from 'react'

/**
 * 防抖函数 Hook。
 *
 * 在 delay 毫秒内多次调用，只执行最后一次。
 * 提供 cancel（取消待执行）和 flush（立即执行）方法。
 *
 * @param fn    需要防抖的函数
 * @param delay 防抖延迟（毫秒）
 */
export function useDebouncedFn<T extends (...args: unknown[]) => unknown>(fn: T, delay: number) {
  const fnRef = useRef(fn)
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => {
    fnRef.current = fn
  }, [fn])

  const debouncedFn = useCallback(
    (...args: Parameters<T>) => {
      if (timerRef.current) {
        clearTimeout(timerRef.current)
      }
      timerRef.current = setTimeout(() => {
        timerRef.current = null
        fnRef.current(...args)
      }, delay)
    },
    [delay],
  )

  /** 取消待执行的调用 */
  const cancel = useCallback(() => {
    if (timerRef.current) {
      clearTimeout(timerRef.current)
      timerRef.current = null
    }
  }, [])

  /** 立即执行（如果有待执行的） */
  const flush = useCallback(() => {
    if (timerRef.current) {
      clearTimeout(timerRef.current)
      timerRef.current = null
      fnRef.current()
    }
  }, [])

  useEffect(() => {
    return () => {
      if (timerRef.current) {
        clearTimeout(timerRef.current)
      }
    }
  }, [])

  return { debouncedFn, cancel, flush }
}
