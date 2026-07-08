import { useEffect, useState, useCallback } from 'react'
import { toast } from 'sonner'
import {
  Plus,
  Edit2,
  Trash2,
  ChevronRight,
  ChevronDown,
  Folder,
  FolderOpen,
  RefreshCw,
  FileText,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Select } from '@/components/ui/select'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import ConfirmDialog from '@/components/common/ConfirmDialog'
import EmptyState from '@/components/common/EmptyState'
import {
  getCategoryTree,
  createCategory,
  updateCategory,
  deleteCategory,
  getCategoryList,
} from '@/services/content'
import type { CategoryTreeItem, Category, CategoryFormData } from '@/types/content'

interface EditDialogState {
  open: boolean
  mode: 'create' | 'edit'
  parentId: number | null
  category: Category | null
}

export default function CategoryPage() {
  const [categories, setCategories] = useState<CategoryTreeItem[]>([])
  const [loading, setLoading] = useState(false)
  const [expandedIds, setExpandedIds] = useState<Set<number>>(new Set())
  const [flatCategories, setFlatCategories] = useState<Category[]>([])

  const [editDialog, setEditDialog] = useState<EditDialogState>({
    open: false,
    mode: 'create',
    parentId: null,
    category: null,
  })

  const [formData, setFormData] = useState<CategoryFormData>({
    name: '',
    slug: '',
    parent_id: null,
    description: '',
    sort_order: 0,
  })

  const [deleteDialog, setDeleteDialog] = useState<{ open: boolean; category: CategoryTreeItem | null }>({
    open: false,
    category: null,
  })
  const [deleting, setDeleting] = useState(false)
  const [saving, setSaving] = useState(false)

  const loadCategories = useCallback(async () => {
    setLoading(true)
    try {
      const [tree, flat] = await Promise.all([
        getCategoryTree(),
        getCategoryList(),
      ])
      setCategories(tree)
      setFlatCategories(flat)
      // 默认展开所有一级分类
      const rootIds = new Set(tree.map((c) => c.id))
      setExpandedIds(rootIds)
    } catch (err) {
      const message = err instanceof Error ? err.message : '加载失败'
      toast.error(message)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadCategories()
  }, [loadCategories])

  function toggleExpand(id: number) {
    setExpandedIds((prev) => {
      const next = new Set(prev)
      if (next.has(id)) {
        next.delete(id)
      } else {
        next.add(id)
      }
      return next
    })
  }

  function handleCreate(parentId: number | null = null) {
    setFormData({
      name: '',
      slug: '',
      parent_id: parentId,
      description: '',
      sort_order: 0,
    })
    setEditDialog({
      open: true,
      mode: 'create',
      parentId,
      category: null,
    })
  }

  function handleEdit(category: CategoryTreeItem) {
    setFormData({
      name: category.name,
      slug: category.slug || '',
      parent_id: category.parent_id || null,
      description: category.description || '',
      sort_order: category.sort_order || 0,
    })
    setEditDialog({
      open: true,
      mode: 'edit',
      parentId: category.parent_id || null,
      category: category as Category,
    })
  }

  function handleDeleteClick(category: CategoryTreeItem) {
    setDeleteDialog({ open: true, category })
  }

  async function handleDelete() {
    if (!deleteDialog.category) return

    setDeleting(true)
    try {
      await deleteCategory(deleteDialog.category.id)
      toast.success('删除成功')
      setDeleteDialog({ open: false, category: null })
      loadCategories()
    } catch (err) {
      const message = err instanceof Error ? err.message : '删除失败'
      toast.error(message)
    } finally {
      setDeleting(false)
    }
  }

  async function handleSave() {
    if (!formData.name.trim()) {
      toast.error('请输入分类名称')
      return
    }

    setSaving(true)
    try {
      if (editDialog.mode === 'create') {
        await createCategory(formData)
        toast.success('创建成功')
      } else if (editDialog.category) {
        await updateCategory(editDialog.category.id, formData)
        toast.success('更新成功')
      }
      setEditDialog({ open: false, mode: 'create', parentId: null, category: null })
      loadCategories()
    } catch (err) {
      const message = err instanceof Error ? err.message : '保存失败'
      toast.error(message)
    } finally {
      setSaving(false)
    }
  }

  // 渲染分类树节点
  function renderTreeNode(node: CategoryTreeItem, level: number = 0) {
    const hasChildren = node.children && node.children.length > 0
    const isExpanded = expandedIds.has(node.id)

    return (
      <div key={node.id}>
        <div
          className="flex items-center gap-2 py-3 px-4 border-b hover:bg-muted/30 transition-colors"
          style={{ paddingLeft: `${level * 24 + 16}px` }}
        >
          {/* 展开/收起按钮 */}
          <button
            onClick={() => hasChildren && toggleExpand(node.id)}
            className={hasChildren ? 'p-1 hover:bg-muted rounded' : 'w-6'}
            disabled={!hasChildren}
          >
            {hasChildren ? (
              isExpanded ? (
                <ChevronDown className="w-4 h-4 text-muted-foreground" />
              ) : (
                <ChevronRight className="w-4 h-4 text-muted-foreground" />
              )
            ) : null}
          </button>

          {/* 文件夹图标 */}
          {hasChildren ? (
            isExpanded ? (
              <FolderOpen className="w-5 h-5 text-primary" />
            ) : (
              <Folder className="w-5 h-5 text-muted-foreground" />
            )
          ) : (
            <FileText className="w-5 h-5 text-muted-foreground" />
          )}

          {/* 分类名称 */}
          <div className="flex-1 min-w-0">
            <span className="font-medium">{node.name}</span>
            {node.slug && (
              <span className="ml-2 text-xs text-muted-foreground font-mono">
                ({node.slug})
              </span>
            )}
          </div>

          {/* 文章数 */}
          <Badge variant="secondary" className="text-xs">
            {node.article_count || 0} 篇
          </Badge>

          {/* 排序 */}
          <span className="text-xs text-muted-foreground w-12 text-right">
            排序: {node.sort_order || 0}
          </span>

          {/* 操作按钮 */}
          <div className="flex gap-1 ml-2">
            <Button
              variant="outline"
              size="icon"
              title="添加子分类"
              onClick={() => handleCreate(node.id)}
            >
              <Plus className="w-4 h-4" />
            </Button>
            <Button
              variant="outline"
              size="icon"
              title="编辑"
              onClick={() => handleEdit(node)}
            >
              <Edit2 className="w-4 h-4" />
            </Button>
            <Button
              variant="outline"
              size="icon"
              title="删除"
              className="text-destructive hover:text-destructive"
              onClick={() => handleDeleteClick(node)}
            >
              <Trash2 className="w-4 h-4" />
            </Button>
          </div>
        </div>

        {/* 子分类 */}
        {hasChildren && isExpanded && (
          <div>
            {node.children!.map((child) => renderTreeNode(child, level + 1))}
          </div>
        )}
      </div>
    )
  }

  // 递归获取分类树的所有节点，用于父级选择时排除自身及其子分类
  function getAllDescendantIds(node: CategoryTreeItem): number[] {
    const ids = [node.id]
    if (node.children) {
      for (const child of node.children) {
        ids.push(...getAllDescendantIds(child))
      }
    }
    return ids
  }

  function getAvailableParentOptions(): Category[] {
    if (editDialog.mode === 'edit' && editDialog.category) {
      const node = findNodeById(categories, editDialog.category.id)
      if (node) {
        const excludedIds = new Set(getAllDescendantIds(node))
        return flatCategories.filter((c) => !excludedIds.has(c.id))
      }
    }
    return flatCategories
  }

  function findNodeById(nodes: CategoryTreeItem[], id: number): CategoryTreeItem | null {
    for (const node of nodes) {
      if (node.id === id) return node
      if (node.children) {
        const found = findNodeById(node.children, id)
        if (found) return found
      }
    }
    return null
  }

  const availableParents = getAvailableParentOptions()

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">分类管理</h1>
        <p className="text-muted-foreground mt-1">管理文章分类层级结构</p>
      </div>

      {/* 操作栏 */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between py-4">
          <CardTitle>分类列表</CardTitle>
          <div className="flex items-center gap-2">
            <Button variant="outline" onClick={loadCategories} disabled={loading}>
              <RefreshCw className="w-4 h-4" />
              刷新
            </Button>
            <Button onClick={() => handleCreate(null)}>
              <Plus className="w-4 h-4" />
              新增一级分类
            </Button>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          {loading && (
            <div className="py-12 text-center text-muted-foreground">加载中...</div>
          )}

          {!loading && categories.length === 0 && (
            <EmptyState
              title="暂无分类"
              description="点击上方按钮创建第一个分类"
              icon="default"
              action={
                <Button onClick={() => handleCreate(null)}>
                  <Plus className="w-4 h-4" />
                  新增分类
                </Button>
              }
            />
          )}

          {!loading && categories.length > 0 && (
            <div className="divide-y">
              {categories.map((category) => renderTreeNode(category))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* 编辑/创建弹窗 */}
      {editDialog.open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="absolute inset-0 bg-black/50"
            onClick={() => !saving && setEditDialog({ open: false, mode: 'create', parentId: null, category: null })}
          />
          <div className="relative w-full max-w-md bg-background rounded-xl shadow-xl border">
            <div className="p-6">
              <h3 className="text-lg font-semibold">
                {editDialog.mode === 'create' ? '新增分类' : '编辑分类'}
              </h3>

              <div className="mt-6 space-y-4">
                <div>
                  <Label htmlFor="cat-name">分类名称</Label>
                  <Input
                    id="cat-name"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    placeholder="请输入分类名称"
                    className="mt-1.5"
                  />
                </div>

                <div>
                  <Label htmlFor="cat-slug">别名 (Slug)</Label>
                  <Input
                    id="cat-slug"
                    value={formData.slug}
                    onChange={(e) => setFormData({ ...formData, slug: e.target.value })}
                    placeholder="请输入分类别名（选填）"
                    className="mt-1.5 font-mono"
                  />
                </div>

                <div>
                  <Label htmlFor="cat-parent">父级分类</Label>
                  <Select
                    id="cat-parent"
                    value={formData.parent_id?.toString() || ''}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        parent_id: e.target.value ? Number(e.target.value) : null,
                      })
                    }
                    className="mt-1.5"
                  >
                    <option value="">无（顶级分类）</option>
                    {availableParents.map((cat) => (
                      <option key={cat.id} value={cat.id}>
                        {cat.name}
                      </option>
                    ))}
                  </Select>
                </div>

                <div>
                  <Label htmlFor="cat-sort">排序值</Label>
                  <Input
                    id="cat-sort"
                    type="number"
                    value={formData.sort_order}
                    onChange={(e) =>
                      setFormData({ ...formData, sort_order: Number(e.target.value) })
                    }
                    className="mt-1.5"
                  />
                  <p className="text-xs text-muted-foreground mt-1">数值越大越靠前</p>
                </div>

                <div>
                  <Label htmlFor="cat-desc">描述</Label>
                  <textarea
                    id="cat-desc"
                    value={formData.description}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                    placeholder="请输入分类描述（选填）"
                    rows={3}
                    className="mt-1.5 w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50 resize-y"
                  />
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-3 px-6 pb-6">
              <Button
                variant="outline"
                onClick={() => setEditDialog({ open: false, mode: 'create', parentId: null, category: null })}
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
          deleteDialog.category
            ? `确定要删除分类「${deleteDialog.category.name}」吗？${
                deleteDialog.category.children && deleteDialog.category.children.length > 0
                  ? '该分类下的子分类也将被删除，请谨慎操作。'
                  : '此操作不可恢复。'
              }`
            : ''
        }
        confirmText="删除"
        confirmVariant="destructive"
        loading={deleting}
        onConfirm={handleDelete}
        onCancel={() => setDeleteDialog({ open: false, category: null })}
      />
    </div>
  )
}
