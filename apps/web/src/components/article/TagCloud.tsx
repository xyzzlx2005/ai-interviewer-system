import { Badge } from '@/components/ui/badge'
import { cn } from '@/lib/utils'
import type { ArticleTagItem } from '@/types/article'

interface TagCloudProps {
  tags: ArticleTagItem[]
  selectedTagIds?: number[]
  onTagClick: (tag: ArticleTagItem) => void
  className?: string
}

/**
 * 标签云组件
 *
 * 展示所有标签，支持多选，按使用次数排序。
 */
export function TagCloud({ tags, selectedTagIds = [], onTagClick, className }: TagCloudProps) {
  return (
    <div className={cn('flex flex-wrap gap-2', className)}>
      {tags.map((tag) => {
        const isSelected = selectedTagIds.includes(tag.id)
        return (
          <button
            key={tag.id}
            type="button"
            onClick={() => onTagClick(tag)}
            className="transition-all duration-200"
          >
            <Badge
              variant={isSelected ? 'default' : 'outline'}
              className={cn(
                'cursor-pointer text-xs',
                isSelected ? 'hover:bg-primary/90' : 'hover:bg-muted hover:text-foreground',
              )}
            >
              #{tag.name}
              {tag.use_count != null && tag.use_count > 0 && (
                <span className="ml-1 opacity-70">({tag.use_count})</span>
              )}
            </Badge>
          </button>
        )
      })}
    </div>
  )
}
