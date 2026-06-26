/**
 * 空状态组件（设计规范 §7.8）
 *
 * 职责：在列表/详情数据为空时，提供统一的「图标 + 标题 + 描述 + 可选 CTA」布局，
 * 避免各页面重复实现。居中排版，配 muted 圆形图标背景。
 *
 * 用法：
 *   <EmptyState icon={Inbox} title="暂无岗位" description="..." />
 *   <EmptyState icon={History} title="还没有面试记录" description="..."
 *     action={{ label: '去面试', onClick: () => navigate('/positions') }} />
 *
 * 透传：支持 data-* / aria-* 等任意原生 div 属性，供 AI 原生界面协议语义标记使用。
 */
import type { HTMLAttributes } from 'react'
import type { LucideIcon } from 'lucide-react'

import { Button } from '@/components/ui/button'

export interface EmptyStateProps extends Omit<HTMLAttributes<HTMLDivElement>, 'title'> {
  /** 装饰图标（lucide 图标组件） */
  icon: LucideIcon
  /** 主标题 */
  title: string
  /** 辅助描述 */
  description: string
  /** 可选主操作按钮（如「去面试」） */
  action?: { label: string; onClick: () => void }
}

export function EmptyState({ icon: Icon, title, description, action, ...rest }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 py-12 text-center" {...rest}>
      <div className="flex size-12 items-center justify-center rounded-full bg-muted">
        <Icon className="size-6 text-muted-foreground" aria-hidden="true" />
      </div>
      <div className="flex flex-col gap-1">
        <p className="text-base font-medium text-foreground">{title}</p>
        <p className="text-sm text-muted-foreground">{description}</p>
      </div>
      {action ? (
        <Button variant="default" onClick={action.onClick} className="mt-2">
          {action.label}
        </Button>
      ) : null}
    </div>
  )
}
