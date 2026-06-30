/**
 * useMicrophone — 浏览器麦克风采集 Hook
 *
 * 真源:
 *  - Req-1 子任务 1.1 麦克风采集与 VAD 语音活动检测
 *  - 宪法 P-08: 不存储原始录音文件,仅内存中持有 MediaStream
 *
 * 职责:
 *  - 封装 navigator.mediaDevices.getUserMedia({ audio: true })
 *  - 提供 start/stop 控制,暴露 stream/isActive/error 状态
 *  - 权限拒绝/无设备时设置中文 error,不抛未捕获异常
 *  - 卸载时自动停止所有 track,避免内存泄漏
 *
 * 设计取舍:
 *  - 使用 useRef 持有 MediaStream,避免 rerender 丢失引用(rerender-use-ref-transient-values)
 *  - error 在 start() 内部捕获并 setState,调用方通过 useEffect 监听 error 触发 toast
 *  - stop() 幂等,多次调用安全
 *  - start() 已激活时幂等返回,不重复申请权限
 *
 * 错误分类(DOMException name):
 *  - NotAllowedError / SecurityError → 权限拒绝
 *  - NotFoundError / OverconstrainedError → 无设备
 *  - NotReadableError → 设备被占用
 *  - 其他 → 通用失败
 */
import { useCallback, useEffect, useRef, useState } from 'react'

interface UseMicrophoneReturn {
  /** 当前麦克风流(未启动时为 null) */
  stream: MediaStream | null
  /** 是否正在采集 */
  isActive: boolean
  /** 错误信息(中文,未出错时为 null) */
  error: string | null
  /** 启动麦克风采集,失败时设置 error 不抛异常 */
  start: () => Promise<void>
  /** 停止麦克风采集(幂等) */
  stop: () => void
}

export function useMicrophone(): UseMicrophoneReturn {
  const [stream, setStream] = useState<MediaStream | null>(null)
  const [isActive, setIsActive] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // 可变资源引用(不触发渲染,避免 rerender 丢失)
  const streamRef = useRef<MediaStream | null>(null)

  const stop = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop())
      streamRef.current = null
    }
    setStream(null)
    setIsActive(false)
  }, [])

  const start = useCallback(async () => {
    // 已激活则幂等返回(避免重复申请权限)
    if (streamRef.current) return

    // 重置上次错误
    setError(null)

    // 设备 API 不可用(非 HTTPS / 旧浏览器)
    if (!navigator.mediaDevices?.getUserMedia) {
      setError('当前环境不支持麦克风采集')
      return
    }

    try {
      const mediaStream = await navigator.mediaDevices.getUserMedia({ audio: true })
      streamRef.current = mediaStream
      setStream(mediaStream)
      setIsActive(true)
    } catch (err) {
      if (err instanceof DOMException) {
        switch (err.name) {
          case 'NotAllowedError':
          case 'SecurityError':
            setError('请允许麦克风权限以使用语音输入')
            break
          case 'NotFoundError':
          case 'OverconstrainedError':
            setError('未检测到麦克风设备')
            break
          case 'NotReadableError':
            setError('麦克风被其他程序占用')
            break
          default:
            setError(`麦克风采集失败:${err.name}`)
        }
      } else {
        setError('麦克风采集失败')
      }
      // 兜底清理(确保无残留 track)
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop())
        streamRef.current = null
      }
      setIsActive(false)
    }
  }, [])

  // 卸载清理:停止所有 track,避免内存泄漏(宪法 P-08 + vercel 卸载清理副作用)
  useEffect(() => {
    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop())
        streamRef.current = null
      }
    }
  }, [])

  return { stream, isActive, error, start, stop }
}
