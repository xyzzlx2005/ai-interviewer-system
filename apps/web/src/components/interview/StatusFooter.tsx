/**
 * StatusFooter — 底部信息栏(AI 原生界面协议 §2.3 / spec.md §三 真源)
 *
 * 职责:
 *  - 四栏布局:轮次 | 维度/状态文本 | 速率/总分 | 波形
 *  - 状态联动内容(200ms 过渡):
 *    · idle:      显示岗位 + 总题数
 *    · listening: 闪烁"收音中..."
 *    · thinking:  显示"AI 分析中..."
 *    · speaking:  高亮当前题目 + 关键词
 *    · ended:     显示总分 + 报告入口
 *  - 机器可读语义属性:
 *    · data-role="status-footer"
 *    · data-zone="status-footer"
 *    · data-stream="true"
 *    · data-waveform="active"
 *    · data-update-frequency="1s"
 *    · 子元素:data-role="round-indicator" / "dimension-tag" / "speed-indicator" / "waveform-canvas"
 *
 * 数据来源:
 *  - currentRound/totalRounds/dimension/answerRate: 面试实时数据
 *  - state: PanelAvatarState(驱动内容联动)
 *  - positionTitle/currentQuestion/finalScore: 状态相关展示数据
 *
 * 契约对齐:
 *  - 使用 footer 语义标签
 *  - 嵌入 Waveform 组件(idle/listening/speaking 显示波形,thinking/ended 为 silent)
 *  - 暗蓝调:bg-card/80 backdrop-blur border-t border-border
 *
 * 可访问性:
 *  - role="contentinfo"(footer 语义)
 *  - 状态变化 aria-live="polite"
 *  - 报告按钮有 aria-label
 */
import { FileText, Gauge, Hash, Layers, Radio } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { Waveform, type WaveformType } from '@/components/interview/Waveform'
import type { PanelAvatarState } from '@/components/interview/StatusIndicator'
import { cn } from '@/lib/utils'

export interface StatusFooterProps {
  /** 当前轮次 */
  currentRound: number
  /** 总轮次(可选,契约未提供时显示 "?") */
  totalRounds?: number
  /** 考核维度 */
  dimension?: string
  /** 答题速率(秒/题) */
  answerRate?: number
  /** 当前状态 */
  state: PanelAvatarState
  /** 麦克风是否真正开启（控制波形是否显示为录音状态） */
  isMicActive?: boolean
  /** 岗位名称(idle 态显示) */
  positionTitle?: string
  /** 当前题目(speaking 态高亮) */
  currentQuestion?: string
  /** 总分(ended 态显示) */
  finalScore?: number
  /** 查看报告回调(ended 态) */
  onViewReport?: () => void
  className?: string
}

/**
 * 将面板头像状态映射为波形类型。
 * - idle → idle(平缓正弦波)
 * - listening + 麦克风开启 → recording(随机柱状图)
 * - listening + 麦克风关闭 → idle(平缓正弦波，提示用户点击麦克风)
 * - speaking → playing(规律柱状图)
 * - thinking → idle(思考时也显示平缓波形，保持视觉活跃)
 * - ended → silent(结束时静默)
 */
function stateToWaveform(state: PanelAvatarState, isMicActive: boolean): WaveformType {
  switch (state) {
    case 'idle':
      return 'idle'
    case 'listening':
      return isMicActive ? 'recording' : 'idle'
    case 'speaking':
      return 'playing'
    case 'thinking':
      return 'idle'
    default:
      return 'silent'
  }
}

const STATE_COLORS: Record<PanelAvatarState, string> = {
  idle: '#00e5ff',
  listening: '#00e676',
  thinking: '#ffd740',
  speaking: '#ff4081',
  ended: '#64748b',
}

