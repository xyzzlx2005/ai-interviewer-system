/**
 * DigitalHuman — 伪 2D 数字人面试官组件（设计规范 §4.5 状态机矩阵真源）
 *
 * 职责：
 *  - 渲染静态头像（SVG 占位素材）
 *  - 5 状态视觉差异（idle/listening/thinking/speaking/ended）
 *  - speaking 态：useAudioAnalyser 的 RMS 驱动整体 scaleY 缩放（MVP 方案，保留）
 *  - thinking 态：opacity 0.85 + grayscale(20%) + 左右摆动 ±2°（保留）
 *  - idle 态：呼吸灯效果（opacity 0.8↔1.0 缓慢交替 + 青色光晕，spec.md §4.5）
 *  - listening 态：头部前倾 rotateX(5deg)（spec.md §4.5）
 *  - ended 态：灰度效果 grayscale(100%) + opacity 0.6（spec.md §4.5）
 *  - 降级：audioUrl 为空不播放；autoplay 拦截显示"点击播放"激活按钮；avatarError 占位
 *
 * 机器可读语义属性（ai-native-ui-protocol.md §2.6）：
 *  - 容器：data-state-machine / data-states / data-current-state / data-transition-duration
 *  - 头像：data-role / data-state-bind / data-effect-bind
 *  - 状态色：data-state-colors（JSON 映射，与 STATUS_COLORS 一致）
 *
 * 性能规则（vercel-react-best-practices）：
 *  - avatarStyle 使用 useMemo（rerender-memo）
 *  - 条件渲染使用三元运算符（rendering-conditional-render）
 *  - 依赖项使用原始类型（rerender-dependencies）
 */
import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react'
import { Volume2Icon, Loader2Icon, MicIcon, CircleCheckIcon } from 'lucide-react'

import {
  AVATAR_EFFECT_CONFIG,
  AVATAR_SOURCES,
  DIGITAL_HUMAN_CONFIG,
  STATUS_COLORS,
} from '@/components/interview/digital-human-config'
import type { DigitalHumanStatus } from '@/components/interview/digital-human-config'
import { useAudioAnalyser } from '@/hooks/use-audio-analyser'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'

export interface DigitalHumanProps {
  /** TTS 音频 URL，空字符串表示 TTS 降级（不播放，数字人静止） */
  audioUrl: string
  /** 当前数字人状态（父组件控制，由后端 avatar_state 映射 + 状态机推断） */
  status: DigitalHumanStatus
  /** 附加类名 */
  className?: string
  /** 音频播放完毕回调（通知父组件切 thinking） */
  onSpeakingEnd?: () => void
  /** 音频加载/播放失败回调（父组件降级） */
  onError?: () => void
}

/** 状态指示文案、色值与图标（设计规范 §4.5 状态机矩阵，与 STATUS_COLORS 一致） */
const STATUS_CONFIG: Record<
  DigitalHumanStatus,
  { text: string; color: string; icon: typeof Loader2Icon }
> = {
  idle: { text: '待机中', color: STATUS_COLORS.idle, icon: CircleCheckIcon },
  listening: { text: '倾听中...', color: STATUS_COLORS.listening, icon: MicIcon },
  thinking: { text: '思考中...', color: STATUS_COLORS.thinking, icon: Loader2Icon },
  speaking: { text: '播报中...', color: STATUS_COLORS.speaking, icon: Volume2Icon },
  ended: { text: '已结束', color: STATUS_COLORS.ended, icon: CircleCheckIcon },
}

/** 机器可读：状态到动效的 JSON 映射（ai-native-ui-protocol.md §2.6） */
const EFFECT_BIND_JSON =
  '{"speaking":"scaleY(rms)","listening":"tilt-forward","thinking":"rotate-loading","idle":"breathing","ended":"grayscale"}'

/** 机器可读：状态到颜色的 JSON 映射（与 STATUS_COLORS 一致） */
const STATE_COLORS_JSON =
  '{"idle":"#22D3EE","listening":"#34D399","thinking":"#FBBF24","speaking":"#F472B6","ended":"#94A3B8"}'

