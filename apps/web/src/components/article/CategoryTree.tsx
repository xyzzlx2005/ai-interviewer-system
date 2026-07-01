import { useState } from 'react'
import { ChevronRightIcon, FolderOpenIcon, FolderIcon } from 'lucide-react'

import { cn } from '@/lib/utils'
import type { ArticleCategoryNode } from '@/types/article'

interface CategoryTreeProps {
  categories: ArticleCategoryNode[]
  selectedId?: number
  onSelect: (category: ArticleCategoryNode) => void
  className?: string
}

/**
 * 分类树组件
 *
 * 支持多级折叠/展开，点击选择分类。
 */
export function CategoryTree({ categories, selectedId, onSelect, className }: CategoryTreeProps) {
  return (
    <div className={cn('space-y-1', className)}>
      {categories.map((cat) => (
        <CategoryTreeNode
          key={cat.id}
          category={cat}
          level={0}
          selectedId={selectedId}
          onSelect={onSelect}
        />
      ))}
    </div>
  )
}

interface CategoryTreeNodeProps {
  category: ArticleCategoryNode
  level: number
  selectedId?: number
  onSelect: (category: ArticleCategoryNode) => void
}

function CategoryTreeNode({ category, level, selectedId, onSelect }: CategoryTreeNodeProps) {
  const hasChildren = category.children && category.children.length > 0
  const [expanded, setExpanded] = useState(level < 1)
  const isSelected = selectedId === category.id

  function handleClick() {
    onSelect(category)
    if (hasChildren) {
      setExpanded(!expanded)
    }
  }

  return (
    <div>
      <button
        type="button"
        onClick={handleClick}
        className={cn(
          'flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm transition-all duration-200',
          'hover:bg-card hover:text-foreground',
          isSelected ? 'bg-primary/10 text-primary font-medium' : 'text-muted-foreground',
        )}
        style={{ paddingLeft: `${level * 12 + 12}px` }}
      >
        {hasChildren ? (
          <ChevronRightIcon
            className={cn(
              'size-4 shrink-0 transition-transform duration-200',
              expanded && 'rotate-90',
            )}
          />
        ) : (
          <span className="size-4 shrink-0" />
        )}
        {hasChildren ? (
          expanded ? (
            <FolderOpenIcon className="size-4 shrink-0 text-primary" />
          ) : (
            <FolderIcon className="size-4 shrink-0 text-muted-foreground" />
          )
        ) : (
          <span className="size-4 shrink-0 rounded-sm bg-border/50" />
        )}
        <span className="truncate">{category.name}</span>
      </button>
      {hasChildren && expanded && (
        <div className="mt-0.5">
          {category.children.map((child) => (
            <CategoryTreeNode
              key={child.id}
              category={child}
              level={level + 1}
              selectedId={selectedId}
              onSelect={onSelect}
            />
          ))}
        </div>
      )}
    </div>
  )
}
