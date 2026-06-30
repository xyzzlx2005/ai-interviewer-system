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
 * - listening → recording(随机柱状图)
 * - speaking → playing(规律柱状图)
 * - thinking → idle(思考时也显示平缓波形，保持视觉活跃)
 * - ended → silent(结束时静默)
 */
function stateToWaveform(state: PanelAvatarState): WaveformType {
  switch (state) {
    case 'idle':
      return 'idle'
    case 'listening':
      return 'recording'
    case 'speaking':
      return 'playing'
    case 'thinking':
      return 'idle'
    default:
      return 'silent'
  }
}

export function StatusFooter({
  currentRound,
  totalRounds,
  dimension,
  answerRate,
  state,
  positionTitle,
  currentQuestion,
  finalScore,
  onViewReport,
  className,
}: StatusFooterProps) {
  const waveformType = stateToWaveform(state)

  return (
    <footer
      data-role="status-footer"
      data-zone="status-footer"
      data-stream="true"
      data-waveform="active"
      data-update-frequency="1s"
      data-state={state}
      className={cn(
        'flex flex-wrap items-center justify-between gap-3 border-t border-border bg-card/80 px-4 py-2.5 backdrop-blur-sm transition-all duration-200',
        className,
      )}
    >
      {/* 栏 1:轮次指示器(始终显示) */}
      <div
        data-role="round-indicator"
        className="flex shrink-0 items-center gap-1.5 text-sm"
        aria-live="polite"
      >
        <Hash className="size-3.5 text-muted-foreground" aria-hidden="true" />
        <span className="text-muted-foreground">轮次:</span>
        <span className="font-semibold text-foreground">
          {currentRound}
          {totalRounds !== undefined ? `/${totalRounds}` : '/?'}
        </span>
      </div>

      {/* 栏 2:维度/状态文本(根据 state 联动) */}
      <div
        data-role="dimension-tag"
        className="flex min-w-0 flex-1 items-center justify-center gap-1.5 text-sm"
        aria-live="polite"
      >
        {state === 'idle' && (
          <>
            <Layers className="size-3.5 shrink-0 text-muted-foreground" aria-hidden="true" />
            <span className="truncate text-muted-foreground">
              {positionTitle ? `岗位:${positionTitle}` : '准备就绪'}
            </span>
            {dimension && <span className="shrink-0 text-muted-foreground/70">· {dimension}</span>}
          </>
        )}
        {state === 'listening' && (
          <span data-role="status-stream" className="flex items-center gap-1.5 text-[#34D399]">
            <Radio className="size-3.5 animate-pulse" aria-hidden="true" />
            <span className="animate-pulse font-medium">收音中...</span>
          </span>
        )}
        {state === 'thinking' && (
          <span data-role="status-stream" className="flex items-center gap-1.5 text-[#FBBF24]">
            <span className="font-medium">AI 分析中...</span>
          </span>
        )}
        {state === 'speaking' && (
          <span
            data-role="status-stream"
            className="flex min-w-0 items-center gap-1.5 text-[#F472B6]"
          >
            <span className="shrink-0 font-medium">正在追问:</span>
            <span className="truncate">{currentQuestion ?? '播报中...'}</span>
          </span>
        )}
        {state === 'ended' && (
          <span className="flex items-center gap-1.5 text-muted-foreground">
            <Layers className="size-3.5 shrink-0" aria-hidden="true" />
            <span>面试已结束</span>
          </span>
        )}
      </div>

      {/* 栏 3:速率/总分(根据 state 联动) */}
      <div
        data-role="speed-indicator"
        className="flex shrink-0 items-center gap-2 text-sm"
        aria-live="polite"
      >
        {state === 'ended' ? (
          <>
            <span className="text-muted-foreground">总分:</span>
            <span className="bg-brand-gradient bg-clip-text font-bold text-transparent">
              {finalScore ?? '--'}
            </span>
            {onViewReport && (
              <Button
                type="button"
                variant="outline"
                size="xs"
                aria-label="查看面试报告"
                className="border-primary/40 text-primary hover:bg-primary/10"
                onClick={onViewReport}
              >
                <FileText className="size-3" aria-hidden="true" />
                查看报告
              </Button>
            )}
          </>
        ) : (
          answerRate !== undefined && (
            <>
              <Gauge className="size-3.5 text-muted-foreground" aria-hidden="true" />
              <span className="text-muted-foreground">
                速率:
                <span className="font-medium text-foreground">{answerRate.toFixed(1)}s/题</span>
              </span>
            </>
          )
        )}
      </div>

      {/* 栏 4:波形区域(嵌入 Waveform 组件) */}
      <div className="flex shrink-0 items-center">
        <Waveform type={waveformType} height={32} className="w-24" />
      </div>
    </footer>
  )
}
