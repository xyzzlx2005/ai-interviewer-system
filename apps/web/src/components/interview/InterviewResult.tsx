/**
 * InterviewResult — 面试结果视图（设计规范 §4.5.3 真源）
 *
 * 职责：
 *  - 展示最终总分（大号数字 + 等级 Badge）
 *  - 展示五维雷达图（专业能力/逻辑思维/沟通表达/抗压能力/岗位匹配度）
 *  - 展示维度评分详情（进度条 + 数值）
 *  - 展示优劣势分析（自动识别最高分/最低分维度）
 *  - 展示 AI 反馈与改进建议
 *  - 操作按钮：查看对话回放、再来一次
 *
 * 契约对齐：EndSessionResponse { session_id, final_score, feedback, dimension_scores? }
 * dimension_scores 为可选，缺失时仅展示总分与反馈。
 */
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  AwardIcon,
  RotateCcwIcon,
  HistoryIcon,
  TrendingUpIcon,
  TrendingDownIcon,
  LightbulbIcon,
  TargetIcon,
  ChevronDownIcon,
  ChevronRightIcon,
  FileTextIcon,
  BarChart3Icon,
} from 'lucide-react'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { cn } from '@/lib/utils'
import type { DimensionScores, DialogueLog, EndSessionResponse } from '@/types/interview'

export interface InterviewResultProps {
  /** 结束面试响应（含总分、维度评分、反馈） */
  result: EndSessionResponse
  /** 岗位名称（可选，标题展示） */
  positionTitle?: string
  /** 对话日志（可选，用于逐题回顾） */
  dialogueLogs?: DialogueLog[]
  /** 查看对话回放回调 */
  onReplay: () => void
  /** 再来一次回调 */
  onRetry: () => void
  className?: string
}

/** 维度字段 → 中文标签映射（与契约 DimensionScores 对齐） */
const DIMENSION_LABELS: Record<keyof DimensionScores, string> = {
  professional: '专业能力',
  logical: '逻辑思维',
  communication: '沟通表达',
  resilience: '抗压能力',
  fit: '岗位匹配度',
}

