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
import { useMemo, useState, type CSSProperties } from 'react'
import { Volume2Icon, Loader2Icon, MicIcon, CircleCheckIcon } from 'lucide-react'

import {
  AVATAR_EFFECT_CONFIG,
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

/** 静态头像素材路径（public 目录） */
const AVATAR_SRC = '/avatar/interviewer.svg'

export function DigitalHuman({
  audioUrl,
  status,
  className,
  onSpeakingEnd,
  onError,
}: DigitalHumanProps) {
  const { scale, needsActivation, activate } = useAudioAnalyser({
    audioUrl,
    onEnded: onSpeakingEnd,
    onError,
  })

  const isSpeaking = status === 'speaking'
  const isThinking = status === 'thinking'
  const isListening = status === 'listening'
  const isIdle = status === 'idle'
  const [avatarError, setAvatarError] = useState(false)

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

        {/* 摆动层（仅 thinking 态启用 CSS 摆动动画，其余态静止） */}
        <div
          className="relative"
          style={{
            transformOrigin: 'bottom center',
            animation: isThinking
              ? `digital-human-sway ${DIGITAL_HUMAN_CONFIG.thinking.swayPeriodMs}ms ease-in-out infinite`
              : 'none',
          }}
        >
          {avatarError ? (
            <div
              className="flex size-48 items-center justify-center rounded-2xl bg-gradient-to-b from-slate-100 to-slate-50 text-3xl font-semibold text-primary ring-1 ring-border/60 lg:size-64"
              style={avatarStyle}
              role="img"
              aria-label="AI 面试官"
            >
              AI
            </div>
          ) : (
            <img
              src={AVATAR_SRC}
              alt="AI 面试官"
              draggable={false}
              loading="lazy"
              decoding="async"
              data-role="avatar-image"
              data-state-bind="avatarState"
              data-effect-bind={EFFECT_BIND_JSON}
              style={avatarStyle}
              onError={() => setAvatarError(true)}
              className={cn(
                'size-48 select-none rounded-2xl object-contain lg:size-64 ring-1 ring-border/40 bg-white shadow-sm',
                // idle 态呼吸灯：opacity 0.8↔1.0 缓慢交替（spec.md §4.5）
                // 非 idle 态移除该 class，由 inline style 控制 opacity
                isIdle && 'animate-digital-human-breath',
              )}
            />
          )}
        </div>

        {/* autoplay 拦截时的激活按钮（保留现有降级机制） */}
        {needsActivation ? (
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
