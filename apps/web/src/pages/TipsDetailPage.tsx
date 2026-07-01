import { useEffect, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import {
  ArrowLeftIcon,
  BookmarkIcon,
  ClockIcon,
  EyeIcon,
  Share2Icon,
  ThumbsUpIcon,
} from 'lucide-react'

import { ArticleCard } from '@/components/article/ArticleCard'
import { ArticleToc } from '@/components/article/ArticleToc'
import { MarkdownRenderer } from '@/components/article/MarkdownRenderer'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { getArticle, getRelatedArticles, recordArticleView } from '@/services/articleService'
import type { ArticleDetail as ArticleDetailType, ArticleListItem } from '@/types/article'

/**
 * 文章详情页
 *
 * 功能：
 * - Markdown 正文渲染
 * - 目录导航（TOC）
 * - 阅读量统计
 * - 相关推荐
 * - 返回列表
 */
export function TipsDetailPage() {
  const navigate = useNavigate()
  const { articleId } = useParams<{ articleId: string }>()
  const [article, setArticle] = useState<ArticleDetailType | null>(null)
  const [relatedArticles, setRelatedArticles] = useState<ArticleListItem[]>([])
  const [loading, setLoading] = useState(true)
  const [activeHeading, setActiveHeading] = useState<string>('')

  useEffect(() => {
    if (!articleId) return

    const id = parseInt(articleId, 10)
    if (Number.isNaN(id)) {
      navigate('/tips')
      return
    }

    async function loadArticle() {
      try {
        setLoading(true)
        const [detail, related] = await Promise.all([getArticle(id), getRelatedArticles(id, 4)])
        setArticle(detail)
        setRelatedArticles(related)

        // 记录阅读量
        recordArticleView(id).catch(() => {
          // 静默失败，不影响用户体验
        })
      } catch (err) {
        console.error('加载文章详情失败:', err)
      } finally {
        setLoading(false)
      }
    }
    loadArticle()
  }, [articleId, navigate])

  useEffect(() => {
    if (!article || !article.headings || article.headings.length === 0) return

    const headings = article.headings

    function handleScroll() {
      const scrollPosition = window.scrollY + 100

      for (let i = headings.length - 1; i >= 0; i -= 1) {
        const heading = document.getElementById(headings[i].anchor)
        if (heading && heading.offsetTop <= scrollPosition) {
          setActiveHeading(headings[i].anchor)
          break
        }
      }
    }

    window.addEventListener('scroll', handleScroll)
    handleScroll()

    return () => window.removeEventListener('scroll', handleScroll)
  }, [article])

  function handleBack() {
    navigate(-1)
  }

  if (loading) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-8">
        <div className="mb-6">
          <Skeleton className="h-5 w-24 mb-4" />
          <Skeleton className="h-10 w-3/4 mb-3" />
          <div className="flex gap-2">
            <Skeleton className="h-5 w-16" />
            <Skeleton className="h-5 w-20" />
          </div>
        </div>
        <div className="space-y-4">
          {[...Array(10)].map((_, i) => (
            <Skeleton
              key={i}
              className="h-4 w-full"
              style={{ width: `${70 + Math.random() * 30}%` }}
            />
          ))}
        </div>
      </div>
    )
  }

  if (!article) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-16 text-center">
        <p className="text-muted-foreground mb-4">文章不存在或已被删除</p>
        <Button onClick={() => navigate('/tips')}>返回技巧库</Button>
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8">
      {/* 返回按钮 */}
      <Button
        variant="ghost"
        onClick={handleBack}
        className="mb-6 -ml-2 text-muted-foreground hover:text-foreground"
      >
        <ArrowLeftIcon className="size-4 mr-2" />
        返回
      </Button>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* 主内容区 */}
        <article className="lg:col-span-8">
          {/* 文章头部 */}
          <header className="mb-8">
            <div className="flex flex-wrap gap-2 mb-4">
              <Badge variant="secondary">{article.category_name}</Badge>
              {article.is_featured && (
                <Badge variant="default">
                  <BookmarkIcon className="size-3 mr-1" />
                  精选
                </Badge>
              )}
            </div>
            <h1 className="text-3xl font-bold tracking-tight mb-4">{article.title}</h1>
            {article.summary && (
              <p className="text-lg text-muted-foreground mb-4">{article.summary}</p>
            )}
            <div className="flex flex-wrap items-center gap-4 text-sm text-muted-foreground">
              <span className="flex items-center gap-1.5">
                <EyeIcon className="size-4" />
                {article.view_count} 阅读
              </span>
              <span className="flex items-center gap-1.5">
                <ClockIcon className="size-4" />
                {article.read_time_minutes} 分钟阅读
              </span>
              {article.published_at && (
                <span>{new Date(article.published_at).toLocaleDateString('zh-CN')}</span>
              )}
            </div>
            {article.tags.length > 0 && (
              <div className="flex flex-wrap gap-2 mt-4">
                {article.tags.map((tag) => (
                  <Badge key={tag.id} variant="outline">
                    #{tag.name}
                  </Badge>
                ))}
              </div>
            )}
          </header>

          {/* 文章正文 */}
          <div className="prose-container">
            <MarkdownRenderer content={article.content_md} />
          </div>

          {/* 文章底部操作栏 */}
          <div className="mt-10 pt-6 border-t border-border flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Button variant="outline" size="sm">
                <ThumbsUpIcon className="size-4 mr-1.5" />
                点赞 {article.like_count}
              </Button>
              <Button variant="outline" size="sm">
                <BookmarkIcon className="size-4 mr-1.5" />
                收藏
              </Button>
            </div>
            <Button variant="outline" size="sm">
              <Share2Icon className="size-4 mr-1.5" />
              分享
            </Button>
          </div>

          {/* 相关推荐 */}
          {relatedArticles.length > 0 && (
            <section className="mt-12">
              <h2 className="text-xl font-semibold mb-6">相关推荐</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {relatedArticles.map((item) => (
                  <ArticleCard key={item.id} article={item} />
                ))}
              </div>
            </section>
          )}
        </article>

        {/* 右侧目录 */}
        <aside className="lg:col-span-4 hidden lg:block">
          <div className="sticky top-20">
            <ArticleToc
              headings={article.headings}
              activeAnchor={activeHeading}
              onHeadingClick={setActiveHeading}
            />
          </div>
        </aside>
      </div>
    </div>
  )
}
