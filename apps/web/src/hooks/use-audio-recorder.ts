/**
 * useAudioRecorder — 音频片段录制 Hook（基于 MediaRecorder API）
 *
 * 真源:
 *  - Req-2 子任务 2.2 ASR 集成：VAD 检测到说话时录制，结束后返回 Blob 供 ASR 上传
 *  - 宪法 P-08: 不存储原始录音文件，仅内存中持有 chunks，Blob 消费后释放
 *  - 风格参考: use-microphone.ts / use-vad.ts（项目已有 Hook）
 *
 * 职责:
 *  - startRecording(stream) 创建 MediaRecorder，开始收集 chunks
 *  - stopRecording() 停止录制，合并 chunks 返回 Blob（等待 onstop 异步事件 resolve）
 *  - 首选 mimeType audio/webm，不支持时降级 audio/ogg，再不支持用浏览器默认
 *  - 卸载时自动停止录制、清空 chunks、resolve 挂起的 stopRecording promise
 *
 * 设计取舍:
 *  - useRef 持有 MediaRecorder/chunks/resolve 回调，避免 rerender 丢失引用
 *    (rerender-use-ref-transient-values)
 *  - onstop/ondataavailable 在 startRecording 创建时绑定一次；stopRecording 仅置
 *    resolve 回调并调用 recorder.stop()，职责清晰
 *  - startRecording 幂等：已在录制则先 null 旧 recorder 事件再 stop，
 *    避免旧 onstop 异步触发时误读新 chunks 的竞态
 *  - stopRecording 返回 Promise（onstop 异步触发），未录制/无数据时 resolve(null)
 *
 * 降级策略:
 *  - MediaRecorder 不可用（旧浏览器/非 HTTPS）→ startRecording 静默 no-op，
 *    stopRecording resolve(null)，调用方判定无 Blob 跳过 ASR
 */
import { useCallback, useEffect, useRef, useState } from 'react'

interface UseAudioRecorderReturn {
  /** 是否正在录制 */
  isRecording: boolean
  /** 开始录制（接收麦克风流，幂等：已在录制则先停止旧实例） */
  startRecording: (stream: MediaStream) => void
  /** 停止录制并返回合并后的 Blob（无数据/未录制时 resolve null） */
  stopRecording: () => Promise<Blob | null>
}

/** 候选 mimeType，按优先级降级（audio/webm → audio/ogg → 浏览器默认） */
const MIME_CANDIDATES = ['audio/webm', 'audio/ogg']

/** 选择浏览器支持的 mimeType，都不支持则返回 undefined（用浏览器默认） */
function pickMimeType(): string | undefined {
  if (typeof MediaRecorder === 'undefined') return undefined
  for (const type of MIME_CANDIDATES) {
    if (MediaRecorder.isTypeSupported(type)) return type
  }
  return undefined
}

export function useAudioRecorder(): UseAudioRecorderReturn {
  const [isRecording, setIsRecording] = useState(false)

  // 可变资源引用（不触发渲染，避免 rerender 丢失）
  const recorderRef = useRef<MediaRecorder | null>(null)
  const chunksRef = useRef<Blob[]>([])
  // stopRecording 的 resolve 回调引用（onstop 异步触发时取用）
  const resolveRef = useRef<((blob: Blob | null) => void) | null>(null)

  const startRecording = useCallback((stream: MediaStream) => {
    // 已在录制则先清理旧实例的事件再 stop，避免旧 onstop 异步触发时误读新 chunks（竞态防护）
    const prev = recorderRef.current
    if (prev && prev.state !== 'inactive') {
      prev.onstop = null
      prev.ondataavailable = null
      try {
        prev.stop()
      } catch {
        // 重复停止忽略
      }
    }

    // 重置 chunks（每段语音独立采集）
    chunksRef.current = []

    // MediaRecorder 不可用（旧浏览器/非 HTTPS），静默降级
    if (typeof MediaRecorder === 'undefined') {
      return
    }

    const mimeType = pickMimeType()
    const recorder = mimeType ? new MediaRecorder(stream, { mimeType }) : new MediaRecorder(stream)

    recorder.ondataavailable = (event: BlobEvent) => {
      if (event.data.size > 0) {
        chunksRef.current.push(event.data)
      }
    }

    recorder.onstop = () => {
      const chunks = chunksRef.current
      const blob = chunks.length > 0 ? new Blob(chunks, { type: recorder.mimeType }) : null
      chunksRef.current = []
      setIsRecording(false)
      const resolve = resolveRef.current
      if (resolve) {
        resolveRef.current = null
        resolve(blob)
      }
    }

    recorderRef.current = recorder
    recorder.start()
    setIsRecording(true)
  }, [])

  const stopRecording = useCallback((): Promise<Blob | null> => {
    return new Promise<Blob | null>((resolve) => {
      const recorder = recorderRef.current
      // 未录制或已停止 → 立即 resolve null（幂等）
      if (!recorder || recorder.state === 'inactive') {
        setIsRecording(false)
        resolve(null)
        return
      }
      resolveRef.current = resolve
      recorder.stop()
    })
  }, [])

  // 卸载清理：停止录制、清空 chunks、resolve 挂起的 stopRecording promise
  // （宪法 P-08 + vercel 卸载清理副作用，避免内存泄漏与挂起 promise）
  useEffect(() => {
    return () => {
      const recorder = recorderRef.current
      if (recorder && recorder.state !== 'inactive') {
        // 移除事件监听，避免卸载后 onstop 误触发 setState
        recorder.onstop = null
        recorder.ondataavailable = null
        try {
          recorder.stop()
        } catch {
          // 忽略
        }
      }
      recorderRef.current = null
      chunksRef.current = []
      // resolve 挂起的 stopRecording promise，避免调用方永久 await
      if (resolveRef.current) {
        const resolve = resolveRef.current
        resolveRef.current = null
        resolve(null)
      }
    }
  }, [])

  return { isRecording, startRecording, stopRecording }
}
