import { cn } from '@/lib/utils'
import { FileText, Search, AlertCircle } from 'lucide-react'

export interface EmptyStateProps {
  title: string
  description?: string
  icon?: 'default' | 'search' | 'error'
  action?: React.ReactNode
  className?: string
}

const iconMap = {
  default: FileText,
  search: Search,
  error: AlertCircle,
}

export function EmptyState({
  title,
  description,
  icon = 'default',
  action,
  className,
}: EmptyStateProps) {
  const Icon = iconMap[icon]

  return (
    <div
      className={cn(
        'flex flex-col items-center justify-center py-12 px-4 text-center',
        className,
      )}
    >
      <div className="w-16 h-16 rounded-full bg-muted flex items-center justify-center mb-4">
        <Icon className="w-8 h-8 text-muted-foreground" />
      </div>
      <h3 className="text-lg font-medium">{title}</h3>
      {description && (
        <p className="mt-2 text-sm text-muted-foreground max-w-sm">{description}</p>
      )}
      {action && <div className="mt-6">{action}</div>}
    </div>
  )
}

export default EmptyState
