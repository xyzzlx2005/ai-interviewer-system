import { useEffect, useState } from 'react'
import { useSearchParams, useNavigate, Link } from 'react-router-dom'
import { ChevronLeftIcon, ChevronRightIcon, SearchIcon } from 'lucide-react'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Skeleton } from '@/components/ui/skeleton'
import { searchArticles } from '@/services/articleService'
import type { ArticleSearchResult } from '@/types/article'

/**
 * 文章搜索结果页
 *
 * 功能：
 * - 关键词搜索
 * - 搜索结果列表
 * - 分页
 * - 高亮命中片段
 */
export function TipsSearchPage() {
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()
  const query = searchParams.get('q') || ''

  const [searchQuery, setSearchQuery] = useState(query)
  const [results, setResults] = useState<ArticleSearchResult[]>([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [pageSize] = useState(10)
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (!query.trim()) {
      navigate('/tips')
      return
    }

    async function doSearch() {
      try {
        setLoading(true)
        const response = await searchArticles({
          keywords: query,
          page,
          page_size: pageSize,
        })
        setResults(response.items)
        setTotal(response.total)
      } catch (err) {
        console.error('搜索失败:', err)
      } finally {
        setLoading(false)
      }
    }
    doSearch()
  }, [query, page, pageSize, navigate])

  function handleSearch(e: React.FormEvent) {
    e.preventDefault()
    if (searchQuery.trim()) {
      setSearchParams({ q: searchQuery.trim() })
      setPage(1)
    }
  }

  const totalPages = Math.ceil(total / pageSize)

  function handlePageChange(newPage: number) {
    if (newPage >= 1 && newPage <= totalPages) {
      setPage(newPage)
      window.scrollTo({ top: 0, behavior: 'smooth' })
    }
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-8">
      {/* 搜索栏 */}
      <form onSubmit={handleSearch} className="mb-8">
        <div className="relative">
          <SearchIcon className="absolute left-3 top-1/2 -translate-y-1/2 size-5 text-muted-foreground" />
          <Input
            type="search"
            placeholder="搜索面试技巧..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10 h-11"
            autoFocus
          />
          <Button type="submit" size="sm" className="absolute right-1.5 top-1/2 -translate-y-1/2">
            搜索
          </Button>
        </div>
      </form>

      {/* 搜索结果统计 */}
      <div className="mb-6">
        <h1 className="text-xl font-semibold mb-1">搜索 &quot;{query}&quot;</h1>
        <p className="text-sm text-muted-foreground">共找到 {total} 篇相关文章</p>
      </div>

      {/* 搜索结果列表 */}
      {loading ? (
        <div className="space-y-4">
          {[...Array(5)].map((_, i) => (
            <Skeleton key={i} className="h-28 rounded-xl" />
          ))}
        </div>
      ) : results.length === 0 ? (
        <div className="text-center py-16">
          <SearchIcon className="size-12 mx-auto text-muted-foreground mb-4 opacity-50" />
          <p className="text-muted-foreground mb-2">没有找到相关文章</p>
          <p className="text-sm text-muted-foreground mb-6">试试其他关键词，或者浏览全部文章</p>
          <Button variant="outline" onClick={() => navigate('/tips')}>
            浏览全部文章
          </Button>
        </div>
      ) : (
        <>
          <div className="space-y-4 mb-8">
            {results.map((item) => (
              <Link key={item.id} to={`/tips/${item.id}`} className="block">
                <Card className="transition-all duration-200 hover:shadow-md hover:ring-1 hover:ring-primary/20">
                  <CardHeader className="pb-2">
                    <div className="flex items-center gap-2 mb-1">
                      <Badge variant="secondary" className="text-xs">
                        {item.category_name}
                      </Badge>
                    </div>
                    <CardTitle className="text-base line-clamp-2 group-hover:text-primary">
                      {item.title}
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    {item.highlight ? (
                      <p className="text-sm text-muted-foreground line-clamp-2">{item.highlight}</p>
                    ) : (
                      item.summary && (
                        <p className="text-sm text-muted-foreground line-clamp-2">{item.summary}</p>
                      )
                    )}
                    {item.tags.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 mt-3">
                        {item.tags.slice(0, 3).map((tag) => (
                          <Badge key={tag.id} variant="outline" className="text-xs">
                            #{tag.name}
                          </Badge>
                        ))}
                      </div>
                    )}
                  </CardContent>
                </Card>
              </Link>
            ))}
          </div>

          {/* 分页 */}
          {totalPages > 1 && (
            <div className="flex items-center justify-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => handlePageChange(page - 1)}
                disabled={page === 1}
              >
                <ChevronLeftIcon className="size-4" />
              </Button>
              <span className="text-sm text-muted-foreground px-2">
                第 {page} / {totalPages} 页
              </span>
              <Button
                variant="outline"
                size="sm"
                onClick={() => handlePageChange(page + 1)}
                disabled={page === totalPages}
              >
                <ChevronRightIcon className="size-4" />
              </Button>
            </div>
          )}
        </>
      )}
    </div>
  )
}
