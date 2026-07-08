import { useEffect, useState, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { toast } from 'sonner'
import {
  Search,
  RefreshCw,
  Plus,
  Edit2,
  Trash2,
  UploadCloud,
  DownloadCloud,
  Eye,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Select } from '@/components/ui/select'
import { Badge } from '@/components/ui/badge'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import ConfirmDialog from '@/components/common/ConfirmDialog'
import StatusBadge from '@/components/common/StatusBadge'
import {
  getArticleList,
  deleteArticle,
  publishArticle,
  draftArticle,
  getCategoryList,
  getAllTags,
} from '@/services/content'
import type { ArticleListItem, ArticleStatus, Category, Tag } from '@/types/content'
import { formatDateTime } from '@/lib/format'

export default function ArticleListPage() {
  const navigate = useNavigate()
  const [articles, setArticles] = useState<ArticleListItem[]>([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [pageSize] = useState(20)
  const [loading, setLoading] = useState(false)
  const [keyword, setKeyword] = useState('')
  const [categoryFilter, setCategoryFilter] = useState<string>('')
  const [tagFilter, setTagFilter] = useState<string>('')
  const [statusFilter, setStatusFilter] = useState<string>('')

  const [categories, setCategories] = useState<Category[]>([])
  const [tags, setTags] = useState<Tag[]>([])

  const [deleteDialog, setDeleteDialog] = useState<{ open: boolean; article: ArticleListItem | null }>({
    open: false,
    article: null,
  })
  const [deleting, setDeleting] = useState(false)

  const loadCategories = useCallback(async () => {
    try {
      const data = await getCategoryList()
      setCategories(data)
    } catch {
      // 分类加载失败不影响主流程
    }
  }, [])

  const loadTags = useCallback(async () => {
    try {
      const data = await getAllTags()
      setTags(data)
    } catch {
      // 标签加载失败不影响主流程
    }
  }, [])

  const loadArticles = useCallback(async () => {
    setLoading(true)
    try {
      const result = await getArticleList({
        page,
        page_size: pageSize,
        keyword: keyword || undefined,
        category_id: categoryFilter ? Number(categoryFilter) : undefined,
        tag_id: tagFilter ? Number(tagFilter) : undefined,
        status: (statusFilter as ArticleStatus) || undefined,
      })
      setArticles(result.items)
      setTotal(result.total)
    } catch (err) {
      const message = err instanceof Error ? err.message : '加载失败'
      toast.error(message)
    } finally {
      setLoading(false)
    }
  }, [page, pageSize, keyword, categoryFilter, tagFilter, statusFilter])

  useEffect(() => {
    loadCategories()
    loadTags()
  }, [loadCategories, loadTags])

  useEffect(() => {
    loadArticles()
  }, [loadArticles])

  function handleSearch() {
    setPage(1)
    setTimeout(loadArticles, 0)
  }

  function handleReset() {
    setKeyword('')
    setCategoryFilter('')
    setTagFilter('')
    setStatusFilter('')
    setPage(1)
    setTimeout(loadArticles, 0)
  }

  function handleCreate() {
    navigate('/content/articles/new')
  }

  function handleEdit(article: ArticleListItem) {
    navigate(`/content/articles/${article.id}/edit`)
  }

  function handleView(_article: ArticleListItem) {
    // 预留：打开预览页面
    toast.info('预览功能开发中')
  }

  function handleDeleteClick(article: ArticleListItem) {
    setDeleteDialog({ open: true, article })
  }

  async function handleDelete() {
    if (!deleteDialog.article) return

    setDeleting(true)
    try {
      await deleteArticle(deleteDialog.article.id)
      toast.success('删除成功')
      setDeleteDialog({ open: false, article: null })
      loadArticles()
    } catch (err) {
      const message = err instanceof Error ? err.message : '删除失败'
      toast.error(message)
    } finally {
      setDeleting(false)
    }
  }

  async function handlePublish(article: ArticleListItem) {
    try {
      await publishArticle(article.id)
      toast.success('发布成功')
      loadArticles()
    } catch (err) {
      const message = err instanceof Error ? err.message : '发布失败'
      toast.error(message)
    }
  }

  async function handleOffline(article: ArticleListItem) {
    try {
      await draftArticle(article.id)
      toast.success('已下架')
      loadArticles()
    } catch (err) {
      const message = err instanceof Error ? err.message : '操作失败'
      toast.error(message)
    }
  }

  const totalPages = Math.ceil(total / pageSize)

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">文章管理</h1>
        <p className="text-muted-foreground mt-1">管理系统文章内容</p>
      </div>

      {/* 筛选栏 */}
      <Card>
        <CardContent className="p-4">
          <div className="flex flex-wrap gap-4 items-end">
            <div className="flex-1 min-w-[200px]">
              <label className="text-sm text-muted-foreground mb-1 block">搜索</label>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input
                  placeholder="文章标题/关键词"
                  value={keyword}
                  onChange={(e) => setKeyword(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
                  className="pl-10"
                />
              </div>
            </div>

            <div className="w-36">
              <label className="text-sm text-muted-foreground mb-1 block">分类</label>
              <Select
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
              >
                <option value="">全部</option>
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name}
                  </option>
                ))}
              </Select>
            </div>

            <div className="w-36">
              <label className="text-sm text-muted-foreground mb-1 block">标签</label>
              <Select
                value={tagFilter}
                onChange={(e) => setTagFilter(e.target.value)}
              >
                <option value="">全部</option>
                {tags.map((tag) => (
                  <option key={tag.id} value={tag.id}>
                    {tag.name}
                  </option>
                ))}
              </Select>
            </div>

            <div className="w-36">
              <label className="text-sm text-muted-foreground mb-1 block">状态</label>
              <Select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
              >
                <option value="">全部</option>
                <option value="draft">草稿</option>
                <option value="published">已发布</option>
                <option value="offline">已下架</option>
              </Select>
            </div>

            <div className="flex gap-2">
              <Button onClick={handleSearch}>
                <Search className="w-4 h-4" />
                搜索
              </Button>
              <Button variant="outline" onClick={handleReset}>
                <RefreshCw className="w-4 h-4" />
                重置
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* 文章列表 */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle>文章列表</CardTitle>
          <div className="flex items-center gap-3">
            <Badge variant="secondary">共 {total} 条</Badge>
            <Button onClick={handleCreate}>
              <Plus className="w-4 h-4" />
              新增文章
            </Button>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-16">ID</TableHead>
                <TableHead>标题</TableHead>
                <TableHead className="w-28">分类</TableHead>
                <TableHead className="w-40">标签</TableHead>
                <TableHead className="w-24">状态</TableHead>
                <TableHead className="w-24">浏览量</TableHead>
                <TableHead className="w-40">发布时间</TableHead>
                <TableHead className="w-40">操作</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading && (
                <TableRow>
                  <TableCell colSpan={8} className="text-center py-8 text-muted-foreground">
                    加载中...
                  </TableCell>
                </TableRow>
              )}

              {!loading && articles.length === 0 && (
                <TableRow>
                  <TableCell colSpan={8}>
                    <div className="py-8">
                      <p className="text-center text-muted-foreground">暂无数据</p>
                    </div>
                  </TableCell>
                </TableRow>
              )}

              {!loading &&
                articles.map((article) => (
                  <TableRow key={article.id}>
                    <TableCell>{article.id}</TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        {article.is_top && (
                          <Badge variant="destructive" className="text-[10px] px-1.5 py-0 h-5">
                            置顶
                          </Badge>
                        )}
                        <span className="font-medium">{article.title}</span>
                      </div>
                    </TableCell>
                    <TableCell>{article.category_name || '-'}</TableCell>
                    <TableCell>
                      <div className="flex flex-wrap gap-1">
                        {article.tags && article.tags.length > 0
                          ? article.tags.slice(0, 3).map((tag) => (
                              <Badge
                                key={tag.id}
                                variant="outline"
                                className="text-[10px]"
                                style={tag.color ? { borderColor: tag.color, color: tag.color } : undefined}
                              >
                                {tag.name}
                              </Badge>
                            ))
                          : '-'}
                        {article.tags && article.tags.length > 3 && (
                          <Badge variant="secondary" className="text-[10px]">
                            +{article.tags.length - 3}
                          </Badge>
                        )}
                      </div>
                    </TableCell>
                    <TableCell>
                      <StatusBadge status={article.status} />
                    </TableCell>
                    <TableCell>{article.view_count}</TableCell>
                    <TableCell>
                      {article.published_at
                        ? formatDateTime(article.published_at)
                        : '-'}
                    </TableCell>
                    <TableCell>
                      <div className="flex gap-1">
                        <Button
                          variant="outline"
                          size="icon"
                          title="查看"
                          onClick={() => handleView(article)}
                        >
                          <Eye className="w-4 h-4" />
                        </Button>
                        <Button
                          variant="outline"
                          size="icon"
                          title="编辑"
                          onClick={() => handleEdit(article)}
                        >
                          <Edit2 className="w-4 h-4" />
                        </Button>
                        {article.status === 'draft' || article.status === 'offline' ? (
                          <Button
                            variant="outline"
                            size="icon"
                            title="发布"
                            onClick={() => handlePublish(article)}
                          >
                            <UploadCloud className="w-4 h-4" />
                          </Button>
                        ) : (
                          <Button
                            variant="outline"
                            size="icon"
                            title="下架"
                            onClick={() => handleOffline(article)}
                          >
                            <DownloadCloud className="w-4 h-4" />
                          </Button>
                        )}
                        <Button
                          variant="outline"
                          size="icon"
                          title="删除"
                          className="text-destructive hover:text-destructive"
                          onClick={() => handleDeleteClick(article)}
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
            </TableBody>
          </Table>
        </CardContent>

        {/* 分页 */}
        <div className="flex items-center justify-between p-4 border-t">
          <p className="text-sm text-muted-foreground">
            第 {page} / {totalPages || 1} 页，共 {total} 条
          </p>
          <div className="flex gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={page <= 1 || loading}
            >
              <ChevronLeft className="w-4 h-4" />
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              disabled={page >= totalPages || loading}
            >
              <ChevronRight className="w-4 h-4" />
            </Button>
          </div>
        </div>
      </Card>

      {/* 删除确认弹窗 */}
      <ConfirmDialog
        open={deleteDialog.open}
        title="确认删除"
        description={`确定要删除文章「${deleteDialog.article?.title}」吗？此操作不可恢复。`}
        confirmText="删除"
        confirmVariant="destructive"
        loading={deleting}
        onConfirm={handleDelete}
        onCancel={() => setDeleteDialog({ open: false, article: null })}
      />
    </div>
  )
}
