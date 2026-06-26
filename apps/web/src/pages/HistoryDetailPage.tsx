/**
 * 面试记录详情页（/history/:id）— Task 10.12
 *
 * 职责：
 *  - 从路由参数获取会话 ID，调用 GET /api/interview/sessions/{id} 加载详情
 *  - 展示基本信息、成绩与反馈（已结束）、完整对话回放（SessionDetail 组件）
 *  - 404（NOT_FOUND_004）特殊处理：显示「面试记录不存在」无重试按钮
 *  - 其他错误显示 ErrorState 带重试；加载中显示骨架屏
 *
 * 契约对齐（openapi.yaml）：
 *  - GET /api/interview/sessions/{session_id} → SessionDetail
 *  - 404 错误码 NOT_FOUND_004 → 「面试记录不存在」
 *
 * 设计取舍：数据获取与错误状态由页面统一管理，SessionDetail 组件纯展示，
 * 便于复用与聚焦测试。返回按钮使用 ghost 变体，弱化次要操作。
 */
import { ArrowLeft, History as HistoryIcon } from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'

import { SessionDetail as SessionDetailView } from '@/components/history/SessionDetail'
import { Button } from '@/components/ui/button'
import { ErrorState } from '@/components/ui/error-state'
import { Skeleton } from '@/components/ui/skeleton'
import { Card, CardContent, CardHeader } from '@/components/ui/card'
import { ApiError } from '@/services/api'
import { getSession } from '@/services/interviewService'
import type { SessionDetail as SessionDetailData } from '@/types/interview'

export function HistoryDetailPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const [session, setSession] = useState<SessionDetailData | null>(null)
  const [loading, setLoading] = useState(true)
  const [notFound, setNotFound] = useState(false)
  const [error, setError] = useState<string | null>(null)

  /** 加载面试详情；NOT_FOUND_004 走 notFound 分支，其他错误走 error 分支 */
  const loadDetail = useCallback(async (sessionId: number) => {
    setLoading(true)
    setError(null)
    setNotFound(false)
    try {
      const data = await getSession(sessionId)
      setSession(data)
    } catch (err) {
      if (err instanceof ApiError && err.code === 'NOT_FOUND_004') {
        setNotFound(true)
      } else {
        setError(err instanceof ApiError ? err.message : '加载面试详情失败，请稍后重试')
      }
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    const sessionId = Number(id)
    if (!id || Number.isNaN(sessionId)) {
      setNotFound(true)
      setLoading(false)
      return
    }
    void loadDetail(sessionId)
  }, [id, loadDetail])

  if (loading) {
    return <DetailSkeleton />
  }

  if (notFound) {
    return (
      <div
        className="flex flex-col gap-6"
        data-page="history-detail"
        data-role="detail-page"
        data-state="not-found"
      >
        <BackButton onClick={() => navigate('/history')} />
        <ErrorState title="面试记录不存在" description="该面试记录可能已被删除或链接无效" />
      </div>
    )
  }

  if (error || !session) {
    return (
      <div
        className="flex flex-col gap-6"
        data-page="history-detail"
        data-role="detail-page"
        data-state="error"
      >
        <BackButton onClick={() => navigate('/history')} />
        <ErrorState
          description={error ?? '加载面试详情失败'}
          onRetry={() => {
            if (id) void loadDetail(Number(id))
          }}
        />
      </div>
    )
  }

  return (
    <div
      className="flex flex-col gap-6"
      data-page="history-detail"
      data-role="detail-page"
      data-state="success"
    >
      <BackButton onClick={() => navigate('/history')} />
      <div
        className="relative overflow-hidden rounded-xl border border-border/60 bg-card p-6 shadow-sm"
        data-zone="page-header"
        data-purpose="history-detail-title"
      >
        <div
          className="pointer-events-none absolute -top-8 -right-8 size-40 rounded-full bg-brand-gradient opacity-[0.08] blur-2xl"
          aria-hidden="true"
        />
        <div className="flex items-center gap-3">
          <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-brand-gradient shadow-md shadow-accent/20">
            <HistoryIcon className="size-5 text-white" aria-hidden="true" />
          </div>
          <div>
            <h1 data-role="page-title" className="text-xl font-semibold text-foreground">
              面试详情
            </h1>
            <p className="text-sm text-muted-foreground">查看面试回放与评分反馈</p>
          </div>
        </div>
      </div>
      <div data-zone="session-detail" data-role="content-area">
        <SessionDetailView session={session} />
      </div>
    </div>
  )
}

/** 返回按钮（ghost 变体，弱化次要操作） */
function BackButton({ onClick }: { onClick: () => void }) {
  return (
    <Button
      variant="ghost"
      size="sm"
      onClick={onClick}
      className="w-fit"
      data-role="back-button"
      data-action="navigate-back"
    >
      <ArrowLeft className="size-4" aria-hidden="true" />
      返回记录列表
    </Button>
  )
}

/** 详情页骨架屏（基本信息 + 成绩反馈 + 对话回放 三卡片轮廓） */
function DetailSkeleton() {
  return (
    <div
      className="flex flex-col gap-6"
      data-page="history-detail"
      data-role="detail-page"
      data-state="loading"
    >
      <Skeleton className="h-8 w-32" />
      <Card>
        <CardHeader>
          <Skeleton className="h-6 w-48" />
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Skeleton className="h-5 w-48" />
            <Skeleton className="h-5 w-48" />
          </div>
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <Skeleton className="h-6 w-40" />
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <Skeleton className="h-10 w-40" />
          <Skeleton className="h-20 w-full" />
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <Skeleton className="h-6 w-32" />
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <Skeleton className="h-24 w-full" />
          <Skeleton className="h-24 w-full" />
        </CardContent>
      </Card>
    </div>
  )
}
