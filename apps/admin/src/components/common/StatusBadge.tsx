import { Badge } from '@/components/ui/badge'
import { cn } from '@/lib/utils'
import type { ArticleStatus } from '@/types/content'

export interface StatusBadgeProps {
  status: ArticleStatus
  className?: string
}

const statusConfig: Record<ArticleStatus, { label: string; variant: 'secondary' | 'success' | 'outline' }> = {
  draft: { label: '草稿', variant: 'secondary' },
  published: { label: '已发布', variant: 'success' },
  offline: { label: '已下架', variant: 'outline' },
}

export function StatusBadge({ status, className }: StatusBadgeProps) {
  const config = statusConfig[status] || { label: status, variant: 'secondary' as const }

  return (
    <Badge variant={config.variant} className={cn('capitalize', className)}>
      {config.label}
    </Badge>
  )
}

export default StatusBadge
