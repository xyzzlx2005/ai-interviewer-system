/**
 * InterviewResult — 面试结果视图（设计规范 §4.5.3 真源）
 *
 * 职责：
 *  - 展示最终总分（大号数字 + 等级 Badge）
 *  - 展示四维度评分（专业能力/逻辑思维/沟通表达/岗位匹配度，原生 Progress 条）
 *  - 展示 AI 反馈（ScrollArea 不可用时用 max-h + overflow-auto）
 *  - 操作按钮：查看对话回放、再来一次
 *
 * 契约对齐：EndSessionResponse { session_id, final_score, feedback, dimension_scores? }
 * dimension_scores 为可选，缺失时仅展示总分与反馈。
 *
 * 视觉优化：总分区域增加渐变光晕装饰、进度条增加渐变色彩、
 * 反馈区域增加图标背景、按钮样式优化。
 */
import { AwardIcon, RotateCcwIcon, HistoryIcon, MessageSquareIcon } from 'lucide-react'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { cn } from '@/lib/utils'
import type { DimensionScores, EndSessionResponse } from '@/types/interview'

export interface InterviewResultProps {
  /** 结束面试响应（含总分、维度评分、反馈） */
  result: EndSessionResponse
  /** 岗位名称（可选，标题展示） */
  positionTitle?: string
  /** 查看对话回放回调 */
  onReplay: () => void
  /** 再来一次回调 */
  onRetry: () => void
  className?: string
}

/** 维度字段 → 中文标签映射（与契约 DimensionScores 对齐） */
const DIMENSION_LABELS: Record<keyof DimensionScores, string> = {
  professional: '专业能力',
  logic: '逻辑思维',
  communication: '沟通表达',
  match: '岗位匹配度',
}

/** 维度展示顺序 */
const DIMENSION_ORDER: Array<keyof DimensionScores> = [
  'professional',
  'logic',
  'communication',
  'match',
]

type ScoreLevel = {
  variant: 'success' | 'warning' | 'destructive'
  label: string
  gradient: string
}

/** 得分等级映射（设计规范 §3.3） */
function getScoreLevel(score: number): ScoreLevel {
  if (score >= 80)
    return {
      variant: 'success',
      label: '优秀',
      gradient: 'from-emerald-500 to-green-500',
    }
  if (score >= 60)
    return {
      variant: 'warning',
      label: '良好',
      gradient: 'from-amber-500 to-orange-500',
    }
  return {
    variant: 'destructive',
    label: '待提升',
    gradient: 'from-rose-500 to-red-500',
  }
}

export function InterviewResult({
  result,
  positionTitle,
  onReplay,
  onRetry,
  className,
}: InterviewResultProps) {
  const { final_score, feedback, dimension_scores } = result
  const level = getScoreLevel(final_score)

  return (
    <div
      className={cn('animate-scale-in', className)}
      data-page="interview"
      data-role="interview-result"
      data-state="result"
    >
      <Card className="overflow-hidden">
        {/* 顶部装饰渐变条 */}
        <div className={cn('h-1.5 w-full bg-gradient-to-r', level.gradient)} aria-hidden="true" />

        <CardHeader className="pb-2">
          <CardTitle className="flex items-center gap-2 text-lg">
            <AwardIcon className="size-5 text-accent" />
            面试已完成
            {positionTitle && (
              <span className="text-sm font-normal text-muted-foreground">· {positionTitle}</span>
            )}
          </CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-8 pt-4">
          {/* 最终总分 */}
          <div
            className="relative flex flex-col items-center gap-3 rounded-2xl bg-gradient-to-b from-muted/50 to-transparent p-8"
            data-role="score-display"
            data-value={final_score}
          >
            {/* 装饰光晕 */}
            <div
              className={cn(
                'pointer-events-none absolute inset-0 rounded-2xl bg-gradient-to-b opacity-10 blur-2xl',
                level.gradient,
              )}
              aria-hidden="true"
            />
            <div className="relative z-10 flex items-end gap-1">
              <span
                className={cn(
                  'text-6xl font-bold bg-gradient-to-br bg-clip-text text-transparent',
                  level.gradient,
                )}
              >
                {final_score}
              </span>
              <span className="pb-2 text-lg text-muted-foreground">/100</span>
            </div>
            <Badge variant={level.variant} className="relative z-10 text-xs font-medium">
              {level.label}
            </Badge>
          </div>

          {/* 维度评分（若有） */}
          {dimension_scores && (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {DIMENSION_ORDER.map((key) => {
                const score = dimension_scores[key]
                const dimLevel = getScoreLevel(score)
                return (
                  <div
                    key={key}
                    className="flex flex-col gap-2.5 rounded-xl border border-border/60 bg-card p-4 transition-shadow duration-200 hover:shadow-sm"
                    data-role="dimension-score"
                    data-dimension={key}
                    data-value={score}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-medium text-foreground">
                        {DIMENSION_LABELS[key]}
                      </span>
                      <span
                        className={cn(
                          'text-sm font-semibold bg-gradient-to-r bg-clip-text text-transparent',
                          dimLevel.gradient,
                        )}
                      >
                        {score}
                      </span>
                    </div>
                    {/* 原生进度条 */}
                    <div
                      className="h-2 w-full overflow-hidden rounded-full bg-muted"
                      role="progressbar"
                      aria-valuenow={score}
                      aria-valuemin={0}
                      aria-valuemax={100}
                      aria-label={DIMENSION_LABELS[key]}
                    >
                      <div
                        className={cn(
                          'h-full rounded-full bg-gradient-to-r transition-all duration-700 ease-out',
                          dimLevel.gradient,
                        )}
                        style={{ width: `${Math.min(score, 100)}%` }}
                      />
                    </div>
                  </div>
                )
              })}
            </div>
          )}

          {/* AI 反馈 */}
          <div className="flex flex-col gap-3" data-role="ai-feedback">
            <div className="flex items-center gap-2 text-sm font-medium text-foreground">
              <div className="flex size-7 items-center justify-center rounded-lg bg-accent/10">
                <MessageSquareIcon className="size-4 text-accent" />
              </div>
              <span>AI 反馈与建议</span>
            </div>
            <div
              className="rounded-xl border border-border/60 bg-muted/30 p-4 text-sm leading-relaxed text-foreground/90 whitespace-pre-wrap max-h-60 overflow-y-auto"
              data-role="feedback-content"
            >
              {feedback || '暂无反馈'}
            </div>
          </div>

          {/* 操作按钮 */}
          <div className="flex flex-col gap-3 sm:flex-row sm:justify-center pt-2">
            <Button
              variant="outline"
              onClick={onReplay}
              className="gap-2 transition-all duration-200 hover:bg-muted"
            >
              <HistoryIcon className="size-4" />
              查看对话回放
            </Button>
            <Button
              onClick={onRetry}
              className="gap-2 bg-brand-gradient hover:opacity-90 transition-opacity"
            >
              <RotateCcwIcon className="size-4" />
              再来一次
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
