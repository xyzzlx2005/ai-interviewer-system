import { useEffect, useState } from 'react'
import { toast } from 'sonner'
import {
  Plus,
  Edit2,
  Trash2,
  ChevronRight,
  ChevronDown,
  Folder,
  FolderOpen,
  X,
  Save,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select } from '@/components/ui/select'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import {
  getCategoryTree,
  createCategory,
  updateCategory,
  deleteCategory,
  flattenCategories,
} from '@/services/questionBank'
import {
  type QuestionCategoryTreeItem,
  type CategoryCreateRequest,
} from '@/types/questionBank'

interface EditDialogState {
  mode: 'create' | 'edit'
  categoryId?: number
  parentId: number | null
  name: string
  sortOrder: number
}

export default function CategoryPage() {
  const [tree, setTree] = useState<QuestionCategoryTreeItem[]>([])
  const [loading, setLoading] = useState(false)
  const [expandedIds, setExpandedIds] = useState<Set<number>>(new Set())
  const [editDialog, setEditDialog] = useState<EditDialogState | null>(null)
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    loadCategories()
  }, [])

  async function loadCategories() {
    setLoading(true)
    try {
      const result = await getCategoryTree()
      setTree(result)
      // 默认展开第一级
      const firstLevelIds = result.map((node) => node.id)
      setExpandedIds(new Set(firstLevelIds))
    } catch (err) {
      const message = err instanceof Error ? err.message : '加载失败'
      toast.error(message)
    } finally {
      setLoading(false)
    }
  }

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

  function expandAll() {
    const allIds: number[] = []
    function traverse(nodes: QuestionCategoryTreeItem[]) {
      for (const node of nodes) {
        allIds.push(node.id)
        if (node.children && node.children.length > 0) {
          traverse(node.children)
        }
      }
    }
    traverse(tree)
    setExpandedIds(new Set(allIds))
  }

  function collapseAll() {
    setExpandedIds(new Set())
  }

  function handleCreate(parentId: number | null = null) {
    setEditDialog({
      mode: 'create',
      parentId,
      name: '',
      sortOrder: 0,
    })
  }

  function handleEdit(category: QuestionCategoryTreeItem) {
    setEditDialog({
      mode: 'edit',
      categoryId: category.id,
      parentId: category.parent_id,
      name: category.name,
      sortOrder: category.sort_order,
    })
  }

  async function handleDelete(category: QuestionCategoryTreeItem) {
    const hasChildren = category.children && category.children.length > 0
    const message = hasChildren
      ? `确定要删除分类「${category.name}」吗？该分类下的所有子分类也将被删除，其中的题目将变为未分类。`
      : `确定要删除分类「${category.name}」吗？该分类下的题目将变为未分类。`

    if (!confirm(message)) {
      return
    }

    try {
      await deleteCategory(category.id)
      toast.success('删除成功')
      loadCategories()
    } catch (err) {
      const message = err instanceof Error ? err.message : '删除失败'
      toast.error(message)
    }
  }

  async function handleSubmitDialog() {
    if (!editDialog) return

    const name = editDialog.name.trim()
    if (!name) {
      toast.error('请输入分类名称')
      return
    }

    setSubmitting(true)
    try {
      const payload: CategoryCreateRequest = {
        name,
        parent_id: editDialog.parentId,
        sort_order: editDialog.sortOrder,
      }

      if (editDialog.mode === 'create') {
        await createCategory(payload)
        toast.success('创建成功')
      } else if (editDialog.categoryId) {
        await updateCategory(editDialog.categoryId, payload)
        toast.success('更新成功')
      }

      setEditDialog(null)
      loadCategories()
    } catch (err) {
      const message = err instanceof Error ? err.message : '保存失败'
      toast.error(message)
    } finally {
      setSubmitting(false)
    }
  }

  // 计算总题目数
  const totalQuestions = tree.reduce((sum, node) => {
    function countQuestions(n: QuestionCategoryTreeItem): number {
      let count = n.question_count
      if (n.children) {
        count += n.children.reduce((s, c) => s + countQuestions(c), 0)
      }
      return count
    }
    return sum + countQuestions(node)
  }, 0)

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-bold">分类管理</h1>
          <p className="text-muted-foreground mt-1">管理题目的分类层级结构</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={expandAll}>
            全部展开
          </Button>
          <Button variant="outline" size="sm" onClick={collapseAll}>
            全部收起
          </Button>
          <Button size="sm" onClick={() => handleCreate(null)}>
            <Plus className="w-4 h-4" />
            新建分类
          </Button>
        </div>
      </div>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle>分类列表</CardTitle>
          <Badge variant="secondary">共 {totalQuestions} 道题目</Badge>
        </CardHeader>
        <CardContent className="p-0">
          {loading && (
            <div className="py-12 text-center text-muted-foreground">
              加载中...
            </div>
          )}

          {!loading && tree.length === 0 && (
            <div className="py-12 text-center text-muted-foreground">
              暂无分类，点击右上角「新建分类」开始创建
            </div>
          )}

          {!loading && tree.length > 0 && (
            <div className="divide-y">
              {tree.map((node) => (
                <TreeNode
                  key={node.id}
                  node={node}
                  level={0}
                  expandedIds={expandedIds}
                  onToggleExpand={toggleExpand}
                  onCreate={handleCreate}
                  onEdit={handleEdit}
                  onDelete={handleDelete}
                />
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* 编辑弹窗 */}
      {editDialog && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
          <div className="bg-card rounded-xl shadow-xl w-full max-w-md mx-4">
            <div className="flex items-center justify-between p-4 border-b">
              <h3 className="text-lg font-semibold">
                {editDialog.mode === 'create' ? '新建分类' : '编辑分类'}
              </h3>
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setEditDialog(null)}
              >
                <X className="w-5 h-5" />
              </Button>
            </div>

            <div className="p-4 space-y-4">
              <div className="space-y-2">
                <Label htmlFor="name">
                  分类名称 <span className="text-destructive">*</span>
                </Label>
                <Input
                  id="name"
                  value={editDialog.name}
                  onChange={(e) =>
                    setEditDialog({ ...editDialog, name: e.target.value })
                  }
                  placeholder="请输入分类名称"
                  autoFocus
                />
              </div>

              {editDialog.mode === 'create' && (
                <div className="space-y-2">
                  <Label htmlFor="parent">父级分类</Label>
                  <Select
                    id="parent"
                    value={editDialog.parentId ?? ''}
                    onChange={(e) =>
                      setEditDialog({
                        ...editDialog,
                        parentId: e.target.value
                          ? Number(e.target.value)
                          : null,
                      })
                    }
                  >
                    <option value="">顶级分类</option>
                    {flattenCategories(tree).map((cat) => (
                      <option key={cat.id} value={cat.id}>
                        {'　'.repeat(cat.level)}
                        {cat.level > 0 ? '└ ' : ''}
                        {cat.name}
                      </option>
                    ))}
                  </Select>
                </div>
              )}

              <div className="space-y-2">
                <Label htmlFor="sortOrder">排序</Label>
                <Input
                  id="sortOrder"
                  type="number"
                  value={editDialog.sortOrder}
                  onChange={(e) =>
                    setEditDialog({
                      ...editDialog,
                      sortOrder: Number(e.target.value) || 0,
                    })
                  }
                />
                <p className="text-xs text-muted-foreground">
                  数值越小排序越靠前，默认为 0
                </p>
              </div>
            </div>

            <div className="flex justify-end gap-2 p-4 border-t">
              <Button
                variant="outline"
                onClick={() => setEditDialog(null)}
                disabled={submitting}
              >
                取消
              </Button>
              <Button onClick={handleSubmitDialog} disabled={submitting}>
                <Save className="w-4 h-4" />
                {submitting ? '保存中...' : '保存'}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

// 树节点组件
interface TreeNodeProps {
  node: QuestionCategoryTreeItem
  level: number
  expandedIds: Set<number>
  onToggleExpand: (id: number) => void
  onCreate: (parentId: number) => void
  onEdit: (category: QuestionCategoryTreeItem) => void
  onDelete: (category: QuestionCategoryTreeItem) => void
}

function TreeNode({
  node,
  level,
  expandedIds,
  onToggleExpand,
  onCreate,
  onEdit,
  onDelete,
}: TreeNodeProps) {
  const hasChildren = node.children && node.children.length > 0
  const isExpanded = expandedIds.has(node.id)

  return (
    <>
      <div
        className="flex items-center gap-2 px-4 py-3 hover:bg-muted/50 transition-colors group"
        style={{ paddingLeft: `${16 + level * 24}px` }}
      >
        {/* 展开/收起按钮 */}
        <button
          onClick={() => hasChildren && onToggleExpand(node.id)}
          className={`w-5 h-5 flex items-center justify-center text-muted-foreground ${
            hasChildren ? 'hover:text-foreground cursor-pointer' : 'invisible'
          }`}
        >
          {isExpanded ? (
            <ChevronDown className="w-4 h-4" />
          ) : (
            <ChevronRight className="w-4 h-4" />
          )}
        </button>

        {/* 文件夹图标 */}
        {isExpanded ? (
          <FolderOpen className="w-5 h-5 text-primary" />
        ) : (
          <Folder className="w-5 h-5 text-muted-foreground" />
        )}

        {/* 分类名称 */}
        <span className="flex-1 font-medium truncate">{node.name}</span>

        {/* 题目数量 */}
        <Badge variant="secondary" className="mr-2">
          {node.question_count} 题
        </Badge>

        {/* 操作按钮 */}
        <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
          <Button
            variant="ghost"
            size="icon"
            title="添加子分类"
            onClick={() => onCreate(node.id)}
          >
            <Plus className="w-4 h-4" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            title="编辑"
            onClick={() => onEdit(node)}
          >
            <Edit2 className="w-4 h-4" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            title="删除"
            onClick={() => onDelete(node)}
          >
            <Trash2 className="w-4 h-4 text-destructive" />
          </Button>
        </div>
      </div>

      {/* 子节点 */}
      {isExpanded && hasChildren && node.children && (
        <div className="border-t border-muted/50">
          {node.children.map((child) => (
            <TreeNode
              key={child.id}
              node={child}
              level={level + 1}
              expandedIds={expandedIds}
              onToggleExpand={onToggleExpand}
              onCreate={onCreate}
              onEdit={onEdit}
              onDelete={onDelete}
            />
          ))}
        </div>
      )}
    </>
  )
}
