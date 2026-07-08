/**
 * 测评结果页（/assessment/result/:id）
 *
 * 功能：
 *  - 展示测评结果 + AI 报告
 *  - 生成中状态（轮询）
 *  - 降级提示
 *  - 重新生成按钮
 *
 * 状态机：loading → generating → ready | error
 */
import { useCallback, useEffect, useRef, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { AlertTriangleIcon, ArrowLeftIcon, RefreshCwIcon } from 'lucide-react'
import { toast } from 'sonner'

import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { HollandResult } from '@/components/assessment/HollandResult'
import { MbtiResult } from '@/components/assessment/MbtiResult'
import { ReportContent } from '@/components/assessment/ReportContent'
import { getAssessmentDetail, regenerateReport } from '@/services/assessmentService'
import { formatDateTime } from '@/lib/format'
import type { AssessmentDetailResponse } from '@/types/assessment'

type PageState = 'loading' | 'generating' | 'ready' | 'error'

/** 轮询间隔（秒）：生成中状态下每隔多久重试一次 */
const POLLING_INTERVAL_MS = 3000
/** 最大轮询次数（防止无限轮询） */
const MAX_POLLING_COUNT = 20

export function AssessmentResultPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()

  const [pageState, setPageState] = useState<PageState>('loading')
  const [detail, setDetail] = useState<AssessmentDetailResponse | null>(null)
  const [errorMsg, setErrorMsg] = useState('')
  const [isRegenerating, setIsRegenerating] = useState(false)

  const pollingCountRef = useRef(0)
  const pollingTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const mountedRef = useRef(true)

  const fetchDetail = useCallback(async () => {
    if (!id) return
    try {
      const result = await getAssessmentDetail(Number(id))
      if (!mountedRef.current) return

      setDetail(result)

      if (result.report_status === 'generating') {
        setPageState('generating')
        pollingCountRef.current += 1
        if (pollingCountRef.current < MAX_POLLING_COUNT) {
          pollingTimerRef.current = setTimeout(() => {
            void fetchDetail()
          }, POLLING_INTERVAL_MS)
        }
      } else {
        setPageState('ready')
      }
    } catch (err) {
      if (!mountedRef.current) return
      setErrorMsg(err instanceof Error ? err.message : '加载结果失败')
      setPageState('error')
    }
  }, [id])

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

  useEffect(() => {
    if (!id) return
    pollingCountRef.current = 0
    void fetchDetail()
    return () => {
      if (pollingTimerRef.current) {
        clearTimeout(pollingTimerRef.current)
        pollingTimerRef.current = null
      }
    }
  }, [id, fetchDetail])

  const handleRegenerate = useCallback(async () => {
    if (!id) return
    setIsRegenerating(true)
    try {
      await regenerateReport(Number(id))
      if (!mountedRef.current) return

      setPageState('generating')
      pollingCountRef.current = 0
      pollingTimerRef.current = setTimeout(() => {
        void fetchDetail()
      }, POLLING_INTERVAL_MS)
      toast.info('报告重新生成中，请稍候...')
    } catch (err) {
      if (!mountedRef.current) return
      toast.error(err instanceof Error ? err.message : '重新生成失败')
    } finally {
      if (mountedRef.current) setIsRegenerating(false)
    }
  }, [id, fetchDetail])

  // 无效 ID
  if (!id) {
    return (
      <Card className="mx-auto max-w-2xl">
        <CardContent className="flex flex-col items-center gap-4 py-12">
          <AlertTriangleIcon className="size-10 text-destructive" />
          <p className="text-sm text-muted-foreground">测评 ID 无效</p>
          <Button variant="outline" onClick={() => navigate('/assessment')}>
            返回测评首页
          </Button>
        </CardContent>
      </Card>
    )
  }

  // 加载中
  if (pageState === 'loading') {
    return (
      <div className="mx-auto max-w-3xl space-y-6">
        <Button
          variant="ghost"
          size="sm"
          onClick={() => navigate('/assessment')}
          className="w-fit gap-1.5"
        >
          <ArrowLeftIcon className="size-4" />
          返回
        </Button>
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
      <div className="mx-auto max-w-3xl space-y-6">
        <Button
          variant="ghost"
          size="sm"
          onClick={() => navigate('/assessment')}
          className="w-fit gap-1.5"
        >
          <ArrowLeftIcon className="size-4" />
          返回
        </Button>
        <Card>
          <CardContent className="flex flex-col items-center gap-4 py-16">
            <div className="relative">
              <RefreshCwIcon className="size-12 animate-spin text-accent" />
            </div>
            <div className="text-center">
              <p className="text-base font-medium text-foreground">报告生成中</p>
              <p className="mt-1 text-sm text-muted-foreground">AI 正在分析测评结果，请稍候...</p>
            </div>
          </CardContent>
        </Card>
      </div>
    )
  }

  // 错误
  if (pageState === 'error') {
    return (
      <div className="mx-auto max-w-3xl space-y-6">
        <Button
          variant="ghost"
          size="sm"
          onClick={() => navigate('/assessment')}
          className="w-fit gap-1.5"
        >
          <ArrowLeftIcon className="size-4" />
          返回
        </Button>
        <Card>
          <CardContent className="flex flex-col items-center gap-4 py-12">
            <AlertTriangleIcon className="size-10 text-destructive" />
            <div className="text-center">
              <p className="font-medium text-foreground">加载结果失败</p>
              {errorMsg && <p className="mt-1 text-sm text-muted-foreground">{errorMsg}</p>}
            </div>
            <div className="flex gap-2">
              <Button variant="outline" onClick={() => navigate('/assessment')}>
                返回
              </Button>
              <Button onClick={() => void fetchDetail()} className="gap-1.5">
                <RefreshCwIcon className="size-4" />
                重试
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    )
  }

  // 就绪
  if (pageState === 'ready' && detail) {
    const isDegraded = detail.is_degraded ?? false

    return (
      <div className="mx-auto w-full max-w-3xl space-y-6" data-role="assessment-result-page">
        {/* 返回 + 标题栏 */}
        <div className="flex items-center justify-between">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => navigate('/assessment')}
            className="w-fit gap-1.5"
          >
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
            <RefreshCwIcon className={isRegenerating ? 'size-4 animate-spin' : 'size-4'} />
            重新生成
          </Button>
        </div>

        {/* 测评结果 */}
        {detail.type === 'holland' && detail.holland_scores && (
          <HollandResult
            scores={detail.holland_scores}
            hollandCode={detail.result_code ?? undefined}
          />
        )}

        {detail.type === 'mbti' && detail.mbti_scores && (
          <MbtiResult scores={detail.mbti_scores} mbtiType={detail.result_code ?? undefined} />
        )}

        {/* AI 分析报告 */}
        <ReportContent
          content={detail.report_content}
          isDegraded={isDegraded}
          isLoading={detail.report_status === 'generating'}
        />

        {/* 完成时间 */}
        {detail.completed_at && (
          <div className="text-center text-xs text-muted-foreground">
            测评完成时间：{formatDateTime(detail.completed_at)}
          </div>
        )}
      </div>
    )
  }

  return null
}