/** 维度展示顺序 */
const DIMENSION_ORDER: Array<keyof DimensionScores> = [
  'professional',
  'logical',
  'communication',
  'resilience',
  'fit',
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

/** 雷达图组件（纯 SVG 实现，零依赖） */
function RadarChart({ scores, size = 280 }: { scores: DimensionScores; size?: number }) {
  const center = size / 2
  const radius = size * 0.38
  const levels = 5
  const angleStep = (Math.PI * 2) / DIMENSION_ORDER.length

  const getPoint = (index: number, value: number) => {
    const angle = index * angleStep - Math.PI / 2
    const r = (value / 100) * radius
    return {
      x: center + r * Math.cos(angle),
      y: center + r * Math.sin(angle),
    }
  }

  const getLabelPoint = (index: number) => {
    const angle = index * angleStep - Math.PI / 2
    const r = radius + 28
    return {
      x: center + r * Math.cos(angle),
      y: center + r * Math.sin(angle),
    }
  }

  const dataPoints = DIMENSION_ORDER.map((key, i) => getPoint(i, scores[key]))
  const dataPath = dataPoints.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ') + ' Z'

  return (
    <svg
      width={size}
      height={size}
      viewBox={`0 0 ${size} ${size}`}
      className="w-full max-w-[280px]"
      role="img"
      aria-label="五维能力雷达图"
    >
      {/* 背景网格（5 层多边形） */}
      {Array.from({ length: levels }).map((_, levelIdx) => {
        const levelValue = ((levelIdx + 1) / levels) * 100
        const levelPoints = DIMENSION_ORDER.map((__, i) => getPoint(i, levelValue))
        const levelPath =
          levelPoints.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ') + ' Z'
        return (
          <path
            key={levelIdx}
            d={levelPath}
            fill="none"
            stroke="var(--border)"
            strokeWidth={1}
            opacity={0.6}
          />
        )
      })}

      {/* 轴线 */}
      {DIMENSION_ORDER.map((__, i) => {
        const outer = getPoint(i, 100)
        return (
          <line
            key={i}
            x1={center}
            y1={center}
            x2={outer.x}
            y2={outer.y}
            stroke="var(--border)"
            strokeWidth={1}
            opacity={0.4}
          />
        )
      })}

      {/* 数据区域填充 */}
      <defs>
        <linearGradient id="radarFill" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="var(--primary)" stopOpacity={0.5} />
          <stop offset="100%" stopColor="var(--secondary)" stopOpacity={0.4} />
        </linearGradient>
        <filter id="radarGlow" x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="3" result="blur" />
          <feComposite in="SourceGraphic" in2="blur" operator="over" />
        </filter>
      </defs>
      <path
        d={dataPath}
        fill="url(#radarFill)"
        stroke="var(--primary)"
        strokeWidth={2.5}
        filter="url(#radarGlow)"
      />

      {/* 数据点 */}
      {dataPoints.map((p, i) => (
        <circle
          key={i}
          cx={p.x}
          cy={p.y}
          r={5}
          fill="var(--primary)"
          stroke="var(--background)"
          strokeWidth={2.5}
        />
      ))}

      {/* 维度标签 */}
      {DIMENSION_ORDER.map((key, i) => {
        const pos = getLabelPoint(i)
        const score = scores[key]
        const isLeft = pos.x < center
        const isMiddle = Math.abs(pos.x - center) < 10
        return (
          <g key={key}>
            <text
              x={pos.x}
              y={pos.y - 6}
              textAnchor={isMiddle ? 'middle' : isLeft ? 'end' : 'start'}
              className="fill-muted-foreground"
              fontSize="12"
              fontWeight="500"
            >
              {DIMENSION_LABELS[key]}
            </text>
            <text
              x={pos.x}
              y={pos.y + 10}
              textAnchor={isMiddle ? 'middle' : isLeft ? 'end' : 'start'}
              className="fill-foreground"
              fontSize="13"
              fontWeight="600"
            >
              {score}
            </text>
          </g>
        )
      })}
    </svg>
  )
}

/** 优劣势分析结果 */
type AnalysisResult = {
  strengths: Array<{ key: keyof DimensionScores; label: string; score: number }>
  weaknesses: Array<{ key: keyof DimensionScores; label: string; score: number }>
}

/** 自动分析优劣势（前 2 名优势，后 2 名劣势） */
function analyzeStrengthsWeaknesses(scores: DimensionScores): AnalysisResult {
  const sorted = DIMENSION_ORDER.map((key) => ({
    key,
    label: DIMENSION_LABELS[key],
    score: scores[key],
  })).sort((a, b) => b.score - a.score)

  return {
    strengths: sorted.slice(0, 2),
    weaknesses: sorted.slice(-2).reverse(),
  }
}

export function InterviewResult({
  result,
  positionTitle,
  dialogueLogs,
  onReplay,
  onRetry,
  className,
}: InterviewResultProps) {
  const navigate = useNavigate()
  const { final_score, feedback, dimension_scores, report_id, session_id } = result
  const level = getScoreLevel(final_score)
  const analysis = dimension_scores ? analyzeStrengthsWeaknesses(dimension_scores) : null
  const [expandedQuestions, setExpandedQuestions] = useState<Set<number>>(new Set())
  const [showAllQuestions, setShowAllQuestions] = useState(false)

  const mainQuestions = dialogueLogs?.filter((q) => !q.is_follow_up) ?? []
  const displayedQuestions = showAllQuestions ? mainQuestions : mainQuestions.slice(0, 3)

  function toggleQuestion(questionId: number) {
    setExpandedQuestions((prev) => {
      const next = new Set(prev)
      if (next.has(questionId)) {
        next.delete(questionId)
      } else {
        next.add(questionId)
      }
      return next
    })
  }

  function getQuestionComment(score: number): string {
    if (score >= 85) return '回答优秀，要点全面，逻辑清晰，展现了扎实的专业基础。'
    if (score >= 70) return '回答良好，核心要点基本覆盖，部分细节可进一步完善。'
    if (score >= 60) return '回答及格，有一定基础，但知识点掌握不够系统，建议加强练习。'
    return '回答有待提升，建议回顾相关基础知识，多做针对性练习。'
  }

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
                {Math.round(final_score)}
              </span>
              <span className="pb-2 text-lg text-muted-foreground">/100</span>
            </div>
            <Badge variant={level.variant} className="relative z-10 text-xs font-medium">
              {level.label}
            </Badge>
          </div>

          {/* 五维雷达图 + 优劣势分析 */}
          {dimension_scores && analysis && (
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
              {/* 雷达图 */}
              <div
                className="flex flex-col items-center gap-3 rounded-2xl border border-border/60 bg-card p-5"
                data-role="radar-chart"
              >
                <div className="flex items-center gap-2 text-sm font-medium">
                  <TargetIcon className="size-4 text-accent" />
                  五维能力图谱
                </div>
                <RadarChart scores={dimension_scores} />
              </div>

              {/* 优劣势分析 */}
              <div className="flex flex-col gap-4">
                {/* 优势 */}
                <div
                  className="flex flex-col gap-3 rounded-2xl border border-emerald-500/20 bg-emerald-500/5 p-4"
                  data-role="strengths-analysis"
                >
                  <div className="flex items-center gap-2 text-sm font-medium text-emerald-600 dark:text-emerald-400">
                    <TrendingUpIcon className="size-4" />
                    核心优势
                  </div>
                  <div className="flex flex-col gap-2">
                    {analysis.strengths.map((item, idx) => (
                      <div key={item.key} className="flex items-center justify-between text-sm">
                        <span className="flex items-center gap-2">
                          <span className="flex size-5 items-center justify-center rounded-full bg-emerald-500/20 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                            {idx + 1}
                          </span>
                          {item.label}
                        </span>
                        <span className="font-semibold text-emerald-600 dark:text-emerald-400">
                          {item.score}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* 待提升 */}
                <div
                  className="flex flex-col gap-3 rounded-2xl border border-amber-500/20 bg-amber-500/5 p-4"
                  data-role="weaknesses-analysis"
                >
                  <div className="flex items-center gap-2 text-sm font-medium text-amber-600 dark:text-amber-400">
                    <TrendingDownIcon className="size-4" />
                    待提升方向
                  </div>
                  <div className="flex flex-col gap-2">
                    {analysis.weaknesses.map((item, idx) => (
                      <div key={item.key} className="flex items-center justify-between text-sm">
                        <span className="flex items-center gap-2">
                          <span className="flex size-5 items-center justify-center rounded-full bg-amber-500/20 text-xs font-semibold text-amber-600 dark:text-amber-400">
                            {idx + 1}
                          </span>
                          {item.label}
                        </span>
                        <span className="font-semibold text-amber-600 dark:text-amber-400">
                          {item.score}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* 维度评分详情 */}
          {dimension_scores && (
            <div className="flex flex-col gap-3" data-role="dimension-scores">
              <div className="text-sm font-medium text-foreground">维度评分详情</div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {DIMENSION_ORDER.map((key) => {
                  const score = dimension_scores[key]
                  const dimLevel = getScoreLevel(score)
                  return (
                    <div
                      key={key}
                      className="flex flex-col gap-2 rounded-xl border border-border/60 bg-card p-3.5 transition-shadow duration-200 hover:shadow-sm"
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
                      <div
                        className="h-1.5 w-full overflow-hidden rounded-full bg-muted"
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
            </div>
          )}

          {/* 逐题回顾 */}
          {mainQuestions.length > 0 && (
            <div className="flex flex-col gap-3" data-role="question-review">
              <div className="flex items-center gap-2 text-sm font-medium text-foreground">
                <div className="flex size-7 items-center justify-center rounded-lg bg-accent/10">
                  <FileTextIcon className="size-4 text-accent" />
                </div>
                <span>逐题回顾</span>
                <Badge variant="outline" className="ml-auto text-xs">
                  共 {mainQuestions.length} 题
                </Badge>
              </div>
              <div className="flex flex-col gap-2">
                {displayedQuestions.map((q, idx) => {
                  const isExpanded = expandedQuestions.has(q.question_id)
                  return (
                    <div
                      key={`${q.question_id}-${idx}`}
                      className="overflow-hidden rounded-xl border border-border/60 bg-card transition-shadow duration-200 hover:shadow-sm"
                      data-role="question-review-item"
                      data-question-id={q.question_id}
                    >
                      <button
                        type="button"
                        className="flex w-full items-center gap-3 p-3.5 text-left transition-colors duration-200 hover:bg-muted/30"
                        onClick={() => toggleQuestion(q.question_id)}
                        aria-expanded={isExpanded}
                      >
                        <span className="flex size-7 flex-shrink-0 items-center justify-center rounded-full bg-muted text-xs font-semibold text-muted-foreground">
                          {idx + 1}
                        </span>
                        <span className="flex-1 truncate text-sm font-medium text-foreground">
                          {q.question_text}
                        </span>
                        <Badge
                          variant="outline"
                          className={cn(
                            'flex-shrink-0 border-transparent text-xs',
                            q.score >= 70
                              ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                              : q.score >= 60
                                ? 'bg-amber-500/10 text-amber-600 dark:text-amber-400'
                                : 'bg-rose-500/10 text-rose-600 dark:text-rose-400',
                          )}
                        >
                          {q.score} 分
                        </Badge>
                        {isExpanded ? (
                          <ChevronDownIcon className="size-4 flex-shrink-0 text-muted-foreground" />
                        ) : (
                          <ChevronRightIcon className="size-4 flex-shrink-0 text-muted-foreground" />
                        )}
                      </button>
                      {isExpanded && (
                        <div className="flex flex-col gap-3 border-t border-border/60 bg-muted/20 p-4">
                          <div className="flex flex-col gap-1.5">
                            <span className="text-xs font-medium text-muted-foreground">
                              你的回答
                            </span>
                            <p className="text-sm leading-relaxed text-foreground/90">{q.answer}</p>
                          </div>
                          <div className="flex flex-col gap-1.5">
                            <span className="text-xs font-medium text-muted-foreground">
                              本题点评
                            </span>
                            <p
                              className={cn(
                                'text-sm leading-relaxed',
                                q.score >= 70
                                  ? 'text-emerald-700 dark:text-emerald-400'
                                  : q.score >= 60
                                    ? 'text-amber-700 dark:text-amber-400'
                                    : 'text-rose-700 dark:text-rose-400',
                              )}
                            >
                              {getQuestionComment(q.score)}
                            </p>
                          </div>
                        </div>
                      )}
                    </div>
                  )
                })}
                {mainQuestions.length > 3 && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setShowAllQuestions(!showAllQuestions)}
                    className="w-full text-xs text-muted-foreground hover:text-foreground"
                  >
                    {showAllQuestions ? '收起' : `展开全部 ${mainQuestions.length} 题`}
                  </Button>
                )}
              </div>
            </div>
          )}

          {/* AI 反馈与改进建议 */}
          <div className="flex flex-col gap-3" data-role="ai-feedback">
            <div className="flex items-center gap-2 text-sm font-medium text-foreground">
              <div className="flex size-7 items-center justify-center rounded-lg bg-accent/10">
                <LightbulbIcon className="size-4 text-accent" />
              </div>
              <span>AI 反馈与改进建议</span>
            </div>
            <div
              className="rounded-xl border border-border/60 bg-muted/30 p-4 text-sm leading-relaxed text-foreground/90 whitespace-pre-wrap max-h-80 overflow-y-auto"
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
            {report_id !== undefined && report_id !== null && (
              <Button
                variant="default"
                onClick={() => navigate(`/report/${session_id}`)}
                className="gap-2 bg-brand-gradient hover:opacity-90 transition-opacity"
              >
                <BarChart3Icon className="size-4" />
                查看完整报告
              </Button>
            )}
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
