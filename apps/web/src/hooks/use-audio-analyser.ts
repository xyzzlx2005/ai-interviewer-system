/**
 * useAudioAnalyser — Web Audio API 频谱分析 Hook（设计规范 §5.4 真源）
 *
 * 职责：
 *  - 播放 TTS 音频（HTMLAudioElement）
 *  - 同源音频：创建 MediaElementSource + AnalyserNode，RMS 驱动 scaleY
 *  - 跨域音频：直接播放（避免 MediaElementSource 静音），用呼吸动画兜底
 *  - 降级：audioUrl 为空不播放；autoplay 拦截等待用户激活；AudioContext 不可用降级
 *  - 资源清理：播放结束/卸载时停止 RAF、断开 source、关闭 AudioContext
 *
 * Web Audio 连接拓扑（同源）：
 *   HTMLAudioElement → MediaElementSource → AnalyserNode → destination
 *
 * 设计取舍：
 *  - 声音 > 频谱动画 > 纯文本（优先级）。跨域不接 MediaElementSource 以免静音。
 *  - AudioContext 单例复用（跨题目），仅组件卸载时 close()。
 *  - RMS 平滑用指数移动平均，避免抖动。
 */
import { useCallback, useEffect, useRef, useState } from 'react'

import {
  AUDIO_ANALYSER_CONFIG,
  DIGITAL_HUMAN_CONFIG,
  computeRMS,
  rmsToScale,
} from '@/components/interview/digital-human-config'

interface UseAudioAnalyserOptions {
  /** TTS 音频 URL，空字符串表示 TTS 降级（不播放） */
  audioUrl: string
  /** 音频播放完毕回调（通知父组件切 thinking） */
  onEnded?: () => void
  /** 音频加载/播放失败回调（父组件降级） */
  onError?: () => void
}

interface UseAudioAnalyserResult {
  /** 当前说话态 scaleY（1.0-1.2），非播放时为 scaleMin */
  scale: number
  /** 是否正在播放 */
  isPlaying: boolean
  /** 是否需要用户点击激活（autoplay 被浏览器拦截时） */
  needsActivation: boolean
  /** 用户点击激活 AudioContext 并重试播放 */
  activate: () => void
  /**
   * 停止当前播放并清理单次资源（保留 AudioContext 供复用）。
   * 用于全双工打断：数字人离开 speaking 态时由 DigitalHuman 调用，
   * 立即停止 TTS 播放。不会触发 onEnded 回调（打断非自然结束）。
   */
  stop: () => void
}

/** 判断音频 URL 是否同源（同源才能用 MediaElementSource 取频谱，否则会静音） */
function isSameOriginUrl(url: string): boolean {
  try {
    const parsed = new URL(url, window.location.origin)
    return parsed.origin === window.location.origin
  } catch {
    return false
  }
}

/** 获取 AudioContext 构造器（兼容 webkit 前缀） */
function getAudioContextCtor(): typeof AudioContext | null {
  const w = window as unknown as {
    AudioContext?: typeof AudioContext
    webkitAudioContext?: typeof AudioContext
  }
  return w.AudioContext ?? w.webkitAudioContext ?? null
}

