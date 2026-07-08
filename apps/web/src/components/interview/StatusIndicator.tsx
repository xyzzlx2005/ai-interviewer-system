/**
 * StatusIndicator — 状态指示器(AI 原生界面协议 §2.6 / spec.md §三 真源)
 *
 * 职责:
 *  - 三重标识:颜色 + 文字 + 图标(WCAG 2.1 AA,不仅依赖颜色)
 *  - 5 状态映射:idle / listening / thinking / speaking / ended
 *  - 机器可读语义属性:
 *    · data-subrole="status-indicator"(tasks.md 要求)
 *    · data-role="status-indicator"(协议文档 §2.6 要求,双重标识兼容)
 *    · data-state-bind="avatarState"
 *    · data-color-bind='{"idle":"#22D3EE","listening":"#34D399",...}'
 *    · data-state(当前状态)
 *    · 子元素:data-role="status-text" + data-role="status-icon"
 *
 * 数据来源:
 *  - state: PanelAvatarState(独立类型,不修改 DigitalHumanStatus)
 *
 * 状态映射表(与 spec.md §1.1 状态语义色一致):
 * | 状态       | 色值     | 文案      | 图标(lucide-react) | 动画   |
 * |-----------|----------|-----------|---------------------|--------|
 * | idle      | #22D3EE  | 待机中    | Circle              | 无     |
 * | listening | #34D399  | 倾听中... | Mic                 | pulse  |
 * | thinking  | #FBBF24  | 思考中... | Loader2             | spin   |
 * | speaking  | #F472B6  | 播报中... | Volume2             | pulse  |
 * | ended     | #94A3B8  | 已结束    | CircleCheck         | 无     |
 *
 * 可访问性:
 *  - role="status" + aria-live="polite" 通知状态变化
 *  - 状态点带脉冲动画(speaking/listening)或旋转动画(thinking)
 *  - 颜色使用内联 style(5 种状态色为动态值,无法用静态 class)
 *
 * 契约对齐:
 *  - 状态色与 index.css --status-* 变量、spec.md §1.1 一致
 */
import { CircleCheck, Circle, Loader2, Mic, Volume2, type LucideIcon } from 'lucide-react'

import { cn } from '@/lib/utils'

/** 面试舱面板头像状态(独立于 DigitalHumanStatus,5 态完整状态机) */
export type PanelAvatarState = 'idle' | 'listening' | 'thinking' | 'speaking' | 'ended'

export interface StatusIndicatorProps {
  /** 当前状态 */
  state: PanelAvatarState
  /** 尺寸 */
  size?: 'sm' | 'md' | 'lg'
  /** 是否显示文字 */
  showText?: boolean
  className?: string
}

interface StateConfig {
  /** 状态色(与 spec.md §1.1 一致) */
  color: string
  /** 状态文案 */
  text: string
  /** lucide-react 图标组件 */
  Icon: LucideIcon
  /** 动画类型 */
  animate: 'none' | 'pulse' | 'spin'
}

const STATE_CONFIGS: Record<PanelAvatarState, StateConfig> = {
  idle: { color: '#22D3EE', text: '待机中', Icon: Circle, animate: 'none' },
  listening: { color: '#34D399', text: '倾听中...', Icon: Mic, animate: 'pulse' },
  thinking: { color: '#FBBF24', text: '思考中...', Icon: Loader2, animate: 'spin' },
  speaking: { color: '#F472B6', text: '播报中...', Icon: Volume2, animate: 'pulse' },
  ended: { color: '#94A3B8', text: '已结束', Icon: CircleCheck, animate: 'none' },
}

/** 机器可读:状态到颜色的 JSON 映射(单引号包裹 JSON 字符串) */
const COLOR_BIND_JSON =
  '{"idle":"#22D3EE","listening":"#34D399","thinking":"#FBBF24","speaking":"#F472B6","ended":"#94A3B8"}'

const SIZE_CLASSES = {
  sm: { dot: 'size-2', icon: 'size-3.5', text: 'text-xs' },
  md: { dot: 'size-2.5', icon: 'size-4', text: 'text-sm' },
  lg: { dot: 'size-3', icon: 'size-5', text: 'text-base' },
} as const

export function StatusIndicator({
  state,
  size = 'md',
  showText = true,
  className,
}: StatusIndicatorProps) {
  const config = STATE_CONFIGS[state]
  const sizeClass = SIZE_CLASSES[size]
  const { Icon } = config

  const isThinking = state === 'thinking'
  const isListening = state === 'listening'
  const isSpeaking = state === 'speaking'

  return (
    <div
      data-subrole="status-indicator"
      data-role="status-indicator"
      data-state-bind="avatarState"
      data-color-bind={COLOR_BIND_JSON}
      data-state={state}
      role="status"
      aria-live="polite"
      aria-label={`面试官状态:${config.text}`}
      className={cn(
        'inline-flex items-center gap-2.5 rounded-full px-3 py-1.5 transition-all duration-300',
        className,
      )}
      style={{
        backgroundColor: `${config.color}12`,
        border: `1px solid ${config.color}33`,
        boxShadow: `0 0 15px ${config.color}15, inset 0 1px 0 rgba(255,255,255,0.04)`,
      }}
    >
      {/* 状态点:颜色标识 + 增强发光脉冲动画(thinking 加速) */}
      <span data-role="status-dot" className="relative inline-flex" aria-hidden="true">
        {/* 外层扩散光晕 */}
        <span
          className={cn(
            'absolute inline-flex rounded-full opacity-60',
            sizeClass.dot,
            isListening && 'animate-ping',
            isSpeaking && 'animate-ping',
            isThinking && 'animate-thinking-ping',
          )}
          style={{ backgroundColor: config.color }}
        />
        {/* 内层发光核心 */}
        <span
          className={cn(
            'relative inline-flex rounded-full',
            sizeClass.dot,
            config.animate === 'pulse' && 'animate-pulse',
            isThinking && 'animate-thinking-pulse',
          )}
          style={{
            backgroundColor: config.color,
            boxShadow: `
              0 0 6px ${config.color},
              0 0 12px ${config.color}aa,
              0 0 20px ${config.color}55
            `,
          }}
        />
      </span>

      {/* 状态图标:图标标识 + 发光效果(thinking 态旋转) */}
      <Icon
        data-role="status-icon"
        className={cn(sizeClass.icon, config.animate === 'spin' && 'animate-spin')}
        style={{
          color: config.color,
          filter: `drop-shadow(0 0 4px ${config.color}cc) drop-shadow(0 0 8px ${config.color}66)`,
        }}
        aria-hidden="true"
      />

      {/* 状态文字:科技感字体 + 发光效果 */}
      {showText && (
        <span
          data-role="status-text"
          className={cn('font-semibold uppercase tracking-wider', sizeClass.text)}
          style={{
            color: config.color,
            fontFamily: 'var(--font-mono)',
            textShadow: `0 0 8px ${config.color}80, 0 0 16px ${config.color}40`,
            letterSpacing: '0.05em',
          }}
        >
          {config.text}
        </span>
      )}
    </div>
  )
}
