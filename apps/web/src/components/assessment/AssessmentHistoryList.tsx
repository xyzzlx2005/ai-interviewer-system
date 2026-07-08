/**
 * AssessmentHistoryList 历史记录组件
 *
 * 功能：
 *  - 测评历史卡片列表，按时间倒序
 *  - 显示类型、结果代码、完成时间
 *  - 点击可查看详情
 *  - 未完成的测评显示"继续作答"按钮
 */
import { useNavigate } from 'react-router-dom'
import { CalendarIcon, ChevronRightIcon, PlayIcon, FileTextIcon } from 'lucide-react'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { cn } from '@/lib/utils'
import { formatDateTime } from '@/lib/format'
import type { AssessmentListItem, AssessmentType } from '@/types/assessment'

interface AssessmentHistoryListProps {
  items: AssessmentListItem[]
  isLoading?: boolean
}

/** 测评类型中文名称 */
const ASSESSMENT_NAMES: Record<AssessmentType, string> = {
  holland: '霍兰德职业兴趣测评',
  mbti: 'MBTI 性格类型测评',
}

/** 测评类型图标颜色 */
const ASSESSMENT_COLORS: Record<AssessmentType, string> = {
  holland: 'from-emerald-500 to-teal-500',
  mbti: 'from-violet-500 to-purple-500',
}

/** 状态标签 */
const STATUS_LABELS: Record<
  string,
  { label: string; variant: 'default' | 'secondary' | 'outline' }
> = {
  in_progress: { label: '进行中', variant: 'secondary' },
  completed: { label: '已完成', variant: 'default' },
}

/** 格式化日期（已统一使用 formatDateTime，此处保留便于理解） */
function formatDate(dateStr: string): string {
  return formatDateTime(dateStr)
}

export function AssessmentHistoryList({ items, isLoading = false }: AssessmentHistoryListProps) {
  const navigate = useNavigate()

  if (isLoading) {
    return (
      <div className="space-y-3" data-role="assessment-history-loading">
        {[1, 2, 3].map((i) => (
          <Card key={i}>
            <CardContent className="p-4">
              <div className="flex items-center gap-4">
                <Skeleton className="size-12 rounded-xl" />
                <div className="flex-1 space-y-2">
                  <Skeleton className="h-5 w-40" />
                  <Skeleton className="h-4 w-24" />
                </div>
                <Skeleton className="h-8 w-20 rounded-md" />
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    )
  }

  if (items.length === 0) {
    return (
      <Card data-role="assessment-history-empty">
        <CardContent className="flex flex-col items-center gap-3 py-12">
          <FileTextIcon className="size-10 text-muted-foreground/50" />
          <p className="text-sm text-muted-foreground">暂无测评记录</p>
          <p className="text-xs text-muted-foreground/70">完成一次测评后，记录将显示在这里</p>
        </CardContent>
      </Card>
    )
  }

  const sortedItems = [...items].sort(
    (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime(),
  )

  return (
    <div className="space-y-3" data-role="assessment-history-list">
      {sortedItems.map((item) => {
        const statusInfo = STATUS_LABELS[item.status] ?? STATUS_LABELS.in_progress
        const isInProgress = item.status === 'in_progress'

        return (
          <Card
            key={item.id}
            className="overflow-hidden transition-all duration-200 hover:shadow-md"
            data-role="assessment-history-item"
            data-id={item.id}
            data-type={item.assessment_type}
            data-status={item.status}
          >
            <CardContent className="p-4">
              <div className="flex items-center gap-4">
                {/* 类型图标 */}
                <div
                  className={cn(
                    'flex size-12 flex-shrink-0 items-center justify-center rounded-xl bg-gradient-to-br text-white shadow-md',
                    ASSESSMENT_COLORS[item.assessment_type],
                  )}
                >
                  <FileTextIcon className="size-5" />
                </div>

                {/* 信息 */}
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <h3 className="truncate text-sm font-medium text-foreground">
                      {ASSESSMENT_NAMES[item.assessment_type]}
                    </h3>
                    <Badge variant={statusInfo.variant} className="flex-shrink-0 text-[10px]">
                      {statusInfo.label}
                    </Badge>
                  </div>

                  <div className="mt-1 flex items-center gap-3 text-xs text-muted-foreground">
                    <span className="flex items-center gap-1">
                      <CalendarIcon className="size-3" />
                      {formatDate(item.created_at)}
                    </span>
                    {item.type_code && (
                      <Badge variant="outline" className="text-[10px] font-mono">
                        {item.type_code}
                      </Badge>
                    )}
                  </div>
                </div>

                {/* 操作按钮 */}
                <div className="flex-shrink-0">
                  {isInProgress ? (
                    <Button
                      size="sm"
                      onClick={() => navigate(`/assessment/${item.assessment_type}`)}
                      className="gap-1.5"
                    >
                      <PlayIcon className="size-3.5" />
                      继续
                    </Button>
                  ) : (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => navigate(`/assessment/result/${item.id}`)}
                      className="gap-1.5"
                    >
                      查看
                      <ChevronRightIcon className="size-4" />
                    </Button>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>
        )
      })}
    </div>
  )
}
