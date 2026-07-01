import { useEffect, useState } from 'react'
import { useSearchParams, useParams, useNavigate } from 'react-router-dom'
import { ChevronLeftIcon, ChevronRightIcon, SearchIcon } from 'lucide-react'

import { ArticleCard } from '@/components/article/ArticleCard'
import { CategoryTree } from '@/components/article/CategoryTree'
import { TagCloud } from '@/components/article/TagCloud'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Skeleton } from '@/components/ui/skeleton'
import { getArticleCategories, getArticles, getArticleTags } from '@/services/articleService'
import type { ArticleCategoryNode, ArticleListItem, ArticleTagItem } from '@/types/article'

function findCategoryById(cats: ArticleCategoryNode[], id: number): ArticleCategoryNode | null {
  for (const cat of cats) {
    if (cat.id === id) return cat
    if (cat.children && cat.children.length > 0) {
      const found = findCategoryById(cat.children, id)
      if (found) return found
    }
  }
  return null
}

/**
 * 文章列表页
 *
 * 支持按分类、标签筛选，分页浏览。
 */
export function TipsListPage() {
  const navigate = useNavigate()
  const { categoryId } = useParams<{ categoryId: string }>()
  const [searchParams, setSearchParams] = useSearchParams()
  const tagParam = searchParams.get('tag')

  const [categories, setCategories] = useState<ArticleCategoryNode[]>([])
  const [tags, setTags] = useState<ArticleTagItem[]>([])
  const [articles, setArticles] = useState<ArticleListItem[]>([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [pageSize] = useState(10)
  const [loading, setLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedCategory, setSelectedCategory] = useState<ArticleCategoryNode | null>(null)
  const [selectedTagIds, setSelectedTagIds] = useState<number[]>([])

  useEffect(() => {
    if (tagParam) {
      const tagId = parseInt(tagParam, 10)
      if (!Number.isNaN(tagId)) {
        setSelectedTagIds((prev) => (prev.includes(tagId) ? prev : [tagId]))
      }
    }
  }, [tagParam])

  useEffect(() => {
    async function loadCategories() {
      try {
        const cats = await getArticleCategories()
        setCategories(cats)
        if (categoryId) {
          const catId = parseInt(categoryId, 10)
          const found = findCategoryById(cats, catId)
          if (found) {
            setSelectedCategory(found)
          }
        }
      } catch (err) {
        console.error('加载分类失败:', err)
      }
    }
    loadCategories()
  }, [categoryId])

  useEffect(() => {
    async function loadTags() {
      try {
        const tagList = await getArticleTags()
        setTags(tagList)
      } catch (err) {
        console.error('加载标签失败:', err)
      }
    }
    loadTags()
  }, [])

  useEffect(() => {
    async function loadArticles() {
      try {
        setLoading(true)
        const result = await getArticles({
          category_id: selectedCategory?.id,
          tag_ids: selectedTagIds.length > 0 ? selectedTagIds.join(',') : undefined,
          page,
          page_size: pageSize,
        })
        setArticles(result.items)
        setTotal(result.total)
      } catch (err) {
        console.error('加载文章列表失败:', err)
      } finally {
        setLoading(false)
      }
    }
    loadArticles()
  }, [selectedCategory?.id, selectedTagIds, page, pageSize])

  function handleCategorySelect(category: ArticleCategoryNode) {
    setSelectedCategory(category)
    setPage(1)
    navigate(`/tips/category/${category.id}`)
  }

  function handleTagClick(tag: ArticleTagItem) {
    setSelectedTagIds((prev) => {
      if (prev.includes(tag.id)) {
        return prev.filter((id) => id !== tag.id)
      }
      return [...prev, tag.id]
    })
    setPage(1)
  }

  function handleSearch(e: React.FormEvent) {
    e.preventDefault()
    if (searchQuery.trim()) {
      navigate(`/tips/search?q=${encodeURIComponent(searchQuery.trim())}`)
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
    <div className="mx-auto max-w-7xl px-4 py-8">
      {/* 搜索栏 */}
      <form onSubmit={handleSearch} className="max-w-2xl mx-auto mb-8">
        <div className="relative">
          <SearchIcon className="absolute left-3 top-1/2 -translate-y-1/2 size-5 text-muted-foreground" />
          <Input
            type="search"
            placeholder="搜索面试技巧..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10 h-11"
          />
          <Button type="submit" size="sm" className="absolute right-1.5 top-1/2 -translate-y-1/2">
            搜索
          </Button>
        </div>
      </form>

      {/* 页面标题 */}
      <div className="mb-6">
        <h1 className="text-2xl font-bold mb-2">
          {selectedCategory ? selectedCategory.name : '全部文章'}
        </h1>
        <p className="text-muted-foreground text-sm">
          共 {total} 篇文章
          {selectedTagIds.length > 0 && ` · ${selectedTagIds.length} 个标签筛选`}
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* 左侧：分类 + 标签 */}
        <aside className="lg:col-span-3">
          <div className="sticky top-20 space-y-6">
            <div>
              <h3 className="text-sm font-semibold mb-3">文章分类</h3>
              {categories.length === 0 ? (
                <div className="space-y-2">
                  {[...Array(5)].map((_, i) => (
                    <Skeleton key={i} className="h-9 w-full rounded-lg" />
                  ))}
                </div>
              ) : (
                <CategoryTree
                  categories={categories}
                  selectedId={selectedCategory?.id}
                  onSelect={handleCategorySelect}
                />
              )}
            </div>

            <div>
              <h3 className="text-sm font-semibold mb-3">标签筛选</h3>
              {tags.length === 0 ? (
                <div className="flex flex-wrap gap-2">
                  {[...Array(8)].map((_, i) => (
                    <Skeleton key={i} className="h-6 w-16 rounded-full" />
                  ))}
                </div>
              ) : (
                <TagCloud tags={tags} selectedTagIds={selectedTagIds} onTagClick={handleTagClick} />
              )}
            </div>
          </div>
        </aside>

        {/* 右侧：文章列表 */}
        <main className="lg:col-span-9">
          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {[...Array(8)].map((_, i) => (
                <Skeleton key={i} className="h-40 rounded-xl" />
              ))}
            </div>
          ) : articles.length === 0 ? (
            <div className="text-center py-16">
              <p className="text-muted-foreground mb-4">暂无符合条件的文章</p>
              <Button
                variant="outline"
                onClick={() => {
                  setSelectedCategory(null)
                  setSelectedTagIds([])
                  setSearchParams({})
                }}
              >
                清除筛选条件
              </Button>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-8">
                {articles.map((article) => (
                  <ArticleCard key={article.id} article={article} />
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
        </main>
      </div>
    </div>
  )
}
