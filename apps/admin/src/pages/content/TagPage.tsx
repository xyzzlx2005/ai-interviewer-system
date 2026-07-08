import { useEffect, useState, useCallback } from 'react'
import { toast } from 'sonner'
import {
  Search,
  RefreshCw,
  Plus,
  Edit2,
  Trash2,
  ChevronLeft,
  ChevronRight,
  Tag as TagIcon,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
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
import EmptyState from '@/components/common/EmptyState'
import { getTagList, createTag, updateTag, deleteTag } from '@/services/content'
import type { Tag, TagFormData } from '@/types/content'
import { formatDateTime } from '@/lib/format'

// 预设颜色
const presetColors = [
  '#3B82F6', // blue
  '#10B981', // green
  '#F59E0B', // amber
  '#EF4444', // red
  '#8B5CF6', // violet
  '#EC4899', // pink
  '#06B6D4', // cyan
  '#F97316', // orange
]

interface EditDialogState {
  open: boolean
  mode: 'create' | 'edit'
  tag: Tag | null
}

export default function TagPage() {
  const [tags, setTags] = useState<Tag[]>([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [pageSize] = useState(20)
  const [loading, setLoading] = useState(false)
  const [keyword, setKeyword] = useState('')

  const [editDialog, setEditDialog] = useState<EditDialogState>({
    open: false,
    mode: 'create',
    tag: null,
  })

  const [formData, setFormData] = useState<TagFormData>({
    name: '',
    color: presetColors[0],
  })

  const [deleteDialog, setDeleteDialog] = useState<{ open: boolean; tag: Tag | null }>({
    open: false,
    tag: null,
  })
  const [deleting, setDeleting] = useState(false)
  const [saving, setSaving] = useState(false)

  const loadTags = useCallback(async () => {
    setLoading(true)
    try {
      const result = await getTagList({
        page,
        page_size: pageSize,
        keyword: keyword || undefined,
      })
      setTags(result.items)
      setTotal(result.total)
    } catch (err) {
      const message = err instanceof Error ? err.message : '加载失败'
      toast.error(message)
    } finally {
      setLoading(false)
    }
  }, [page, pageSize, keyword])

  useEffect(() => {
    loadTags()
  }, [loadTags])

  function handleSearch() {
    setPage(1)
    setTimeout(loadTags, 0)
  }

  function handleReset() {
    setKeyword('')
    setPage(1)
    setTimeout(loadTags, 0)
  }

  function handleCreate() {
    setFormData({
      name: '',
      color: presetColors[0],
    })
    setEditDialog({
      open: true,
      mode: 'create',
      tag: null,
    })
  }

  function handleEdit(tag: Tag) {
    setFormData({
      name: tag.name,
      color: tag.color || presetColors[0],
    })
    setEditDialog({
      open: true,
      mode: 'edit',
      tag,
    })
  }

  function handleDeleteClick(tag: Tag) {
    setDeleteDialog({ open: true, tag })
  }

  async function handleDelete() {
    if (!deleteDialog.tag) return

    setDeleting(true)
    try {
      await deleteTag(deleteDialog.tag.id)
      toast.success('删除成功')
      setDeleteDialog({ open: false, tag: null })
      loadTags()
    } catch (err) {
      const message = err instanceof Error ? err.message : '删除失败'
      toast.error(message)
    } finally {
      setDeleting(false)
    }
  }

  async function handleSave() {
    if (!formData.name.trim()) {
      toast.error('请输入标签名称')
      return
    }

    setSaving(true)
    try {
      if (editDialog.mode === 'create') {
        await createTag(formData)
        toast.success('创建成功')
      } else if (editDialog.tag) {
        await updateTag(editDialog.tag.id, formData)
        toast.success('更新成功')
      }
      setEditDialog({ open: false, mode: 'create', tag: null })
      loadTags()
    } catch (err) {
      const message = err instanceof Error ? err.message : '保存失败'
      toast.error(message)
    } finally {
      setSaving(false)
    }
  }

  const totalPages = Math.ceil(total / pageSize)

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">标签管理</h1>
        <p className="text-muted-foreground mt-1">管理文章标签</p>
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
                  placeholder="标签名称"
                  value={keyword}
                  onChange={(e) => setKeyword(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
                  className="pl-10"
                />
              </div>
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

      {/* 标签列表 */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle>标签列表</CardTitle>
          <div className="flex items-center gap-3">
            <Badge variant="secondary">共 {total} 个</Badge>
            <Button onClick={handleCreate}>
              <Plus className="w-4 h-4" />
              新增标签
            </Button>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          {loading && (
            <div className="py-12 text-center text-muted-foreground">加载中...</div>
          )}

          {!loading && tags.length === 0 && (
            <EmptyState
              title="暂无标签"
              description="点击上方按钮创建第一个标签"
              icon="default"
              action={
                <Button onClick={handleCreate}>
                  <Plus className="w-4 h-4" />
                  新增标签
                </Button>
              }
            />
          )}

          {!loading && tags.length > 0 && (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-16">ID</TableHead>
                  <TableHead>标签名称</TableHead>
                  <TableHead className="w-24">颜色</TableHead>
                  <TableHead className="w-24">文章数</TableHead>
                  <TableHead className="w-40">创建时间</TableHead>
                  <TableHead className="w-32">操作</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {tags.map((tag) => (
                  <TableRow key={tag.id}>
                    <TableCell>{tag.id}</TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <TagIcon
                          className="w-4 h-4"
                          style={{ color: tag.color || undefined }}
                        />
                        <span className="font-medium">{tag.name}</span>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <div
                          className="w-6 h-6 rounded-full border"
                          style={{ backgroundColor: tag.color || '#ccc' }}
                        />
                        <span className="text-xs text-muted-foreground font-mono">
                          {tag.color || '-'}
                        </span>
                      </div>
                    </TableCell>
                    <TableCell>{tag.article_count || 0}</TableCell>
                    <TableCell>
                      {formatDateTime(tag.created_at)}
                    </TableCell>
                    <TableCell>
                      <div className="flex gap-1">
                        <Button
                          variant="outline"
                          size="icon"
                          title="编辑"
                          onClick={() => handleEdit(tag)}
                        >
                          <Edit2 className="w-4 h-4" />
                        </Button>
                        <Button
                          variant="outline"
                          size="icon"
                          title="删除"
                          className="text-destructive hover:text-destructive"
                          onClick={() => handleDeleteClick(tag)}
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>

        {/* 分页 */}
        {tags.length > 0 && (
          <div className="flex items-center justify-between p-4 border-t">
            <p className="text-sm text-muted-foreground">
              第 {page} / {totalPages || 1} 页，共 {total} 个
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
        )}
      </Card>

      {/* 编辑/创建弹窗 */}
      {editDialog.open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="absolute inset-0 bg-black/50"
            onClick={() =>
              !saving && setEditDialog({ open: false, mode: 'create', tag: null })
            }
          />
          <div className="relative w-full max-w-md bg-background rounded-xl shadow-xl border">
            <div className="p-6">
              <h3 className="text-lg font-semibold">
                {editDialog.mode === 'create' ? '新增标签' : '编辑标签'}
              </h3>

              <div className="mt-6 space-y-4">
                <div>
                  <Label htmlFor="tag-name">标签名称</Label>
                  <Input
                    id="tag-name"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    placeholder="请输入标签名称"
                    className="mt-1.5"
                  />
                </div>

                <div>
                  <Label>标签颜色</Label>
                  <div className="mt-2">
                    <div className="flex flex-wrap gap-2 mb-3">
                      {presetColors.map((color) => (
                        <button
                          key={color}
                          type="button"
                          onClick={() => setFormData({ ...formData, color })}
                          className={`w-8 h-8 rounded-full border-2 transition-all ${
                            formData.color === color
                              ? 'border-ring scale-110'
                              : 'border-transparent hover:scale-105'
                          }`}
                          style={{ backgroundColor: color }}
                          title={color}
                        />
                      ))}
                    </div>
                    <div className="flex items-center gap-3">
                      <Label htmlFor="tag-color" className="text-xs text-muted-foreground">
                        自定义:
                      </Label>
                      <Input
                        id="tag-color"
                        type="text"
                        value={formData.color}
                        onChange={(e) =>
                          setFormData({ ...formData, color: e.target.value })
                        }
                        placeholder="#3B82F6"
                        className="font-mono text-sm h-8 flex-1"
                      />
                      <div
                        className="w-8 h-8 rounded border"
                        style={{ backgroundColor: formData.color || '#ccc' }}
                      />
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-3 px-6 pb-6">
              <Button
                variant="outline"
                onClick={() =>
                  setEditDialog({ open: false, mode: 'create', tag: null })
                }
                disabled={saving}
              >
                取消
              </Button>
              <Button onClick={handleSave} disabled={saving}>
                {saving ? '保存中...' : '保存'}
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* 删除确认弹窗 */}
      <ConfirmDialog
        open={deleteDialog.open}
        title="确认删除"
        description={
          deleteDialog.tag
            ? `确定要删除标签「${deleteDialog.tag.name}」吗？删除后该标签将从所有关联文章中移除。`
            : ''
        }
        confirmText="删除"
        confirmVariant="destructive"
        loading={deleting}
        onConfirm={handleDelete}
        onCancel={() => setDeleteDialog({ open: false, tag: null })}
      />
    </div>
  )
}
