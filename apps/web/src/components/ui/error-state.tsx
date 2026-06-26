/**
 * 错误状态组件（设计规范 §7.8）
 *
 * 职责：在数据加载失败时，提供统一的「错误图标 + 标题 + 描述 + 可选重试」布局。
 * 用于接口 5xx / 网络异常 / 404 等场景，配合各页面的重试回调。
 *
 * 用法：
 *   <ErrorState description="网络连接失败，请检查网络后重试" onRetry={refetch} />
 *   <ErrorState title="面试记录不存在" onRetry={undefined} />
 *
 * WCAG 说明：图标为 UI 组件（3:1 即合规），标题用 foreground（15.3:1），
 * 描述用 muted-foreground（4.57:1），均满足 AA。
 *
 * 透传：支持 data-* / aria-* 等任意原生 div 属性，供 AI 原生界面协议语义标记使用。
 */
import type { HTMLAttributes } from 'react'
import { CircleAlert, RotateCw, type LucideIcon } from 'lucide-react'

import { Button } from '@/components/ui/button'

export interface ErrorStateProps extends Omit<HTMLAttributes<HTMLDivElement>, 'title'> {
  /** 错误图标，默认 CircleAlert */
  icon?: LucideIcon
  /** 错误标题，默认「加载失败」 */
  title?: string
  /** 错误描述，默认网络异常提示 */
  description?: string
  /** 重试回调；不传则不显示重试按钮（如 404 场景） */
  onRetry?: () => void
  /** 重试按钮文案，默认「重试」 */
  retryLabel?: string
}

export function ErrorState({
  icon: Icon = CircleAlert,
  title = '加载失败',
  description = '网络连接失败，请检查网络后重试',
  onRetry,
  retryLabel = '重试',
  ...rest
}: ErrorStateProps) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 py-12 text-center" {...rest}>
      <div className="flex size-12 items-center justify-center rounded-full bg-destructive/10">
        <Icon className="size-6 text-destructive" aria-hidden="true" />
      </div>
      <div className="flex flex-col gap-1">
        <p className="text-base font-medium text-foreground">{title}</p>
        <p className="text-sm text-muted-foreground">{description}</p>
      </div>
      {onRetry ? (
        <Button variant="outline" onClick={onRetry} className="mt-2">
          <RotateCw className="size-4" aria-hidden="true" />
          {retryLabel}
        </Button>
      ) : null}
    </div>
  )
}
