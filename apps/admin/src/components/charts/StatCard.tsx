import type { ReactNode } from 'react'
import { TrendingUp, TrendingDown } from 'lucide-react'
import { cn } from '@/lib/utils'
import { statCardColors, type StatCardColor } from './theme'

export interface StatCardProps {
  title: string
  value: number | string
  icon?: ReactNode
  trend?: {
    value: number
    isUp: boolean
    label?: string
  }
  color?: StatCardColor
  onClick?: () => void
  className?: string
  suffix?: string
}

export function StatCard({
  title,
  value,
  icon,
  trend,
  color = 'blue',
  onClick,
  className,
  suffix = '',
}: StatCardProps) {
  const colorScheme = statCardColors[color]
  const isClickable = typeof onClick === 'function'

  return (
    <div
      className={cn(
        'rounded-xl border bg-card text-card-foreground shadow p-6',
        'transition-all duration-200',
        isClickable && 'cursor-pointer hover:shadow-md hover:-translate-y-0.5',
        className,
      )}
      onClick={isClickable ? onClick : undefined}
      role={isClickable ? 'button' : undefined}
      tabIndex={isClickable ? 0 : undefined}
      onKeyDown={
        isClickable
          ? (e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault()
                onClick?.()
              }
            }
          : undefined
      }
    >
      <div className="flex items-start justify-between">
        <div className="flex-1">
          <p className="text-sm text-muted-foreground font-medium">{title}</p>
          <p className="text-2xl font-bold mt-2 tracking-tight">
            {typeof value === 'number' ? value.toLocaleString() : value}
            {suffix && <span className="text-base font-normal text-muted-foreground ml-1">{suffix}</span>}
          </p>
          {trend && (
            <div className="flex items-center gap-1.5 mt-2">
              {trend.isUp ? (
                <TrendingUp className="w-4 h-4 text-green-600" />
              ) : (
                <TrendingDown className="w-4 h-4 text-red-600" />
              )}
              <span
                className={cn(
                  'text-sm font-medium',
                  trend.isUp ? 'text-green-600' : 'text-red-600',
                )}
              >
                {trend.isUp ? '+' : ''}
                {trend.value}%
              </span>
              {trend.label && (
                <span className="text-xs text-muted-foreground">{trend.label}</span>
              )}
            </div>
          )}
        </div>
        {icon && (
          <div
            className={cn(
              'p-3 rounded-xl transition-colors',
              colorScheme.bg,
            )}
          >
            <div className={cn('w-6 h-6', colorScheme.text)}>{icon}</div>
          </div>
        )}
      </div>
    </div>
  )
}

export default StatCard
