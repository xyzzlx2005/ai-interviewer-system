/**
 * 面试记录列表（设计规范 §4.6 / §6.2 / §7.6）
 *
 * 职责：
 *  - 顶部 Tabs 状态筛选（全部 / 进行中 / 已结束）
 *  - 记录卡片展示岗位名称、状态 Badge、得分 Badge、时间，点击跳转详情
 *  - 加载中显示 4 个卡片骨架屏
 *  - 空数据 / 错误分别走 EmptyState（带「去面试」CTA）/ ErrorState
 *
 * 视觉优化：Tabs 样式与岗位页一致，卡片增加渐变装饰条和精致 hover 效果。
 */
import { ChevronRight, History, Play, Search } from 'lucide-react'
import { useNavigate } from 'react-router-dom'

import { EmptyState } from '@/components/ui/empty-state'
import { ErrorState } from '@/components/ui/error-state'
import { Skeleton } from '@/components/ui/skeleton'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardFooter, CardHeader } from '@/components/ui/card'
import { cn } from '@/lib/utils'
import { formatDateTime } from '@/lib/format'
import { getScoreBadge, getStatusBadge } from '@/lib/scores'
import type { SessionListItem, SessionStatus } from '@/types/interview'

/** 状态筛选选项（「全部」+ openapi status 枚举） */
type SessionFilter = '全部' | SessionStatus

const FILTERS: SessionFilter[] = ['全部', '进行中', '已结束']

export interface SessionListProps {
  /** 面试记录数据 */
  sessions: SessionListItem[]
  /** 是否加载中（显示骨架屏） */
  loading: boolean
  /** 错误信息（非空时显示错误状态） */
  error: string | null
  /** 当前选中状态筛选 */
  filter: SessionFilter
  /** 切换状态筛选回调 */
  onFilterChange: (filter: SessionFilter) => void
  /** 点击记录卡片回调（跳转详情） */
  onItemClick: (session: SessionListItem) => void
  /** 重新加载回调 */
  onRetry: () => void
  /** 当前搜索关键词（用于空状态提示） */
  searchQuery?: string
}