export function useAudioAnalyser({
  audioUrl,
  onEnded,
  onError,
}: UseAudioAnalyserOptions): UseAudioAnalyserResult {
  const [scale, setScale] = useState<number>(DIGITAL_HUMAN_CONFIG.speaking.scaleMin)
  const [isPlaying, setIsPlaying] = useState(false)
  const [needsActivation, setNeedsActivation] = useState(false)

  // 可变资源引用（不触发渲染）
  const audioRef = useRef<HTMLAudioElement | null>(null)
  const ctxRef = useRef<AudioContext | null>(null)
  const analyserRef = useRef<AnalyserNode | null>(null)
  const sourceRef = useRef<MediaElementAudioSourceNode | null>(null)
  const rafRef = useRef<number | null>(null)
  const smoothRmsRef = useRef(0)
  const phaseRef = useRef(0)
  const pendingUrlRef = useRef<string | null>(null)

  // 回调最新引用（避免 effect 频繁重建）
  const onEndedRef = useRef(onEnded)
  const onErrorRef = useRef(onError)
  useEffect(() => {
    onEndedRef.current = onEnded
    onErrorRef.current = onError
  }, [onEnded, onError])

  const stopRaf = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current)
      rafRef.current = null
    }
  }, [])

  const disconnectSource = useCallback(() => {
    if (sourceRef.current) {
      try {
        sourceRef.current.disconnect()
      } catch {
        // 重复断开忽略
      }
      sourceRef.current = null
    }
    analyserRef.current = null
  }, [])

  /** 停止当前播放并清理单次资源（保留 AudioContext 供复用） */
  const teardownPlayback = useCallback(() => {
    stopRaf()
    disconnectSource()
    if (audioRef.current) {
      audioRef.current.pause()
      audioRef.current.onended = null
      audioRef.current.onerror = null
      audioRef.current.src = ''
      audioRef.current = null
    }
    setIsPlaying(false)
    setNeedsActivation(false)
    pendingUrlRef.current = null
  }, [stopRaf, disconnectSource])

  /** 频谱 RAF 循环（同源 + Analyser 可用） */
  const startAnalyserLoop = useCallback((analyser: AnalyserNode) => {
    const dataArray = new Uint8Array(analyser.frequencyBinCount)
    const smoothing = DIGITAL_HUMAN_CONFIG.speaking.smoothing
    const tick = () => {
      analyser.getByteFrequencyData(dataArray)
      const rms = computeRMS(dataArray)
      // 指数移动平均平滑
      smoothRmsRef.current = smoothRmsRef.current * (1 - smoothing) + rms * smoothing
      setScale(rmsToScale(smoothRmsRef.current))
      rafRef.current = requestAnimationFrame(tick)
    }
    rafRef.current = requestAnimationFrame(tick)
  }, [])

  /** 伪频谱 RAF 循环（跨域/Analyser 不可用，基于时间的呼吸动画） */
  const startFallbackLoop = useCallback(() => {
    const { scaleMin, scaleRange } = DIGITAL_HUMAN_CONFIG.speaking
    const tick = () => {
      phaseRef.current += 0.18 // 60fps 下约 0.7s 一个呼吸周期
      const breath = (Math.sin(phaseRef.current) + 1) / 2 // 0-1
      setScale(scaleMin + breath * scaleRange * 0.6)
      rafRef.current = requestAnimationFrame(tick)
    }
    rafRef.current = requestAnimationFrame(tick)
  }, [])

  /** 播放指定 URL（核心逻辑） */
  const playUrl = useCallback(
    async (url: string) => {
      // 清理上一次播放
      stopRaf()
      disconnectSource()
      if (audioRef.current) {
        audioRef.current.pause()
        audioRef.current.onended = null
        audioRef.current.onerror = null
        audioRef.current.src = ''
        audioRef.current = null
      }

      const audio = new Audio()
      audioRef.current = audio
      audio.onended = () => {
        teardownPlayback()
        setScale(DIGITAL_HUMAN_CONFIG.speaking.scaleMin)
        onEndedRef.current?.()
      }
      audio.onerror = () => {
        teardownPlayback()
        setScale(DIGITAL_HUMAN_CONFIG.speaking.scaleMin)
        onErrorRef.current?.()
      }
      audio.src = url

      // AudioContext 单例
      if (!ctxRef.current) {
        const Ctor = getAudioContextCtor()
        if (Ctor) {
          ctxRef.current = new Ctor()
        }
      }
      const ctx = ctxRef.current

      // 仅同源音频接入 MediaElementSource（跨域会静音）
      let useAnalyser = false
      if (ctx && isSameOriginUrl(url)) {
        try {
          audio.crossOrigin = 'anonymous'
          const source = ctx.createMediaElementSource(audio)
          const analyser = ctx.createAnalyser()
          analyser.fftSize = AUDIO_ANALYSER_CONFIG.fftSize
          analyser.smoothingTimeConstant = AUDIO_ANALYSER_CONFIG.smoothingTimeConstant
          source.connect(analyser)
          analyser.connect(ctx.destination)
          sourceRef.current = source
          analyserRef.current = analyser
          useAnalyser = true
        } catch {
          // MediaElementSource 创建失败（已绑定/跨域 tainted）→ 降级为直接播放
          useAnalyser = false
        }
      }

      // 先尝试播放，成功后再设置 AudioContext（播放成功说明已有用户手势授权）
      try {
        await audio.play()
        setIsPlaying(true)
        setNeedsActivation(false)
        smoothRmsRef.current = 0
        phaseRef.current = 0

        // 播放成功后再激活 AudioContext（此时已有用户手势授权，不会触发警告）
        if (ctx && ctx.state === 'suspended') {
          try {
            await ctx.resume()
          } catch {
            // resume 失败 → 降级为 fallback 动画（不影响声音播放）
          }
        }

        if (useAnalyser && analyserRef.current && ctx && ctx.state === 'running') {
          startAnalyserLoop(analyserRef.current)
        } else {
          startFallbackLoop()
        }
      } catch (err) {
        if (err instanceof DOMException && err.name === 'NotAllowedError') {
          // autoplay 拦截 → 等待用户点击激活
          setNeedsActivation(true)
          setIsPlaying(false)
          pendingUrlRef.current = url
        } else {
          // 其他播放错误 → 降级
          teardownPlayback()
          setScale(DIGITAL_HUMAN_CONFIG.speaking.scaleMin)
          onErrorRef.current?.()
        }
      }
    },
    [stopRaf, disconnectSource, teardownPlayback, startAnalyserLoop, startFallbackLoop],
  )

  // audioUrl 变化触发播放
  useEffect(() => {
    if (!audioUrl) {
      // TTS 降级：不播放，数字人保持静止
      teardownPlayback()
      setScale(DIGITAL_HUMAN_CONFIG.speaking.scaleMin)
      return
    }
    void playUrl(audioUrl)
  }, [audioUrl, playUrl, teardownPlayback])

  // 卸载清理：关闭 AudioContext 释放资源
  useEffect(() => {
    return () => {
      stopRaf()
      disconnectSource()
      if (audioRef.current) {
        audioRef.current.pause()
        audioRef.current.onended = null
        audioRef.current.onerror = null
        audioRef.current.src = ''
        audioRef.current = null
      }
      if (ctxRef.current) {
        void ctxRef.current.close().catch(() => {
          // 关闭失败忽略
        })
        ctxRef.current = null
      }
    }
  }, [stopRaf, disconnectSource])

  // 用户点击激活（autoplay 拦截后）
  const activate = useCallback(() => {
    const url = pendingUrlRef.current ?? audioUrl
    if (url) {
      void playUrl(url)
    }
  }, [audioUrl, playUrl])

  return { scale, isPlaying, needsActivation, activate, stop: teardownPlayback }
}
