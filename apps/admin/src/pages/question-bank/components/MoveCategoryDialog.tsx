import { useState, useEffect } from 'react'
import { toast } from 'sonner'
import { X, FolderOpen } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Select } from '@/components/ui/select'
import {
  getCategoryTree,
  flattenCategories,
  batchUpdateCategory,
} from '@/services/questionBank'

interface MoveCategoryDialogProps {
  open: boolean
  selectedIds: number[]
  onClose: () => void
  onSuccess: () => void
}

export function MoveCategoryDialog({
  open,
  selectedIds,
  onClose,
  onSuccess,
}: MoveCategoryDialogProps) {
  const [categoryId, setCategoryId] = useState<string>('')
  const [categories, setCategories] = useState<Array<{ id: number; name: string; level: number }>>([])
  const [loading, setLoading] = useState(false)
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    if (open) {
      loadCategories()
      setCategoryId('')
    }
  }, [open])

  async function loadCategories() {
    setLoading(true)
    try {
      const tree = await getCategoryTree()
      const flat = flattenCategories(tree)
      setCategories(flat)
    } catch (err) {
      const message = err instanceof Error ? err.message : '加载分类失败'
      toast.error(message)
    } finally {
      setLoading(false)
    }
  }

  async function handleSubmit() {
    if (!categoryId) {
      toast.error('请选择目标分类')
      return
    }

    setSubmitting(true)
    try {
      await batchUpdateCategory({
        ids: selectedIds,
        category_id: Number(categoryId),
      })
      toast.success(`成功移动 ${selectedIds.length} 道题目`)
      onSuccess()
      onClose()
    } catch (err) {
      const message = err instanceof Error ? err.message : '移动失败'
      toast.error(message)
    } finally {
      setSubmitting(false)
    }
  }

  if (!open) return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
      <div className="bg-card rounded-xl shadow-xl w-full max-w-md mx-4">
        <div className="flex items-center justify-between p-4 border-b">
          <h3 className="text-lg font-semibold flex items-center gap-2">
            <FolderOpen className="w-5 h-5" />
            批量移动分类
          </h3>
          <Button variant="ghost" size="icon" onClick={onClose}>
            <X className="w-5 h-5" />
          </Button>
        </div>

        <div className="p-4 space-y-4">
          <p className="text-sm text-muted-foreground">
            已选择 <span className="font-semibold text-foreground">{selectedIds.length}</span> 道题目，
            将移动到以下分类：
          </p>

          <div className="space-y-2">
            <Label>目标分类</Label>
            <Select
              value={categoryId}
              onChange={(e) => setCategoryId(e.target.value)}
              disabled={loading}
            >
              <option value="">请选择分类</option>
              {categories.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {'　'.repeat(cat.level)}
                  {cat.level > 0 ? '└ ' : ''}
                  {cat.name}
                </option>
              ))}
            </Select>
          </div>
        </div>

        <div className="flex justify-end gap-2 p-4 border-t">
          <Button variant="outline" onClick={onClose} disabled={submitting}>
            取消
          </Button>
          <Button onClick={handleSubmit} disabled={submitting || !categoryId}>
            {submitting ? '移动中...' : '确认移动'}
          </Button>
        </div>
      </div>
    </div>
  )
}
