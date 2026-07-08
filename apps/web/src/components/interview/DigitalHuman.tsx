/**
 * DigitalHuman — 伪 2D 数字人面试官组件（设计规范 §4.5 状态机矩阵真源）
 *
 * 职责：
 *  - 渲染静态头像（SVG 占位素材）
 *  - 5 状态视觉差异（idle/listening/thinking/speaking/ended）
 *  - speaking 态：柔和呼吸浮动 + 光晕脉动（去掉 RMS 整体缩放，更自然）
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
  '{"speaking":"gentle-breathing","listening":"tilt-forward","thinking":"rotate-loading","idle":"breathing","ended":"grayscale"}'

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
  const { needsActivation, activate, stop } = useAudioAnalyser({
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
  const innerBlinkTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  const canBlink = isIdle || isListening

  useEffect(() => {
    if (!canBlink) {
      if (blinkTimerRef.current) {
        clearTimeout(blinkTimerRef.current)
        blinkTimerRef.current = null
      }
      if (innerBlinkTimerRef.current) {
        clearTimeout(innerBlinkTimerRef.current)
        innerBlinkTimerRef.current = null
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
        innerBlinkTimerRef.current = setTimeout(() => {
          setIsBlinking(false)
          scheduleBlink()
        }, DIGITAL_HUMAN_CONFIG.blink.closeDurationMs)
      }, delay)
    }

    scheduleBlink()
    return () => {
      if (blinkTimerRef.current) {
        clearTimeout(blinkTimerRef.current)
        blinkTimerRef.current = null
      }
      if (innerBlinkTimerRef.current) {
        clearTimeout(innerBlinkTimerRef.current)
        innerBlinkTimerRef.current = null
      }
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
   * - speaking：无整体缩放，使用柔和呼吸浮动（由 CSS 动画驱动，更自然）
   * - listening：transform rotateX(5deg)（头部前倾，200ms ease-out-quart）
   * - thinking：opacity 0.85 + grayscale(20%)（摆动动画在外层 div）
   * - ended：filter grayscale(100%) + opacity 0.6
   * - idle：无额外样式（呼吸灯由 animate-digital-human-breath class 驱动）
   *
   * transition 策略：所有状态 transform/opacity/filter 用 200ms ease-out-quart（状态切换平滑）。
   */
  const avatarStyle = useMemo<CSSProperties>(() => {
    const easing = AVATAR_EFFECT_CONFIG.transitionTiming
    const durationMs = AVATAR_EFFECT_CONFIG.transitionDurationMs
    const baseStyle: CSSProperties = {
      transformOrigin: 'bottom center',
      transition: `transform ${durationMs}ms ${easing}, opacity ${durationMs}ms ${easing}, filter ${durationMs}ms ${easing}`,
    }

    switch (status) {
      case 'speaking':
        // 去掉 RMS 整体缩放，保持自然静止 + 光晕脉动（由外层 CSS 驱动）
        return baseStyle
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
  }, [status])

  const statusInfo = STATUS_CONFIG[status]
  const StatusIcon = statusInfo.icon

  const statusColor = statusInfo.color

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
        {/* 外层科技感扫描环装饰 */}
        <div
          className="pointer-events-none absolute inset-[-24px] rounded-full transition-all duration-500"
          style={{
            background: `conic-gradient(from 0deg, transparent 0deg, ${statusColor}33 60deg, transparent 120deg, ${statusColor}22 180deg, transparent 240deg, ${statusColor}33 300deg, transparent 360deg)`,
            opacity: status !== 'ended' ? 0.6 : 0.2,
          }}
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute inset-[-24px] rounded-full border transition-all duration-500"
          style={{
            borderColor: `${statusColor}33`,
            boxShadow: `0 0 20px ${statusColor}22, inset 0 0 20px ${statusColor}11`,
          }}
          aria-hidden="true"
        />

        {/* 第二层装饰环 - 玻璃拟态边框 */}
        <div
          className="pointer-events-none absolute inset-[-12px] rounded-2xl transition-all duration-500"
          style={{
            background: `linear-gradient(135deg, ${statusColor}1a 0%, transparent 50%, ${statusColor}0d 100%)`,
            backdropFilter: 'blur(8px)',
            border: `1px solid ${statusColor}40`,
            boxShadow: `
              0 0 30px ${statusColor}15,
              inset 0 1px 0 rgba(255,255,255,0.05),
              inset 0 -1px 0 rgba(0,0,0,0.2)
            `,
          }}
          aria-hidden="true"
        />

        {/* 四角装饰 - HUD风格 */}
        <div className="pointer-events-none absolute inset-[-18px]" aria-hidden="true">
          <div
            className="absolute top-0 left-0 size-4 border-t-2 border-l-2 rounded-tl-lg transition-colors duration-300"
            style={{ borderColor: statusColor }}
          />
          <div
            className="absolute top-0 right-0 size-4 border-t-2 border-r-2 rounded-tr-lg transition-colors duration-300"
            style={{ borderColor: statusColor }}
          />
          <div
            className="absolute bottom-0 left-0 size-4 border-b-2 border-l-2 rounded-bl-lg transition-colors duration-300"
            style={{ borderColor: statusColor }}
          />
          <div
            className="absolute bottom-0 right-0 size-4 border-b-2 border-r-2 rounded-br-lg transition-colors duration-300"
            style={{ borderColor: statusColor }}
          />
        </div>

        {/* speaking 态增强光晕（粉色，RMS 播报反馈） */}
        <div
          aria-hidden="true"
          className={cn(
            'pointer-events-none absolute inset-[-24px] rounded-full blur-3xl transition-all duration-300',
            isSpeaking ? 'opacity-80 animate-pulse-glow' : 'opacity-0',
          )}
          style={{ backgroundColor: `${STATUS_COLORS.speaking}40` }}
        />

        {/* thinking 态柔和光晕（琥珀色） - 加速脉冲 */}
        <div
          aria-hidden="true"
          className={cn(
            'pointer-events-none absolute inset-[-16px] rounded-full blur-2xl transition-opacity duration-500',
            isThinking ? 'opacity-90 animate-thinking-pulse' : 'opacity-0',
          )}
          style={{ backgroundColor: `${STATUS_COLORS.thinking}35` }}
        />

        {/* listening 态倾听光晕（绿色，头部前倾反馈） */}
        <div
          aria-hidden="true"
          className={cn(
            'pointer-events-none absolute inset-[-12px] rounded-full blur-xl transition-all duration-500',
            isListening ? 'opacity-100 scale-105' : 'opacity-0 scale-100',
          )}
          style={{ backgroundColor: `${STATUS_COLORS.listening}2a` }}
        />

        {/* idle 态呼吸光晕（青色，呼吸灯氛围） */}
        <div
          aria-hidden="true"
          className={cn(
            'pointer-events-none absolute inset-[-8px] rounded-full blur-lg transition-opacity duration-500',
            isIdle ? 'opacity-100 animate-digital-human-breath' : 'opacity-0',
          )}
          style={{ backgroundColor: `${STATUS_COLORS.idle}40` }}
        />

        {/* 头像容器：玻璃拟态边框 + 科技感背景 */}
        <div className="relative">
          {avatarError ? (
            <div
              className="relative flex size-48 items-center justify-center overflow-hidden rounded-2xl lg:size-64"
              style={{
                background: 'linear-gradient(180deg, #1a2744 0%, #0d1525 100%)',
                border: `1px solid ${statusColor}55`,
                boxShadow: `
                  0 0 40px ${statusColor}22,
                  inset 0 2px 0 rgba(255,255,255,0.06),
                  inset 0 -2px 0 rgba(0,0,0,0.3)
                `,
                ...avatarStyle,
              }}
              role="img"
              aria-label="AI 面试官"
            >
              <span
                className="text-4xl font-bold tracking-wider"
                style={{
                  fontFamily: 'var(--font-mono)',
                  color: statusColor,
                  textShadow: `0 0 20px ${statusColor}80`,
                }}
              >
                AI
              </span>
              <div
                className="absolute bottom-3 left-1/2 -translate-x-1/2 text-[10px] tracking-[0.2em]"
                style={{
                  fontFamily: 'var(--font-mono)',
                  color: `${statusColor}aa`,
                }}
              >
                SYSTEM ONLINE
              </div>
            </div>
          ) : (
            <div
              className="relative overflow-hidden rounded-2xl size-48 lg:size-64"
              style={{
                background: 'linear-gradient(180deg, #1a2744 0%, #0d1525 100%)',
                border: `1px solid ${statusColor}55`,
                boxShadow: `
                  0 0 40px ${statusColor}22,
                  inset 0 2px 0 rgba(255,255,255,0.06),
                  inset 0 -2px 0 rgba(0,0,0,0.3)
                `,
                ...avatarStyle,
              }}
            >
              {/* 内部玻璃高光层 */}
              <div
                className="pointer-events-none absolute inset-0 z-20"
                style={{
                  background: 'linear-gradient(180deg, rgba(255,255,255,0.04) 0%, transparent 50%)',
                }}
                aria-hidden="true"
              />

              {/* 扫描线效果 */}
              <div
                className="pointer-events-none absolute inset-0 z-20 overflow-hidden opacity-30"
                aria-hidden="true"
              >
                <div
                  className="absolute w-full h-px animate-scan"
                  style={{
                    background: `linear-gradient(90deg, transparent, ${statusColor}, transparent)`,
                  }}
                />
              </div>

              <img
                src={AVATAR_SOURCES[status]}
                alt="AI 面试官"
                draggable={false}
                loading="lazy"
                decoding="async"
                data-role="avatar-image"
                data-state-bind="avatarState"
                data-effect-bind={EFFECT_BIND_JSON}
                data-avatar-state={status}
                onError={() => setAvatarError(true)}
                className={cn(
                  'absolute inset-0 size-full select-none object-contain transition-opacity',
                  'opacity-100',
                  isIdle && 'animate-digital-human-breath',
                  isSpeaking && 'animate-digital-human-speaking-float',
                )}
                style={{
                  transitionDuration: `${DIGITAL_HUMAN_CONFIG.stateTransitionMs}ms`,
                  transitionTimingFunction: AVATAR_EFFECT_CONFIG.transitionTiming,
                }}
              />
              <div
                className={cn(
                  'pointer-events-none absolute inset-0 z-10 transition-opacity',
                  isBlinking ? 'opacity-100' : 'opacity-0',
                )}
                aria-hidden="true"
                style={{
                  transitionDuration: `${DIGITAL_HUMAN_CONFIG.blink.closeDurationMs / 2}ms`,
                }}
              >
                <div
                  className="absolute rounded-full bg-[#0a0e1a]"
                  style={{
                    width: '11%',
                    height: isBlinking ? '4.5%' : '0%',
                    left: '34.5%',
                    top: '36.5%',
                    transition: `height ${DIGITAL_HUMAN_CONFIG.blink.closeDurationMs / 2}ms ease-in-out`,
                  }}
                />
                <div
                  className="absolute rounded-full bg-[#0a0e1a]"
                  style={{
                    width: '11%',
                    height: isBlinking ? '4.5%' : '0%',
                    left: '54.5%',
                    top: '36.5%',
                    transition: `height ${DIGITAL_HUMAN_CONFIG.blink.closeDurationMs / 2}ms ease-in-out`,
                  }}
                />
              </div>

              {/* 底部 HUD 状态栏 */}
              <div
                className="absolute bottom-0 left-0 right-0 z-20 px-3 py-1.5"
                style={{
                  background: `linear-gradient(0deg, ${statusColor}1a 0%, transparent 100%)`,
                  borderTop: `1px solid ${statusColor}33`,
                }}
              >
                <div
                  className="flex items-center justify-between text-[9px]"
                  style={{
                    fontFamily: 'var(--font-mono)',
                    color: `${statusColor}cc`,
                    letterSpacing: '0.1em',
                  }}
                >
                  <span>ID: AI-001</span>
                  <span
                    className={cn('transition-all duration-300', isThinking && 'animate-pulse')}
                  >
                    {status.toUpperCase()}
                  </span>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* autoplay 拦截时的激活按钮（Opt-3：用户交互后自动解锁，仅在未解锁时显示） */}
        {needsActivation && !autoplayUnlocked ? (
          <div
            className="absolute inset-0 flex items-center justify-center rounded-2xl backdrop-blur-md"
            style={{ backgroundColor: 'rgba(10, 14, 26, 0.7)' }}
          >
            <Button
              type="button"
              size="sm"
              className="gap-1.5 bg-brand-gradient hover:opacity-90"
              style={{
                boxShadow: '0 0 20px rgba(0, 229, 255, 0.3)',
              }}
              onClick={activate}
            >
              <Volume2Icon className="size-4" aria-hidden="true" />
              点击播放提问
            </Button>
          </div>
        ) : null}
      </div>

      {/* 状态指示：三重标识（颜色 + 文字 + 图标，WCAG 2.1 AA） + 科技感发光效果 */}
      <figcaption
        data-role="status-indicator"
        data-state-bind="avatarState"
        role="status"
        aria-live="polite"
        aria-label={`面试官状态：${statusInfo.text}`}
        className="flex items-center gap-2.5 text-sm font-semibold transition-all duration-300"
        style={{
          color: statusColor,
          fontFamily: 'var(--font-mono)',
          letterSpacing: '0.05em',
          textShadow: `0 0 10px ${statusColor}80, 0 0 20px ${statusColor}40`,
        }}
      >
        {/* 状态指示点 - 增强发光效果 */}
        <span className="relative inline-flex size-2.5" aria-hidden="true">
          <span
            className={cn(
              'absolute inline-flex size-full rounded-full opacity-75',
              (isListening || isSpeaking) && 'animate-ping',
              isThinking && 'animate-thinking-ping',
            )}
            style={{ backgroundColor: statusColor }}
          />
          <span
            className="relative inline-flex size-2.5 rounded-full"
            style={{
              backgroundColor: statusColor,
              boxShadow: `0 0 8px ${statusColor}, 0 0 16px ${statusColor}80`,
            }}
          />
        </span>

        <StatusIcon
          className={cn('size-4', isThinking && 'animate-spin')}
          aria-hidden="true"
          style={{
            filter: `drop-shadow(0 0 6px ${statusColor}aa)`,
          }}
        />
        <span data-role="status-text" className="uppercase tracking-wider">
          {statusInfo.text}
        </span>
      </figcaption>
    </figure>
  )
}
