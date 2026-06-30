/**
 * 面试记录列表页（/history）— Task 10.12
 *
 * 职责：
 *  - 进入页面调用 GET /api/interview/sessions 加载历史会话列表
 *  - 状态筛选调用 GET /api/interview/sessions?status={status}（「全部」不传 status）
 *  - 搜索：前端按岗位名称过滤（P1-4 功能）
 *  - 排序：按时间倒序 / 按得分高低（P1-4 功能）
 *  - 点击记录卡片跳转 /history/{id} 查看详情
 *  - 错误经 ApiError 归一化后由 SessionList 内 ErrorState 展示（401 由全局监听器处理）
 *
 * 视觉优化：页面标题区域增加品牌图标装饰和渐变背景效果。
 */
import { useCallback, useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { History as HistoryIcon, Search } from 'lucide-react'

import { SessionList } from '@/components/history/SessionList'
import { Input } from '@/components/ui/input'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { ApiError } from '@/services/api'
import { getSessions } from '@/services/interviewService'
import type { SessionListItem, SessionStatus } from '@/types/interview'

type SessionFilter = '全部' | SessionStatus
type SortMode = 'time-desc' | 'time-asc' | 'score-desc' | 'score-asc'

const SORT_OPTIONS: { value: SortMode; label: string }[] = [
  { value: 'time-desc', label: '最新优先' },
  { value: 'time-asc', label: '最早优先' },
  { value: 'score-desc', label: '得分从高到低' },
  { value: 'score-asc', label: '得分从低到高' },
]

export function HistoryPage() {
  const navigate = useNavigate()
  const [allSessions, setAllSessions] = useState<SessionListItem[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [filter, setFilter] = useState<SessionFilter>('全部')
  const [searchQuery, setSearchQuery] = useState('')
  const [sortMode, setSortMode] = useState<SortMode>('time-desc')

  /** 加载面试记录列表；「全部」不传 status，其余按状态筛选 */
  const loadSessions = useCallback(async (f: SessionFilter) => {
    setLoading(true)
    setError(null)
    try {
      const params = f === '全部' ? undefined : { status: f }
      const data = await getSessions(params)
      setAllSessions(data)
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

  // 前端搜索 + 排序过滤
  const filteredSessions = useMemo(() => {
    let result = [...allSessions]

    // 搜索过滤（岗位名称模糊匹配）
    if (searchQuery.trim()) {
      const q = searchQuery.trim().toLowerCase()
      result = result.filter((s) => s.position_title.toLowerCase().includes(q))
    }

    // 排序
    result.sort((a, b) => {
      switch (sortMode) {
        case 'time-desc':
          return new Date(b.start_time).getTime() - new Date(a.start_time).getTime()
        case 'time-asc':
          return new Date(a.start_time).getTime() - new Date(b.start_time).getTime()
        case 'score-desc':
          return (b.final_score ?? -1) - (a.final_score ?? -1)
        case 'score-asc':
          return (a.final_score ?? -1) - (b.final_score ?? -1)
        default:
          return 0
      }
    })

    return result
  }, [allSessions, searchQuery, sortMode])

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

      {/* 搜索 + 排序工具栏 */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center" data-role="search-toolbar">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            type="text"
            placeholder="搜索岗位名称..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-9"
            data-role="search-input"
          />
        </div>
        <Tabs
          value={sortMode}
          onValueChange={(v) => setSortMode(v as SortMode)}
          data-role="sort-tabs"
        >
          <TabsList className="flex-wrap bg-muted/60 p-1 rounded-xl h-auto">
            {SORT_OPTIONS.map((opt) => (
              <TabsTrigger
                key={opt.value}
                value={opt.value}
                className="rounded-lg data-active:bg-card data-active:text-foreground data-active:shadow-sm transition-all duration-200 px-3 py-1.5 text-xs"
              >
                {opt.label}
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>
      </div>

      <SessionList
        sessions={filteredSessions}
        loading={loading}
        error={error}
        filter={filter}
        onFilterChange={setFilter}
        onItemClick={(session) => navigate(`/history/${session.id}`)}
        onRetry={() => void loadSessions(filter)}
        searchQuery={searchQuery}
      />
    </div>
  )
}
