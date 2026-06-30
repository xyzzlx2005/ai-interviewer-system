/**
 * useVad — 语音活动检测 Hook(基于 Web Audio API)
 *
 * 真源:
 *  - Req-1 子任务 1.2 麦克风采集与 VAD 语音活动检测
 *  - 宪法 P-08: 仅内存中处理音频流,不存储原始录音
 *  - 风格参考: use-audio-analyser.ts(项目已有 Hook)
 *
 * 职责:
 *  - 基于 AudioContext + AnalyserNode + requestAnimationFrame 循环
 *  - 计算 RMS 音量(0-1),双阈值 + 持续时间判定语音起止
 *  - 触发 onSpeechStart/onSpeechEnd 回调(用于全双工打断/ASR 触发)
 *  - 卸载时自动关闭 AudioContext、取消 rAF,避免泄漏
 *
 * RMS 计算:
 *  - 使用 getByteFrequencyData(0-255,0 为静音,与 use-audio-analyser 一致)
 *  - 公式: sqrt(sum(byteData[i]^2) / bufferLength) / 255
 *  - 输出 0-1 浮点,与 startThreshold/endThreshold 比较
 *
 * 双阈值状态机(滞回避免边界抖动):
 *  - 静默态 → RMS > startThreshold 持续 startDuration ms → 说话态(触发 onSpeechStart)
 *  - 说话态 → RMS < endThreshold 持续 endDuration ms → 静默态(触发 onSpeechEnd)
 *  - startThreshold(0.01) > endThreshold(0.005) 形成滞回区间
 *
 * 设计取舍:
 *  - useRef 持有 AudioContext/AnalyserNode/rAF,避免 rerender 丢失
 *  - 状态机内部状态用 ref(speakingRef/aboveStartSinceRef/belowEndSinceRef),
 *    避免 setState 在每帧触发(rerender-use-ref-transient-values)
 *  - 阈值/持续时间/回调用 ref 持有最新值,避免 rAF 循环闭包陈旧
 *    (advanced-event-handler-refs + rerender-dependencies)
 *  - isSpeaking/volume 仍用 useState 暴露给 UI(每帧 setState 但 React 自动 batching)
 *
 * 降级策略:
 *  - AudioContext 不可用(旧浏览器)→ start() 静默返回,VAD 不生效
 *  - 非关键路径,不阻塞麦克风采集本身
 */
import { useCallback, useEffect, useRef, useState } from 'react'

interface UseVadOptions {
  /** 语音开始回调 */
  onSpeechStart?: () => void
  /** 语音结束回调 */
  onSpeechEnd?: () => void
  /** 开始阈值(RMS 0-1),RMS 超过该值视为有语音,默认 0.005 */
  startThreshold?: number
  /** 结束阈值(RMS 0-1),RMS 低于该值视为静音,默认 0.002 */
  endThreshold?: number
  /** 开始持续时间(ms),持续超阈值该时长才触发 onSpeechStart,默认 150 */
  startDuration?: number
  /** 结束持续时间(ms),持续低阈值该时长才触发 onSpeechEnd,默认 500 */
  endDuration?: number
}

interface UseVadReturn {
  /** 当前是否在说话 */
  isSpeaking: boolean
  /** 当前 RMS 音量(0-1) */
  volume: number
  /** 启动 VAD(接收麦克风流) */
  start: (stream: MediaStream) => void
  /** 停止 VAD(幂等) */
  stop: () => void
}

/** 获取 AudioContext 构造器(兼容 webkit 前缀,与 use-audio-analyser 一致) */
function getAudioContextCtor(): typeof AudioContext | null {
  const w = window as unknown as {
    AudioContext?: typeof AudioContext
    webkitAudioContext?: typeof AudioContext
  }
  return w.AudioContext ?? w.webkitAudioContext ?? null
}