export function SessionList({
  sessions,
  loading,
  error,
  filter,
  onFilterChange,
  onItemClick,
  onRetry,
  searchQuery,
}: SessionListProps) {
  const navigate = useNavigate()
  const isSearchEmpty = !!searchQuery?.trim() && sessions.length === 0 && !loading && !error
  const listState = error
    ? 'error'
    : loading
      ? 'loading'
      : sessions.length === 0
        ? 'empty'
        : 'success'

  return (
    <div
      className="flex flex-col gap-6"
      data-zone="sessions-list"
      data-role="content-area"
      data-state={listState}
    >
      {/* 状态筛选 */}
      <Tabs
        value={filter}
        onValueChange={(v) => onFilterChange(v as SessionFilter)}
        data-role="status-filter"
        data-selection-mode="single"
      >
        <TabsList className="flex-wrap bg-muted/60 p-1 rounded-xl h-auto">
          {FILTERS.map((f) => (
            <TabsTrigger
              key={f}
              value={f}
              className="rounded-lg data-active:bg-card data-active:text-foreground data-active:shadow-sm transition-all duration-200 px-3 py-1.5"
            >
              {f}
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>

      {/* 内容区：错误 > 加载 > 空 > 列表 */}
      {error ? (
        <ErrorState description={error} onRetry={onRetry} />
      ) : loading ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 md:gap-6" data-role="skeleton-grid">
          {Array.from({ length: 4 }).map((_, i) => (
            <SessionCardSkeleton key={i} />
          ))}
        </div>
      ) : sessions.length === 0 ? (
        isSearchEmpty ? (
          <EmptyState
            icon={Search}
            title="没有找到匹配的记录"
            description={`未找到包含「${searchQuery?.trim()}」的面试记录，试试其他关键词`}
          />
        ) : (
          <EmptyState
            icon={History}
            title="还没有面试记录"
            description="完成你的第一次模拟面试，这里将展示你的成绩与反馈"
            action={{ label: '去面试', onClick: () => navigate('/positions') }}
          />
        )
      ) : (
        <div
          className="grid grid-cols-1 gap-4 md:grid-cols-2 md:gap-6 animate-fade-in-up"
          data-role="session-grid"
        >
          {sessions.map((session) => (
            <SessionCard key={session.id} session={session} onClick={() => onItemClick(session)} />
          ))}
        </div>
      )}
    </div>
  )
}

/** 面试记录卡片（可点击，支持键盘操作） */
function SessionCard({ session, onClick }: { session: SessionListItem; onClick: () => void }) {
  const navigate = useNavigate()
  const statusBadge = getStatusBadge(session.status)
  const scoreBadge = session.final_score !== null ? getScoreBadge(session.final_score) : null
  const initial = session.position_title.charAt(0)
  const isEnded = session.status === '已结束'

  function handleKeyDown(e: React.KeyboardEvent) {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault()
      onClick()
    }
  }

  function handleContinueClick(e: React.MouseEvent) {
    e.stopPropagation()
    navigate(`/interview/${session.id}`)
  }

  return (
    <Card
      className="group/card relative overflow-hidden cursor-pointer transition-all duration-300 ease-out hover:-translate-y-1 hover:shadow-lg hover:shadow-accent/[0.06] focus-within:ring-2 focus-within:ring-ring"
      role="button"
      tabIndex={0}
      onClick={onClick}
      onKeyDown={handleKeyDown}
      data-role="session-card"
      data-session-id={session.id}
      data-status={session.status}
    >
      {/* 顶部装饰条：已结束用分数颜色，进行中用品牌色 */}
      <div
        className={cn(
          'absolute inset-x-0 top-0 h-1 transition-all duration-300 group-hover/card:h-1.5',
          isEnded && scoreBadge
            ? scoreBadge.variant === 'success'
              ? 'bg-gradient-to-r from-emerald-500 to-green-500'
              : scoreBadge.variant === 'warning'
                ? 'bg-gradient-to-r from-amber-500 to-orange-500'
                : 'bg-gradient-to-r from-rose-500 to-red-500'
            : 'bg-brand-gradient',
        )}
        aria-hidden="true"
      />

      <CardHeader>
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Avatar className="size-10" aria-hidden="true">
              <AvatarFallback className="bg-primary/10 text-primary text-sm font-medium">
                {initial}
              </AvatarFallback>
            </Avatar>
            <div className="flex flex-col gap-1 min-w-0">
              <span className="text-base font-medium truncate">{session.position_title}</span>
              <span className="text-xs text-muted-foreground">
                {formatDateTime(session.start_time)}
              </span>
            </div>
          </div>
          <div className="flex flex-col items-end gap-2">
            <Badge variant={statusBadge.variant}>{statusBadge.label}</Badge>
            <ChevronRight
              className="size-4 text-muted-foreground transition-transform duration-200 group-hover/card:translate-x-0.5"
              aria-hidden="true"
            />
          </div>
        </div>
      </CardHeader>
      {isEnded && session.final_score !== null && scoreBadge ? (
        <CardContent>
          <div
            className="flex items-center gap-2"
            data-role="score-display"
            data-value={session.final_score}
          >
            <span className="text-sm text-muted-foreground">最终得分</span>
            <span className="text-lg font-semibold tabular-nums text-brand-gradient bg-clip-text text-transparent">
              {session.final_score}
            </span>
            <Badge variant={scoreBadge.variant}>{scoreBadge.label}</Badge>
          </div>
        </CardContent>
      ) : null}
      {!isEnded ? (
        <CardFooter className="pt-0">
          <Button
            size="sm"
            className="w-full bg-brand-gradient hover:opacity-90"
            onClick={handleContinueClick}
            data-role="continue-interview-btn"
          >
            <Play className="size-4 mr-1.5" aria-hidden="true" />
            继续面试
          </Button>
        </CardFooter>
      ) : null}
    </Card>
  )
}

/** 记录卡片骨架屏（设计规范 §7.6） */
function SessionCardSkeleton() {
  return (
    <Card>
      <div className="h-1 bg-muted" aria-hidden="true" />
      <CardHeader>
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Skeleton className="size-10 rounded-full" />
            <div className="flex flex-col gap-2">
              <Skeleton className="h-4 w-32" />
              <Skeleton className="h-3 w-24" />
            </div>
          </div>
          <Skeleton className="h-5 w-16" />
        </div>
      </CardHeader>
      <CardContent>
        <div className="flex items-center gap-2">
          <Skeleton className="h-4 w-16" />
          <Skeleton className="h-5 w-12" />
        </div>
      </CardContent>
      <CardFooter className="pt-0">
        <Skeleton className="h-8 w-full rounded-md" />
      </CardFooter>
    </Card>
  )
}