export function StatusFooter({
  currentRound,
  totalRounds,
  dimension: _dimension,
  answerRate,
  state,
  isMicActive = false,
  positionTitle,
  currentQuestion,
  finalScore,
  onViewReport,
  className,
}: StatusFooterProps) {
  const waveformType = stateToWaveform(state, isMicActive)
  const stateColor = STATE_COLORS[state]

  return (
    <footer
      data-role="status-footer"
      data-zone="status-footer"
      data-stream="true"
      data-waveform="active"
      data-update-frequency="1s"
      data-state={state}
      className={cn(
        'relative flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 transition-all duration-300',
        className,
      )}
      style={{
        background:
          'linear-gradient(180deg, rgba(18, 24, 41, 0.85) 0%, rgba(26, 34, 56, 0.9) 100%)',
        backdropFilter: 'blur(12px)',
        WebkitBackdropFilter: 'blur(12px)',
        borderTop: `1px solid ${stateColor}44`,
        boxShadow: `
          0 -4px 20px ${stateColor}12,
          inset 0 1px 0 rgba(255,255,255,0.04)
        `,
      }}
    >
      {/* 顶部发光线条 */}
      <div
        className="absolute top-0 left-0 right-0 h-px -translate-y-px"
        style={{
          background: `linear-gradient(90deg, transparent, ${stateColor}88 20%, ${stateColor} 50%, ${stateColor}88 80%, transparent)`,
          boxShadow: `0 0 10px ${stateColor}, 0 0 20px ${stateColor}66`,
          opacity: state !== 'ended' ? 0.8 : 0.3,
        }}
        aria-hidden="true"
      />

      {/* 角落装饰 - 左上 */}
      <div
        className="absolute top-0 left-0 size-4 border-l-2"
        style={{
          borderColor: stateColor,
          borderTop: `2px solid ${stateColor}`,
          borderTopLeftRadius: '0.5rem',
          boxShadow: `-2px -2px 8px ${stateColor}66`,
        }}
        aria-hidden="true"
      />
      {/* 角落装饰 - 右上 */}
      <div
        className="absolute top-0 right-0 size-4 border-r-2"
        style={{
          borderColor: stateColor,
          borderTop: `2px solid ${stateColor}`,
          borderTopRightRadius: '0.5rem',
          boxShadow: `2px -2px 8px ${stateColor}66`,
        }}
        aria-hidden="true"
      />
      {/* 栏 1:轮次指示器(始终显示) - 科技感风格 */}
      <div
        data-role="round-indicator"
        className="flex shrink-0 items-center gap-1.5"
        aria-live="polite"
        style={{ fontFamily: 'var(--font-mono)' }}
      >
        <Hash
          className="size-3.5"
          style={{ color: stateColor, filter: `drop-shadow(0 0 4px ${stateColor}88)` }}
          aria-hidden="true"
        />
        <span className="text-xs tracking-wider text-muted-foreground uppercase">Round</span>
        <span
          className="text-sm font-bold tracking-wider"
          style={{
            color: stateColor,
            textShadow: `0 0 8px ${stateColor}80`,
          }}
        >
          {String(currentRound).padStart(2, '0')}
          {totalRounds !== undefined ? `/${String(totalRounds).padStart(2, '0')}` : '/--'}
        </span>
      </div>

      {/* 栏 2:维度/状态文本(根据 state 联动) - 科技感发光效果 */}
      <div
        data-role="dimension-tag"
        className="flex min-w-0 flex-1 items-center justify-center gap-1.5 text-sm"
        aria-live="polite"
      >
        {state === 'idle' && (
          <span className="flex items-center gap-1.5 text-muted-foreground">
            <Layers className="size-3.5 shrink-0" aria-hidden="true" />
            <span className="truncate text-sm">{positionTitle ? positionTitle : '系统待机'}</span>
          </span>
        )}
        {state === 'listening' && (
          <span
            data-role="status-stream"
            className={cn('flex items-center gap-1.5')}
            style={{
              color: isMicActive ? STATE_COLORS.listening : '#94a3b8',
              fontFamily: 'var(--font-mono)',
              letterSpacing: '0.05em',
            }}
          >
            {isMicActive ? (
              <>
                <Radio
                  className="size-3.5 animate-pulse"
                  style={{
                    filter: `drop-shadow(0 0 4px ${STATE_COLORS.listening})`,
                  }}
                  aria-hidden="true"
                />
                <span
                  className="animate-pulse font-semibold uppercase text-xs"
                  style={{ textShadow: `0 0 8px ${STATE_COLORS.listening}80` }}
                >
                  RECORDING
                </span>
              </>
            ) : (
              <>
                <Radio className="size-3.5" aria-hidden="true" />
                <span className="font-medium text-xs">等待输入</span>
              </>
            )}
          </span>
        )}
        {state === 'thinking' && (
          <span
            data-role="status-stream"
            className="flex items-center gap-1.5"
            style={{
              color: STATE_COLORS.thinking,
              fontFamily: 'var(--font-mono)',
              letterSpacing: '0.05em',
            }}
          >
            <span
              className="animate-thinking-pulse font-semibold uppercase text-xs"
              style={{ textShadow: `0 0 8px ${STATE_COLORS.thinking}80` }}
            >
              ● PROCESSING
            </span>
          </span>
        )}
        {state === 'speaking' && (
          <span
            data-role="status-stream"
            className="flex min-w-0 items-center gap-1.5"
            style={{
              color: STATE_COLORS.speaking,
              fontFamily: 'var(--font-mono)',
            }}
          >
            <span
              className="shrink-0 font-semibold uppercase text-xs"
              style={{
                textShadow: `0 0 8px ${STATE_COLORS.speaking}80`,
                letterSpacing: '0.05em',
              }}
            >
              AI:
            </span>
            <span className="truncate text-sm">{currentQuestion ?? '播报中...'}</span>
          </span>
        )}
        {state === 'ended' && (
          <span className="flex items-center gap-1.5 text-muted-foreground">
            <Layers className="size-3.5 shrink-0" aria-hidden="true" />
            <span className="font-medium">面试已结束</span>
          </span>
        )}
      </div>

      {/* 栏 3:速率/总分(根据 state 联动) - 科技感数字字体 */}
      <div
        data-role="speed-indicator"
        className="flex shrink-0 items-center gap-2 text-sm"
        aria-live="polite"
        style={{ fontFamily: 'var(--font-mono)' }}
      >
        {state === 'ended' ? (
          <>
            <span className="text-xs tracking-wider text-muted-foreground uppercase">Score</span>
            <span
              className="text-lg font-bold tracking-wider"
              style={{
                background: 'linear-gradient(135deg, #00e5ff 0%, #7c4dff 100%)',
                WebkitBackgroundClip: 'text',
                backgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
                filter: 'drop-shadow(0 0 8px rgba(0, 229, 255, 0.5))',
              }}
            >
              {finalScore ?? '--'}
            </span>
            {onViewReport && (
              <Button
                type="button"
                variant="outline"
                size="xs"
                aria-label="查看面试报告"
                className="gap-1 border-primary/40 text-primary hover:bg-primary/10"
                style={{
                  boxShadow: '0 0 10px rgba(0, 229, 255, 0.2)',
                }}
                onClick={onViewReport}
              >
                <FileText className="size-3" aria-hidden="true" />
                报告
              </Button>
            )}
          </>
        ) : (
          answerRate !== undefined && (
            <>
              <Gauge
                className="size-3.5"
                style={{ color: stateColor, filter: `drop-shadow(0 0 3px ${stateColor}66)` }}
                aria-hidden="true"
              />
              <span className="text-xs tracking-wider text-muted-foreground uppercase">Speed</span>
              <span
                className="font-bold tracking-wider"
                style={{
                  color: stateColor,
                  textShadow: `0 0 6px ${stateColor}66`,
                }}
              >
                {answerRate.toFixed(1)}s
              </span>
            </>
          )
        )}
      </div>

      {/* 栏 4:波形区域(嵌入 Waveform 组件) - 霓虹发光效果 */}
      <div
        className="flex shrink-0 items-center rounded-md px-2 py-1"
        style={{
          backgroundColor: `${stateColor}0d`,
          border: `1px solid ${stateColor}22`,
          boxShadow: `inset 0 0 8px ${stateColor}0a`,
        }}
      >
        <Waveform type={waveformType} height={28} className="w-24" />
      </div>
    </footer>
  )
}