export function useVad(options: UseVadOptions = {}): UseVadReturn {
  const {
    startThreshold = 0.005,
    endThreshold = 0.002,
    startDuration = 150,
    endDuration = 500,
  } = options

  const [isSpeaking, setIsSpeaking] = useState(false)
  const [volume, setVolume] = useState(0)

  // 可变资源引用(不触发渲染)
  const ctxRef = useRef<AudioContext | null>(null)
  const analyserRef = useRef<AnalyserNode | null>(null)
  const sourceRef = useRef<MediaStreamAudioSourceNode | null>(null)
  const rafRef = useRef<number | null>(null)

  // 状态机内部状态(避免每帧 setState 抖动)
  const speakingRef = useRef(false)
  const aboveStartSinceRef = useRef<number | null>(null)
  const belowEndSinceRef = useRef<number | null>(null)

  // 阈值/持续时间用 ref 持有,避免 rAF 循环闭包陈旧(rerender-dependencies)
  const startThresholdRef = useRef(startThreshold)
  const endThresholdRef = useRef(endThreshold)
  const startDurationRef = useRef(startDuration)
  const endDurationRef = useRef(endDuration)
  useEffect(() => {
    startThresholdRef.current = startThreshold
    endThresholdRef.current = endThreshold
    startDurationRef.current = startDuration
    endDurationRef.current = endDuration
  }, [startThreshold, endThreshold, startDuration, endDuration])

  // 回调最新引用(advanced-event-handler-refs,避免 rAF 闭包陈旧)
  const onSpeechStartRef = useRef(options.onSpeechStart)
  const onSpeechEndRef = useRef(options.onSpeechEnd)
  useEffect(() => {
    onSpeechStartRef.current = options.onSpeechStart
    onSpeechEndRef.current = options.onSpeechEnd
  }, [options.onSpeechStart, options.onSpeechEnd])

  const stop = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current)
      rafRef.current = null
    }
    if (sourceRef.current) {
      try {
        sourceRef.current.disconnect()
      } catch {
        // 重复断开忽略
      }
      sourceRef.current = null
    }
    analyserRef.current = null
    if (ctxRef.current) {
      void ctxRef.current.close().catch(() => {
        // 关闭失败忽略
      })
      ctxRef.current = null
    }
    // 重置状态机
    speakingRef.current = false
    aboveStartSinceRef.current = null
    belowEndSinceRef.current = null
    setIsSpeaking(false)
    setVolume(0)
  }, [])

  const start = useCallback(
    (stream: MediaStream) => {
      // 已启动则先停止(幂等重启,避免重复创建 AudioContext)
      if (ctxRef.current) {
        stop()
      }

      const Ctor = getAudioContextCtor()
      if (!Ctor) {
        // AudioContext 不可用(旧浏览器),静默降级
        return
      }

      const ctx = new Ctor()
      ctxRef.current = ctx

      const source = ctx.createMediaStreamSource(stream)
      const analyser = ctx.createAnalyser()
      analyser.fftSize = 256
      analyser.smoothingTimeConstant = 0.6
      source.connect(analyser)
      sourceRef.current = source
      analyserRef.current = analyser

      // 激活被挂起的 AudioContext(浏览器自动播放策略)
      if (ctx.state === 'suspended') {
        void ctx.resume().catch(() => {
          // resume 失败忽略
        })
      }

      const dataArray = new Uint8Array(analyser.frequencyBinCount)

      const tick = () => {
        if (!analyserRef.current) {
          // 已被 stop 清理,退出循环
          return
        }
        analyser.getByteFrequencyData(dataArray)
        // RMS 计算: sqrt(sum(byteData[i]^2) / bufferLength) / 255
        let sum = 0
        for (let i = 0; i < dataArray.length; i++) {
          sum += dataArray[i] * dataArray[i]
        }
        const rms = Math.sqrt(sum / dataArray.length) / 255
        setVolume(rms)

        const now = performance.now()
        const speaking = speakingRef.current
        const sTh = startThresholdRef.current
        const eTh = endThresholdRef.current
        const sDur = startDurationRef.current
        const eDur = endDurationRef.current

        if (!speaking) {
          // 静默态:检测语音开始
          if (rms > sTh) {
            if (aboveStartSinceRef.current === null) {
              aboveStartSinceRef.current = now
            } else if (now - aboveStartSinceRef.current >= sDur) {
              speakingRef.current = true
              aboveStartSinceRef.current = null
              belowEndSinceRef.current = null
              setIsSpeaking(true)
              onSpeechStartRef.current?.()
            }
          } else {
            aboveStartSinceRef.current = null
          }
        } else {
          // 说话态:检测语音结束
          if (rms < eTh) {
            if (belowEndSinceRef.current === null) {
              belowEndSinceRef.current = now
            } else if (now - belowEndSinceRef.current >= eDur) {
              speakingRef.current = false
              belowEndSinceRef.current = null
              aboveStartSinceRef.current = null
              setIsSpeaking(false)
              onSpeechEndRef.current?.()
            }
          } else {
            belowEndSinceRef.current = null
          }
        }

        rafRef.current = requestAnimationFrame(tick)
      }

      rafRef.current = requestAnimationFrame(tick)
    },
    [stop],
  )

  // 卸载清理:关闭 AudioContext 释放资源(宪法 P-08 + vercel 卸载清理副作用)
  useEffect(() => {
    return () => {
      stop()
    }
  }, [stop])

  return { isSpeaking, volume, start, stop }
}
