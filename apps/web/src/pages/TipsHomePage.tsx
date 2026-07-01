import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { BookOpenIcon, SearchIcon, SparklesIcon, TrendingUpIcon } from 'lucide-react'

import { ArticleCard } from '@/components/article/ArticleCard'
import { CategoryTree } from '@/components/article/CategoryTree'
import { TagCloud } from '@/components/article/TagCloud'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Skeleton } from '@/components/ui/skeleton'
import { getArticleCategories, getArticles, getArticleTags } from '@/services/articleService'
import type { ArticleCategoryNode, ArticleListItem, ArticleTagItem } from '@/types/article'

/**
 * 面试技巧库首页
 *
 * 功能：
 * - 左侧：分类树导航
 * - 中间：精选文章 + 文章列表
 * - 右侧：热门标签 + 搜索框
 */
export function TipsHomePage() {
  const navigate = useNavigate()
  const [categories, setCategories] = useState<ArticleCategoryNode[]>([])
  const [tags, setTags] = useState<ArticleTagItem[]>([])
  const [featuredArticles, setFeaturedArticles] = useState<ArticleListItem[]>([])
  const [recentArticles, setRecentArticles] = useState<ArticleListItem[]>([])
  const [loading, setLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedCategory, setSelectedCategory] = useState<ArticleCategoryNode | null>(null)

  useEffect(() => {
    async function loadData() {
      try {
        setLoading(true)
        const [cats, tagList, featured, recent] = await Promise.all([
          getArticleCategories(),
          getArticleTags(),
          getArticles({ is_featured: true, page_size: 4 }),
          getArticles({ page_size: 6 }),
        ])
        setCategories(cats)
        setTags(tagList)
        setFeaturedArticles(featured.items)
        setRecentArticles(recent.items)
      } catch (err) {
        console.error('加载技巧库数据失败:', err)
      } finally {
        setLoading(false)
      }
    }
    loadData()
  }, [])

  function handleSearch(e: React.FormEvent) {
    e.preventDefault()
    if (searchQuery.trim()) {
      navigate(`/tips/search?q=${encodeURIComponent(searchQuery.trim())}`)
    }
  }

  function handleCategorySelect(category: ArticleCategoryNode) {
    setSelectedCategory(category)
    navigate(`/tips/category/${category.id}`)
  }

  function handleTagClick(tag: ArticleTagItem) {
    navigate(`/tips?tag=${tag.id}`)
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8">
      {/* 页面标题区 */}
      <div className="mb-8 text-center">
        <div className="inline-flex items-center gap-2 rounded-full bg-primary/10 px-4 py-1.5 text-sm font-medium text-primary mb-4">
          <BookOpenIcon className="size-4" />
          面试技巧库
        </div>
        <h1 className="text-3xl font-bold tracking-tight mb-2">系统化学习面试技巧</h1>
        <p className="text-muted-foreground max-w-2xl mx-auto">
          从面试礼仪到薪资谈判，从自我介绍到压力面试，全面覆盖面试各个环节，助你轻松拿到心仪 offer
        </p>
      </div>

      {/* 搜索栏 */}
      <form onSubmit={handleSearch} className="max-w-2xl mx-auto mb-10">
        <div className="relative">
          <SearchIcon className="absolute left-3 top-1/2 -translate-y-1/2 size-5 text-muted-foreground" />
          <Input
            type="search"
            placeholder="搜索面试技巧、常见问题、STAR 法则..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10 h-12 text-base"
          />
          <Button type="submit" className="absolute right-1.5 top-1/2 -translate-y-1/2 h-9">
            搜索
          </Button>
        </div>
      </form>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* 左侧：分类导航 */}
        <aside className="lg:col-span-3">
          <div className="sticky top-20">
            <div className="mb-6">
              <h3 className="text-sm font-semibold mb-3 flex items-center gap-2">
                <SparklesIcon className="size-4 text-primary" />
                文章分类
              </h3>
              {loading ? (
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
          </div>
        </aside>

        {/* 中间：精选 + 最新文章 */}
        <main className="lg:col-span-6">
          {/* 精选文章 */}
          <section className="mb-10">
            <h2 className="text-lg font-semibold mb-4 flex items-center gap-2">
              <TrendingUpIcon className="size-5 text-primary" />
              精选推荐
            </h2>
            {loading ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {[...Array(4)].map((_, i) => (
                  <Skeleton key={i} className="h-40 rounded-xl" />
                ))}
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {featuredArticles.map((article) => (
                  <ArticleCard key={article.id} article={article} />
                ))}
              </div>
            )}
          </section>

          {/* 最新文章 */}
          <section>
            <h2 className="text-lg font-semibold mb-4 flex items-center gap-2">
              <BookOpenIcon className="size-5 text-primary" />
              最新更新
            </h2>
            {loading ? (
              <div className="space-y-4">
                {[...Array(6)].map((_, i) => (
                  <Skeleton key={i} className="h-24 rounded-xl" />
                ))}
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {recentArticles.map((article) => (
                  <ArticleCard key={article.id} article={article} />
                ))}
              </div>
            )}
          </section>
        </main>

        {/* 右侧：热门标签 */}
        <aside className="lg:col-span-3">
          <div className="sticky top-20">
            <div className="mb-6">
              <h3 className="text-sm font-semibold mb-3">热门标签</h3>
              {loading ? (
                <div className="flex flex-wrap gap-2">
                  {[...Array(8)].map((_, i) => (
                    <Skeleton key={i} className="h-6 w-16 rounded-full" />
                  ))}
                </div>
              ) : (
                <TagCloud tags={tags.slice(0, 12)} onTagClick={handleTagClick} />
              )}
            </div>
          </div>
        </aside>
      </div>
    </div>
  )
}
