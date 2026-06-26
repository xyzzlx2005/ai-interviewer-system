/**
 * 面试记录列表页（/history）— Task 10.12
 *
 * 职责：
 *  - 进入页面调用 GET /api/interview/sessions 加载历史会话列表
 *  - 状态筛选调用 GET /api/interview/sessions?status={status}（「全部」不传 status）
 *  - 点击记录卡片跳转 /history/{id} 查看详情
 *  - 错误经 ApiError 归一化后由 SessionList 内 ErrorState 展示（401 由全局监听器处理）
 *
 * 视觉优化：页面标题区域增加品牌图标装饰和渐变背景效果。
 */
import { useCallback, useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { History as HistoryIcon } from 'lucide-react'

import { SessionList } from '@/components/history/SessionList'
import { ApiError } from '@/services/api'
import { getSessions } from '@/services/interviewService'
import type { SessionListItem, SessionStatus } from '@/types/interview'

type SessionFilter = '全部' | SessionStatus

export function HistoryPage() {
  const navigate = useNavigate()
  const [sessions, setSessions] = useState<SessionListItem[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [filter, setFilter] = useState<SessionFilter>('全部')

  /** 加载面试记录列表；「全部」不传 status，其余按状态筛选 */
  const loadSessions = useCallback(async (f: SessionFilter) => {
    setLoading(true)
    setError(null)
    try {
      const params = f === '全部' ? undefined : { status: f }
      const data = await getSessions(params)
      setSessions(data)
    } catch (err) {
      setError(err instanceof ApiError ? err.message : '加载面试记录失败，请稍后重试')
    } finally {
      setLoading(false)
    }
  }, [])

  // 状态筛选变化时重新加载
  useEffect(() => {
    void loadSessions(filter)
  }, [filter, loadSessions])

  const pageState = error ? 'error' : loading ? 'loading' : 'success'

  return (
    <div
      className="flex flex-col gap-6 animate-fade-in"
      data-page="history"
      data-role="list-page"
      data-state={pageState}
    >
      {/* 页面标题区域 */}
      <div
        className="relative overflow-hidden rounded-xl border border-border/60 bg-card p-6 shadow-sm"
        data-zone="page-header"
        data-purpose="history-title"
      >
        {/* 装饰性渐变 */}
        <div
          className="pointer-events-none absolute -top-8 -right-8 size-40 rounded-full bg-brand-gradient opacity-[0.08] blur-2xl"
          aria-hidden="true"
        />
        <div className="relative z-10 flex items-start gap-4">
          <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-brand-gradient shadow-md shadow-accent/20">
            <HistoryIcon className="size-5 text-white" aria-hidden="true" />
          </div>
          <div className="flex flex-col gap-1">
            <h1 className="text-2xl font-semibold tracking-tight" data-role="page-title">
              面试记录
            </h1>
            <p className="text-sm text-muted-foreground">查看历次模拟面试成绩与反馈</p>
          </div>
        </div>
      </div>

      <SessionList
        sessions={sessions}
        loading={loading}
        error={error}
        filter={filter}
        onFilterChange={setFilter}
        onItemClick={(session) => navigate(`/history/${session.id}`)}
        onRetry={() => void loadSessions(filter)}
      />
    </div>
  )
}
