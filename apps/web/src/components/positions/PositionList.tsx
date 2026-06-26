/**
 * 岗位列表（设计规范 §4.4 / §6.2.3 / §7.6）
 *
 * 职责：
 *  - 顶部 Tabs 分类筛选（全部 / 技术 / 产品 / 运营 / 市场 / 设计）
 *  - 响应式网格：移动端单列、平板双列、桌面三列
 *  - 加载中显示 6 个卡片骨架屏
 *  - 空数据 / 错误分别走 EmptyState / ErrorState
 *
 * 契约对齐：分类枚举与 openapi.yaml GET /api/positions 的 category 参数一致
 *
 * 视觉优化：Tabs 增加 pill 样式和激活态渐变指示，卡片间距优化。
 */
import { Inbox } from 'lucide-react'

import { EmptyState } from '@/components/ui/empty-state'
import { ErrorState } from '@/components/ui/error-state'
import { Skeleton } from '@/components/ui/skeleton'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Card, CardContent, CardHeader } from '@/components/ui/card'
import type { PositionCategory, PositionItem } from '@/types/position'

import { PositionCard } from './PositionCard'

/** 分类筛选选项（与 openapi category 枚举一致） */
const CATEGORIES: PositionCategory[] = ['全部', '技术', '产品', '运营', '市场', '设计']

export interface PositionListProps {
  /** 岗位数据 */
  positions: PositionItem[]
  /** 是否加载中（显示骨架屏） */
  loading: boolean
  /** 错误信息（非空时显示错误状态） */
  error: string | null
  /** 当前选中分类 */
  category: PositionCategory
  /** 切换分类回调 */
  onCategoryChange: (category: PositionCategory) => void
  /** 点击「开始面试」回调 */
  onStart: (position: PositionItem) => void
  /** 正在创建会话的岗位 ID（该卡片按钮显示加载态） */
  creatingId: number | null
  /** 重新加载回调 */
  onRetry: () => void
}

export function PositionList({
  positions,
  loading,
  error,
  category,
  onCategoryChange,
  onStart,
  creatingId,
  onRetry,
}: PositionListProps) {
  // 列表区状态语义：error / loading / empty / loaded
  const listState = error
    ? 'error'
    : loading
      ? 'loading'
      : positions.length === 0
        ? 'empty'
        : 'loaded'

  return (
    <div
      className="flex flex-col gap-6"
      data-zone="positions-list"
      data-role="content-area"
      data-state={listState}
    >
      {/* 分类筛选 */}
      <Tabs
        value={category}
        onValueChange={(v) => onCategoryChange(v as PositionCategory)}
        data-role="category-filter"
        data-selection-mode="single"
      >
        <TabsList className="flex-wrap bg-muted/60 p-1 rounded-xl h-auto">
          {CATEGORIES.map((cat) => (
            <TabsTrigger
              key={cat}
              value={cat}
              className="rounded-lg data-active:bg-card data-active:text-foreground data-active:shadow-sm transition-all duration-200 px-3 py-1.5"
            >
              {cat}
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>

      {/* 内容区：错误 > 加载 > 空 > 列表 */}
      {error ? (
        <ErrorState description={error} onRetry={onRetry} data-state="error" />
      ) : loading ? (
        <div
          className="grid grid-cols-1 gap-4 md:grid-cols-2 md:gap-6 lg:grid-cols-3"
          data-state="loading"
        >
          {Array.from({ length: 6 }).map((_, i) => (
            <PositionCardSkeleton key={i} />
          ))}
        </div>
      ) : positions.length === 0 ? (
        <EmptyState
          icon={Inbox}
          title="暂无岗位"
          description="当前分类下还没有可用岗位，请尝试切换其他分类"
          data-state="empty"
        />
      ) : (
        <div
          className="grid grid-cols-1 gap-4 md:grid-cols-2 md:gap-6 lg:grid-cols-3 animate-fade-in-up"
          data-state="success"
        >
          {positions.map((position) => (
            <PositionCard
              key={position.id}
              position={position}
              onStart={onStart}
              loading={creatingId === position.id}
            />
          ))}
        </div>
      )}
    </div>
  )
}

/** 岗位卡片骨架屏（设计规范 §7.6） */
function PositionCardSkeleton() {
  return (
    <Card>
      <div className="h-1 bg-muted" aria-hidden="true" />
      <CardHeader>
        <div className="flex items-center gap-3">
          <Skeleton className="size-12 rounded-xl" />
          <div className="flex flex-col gap-2">
            <Skeleton className="h-4 w-28" />
            <Skeleton className="h-5 w-16" />
          </div>
        </div>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-8 w-full" />
      </CardContent>
    </Card>
  )
}
