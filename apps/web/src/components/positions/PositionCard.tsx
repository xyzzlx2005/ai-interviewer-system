/**
 * 岗位卡片（设计规范 §4.4.3 / §7.2）
 *
 * 职责：
 *  - 展示单个岗位：渐变色头部 + 分类图标 + 岗位名称 + 分类 Badge
 *  - 「开始面试」按钮，内置加载态（创建会话期间禁用 + Loader2）
 *  - 悬停微交互：shadow 抬升 + 上移 + 渐变头部光效，焦点环可见
 *
 * 契约对齐：PositionItem 字段与 openapi.yaml PositionItem 一一对应
 *  - id / title / category / icon(可选)
 *
 * 视觉优化：增加渐变色顶部装饰条、分类图标渐变背景、精致 hover 动效。
 */
import { Code, Layout, Palette, Briefcase, TrendingUp, Megaphone, Loader2 } from 'lucide-react'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { cn } from '@/lib/utils'
import type { PositionItem } from '@/types/position'

export interface PositionCardProps {
  /** 岗位数据 */
  position: PositionItem
  /** 点击「开始面试」回调，由父组件发起 createSession */
  onStart: (position: PositionItem) => void
  /** 是否正在为该岗位创建会话（按钮显示加载态） */
  loading?: boolean
}

/** 分类图标映射 */
const CATEGORY_ICONS: Record<string, typeof Code> = {
  技术: Code,
  产品: Layout,
  设计: Palette,
  运营: TrendingUp,
  市场: Megaphone,
}

/** 分类渐变色映射（品牌紫/蓝系，保持克制） */
const CATEGORY_GRADIENTS: Record<string, string> = {
  技术: 'from-violet-500/90 to-indigo-600/90',
  产品: 'from-indigo-500/90 to-blue-600/90',
  设计: 'from-purple-500/90 to-violet-600/90',
  运营: 'from-blue-500/90 to-indigo-600/90',
  市场: 'from-violet-600/90 to-purple-600/90',
}

export function PositionCard({ position, onStart, loading = false }: PositionCardProps) {
  const CategoryIcon = CATEGORY_ICONS[position.category] ?? Briefcase
  const gradientClass = CATEGORY_GRADIENTS[position.category] ?? 'from-accent to-primary'

  return (
    <Card
      className="group/card relative overflow-hidden transition-all duration-300 ease-out hover:-translate-y-1 hover:shadow-lg hover:shadow-accent/[0.08] focus-within:ring-2 focus-within:ring-ring"
      data-role="position-card"
      data-position-id={position.id}
      data-category={position.category}
    >
      {/* 顶部渐变色装饰条 */}
      <div
        className={cn(
          'absolute inset-x-0 top-0 h-1 bg-gradient-to-r transition-all duration-300',
          gradientClass,
          'group-hover/card:h-1.5',
        )}
        aria-hidden="true"
      />

      {/* 渐变光晕（hover 时显示） */}
      <div
        className="pointer-events-none absolute -top-16 -right-16 size-32 rounded-full bg-accent/5 opacity-0 blur-2xl transition-opacity duration-300 group-hover/card:opacity-100"
        aria-hidden="true"
      />

      <div className="relative px-4 pt-5 pb-0">
        {/* 图标与标题区域 */}
        <div className="mb-4 flex items-center gap-3">
          <div
            className={cn(
              'relative flex size-12 items-center justify-center rounded-xl bg-gradient-to-br text-white shadow-md transition-transform duration-300 group-hover/card:scale-105',
              gradientClass,
            )}
            aria-hidden="true"
          >
            <CategoryIcon className="size-5" />
          </div>
          <div className="flex flex-col gap-1 min-w-0">
            <h3 className="text-base font-semibold text-foreground truncate">{position.title}</h3>
            <Badge variant="outline" className="w-fit border-accent/20 bg-accent/5 text-accent">
              {position.category}
            </Badge>
          </div>
        </div>
      </div>

      <CardContent className="flex flex-col gap-4">
        <p className="text-sm text-muted-foreground leading-relaxed">
          选择该岗位，开启个性化模拟面试训练
        </p>
        <Button
          className="w-full gap-1.5 transition-all duration-200 hover:shadow-md"
          disabled={loading}
          onClick={() => onStart(position)}
          data-role="start-interview-button"
          data-action="create-session"
        >
          {loading ? (
            <>
              <Loader2 className="size-4 animate-spin" aria-hidden="true" />
              创建中...
            </>
          ) : (
            '开始面试'
          )}
        </Button>
      </CardContent>
    </Card>
  )
}
