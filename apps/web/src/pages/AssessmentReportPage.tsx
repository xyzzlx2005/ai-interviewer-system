/**
 * 评估报告页（/report/:sessionId）— Task 19 多维度AI评估报告
 *
 * 职责：
 *  - 加载报告数据（getInterviewReport，轮询生成中状态）
 *  - 展示综合总分 + 5维雷达图
 *  - 展示优势/不足分析
 *  - 展示逐题点评（可展开收起）
 *  - 展示改进建议（含练习方法）
 *  - 降级提示：AI不可用时显示黄色警告条
 *  - 重新生成按钮（手动触发重新生成报告）
 *
 * 契约对齐：
 *  - GET /api/interview/sessions/{session_id}/report
 *      → 200 InterviewReportResponse
 *      → 202 ReportGeneratingResponse（生成中，轮询）
 *  - POST /api/interview/sessions/{session_id}/report/regenerate
 *      → 202 ReportGeneratingResponse
 *
 * 状态机：loading → generating → ready | error
 */
import { useCallback, useEffect, useRef, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { toast } from 'sonner'
import {
  AlertTriangleIcon,
  ArrowLeftIcon,
  AwardIcon,
  ChevronDownIcon,
  ChevronRightIcon,
  FileTextIcon,
  LightbulbIcon,
  RefreshCwIcon,
  TargetIcon,
  TrendingDownIcon,
  TrendingUpIcon,
} from 'lucide-react'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { cn } from '@/lib/utils'
import { formatDateTime } from '@/lib/format'
import { getInterviewReport, regenerateInterviewReport } from '@/services/interviewService'
import type {
  DimensionScores,
  InterviewReportResponse,
  QuestionReview,
  ReportGeneratingResponse,
} from '@/types/interview'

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

/** 得分等级映射 */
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
function RadarChart({ scores, size = 300 }: { scores: DimensionScores; size?: number }) {
  const center = size / 2
  const radius = size * 0.36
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
    const r = radius + 32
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
      className="w-full max-w-[300px]"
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
        <linearGradient id="reportRadarFill" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="var(--primary)" stopOpacity={0.5} />
          <stop offset="100%" stopColor="var(--secondary)" stopOpacity={0.4} />
        </linearGradient>
        <filter id="reportRadarGlow" x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="4" result="blur" />
          <feComposite in="SourceGraphic" in2="blur" operator="over" />
        </filter>
      </defs>
      <path
        d={dataPath}
        fill="url(#reportRadarFill)"
        stroke="var(--primary)"
        strokeWidth={2.5}
        filter="url(#reportRadarGlow)"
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

/** 题目类型 → 中文标签映射 */
const QUESTION_TYPE_LABELS: Record<string, string> = {
  technical: '技术题',
  behavioral: '行为题',
  situational: '场景题',
  pressure: '压力题',
}

/** 轮询间隔（秒）：生成中状态下每隔多久重试一次 */
const POLLING_INTERVAL_MS = 3000
/** 最大轮询次数（防止无限轮询） */
const MAX_POLLING_COUNT = 20

type PageState = 'loading' | 'generating' | 'ready' | 'error'

/** 类型守卫：判断是否为生成中响应 */
function isGenerating(
  data: InterviewReportResponse | ReportGeneratingResponse,
): data is ReportGeneratingResponse {
  return 'status' in data && (data as ReportGeneratingResponse).status === 'generating'
}

export function AssessmentReportPage() {
  const { sessionId } = useParams<{ sessionId: string }>()
  const navigate = useNavigate()

  const [pageState, setPageState] = useState<PageState>('loading')
  const [report, setReport] = useState<InterviewReportResponse | null>(null)
  const [generatingInfo, setGeneratingInfo] = useState<ReportGeneratingResponse | null>(null)
  const [errorMsg, setErrorMsg] = useState('')
  const [expandedQuestions, setExpandedQuestions] = useState<Set<number>>(new Set())
  const [isRegenerating, setIsRegenerating] = useState(false)

  const pollingCountRef = useRef(0)
  const pollingTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const mountedRef = useRef(true)

  useEffect(() => {
    mountedRef.current = true
    return () => {
      mountedRef.current = false
      if (pollingTimerRef.current) {
        clearTimeout(pollingTimerRef.current)
        pollingTimerRef.current = null
      }
    }
  }, [])

  const fetchReport = useCallback(async () => {
    if (!sessionId) return
    try {
      const result = await getInterviewReport(Number(sessionId))
      if (!mountedRef.current) return

      if (isGenerating(result)) {
        setGeneratingInfo(result)
        setPageState('generating')
        // 继续轮询（未超过最大次数时）
        pollingCountRef.current += 1
        if (pollingCountRef.current < MAX_POLLING_COUNT) {
          pollingTimerRef.current = setTimeout(() => {
            void fetchReport()
          }, POLLING_INTERVAL_MS)
        }
      } else {
        setReport(result)
        setPageState('ready')
      }
    } catch (err) {
      if (!mountedRef.current) return
      setErrorMsg(err instanceof Error ? err.message : '加载报告失败')
      setPageState('error')
    }
  }, [sessionId])

  // 初始加载
  useEffect(() => {
    if (!sessionId) return
    pollingCountRef.current = 0
    void fetchReport()
    return () => {
      if (pollingTimerRef.current) {
        clearTimeout(pollingTimerRef.current)
        pollingTimerRef.current = null
      }
    }
  }, [sessionId, fetchReport])

  const handleRegenerate = useCallback(async () => {
    if (!sessionId) return
    setIsRegenerating(true)
    try {
      const result = await regenerateInterviewReport(Number(sessionId))
      if (!mountedRef.current) return
      setGeneratingInfo(result)
      setPageState('generating')
      pollingCountRef.current = 0
      pollingTimerRef.current = setTimeout(() => {
        void fetchReport()
      }, POLLING_INTERVAL_MS)
      toast.info('报告重新生成中，请稍候...')
    } catch (err) {
      if (!mountedRef.current) return
      toast.error(err instanceof Error ? err.message : '重新生成失败')
    } finally {
      if (mountedRef.current) setIsRegenerating(false)
    }
  }, [sessionId, fetchReport])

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

  // 无效会话 ID
  if (!sessionId) {
    return (
      <Card className="mx-auto max-w-2xl">
        <CardContent className="flex flex-col items-center gap-4 py-12">
          <AlertTriangleIcon className="size-10 text-destructive" />
          <p className="text-sm text-muted-foreground">报告 ID 无效</p>
          <Button variant="outline" onClick={() => navigate('/history')}>
            返回面试记录
          </Button>
        </CardContent>
      </Card>
    )
  }

  // 加载中
  if (pageState === 'loading') {
    return (
      <div className="mx-auto max-w-4xl space-y-6">
        <div className="flex items-center gap-3">
          <Skeleton className="h-9 w-9 rounded-lg" />
          <Skeleton className="h-6 w-48" />
        </div>
        <Card>
          <CardContent className="flex flex-col items-center gap-4 py-12">
            <Skeleton className="size-64" />
            <Skeleton className="h-5 w-32" />
          </CardContent>
        </Card>
      </div>
    )
  }

  // 生成中
  if (pageState === 'generating') {
    return (
      <div className="mx-auto max-w-4xl space-y-6">
        <Button variant="ghost" size="sm" onClick={() => navigate(-1)} className="w-fit gap-1.5">
          <ArrowLeftIcon className="size-4" />
          返回
        </Button>
        <Card>
          <CardContent className="flex flex-col items-center gap-4 py-16">
            <div className="relative">
              <RefreshCwIcon className="size-12 animate-spin text-accent" />
            </div>
            <div className="text-center">
              <p className="text-base font-medium text-foreground">评估报告生成中</p>
              <p className="mt-1 text-sm text-muted-foreground">
                {generatingInfo?.message ?? 'AI 正在分析面试表现，请稍候...'}
              </p>
              {generatingInfo?.estimated_time && (
                <p className="mt-2 text-xs text-muted-foreground">
                  预计剩余时间：约 {generatingInfo.estimated_time} 秒
                </p>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    )
  }

  // 错误
  if (pageState === 'error') {
    return (
      <div className="mx-auto max-w-4xl space-y-6">
        <Button variant="ghost" size="sm" onClick={() => navigate(-1)} className="w-fit gap-1.5">
          <ArrowLeftIcon className="size-4" />
          返回
        </Button>
        <Card>
          <CardContent className="flex flex-col items-center gap-4 py-12">
            <AlertTriangleIcon className="size-10 text-destructive" />
            <div className="text-center">
              <p className="font-medium text-foreground">加载报告失败</p>
              {errorMsg && <p className="mt-1 text-sm text-muted-foreground">{errorMsg}</p>}
            </div>
            <div className="flex gap-2">
              <Button variant="outline" onClick={() => navigate('/history')}>
                返回面试记录
              </Button>
              <Button onClick={fetchReport} className="gap-1.5">
                <RefreshCwIcon className="size-4" />
                重试
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    )
  }

  // 报告就绪
  if (pageState === 'ready' && report) {
    const level = getScoreLevel(report.total_score)

    return (
      <div className="mx-auto max-w-4xl space-y-6">
        {/* 返回 + 标题栏 */}
        <div className="flex items-center justify-between">
          <Button variant="ghost" size="sm" onClick={() => navigate(-1)} className="w-fit gap-1.5">
            <ArrowLeftIcon className="size-4" />
            返回
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={handleRegenerate}
            disabled={isRegenerating}
            className="gap-1.5"
          >
            <RefreshCwIcon className={cn('size-4', isRegenerating && 'animate-spin')} />
            重新生成
          </Button>
        </div>

        {/* 降级警告 */}
        {report.is_degraded && (
          <div
            className="flex items-start gap-3 rounded-xl border border-warning/30 bg-warning/10 p-4"
            role="alert"
          >
            <AlertTriangleIcon className="mt-0.5 size-5 flex-shrink-0 text-warning" />
            <div className="flex-1">
              <p className="text-sm font-medium text-warning-foreground">AI 深度分析暂不可用</p>
              <p className="mt-1 text-sm text-warning-foreground/80">
                当前展示的是基础评估报告（基于评分公式计算）。AI
                服务恢复后可点击右上角&ldquo;重新生成&rdquo;获取完整深度分析。
              </p>
            </div>
          </div>
        )}

        <Card className="overflow-hidden">
          {/* 顶部装饰渐变条 */}
          <div className={cn('h-1.5 w-full bg-gradient-to-r', level.gradient)} aria-hidden="true" />

          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-2 text-lg">
              <AwardIcon className="size-5 text-accent" />
              面试评估报告
            </CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-8 pt-4">
            {/* 综合总分 */}
            <div
              className="relative flex flex-col items-center gap-3 rounded-2xl bg-gradient-to-b from-muted/50 to-transparent p-8"
              data-role="total-score"
            >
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
                  {Math.round(report.total_score)}
                </span>
                <span className="pb-2 text-lg text-muted-foreground">/100</span>
              </div>
              <Badge variant={level.variant} className="relative z-10 text-xs font-medium">
                {level.label}
              </Badge>
            </div>

            {/* 总体评价 */}
            <div className="flex flex-col gap-2">
              <div className="text-sm font-medium text-foreground">总体评价</div>
              <p className="rounded-xl border border-border/60 bg-muted/30 p-4 text-sm leading-relaxed text-foreground/90">
                {report.summary}
              </p>
            </div>

            {/* 五维雷达图 + 优劣势分析 */}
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
                <RadarChart scores={report.dimension_scores} />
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
                  <div className="space-y-2">
                    {report.strengths.map((item, idx) => (
                      <div key={idx} className="flex items-start gap-2 text-sm">
                        <span className="flex size-5 flex-shrink-0 items-center justify-center rounded-full bg-emerald-500/20 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                          {idx + 1}
                        </span>
                        <span className="text-foreground/90">{item}</span>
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
                  <div className="space-y-2">
                    {report.weaknesses.map((item, idx) => (
                      <div key={idx} className="flex items-start gap-2 text-sm">
                        <span className="flex size-5 flex-shrink-0 items-center justify-center rounded-full bg-amber-500/20 text-xs font-semibold text-amber-600 dark:text-amber-400">
                          {idx + 1}
                        </span>
                        <span className="text-foreground/90">{item}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* 维度评分详情 */}
            <div className="flex flex-col gap-3" data-role="dimension-scores">
              <div className="text-sm font-medium text-foreground">维度评分详情</div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {DIMENSION_ORDER.map((key) => {
                  const score = report.dimension_scores[key]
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

            {/* 逐题点评 */}
            {report.question_reviews.length > 0 && (
              <div className="flex flex-col gap-3" data-role="question-reviews">
                <div className="flex items-center gap-2 text-sm font-medium text-foreground">
                  <div className="flex size-7 items-center justify-center rounded-lg bg-accent/10">
                    <FileTextIcon className="size-4 text-accent" />
                  </div>
                  <span>逐题点评</span>
                  <Badge variant="outline" className="ml-auto text-xs">
                    共 {report.question_reviews.length} 题
                  </Badge>
                </div>
                <div className="flex flex-col gap-2">
                  {report.question_reviews.map((q: QuestionReview, idx: number) => {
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
                          <div className="flex min-w-0 flex-1 flex-col gap-1">
                            <span className="truncate text-sm font-medium text-foreground">
                              {q.question_text}
                            </span>
                            <Badge
                              variant="outline"
                              className="w-fit border-transparent text-[10px]"
                            >
                              {QUESTION_TYPE_LABELS[q.question_type] ?? q.question_type}
                            </Badge>
                          </div>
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
                          <div className="flex flex-col gap-4 border-t border-border/60 bg-muted/20 p-4">
                            {/* 你的回答 */}
                            <div className="flex flex-col gap-1.5">
                              <span className="text-xs font-medium text-muted-foreground">
                                你的回答
                              </span>
                              <p className="text-sm leading-relaxed text-foreground/90 whitespace-pre-wrap">
                                {q.user_answer}
                              </p>
                            </div>
                            {/* 回答亮点 */}
                            {q.highlights.length > 0 && (
                              <div className="flex flex-col gap-1.5">
                                <span className="text-xs font-medium text-emerald-600 dark:text-emerald-400">
                                  回答亮点
                                </span>
                                <ul className="space-y-1 pl-4 text-sm text-foreground/90">
                                  {q.highlights.map((h, i) => (
                                    <li key={i} className="list-disc marker:text-emerald-500">
                                      {h}
                                    </li>
                                  ))}
                                </ul>
                              </div>
                            )}
                            {/* 改进建议 */}
                            {q.improvements.length > 0 && (
                              <div className="flex flex-col gap-1.5">
                                <span className="text-xs font-medium text-amber-600 dark:text-amber-400">
                                  改进建议
                                </span>
                                <ul className="space-y-1 pl-4 text-sm text-foreground/90">
                                  {q.improvements.map((imp, i) => (
                                    <li key={i} className="list-disc marker:text-amber-500">
                                      {imp}
                                    </li>
                                  ))}
                                </ul>
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    )
                  })}
                </div>
              </div>
            )}

            {/* 改进建议 */}
            {report.improvement_tips.length > 0 && (
              <div className="flex flex-col gap-3" data-role="improvement-tips">
                <div className="flex items-center gap-2 text-sm font-medium text-foreground">
                  <div className="flex size-7 items-center justify-center rounded-lg bg-accent/10">
                    <LightbulbIcon className="size-4 text-accent" />
                  </div>
                  <span>个性化改进建议</span>
                </div>
                <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                  {report.improvement_tips.map((tip, idx) => (
                    <div
                      key={idx}
                      className="flex flex-col gap-2 rounded-xl border border-border/60 bg-card p-4 transition-shadow duration-200 hover:shadow-sm"
                      data-role="improvement-tip"
                    >
                      <div className="flex items-center gap-2">
                        <span className="flex size-6 items-center justify-center rounded-full bg-accent/15 text-xs font-semibold text-accent">
                          {idx + 1}
                        </span>
                        <span className="text-sm font-semibold text-foreground">{tip.title}</span>
                      </div>
                      <p className="text-sm text-foreground/80">{tip.content}</p>
                      <div className="mt-1 space-y-1 rounded-lg bg-muted/50 p-2.5 text-xs">
                        <div className="flex gap-1.5">
                          <span className="flex-shrink-0 font-medium text-muted-foreground">
                            练习方法：
                          </span>
                          <span className="text-foreground/80">{tip.practice_method}</span>
                        </div>
                        <div className="flex gap-1.5">
                          <span className="flex-shrink-0 font-medium text-muted-foreground">
                            预期效果：
                          </span>
                          <span className="text-foreground/80">{tip.expected_effect}</span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* 报告生成时间 */}
            <div className="text-center text-xs text-muted-foreground">
              报告生成时间：{formatDateTime(report.created_at)}
            </div>
          </CardContent>
        </Card>
      </div>
    )
  }

  return null
}
