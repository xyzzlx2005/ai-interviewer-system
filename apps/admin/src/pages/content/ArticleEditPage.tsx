import { useEffect, useState } from 'react'
import { useNavigate, useParams, Link } from 'react-router-dom'
import { toast } from 'sonner'
import {
  ArrowLeft,
  Save,
  UploadCloud,
  Image as ImageIcon,
  X,
  Plus,
  Pin,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Select } from '@/components/ui/select'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import {
  getArticleDetail,
  createArticle,
  updateArticle,
  publishArticle,
  getCategoryList,
  getAllTags,
} from '@/services/content'
import type { ArticleDetail, Category, Tag, ArticleFormData } from '@/types/content'
import { formatDateTime } from '@/lib/format'

export default function ArticleEditPage() {
  const navigate = useNavigate()
  const { id } = useParams<{ id: string }>()
  const isEdit = Boolean(id)
  const articleId = id ? Number(id) : 0

  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [article, setArticle] = useState<ArticleDetail | null>(null)
  const [categories, setCategories] = useState<Category[]>([])
  const [tags, setTags] = useState<Tag[]>([])

  // 表单数据
  const [formData, setFormData] = useState<ArticleFormData>({
    title: '',
    summary: '',
    content: '',
    cover_image: '',
    category_id: null,
    tag_ids: [],
    is_top: false,
    sort_order: 0,
  })

  // 标签下拉
  const [tagDropdownOpen, setTagDropdownOpen] = useState(false)
  const [tagSearch, setTagSearch] = useState('')

  useEffect(() => {
    loadCategories()
    loadTags()
  }, [])

  useEffect(() => {
    if (isEdit && articleId) {
      loadArticle()
    }
  }, [isEdit, articleId])

  async function loadCategories() {
    try {
      const data = await getCategoryList()
      setCategories(data)
    } catch (err) {
      const message = err instanceof Error ? err.message : '加载分类失败'
      toast.error(message)
    }
  }

  async function loadTags() {
    try {
      const data = await getAllTags()
      setTags(data)
    } catch (err) {
      const message = err instanceof Error ? err.message : '加载标签失败'
      toast.error(message)
    }
  }

  async function loadArticle() {
    setLoading(true)
    try {
      const data = await getArticleDetail(articleId)
      setArticle(data)
      setFormData({
        title: data.title,
        summary: data.summary || '',
        content: data.content,
        cover_image: data.cover_image || '',
        category_id: data.category_id || null,
        tag_ids: data.tag_ids || [],
        is_top: data.is_top,
        sort_order: data.sort_order,
      })
    } catch (err) {
      const message = err instanceof Error ? err.message : '加载文章失败'
      toast.error(message)
    } finally {
      setLoading(false)
    }
  }

  function updateField<K extends keyof ArticleFormData>(key: K, value: ArticleFormData[K]) {
    setFormData((prev) => ({ ...prev, [key]: value }))
  }

  function handleTagToggle(tagId: number) {
    setFormData((prev) => {
      const tagIds = prev.tag_ids || []
      const newTagIds = tagIds.includes(tagId)
        ? tagIds.filter((id) => id !== tagId)
        : [...tagIds, tagId]
      return { ...prev, tag_ids: newTagIds }
    })
  }

  function removeTag(tagId: number) {
    setFormData((prev) => ({
      ...prev,
      tag_ids: (prev.tag_ids || []).filter((id) => id !== tagId),
    }))
  }

  function validateForm(): boolean {
    if (!formData.title.trim()) {
      toast.error('请输入文章标题')
      return false
    }
    if (!formData.content.trim()) {
      toast.error('请输入文章内容')
      return false
    }
    return true
  }

  async function handleSaveDraft() {
    if (!validateForm()) return

    setSaving(true)
    try {
      if (isEdit) {
        await updateArticle(articleId, formData)
        toast.success('保存成功')
      } else {
        await createArticle(formData)
        toast.success('创建成功')
        navigate('/content/articles')
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : '保存失败'
      toast.error(message)
    } finally {
      setSaving(false)
    }
  }

  async function handlePublish() {
    if (!validateForm()) return

    setSaving(true)
    try {
      if (isEdit) {
        await updateArticle(articleId, formData)
        await publishArticle(articleId)
        toast.success('发布成功')
      } else {
        const newArticle = await createArticle(formData)
        await publishArticle(newArticle.id)
        toast.success('发布成功')
        navigate('/content/articles')
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : '发布失败'
      toast.error(message)
    } finally {
      setSaving(false)
    }
  }

  const selectedTags = tags.filter((t) => (formData.tag_ids || []).includes(t.id))
  const filteredTags = tags.filter(
    (t) =>
      !tagSearch || t.name.toLowerCase().includes(tagSearch.toLowerCase()),
  )

  if (loading && isEdit) {
    return (
      <div className="space-y-6">
        <div className="flex items-center gap-4">
          <Button variant="outline" size="icon" onClick={() => navigate(-1)}>
            <ArrowLeft className="w-4 h-4" />
          </Button>
          <div>
            <h1 className="text-2xl font-bold">编辑文章</h1>
            <p className="text-muted-foreground mt-1">加载中...</p>
          </div>
        </div>
        <Card>
          <CardContent className="p-8">
            <p className="text-center text-muted-foreground">加载中...</p>
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* 顶部导航 */}
      <div className="flex items-center gap-4">
        <Button variant="outline" size="icon" onClick={() => navigate(-1)}>
          <ArrowLeft className="w-4 h-4" />
        </Button>
        <div className="flex-1">
          <h1 className="text-2xl font-bold">
            {isEdit ? '编辑文章' : '新建文章'}
          </h1>
          <p className="text-muted-foreground mt-1">
            {isEdit ? '修改文章内容和设置' : '创建一篇新文章'}
          </p>
        </div>
      </div>

      {/* 编辑表单 */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* 主编辑区 */}
        <div className="lg:col-span-2 space-y-6">
          {/* 标题 */}
          <Card>
            <CardContent className="p-6">
              <div className="space-y-4">
                <div>
                  <Label htmlFor="title">文章标题</Label>
                  <Input
                    id="title"
                    value={formData.title}
                    onChange={(e) => updateField('title', e.target.value)}
                    placeholder="请输入文章标题"
                    className="mt-1.5 text-lg"
                  />
                </div>

                <div>
                  <Label htmlFor="summary">文章摘要</Label>
                  <textarea
                    id="summary"
                    value={formData.summary}
                    onChange={(e) => updateField('summary', e.target.value)}
                    placeholder="请输入文章摘要（选填）"
                    rows={3}
                    className="mt-1.5 w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50 resize-y"
                  />
                </div>
              </div>
            </CardContent>
          </Card>

          {/* 内容编辑器 */}
          <Card>
            <CardHeader>
              <CardTitle>文章内容</CardTitle>
            </CardHeader>
            <CardContent className="pt-0">
              <textarea
                value={formData.content}
                onChange={(e) => updateField('content', e.target.value)}
                placeholder="请输入文章正文内容..."
                rows={20}
                className="w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50 resize-y font-mono"
              />
              <p className="text-xs text-muted-foreground mt-2">
                提示：当前为纯文本编辑器，支持换行和基础格式。字数：{formData.content.length}
              </p>
            </CardContent>
          </Card>
        </div>

        {/* 侧边设置区 */}
        <div className="space-y-6">
          {/* 发布设置 */}
          <Card>
            <CardHeader>
              <CardTitle>发布设置</CardTitle>
            </CardHeader>
            <CardContent className="pt-0 space-y-4">
              <div>
                <Label>分类</Label>
                <Select
                  value={formData.category_id?.toString() || ''}
                  onChange={(e) =>
                    updateField(
                      'category_id',
                      e.target.value ? Number(e.target.value) : null,
                    )
                  }
                  className="mt-1.5"
                >
                  <option value="">请选择分类</option>
                  {categories.map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {cat.name}
                    </option>
                  ))}
                </Select>
              </div>

              {/* 标签选择 */}
              <div>
                <Label>标签</Label>
                <div className="relative mt-1.5">
                  <div
                    className="min-h-[40px] border border-input rounded-md p-2 cursor-pointer bg-transparent"
                    onClick={() => setTagDropdownOpen(!tagDropdownOpen)}
                  >
                    {selectedTags.length > 0 ? (
                      <div className="flex flex-wrap gap-1">
                        {selectedTags.map((tag) => (
                          <Badge
                            key={tag.id}
                            variant="secondary"
                            className="gap-1"
                            style={
                              tag.color
                                ? { backgroundColor: `${tag.color}15`, color: tag.color }
                                : undefined
                            }
                          >
                            {tag.name}
                            <button
                              onClick={(e) => {
                                e.stopPropagation()
                                removeTag(tag.id)
                              }}
                              className="hover:opacity-70"
                            >
                              <X className="w-3 h-3" />
                            </button>
                          </Badge>
                        ))}
                        <Plus className="w-4 h-4 text-muted-foreground mx-1 self-center" />
                      </div>
                    ) : (
                      <span className="text-muted-foreground text-sm">点击选择标签</span>
                    )}
                  </div>

                  {tagDropdownOpen && (
                    <div className="absolute z-10 w-full mt-1 bg-background border border-input rounded-md shadow-lg max-h-60 overflow-auto">
                      <div className="p-2 sticky top-0 bg-background border-b">
                        <Input
                          size={undefined as any}
                          placeholder="搜索标签..."
                          value={tagSearch}
                          onChange={(e) => setTagSearch(e.target.value)}
                          onClick={(e) => e.stopPropagation()}
                        />
                      </div>
                      <div className="p-2">
                        {filteredTags.length === 0 ? (
                          <p className="text-sm text-muted-foreground text-center py-2">
                            暂无标签
                          </p>
                        ) : (
                          filteredTags.map((tag) => {
                            const isSelected = (formData.tag_ids || []).includes(tag.id)
                            return (
                              <div
                                key={tag.id}
                                className="flex items-center gap-2 px-2 py-1.5 rounded hover:bg-accent cursor-pointer"
                                onClick={() => handleTagToggle(tag.id)}
                              >
                                <input
                                  type="checkbox"
                                  checked={isSelected}
                                  readOnly
                                  className="rounded"
                                />
                                <Badge
                                  variant="outline"
                                  style={
                                    tag.color
                                      ? { borderColor: tag.color, color: tag.color }
                                      : undefined
                                  }
                                >
                                  {tag.name}
                                </Badge>
                              </div>
                            )
                          })
                        )}
                      </div>
                    </div>
                  )}
                </div>
                <p className="text-xs text-muted-foreground mt-1">
                  <Link to="/content/tags" className="text-primary hover:underline">
                    管理标签
                  </Link>
                </p>
              </div>

              {/* 置顶和排序 */}
              <div className="flex items-center gap-4">
                <div className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    id="is_top"
                    checked={formData.is_top}
                    onChange={(e) => updateField('is_top', e.target.checked)}
                    className="rounded"
                  />
                  <Label htmlFor="is_top" className="cursor-pointer flex items-center gap-1">
                    <Pin className="w-3.5 h-3.5" />
                    置顶
                  </Label>
                </div>
              </div>

              <div>
                <Label htmlFor="sort_order">排序值</Label>
                <Input
                  id="sort_order"
                  type="number"
                  value={formData.sort_order}
                  onChange={(e) => updateField('sort_order', Number(e.target.value))}
                  className="mt-1.5"
                />
                <p className="text-xs text-muted-foreground mt-1">数值越大越靠前</p>
              </div>
            </CardContent>
          </Card>

          {/* 封面图 */}
          <Card>
            <CardHeader>
              <CardTitle>封面图片</CardTitle>
            </CardHeader>
            <CardContent className="pt-0 space-y-3">
              {formData.cover_image ? (
                <div className="relative aspect-video bg-muted rounded-md overflow-hidden">
                  <img
                    src={formData.cover_image}
                    alt="封面预览"
                    className="w-full h-full object-cover"
                    onError={(e) => {
                      (e.target as HTMLImageElement).style.display = 'none'
                    }}
                  />
                  <button
                    onClick={() => updateField('cover_image', '')}
                    className="absolute top-2 right-2 p-1 bg-black/50 rounded-full text-white hover:bg-black/70"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              ) : (
                <div className="aspect-video bg-muted rounded-md flex flex-col items-center justify-center text-muted-foreground">
                  <ImageIcon className="w-10 h-10 mb-2" />
                  <span className="text-sm">暂无封面图</span>
                </div>
              )}
              <div>
                <Label htmlFor="cover_image">封面图片 URL</Label>
                <Input
                  id="cover_image"
                  value={formData.cover_image}
                  onChange={(e) => updateField('cover_image', e.target.value)}
                  placeholder="请输入图片URL"
                  className="mt-1.5"
                />
                <p className="text-xs text-muted-foreground mt-1">
                  请输入完整的图片URL地址
                </p>
              </div>
            </CardContent>
          </Card>

          {/* 文章信息 */}
          {isEdit && article && (
            <Card>
              <CardHeader>
                <CardTitle>文章信息</CardTitle>
              </CardHeader>
              <CardContent className="pt-0 space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">状态</span>
                  <span>{article.status === 'draft' ? '草稿' : article.status === 'published' ? '已发布' : '已下架'}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">浏览量</span>
                  <span>{article.view_count}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">创建时间</span>
                  <span>{formatDateTime(article.created_at)}</span>
                </div>
                {article.published_at && (
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">发布时间</span>
                    <span>{formatDateTime(article.published_at)}</span>
                  </div>
                )}
              </CardContent>
            </Card>
          )}

          {/* 操作按钮 */}
          <div className="flex flex-col gap-2">
            <Button onClick={handleSaveDraft} disabled={saving}>
              <Save className="w-4 h-4" />
              {saving ? '保存中...' : '保存草稿'}
            </Button>
            <Button variant="outline" onClick={handlePublish} disabled={saving}>
              <UploadCloud className="w-4 h-4" />
              {saving ? '发布中...' : '发布文章'}
            </Button>
          </div>
        </div>
      </div>
    </div>
  )
}
