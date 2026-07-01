import { cn } from '@/lib/utils'

interface HeadingItem {
  level: number
  text: string
  anchor: string
}

interface ArticleTocProps {
  headings: HeadingItem[]
  activeAnchor?: string
  onHeadingClick?: (anchor: string) => void
  className?: string
}

/**
 * 文章目录组件（Table of Contents）
 *
 * 从 Markdown 提取的标题生成可点击的目录导航，
 * 支持显示当前阅读位置高亮。
 */
export function ArticleToc({ headings, activeAnchor, onHeadingClick, className }: ArticleTocProps) {
  if (!headings || headings.length === 0) {
    return null
  }

  function handleClick(anchor: string, e: React.MouseEvent) {
    e.preventDefault()
    const element = document.getElementById(anchor)
    if (element) {
      element.scrollIntoView({ behavior: 'smooth', block: 'start' })
      onHeadingClick?.(anchor)
    }
  }

  return (
    <nav className={cn('space-y-1', className)}>
      <h4 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-3">
        目录
      </h4>
      <ul className="space-y-1">
        {headings.map((heading, index) => (
          <li key={`${heading.anchor}-${index}`}>
            <a
              href={`#${heading.anchor}`}
              onClick={(e) => handleClick(heading.anchor, e)}
              className={cn(
                'block py-1.5 px-3 text-sm rounded-md transition-all duration-200',
                'hover:bg-card hover:text-foreground',
                'border-l-2',
                activeAnchor === heading.anchor
                  ? 'border-primary text-primary bg-primary/5 font-medium'
                  : 'border-transparent text-muted-foreground',
                heading.level === 1 && 'pl-3',
                heading.level === 2 && 'pl-6',
                heading.level === 3 && 'pl-9 text-xs',
              )}
            >
              {heading.text}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  )
}
