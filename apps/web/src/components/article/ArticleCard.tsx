import { BookmarkIcon, ClockIcon, EyeIcon, ThumbsUpIcon } from 'lucide-react'
import { Link } from 'react-router-dom'

import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { cn } from '@/lib/utils'
import type { ArticleListItem } from '@/types/article'

interface ArticleCardProps {
  article: ArticleListItem
  className?: string
}

/**
 * 文章卡片组件
 *
 * 用于文章列表、搜索结果、相关推荐等场景。
 * 展示标题、摘要、分类、标签、阅读量、阅读时间等信息。
 */
export function ArticleCard({ article, className }: ArticleCardProps) {
  return (
    <Link to={`/tips/${article.id}`} className="block">
      <Card
        className={cn(
          'h-full transition-all duration-200 hover:shadow-lg hover:ring-2 hover:ring-primary/20 hover:-translate-y-0.5',
          className,
        )}
      >
        <CardHeader>
          <div className="flex items-start justify-between gap-2">
            <div className="flex flex-wrap gap-1.5">
              <Badge variant="secondary" className="text-xs">
                {article.category_name}
              </Badge>
              {article.is_featured && (
                <Badge variant="default" className="text-xs">
                  <BookmarkIcon className="size-3" />
                  精选
                </Badge>
              )}
            </div>
          </div>
          <CardTitle className="mt-2 line-clamp-2 text-lg group-hover:text-primary">
            {article.title}
          </CardTitle>
          {article.summary && (
            <CardDescription className="line-clamp-2">{article.summary}</CardDescription>
          )}
        </CardHeader>
        <CardContent>
          <div className="flex flex-wrap gap-1.5 mb-3">
            {article.tags.slice(0, 3).map((tag) => (
              <Badge key={tag.id} variant="outline" className="text-xs">
                #{tag.name}
              </Badge>
            ))}
          </div>
          <div className="flex items-center gap-4 text-xs text-muted-foreground">
            <span className="flex items-center gap-1">
              <EyeIcon className="size-3.5" />
              {article.view_count}
            </span>
            <span className="flex items-center gap-1">
              <ThumbsUpIcon className="size-3.5" />
              {article.like_count}
            </span>
            <span className="flex items-center gap-1">
              <ClockIcon className="size-3.5" />
              {article.read_time_minutes} 分钟
            </span>
          </div>
        </CardContent>
      </Card>
    </Link>
  )
}