export function DigitalHuman({
  audioUrl,
  status,
  className,
  onSpeakingEnd,
  onError,
}: DigitalHumanProps) {
  const { scale, needsActivation, activate, stop } = useAudioAnalyser({
    audioUrl,
    onEnded: onSpeakingEnd,
    onError,
  })

  const isSpeaking = status === 'speaking'
  const isThinking = status === 'thinking'
  const isListening = status === 'listening'
  const isIdle = status === 'idle'
  const [avatarError, setAvatarError] = useState(false)
  const [isBlinking, setIsBlinking] = useState(false)
  const blinkTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  const canBlink = isIdle || isListening

  useEffect(() => {
    if (!canBlink) {
      if (blinkTimerRef.current) {
        clearTimeout(blinkTimerRef.current)
        blinkTimerRef.current = null
      }
      setIsBlinking(false)
      return
    }

    const scheduleBlink = () => {
      const baseInterval = isIdle
        ? DIGITAL_HUMAN_CONFIG.idle.blinkIntervalMs
        : DIGITAL_HUMAN_CONFIG.listening.blinkIntervalMs
      const offset = DIGITAL_HUMAN_CONFIG.blink.randomOffsetMs
      const delay = baseInterval + (Math.random() - 0.5) * 2 * offset
      blinkTimerRef.current = setTimeout(() => {
        setIsBlinking(true)
        setTimeout(() => {
          setIsBlinking(false)
          scheduleBlink()
        }, DIGITAL_HUMAN_CONFIG.blink.closeDurationMs)
      }, delay)
    }

    scheduleBlink()
    return () => {
      if (blinkTimerRef.current) clearTimeout(blinkTimerRef.current)
    }
  }, [canBlink, isIdle, isListening])

  /**
   * Opt-3 autoplay 解锁（spec.md §Opt-3 Scenario 1）。
   *
   * 浏览器 autoplay policy：首次音频播放必须由用户手势触发。用户从岗位页点击"开始面试"
   * 进入面试舱后，AudioContext 可能处于 suspended 状态导致 TTS 被拦截。
   *
   * 解锁策略：
   *  - 监听全局首次用户交互（click/touchend/keydown）
   *  - 交互触发时设置 autoplayUnlocked=true，并自动调用 activate() 重试播放
   *  - once: true 确保只触发一次，避免重复绑定
   *
   * 与 useAudioAnalyser.activate() 的协同：
   *  - needsActivation=true 表示 TTS 被 autoplay 拦截，等待用户激活
   *  - autoplayUnlocked=true 表示用户已与页面交互，可自动重试
   *  - 两者同时满足时，自动调用 activate() 重试播放 pendingUrl
   *
   * 性能规则：依赖原始类型 needsActivation + 稳定引用 activate（useCallback）。
   */
  const [autoplayUnlocked, setAutoplayUnlocked] = useState(false)

  useEffect(() => {
    if (autoplayUnlocked) return
    const unlock = () => setAutoplayUnlocked(true)
    // 任意用户手势均可解锁（click/touchend/keydown），once 避免重复触发
    window.addEventListener('click', unlock, { once: true })
    window.addEventListener('touchend', unlock, { once: true })
    window.addEventListener('keydown', unlock, { once: true })
    return () => {
      window.removeEventListener('click', unlock)
      window.removeEventListener('touchend', unlock)
      window.removeEventListener('keydown', unlock)
    }
  }, [autoplayUnlocked])

  // autoplay 解锁后，若 TTS 仍被拦截，自动重试播放
  useEffect(() => {
    if (autoplayUnlocked && needsActivation) {
      activate()
    }
  }, [autoplayUnlocked, needsActivation, activate])

  /**
   * 全双工打断 TTS 停止（Req-3 子任务 3.4）：
   * 当数字人离开 speaking 态时（含 speaking→listening 打断、speaking→thinking 自然结束），
   * 立即停止 TTS 音频播放。
   *
   * 设计说明：
   *  - useAudioAnalyser 仅在 audioUrl 变化时触发播放/清理，不监听 status；
   *    故在此处通过 useEffect 响应 status 变化主动调用 stop。
   *  - stop 内部为 teardownPlayback：暂停 audioRef + 清理 source/RAF，
   *    不会触发 onEnded 回调（打断非自然结束，避免父组件误判切 thinking）。
   *  - 自然结束场景：audio.onended 已先触发 teardownPlayback，此处 stop 为空操作（null 检查）。
   *  - 依赖原始类型 status + 稳定引用 stop（useCallback），符合 rerender-dependencies。
   */
  useEffect(() => {
    if (status !== 'speaking') {
      stop()
    }
  }, [status, stop])

  /**
   * 头像 inline 样式：按状态绑定动效（互斥）。
   * - speaking：transform scaleY(scale)（RMS 驱动，60ms linear 接近实时）
   * - listening：transform rotateX(5deg)（头部前倾，200ms ease-out-quart）
   * - thinking：opacity 0.85 + grayscale(20%)（摆动动画在外层 div）
   * - ended：filter grayscale(100%) + opacity 0.6
   * - idle：无额外样式（呼吸灯由 animate-digital-human-breath class 驱动）
   *
   * transition 策略：speaking 态 transform 用 60ms（RMS 实时），
   * 非 speaking 态 transform/opacity/filter 用 200ms ease-out-quart（状态切换平滑）。
   */
  const avatarStyle = useMemo<CSSProperties>(() => {
    const easing = AVATAR_EFFECT_CONFIG.transitionTiming
    const durationMs = AVATAR_EFFECT_CONFIG.transitionDurationMs
    // speaking 态：transform 用 60ms（RMS 实时），其余属性 200ms
    // 非 speaking 态：全部属性 200ms ease-out-quart（状态切换平滑）
    const transformDuration = isSpeaking ? DIGITAL_HUMAN_CONFIG.speaking.transitionMs : durationMs
    const transformTiming = isSpeaking ? 'linear' : easing
    const baseStyle: CSSProperties = {
      transformOrigin: 'bottom center',
      transition: `transform ${transformDuration}ms ${transformTiming}, opacity ${durationMs}ms ${easing}, filter ${durationMs}ms ${easing}`,
    }

    switch (status) {
      case 'speaking':
        // RMS 驱动 scaleY（保留现有机制）
        return { ...baseStyle, transform: `scaleY(${scale})` }
      case 'listening':
        // 头部前倾（spec.md §4.5）
        return {
          ...baseStyle,
          transform: `rotateX(${DIGITAL_HUMAN_CONFIG.listening.tiltDeg}deg)`,
        }
      case 'thinking':
        // opacity 0.85 + grayscale(20%)（摆动动画在外层 div）
        return {
          ...baseStyle,
          opacity: DIGITAL_HUMAN_CONFIG.thinking.opacity,
          filter: `grayscale(${DIGITAL_HUMAN_CONFIG.thinking.grayscale})`,
        }
      case 'ended':
        // 灰度 + 透明度（spec.md §4.5）
        return {
          ...baseStyle,
          filter: `grayscale(${DIGITAL_HUMAN_CONFIG.ended.grayscale})`,
          opacity: DIGITAL_HUMAN_CONFIG.ended.opacity,
        }
      case 'idle':
      default:
        // 呼吸灯由 animate-digital-human-breath class 驱动，inline 不设 opacity
        return baseStyle
    }
  }, [status, scale, isSpeaking])

  const statusInfo = STATUS_CONFIG[status]
  const StatusIcon = statusInfo.icon

  return (
    <figure
      data-state-machine="avatarState"
      data-states="idle,listening,thinking,speaking,ended"
      data-current-state={status}
      data-transition-duration={`${AVATAR_EFFECT_CONFIG.transitionDurationMs}ms`}
      data-state-colors={STATE_COLORS_JSON}
      className={cn('flex flex-col items-center gap-5', className)}
    >
      <div className="relative flex items-center justify-center">
        {/* 外层渐变圆环装饰：speaking 态增强 */}
        <div
          className={cn(
            'pointer-events-none absolute inset-[-12px] rounded-3xl border border-accent/10 transition-all duration-500',
            isSpeaking ? 'border-accent/20 scale-105' : 'scale-100',
          )}
          aria-hidden="true"
        />

        {/* speaking 态增强光晕（粉色，RMS 播报反馈） */}
        <div
          aria-hidden="true"
          className={cn(
            'pointer-events-none absolute inset-[-20px] rounded-full bg-accent/15 blur-2xl transition-all duration-300',
            isSpeaking ? 'opacity-100 animate-pulse-glow' : 'opacity-0',
          )}
        />

        {/* thinking 态柔和光晕（琥珀色） */}
        <div
          aria-hidden="true"
          className={cn(
            'pointer-events-none absolute inset-[-8px] rounded-full bg-info/8 blur-xl transition-opacity duration-500',
            isThinking ? 'opacity-100' : 'opacity-0',
          )}
        />

        {/* listening 态倾听光晕（绿色，头部前倾反馈） */}
        <div
          aria-hidden="true"
          className={cn(
            'pointer-events-none absolute inset-[-8px] rounded-full blur-xl transition-opacity duration-500',
            isListening ? 'opacity-100' : 'opacity-0',
          )}
          style={{ backgroundColor: `${STATUS_COLORS.listening}14` }}
        />

        {/* idle 态呼吸光晕（青色，呼吸灯氛围） */}
        <div
          aria-hidden="true"
          className={cn(
            'pointer-events-none absolute inset-[-4px] rounded-full blur-lg transition-opacity duration-500',
            isIdle ? 'opacity-100 animate-digital-human-breath' : 'opacity-0',
          )}
          style={{ backgroundColor: `${STATUS_COLORS.idle}26` }}
        />

        {/* 头像容器：图片保持静态，动效通过外层光晕和滤镜实现，避免整体晃动 */}
        <div className="relative">
          {avatarError ? (
            <div
              className="flex size-48 items-center justify-center rounded-2xl bg-gradient-to-b from-[#1E3A5F] to-[#0A192F] text-3xl font-semibold text-primary ring-1 ring-border/60 lg:size-64"
              style={avatarStyle}
              role="img"
              aria-label="AI 面试官"
            >
              AI
            </div>
          ) : (
            <div
              className="relative overflow-hidden rounded-2xl bg-gradient-to-b from-[#1E3A5F] to-[#0A192F] ring-1 ring-border/40 shadow-sm size-48 lg:size-64"
              style={avatarStyle}
            >
              {(Object.keys(AVATAR_SOURCES) as DigitalHumanStatus[]).map((s) => (
                <img
                  key={s}
                  src={AVATAR_SOURCES[s]}
                  alt={s === status ? 'AI 面试官' : ''}
                  aria-hidden={s !== status}
                  draggable={false}
                  loading="lazy"
                  decoding="async"
                  data-role={s === status ? 'avatar-image' : 'avatar-image-hidden'}
                  data-state-bind={s === status ? 'avatarState' : undefined}
                  data-effect-bind={s === status ? EFFECT_BIND_JSON : undefined}
                  data-avatar-state={s}
                  onError={() => s === 'idle' && setAvatarError(true)}
                  className={cn(
                    'absolute inset-0 size-full select-none object-contain transition-opacity',
                    s === status ? 'opacity-100' : 'opacity-0',
                    s === status && isIdle && 'animate-digital-human-breath',
                  )}
                  style={{
                    transitionDuration: `${DIGITAL_HUMAN_CONFIG.stateTransitionMs}ms`,
                    transitionTimingFunction: AVATAR_EFFECT_CONFIG.transitionTiming,
                  }}
                />
              ))}
              <div
                className={cn(
                  'pointer-events-none absolute inset-0 transition-opacity',
                  isBlinking ? 'opacity-100' : 'opacity-0',
                )}
                aria-hidden="true"
                style={{
                  transitionDuration: `${DIGITAL_HUMAN_CONFIG.blink.closeDurationMs / 2}ms`,
                }}
              >
                <div
                  className="absolute rounded-full bg-[#1A202C]"
                  style={{
                    width: '11%',
                    height: isBlinking ? '4.5%' : '0%',
                    left: '34.5%',
                    top: '36.5%',
                    transition: `height ${DIGITAL_HUMAN_CONFIG.blink.closeDurationMs / 2}ms ease-in-out`,
                  }}
                />
                <div
                  className="absolute rounded-full bg-[#1A202C]"
                  style={{
                    width: '11%',
                    height: isBlinking ? '4.5%' : '0%',
                    left: '54.5%',
                    top: '36.5%',
                    transition: `height ${DIGITAL_HUMAN_CONFIG.blink.closeDurationMs / 2}ms ease-in-out`,
                  }}
                />
              </div>
            </div>
          )}
        </div>

        {/* autoplay 拦截时的激活按钮（Opt-3：用户交互后自动解锁，仅在未解锁时显示） */}
        {needsActivation && !autoplayUnlocked ? (
          <div className="absolute inset-0 flex items-center justify-center rounded-2xl bg-background/75 backdrop-blur-sm">
            <Button
              type="button"
              size="sm"
              className="gap-1.5 bg-brand-gradient hover:opacity-90"
              onClick={activate}
            >
              <Volume2Icon className="size-4" aria-hidden="true" />
              点击播放提问
            </Button>
          </div>
        ) : null}
      </div>

      {/* 状态指示：三重标识（颜色 + 文字 + 图标，WCAG 2.1 AA） */}
      <figcaption
        data-role="status-indicator"
        data-state-bind="avatarState"
        role="status"
        aria-live="polite"
        aria-label={`面试官状态：${statusInfo.text}`}
        className="flex items-center gap-2 text-sm font-medium transition-colors duration-300"
        style={{ color: statusInfo.color }}
      >
        <StatusIcon className={cn('size-3.5', isThinking && 'animate-spin')} aria-hidden="true" />
        <span data-role="status-text">{statusInfo.text}</span>
      </figcaption>
    </figure>
  )
}
