import { useEffect, useState, useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import { toast } from 'sonner'
import {
  Search,
  RefreshCw,
  Plus,
  Upload,
  Trash2,
  FolderOpen,
  Eye,
  Edit,
  ChevronLeft,
  ChevronRight,
  Square,
  CheckSquare,
  MinusSquare,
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
import {
  getQuestionList,
  deleteQuestion,
  batchDeleteQuestions,
  getCategoryTree,
  flattenCategories,
} from '@/services/questionBank'
import {
  QuestionType,
  QuestionTypeLabel,
  Difficulty,
  DifficultyLabel,
  type QuestionListItem,
} from '@/types/questionBank'
import { QuestionTypeBadge } from './components/QuestionTypeBadge'
import { DifficultyBadge } from './components/DifficultyBadge'
import { ImportDialog } from './components/ImportDialog'
import { MoveCategoryDialog } from './components/MoveCategoryDialog'

export default function QuestionListPage() {
  const navigate = useNavigate()
  const [questions, setQuestions] = useState<QuestionListItem[]>([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [pageSize] = useState(20)
  const [loading, setLoading] = useState(false)

  // 筛选条件
  const [keyword, setKeyword] = useState('')
  const [categoryId, setCategoryId] = useState<string>('')
  const [typeFilter, setTypeFilter] = useState<string>('')
  const [difficultyFilter, setDifficultyFilter] = useState<string>('')
  const [statusFilter, setStatusFilter] = useState<string>('')

  // 分类列表
  const [categories, setCategories] = useState<Array<{ id: number; name: string; level: number }>>([])

  // 选中项
  const [selectedIds, setSelectedIds] = useState<number[]>([])

  // 弹窗
  const [importOpen, setImportOpen] = useState(false)
  const [moveDialogOpen, setMoveDialogOpen] = useState(false)

  useEffect(() => {
    loadCategories()
  }, [])

  useEffect(() => {
    loadQuestions()
  }, [page, categoryId, typeFilter, difficultyFilter, statusFilter])

  async function loadCategories() {
    try {
      const tree = await getCategoryTree()
      const flat = flattenCategories(tree)
      setCategories(flat)
    } catch (err) {
      const message = err instanceof Error ? err.message : '加载分类失败'
      toast.error(message)
    }
  }

  async function loadQuestions() {
    setLoading(true)
    try {
      const result = await getQuestionList({
        page,
        page_size: pageSize,
        keyword: keyword || undefined,
        category_id: categoryId ? Number(categoryId) : undefined,
        type: typeFilter ? (typeFilter as QuestionType) : undefined,
        difficulty: difficultyFilter ? (difficultyFilter as Difficulty) : undefined,
        is_active: statusFilter ? statusFilter === 'true' : undefined,
      })
      setQuestions(result.items)
      setTotal(result.total)
    } catch (err) {
      const message = err instanceof Error ? err.message : '加载失败'
      toast.error(message)
    } finally {
      setLoading(false)
    }
  }

  function handleSearch() {
    setPage(1)
    loadQuestions()
  }

  function handleReset() {
    setKeyword('')
    setCategoryId('')
    setTypeFilter('')
    setDifficultyFilter('')
    setStatusFilter('')
    setPage(1)
    setTimeout(loadQuestions, 0)
  }

  // 全选/取消全选
  const allSelected = useMemo(() => {
    if (questions.length === 0) return false
    return questions.every((q) => selectedIds.includes(q.id))
  }, [questions, selectedIds])

  const someSelected = useMemo(() => {
    return selectedIds.length > 0 && !allSelected
  }, [selectedIds, allSelected])

  function handleToggleAll() {
    if (allSelected) {
      setSelectedIds([])
    } else {
      setSelectedIds(questions.map((q) => q.id))
    }
  }

  function handleToggleSelect(id: number) {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id],
    )
  }

  async function handleDelete(id: number, title: string) {
    if (!confirm(`确定要删除题目「${title.slice(0, 30)}...」吗？此操作不可撤销。`)) {
      return
    }

    try {
      await deleteQuestion(id)
      toast.success('删除成功')
      setSelectedIds((prev) => prev.filter((i) => i !== id))
      loadQuestions()
    } catch (err) {
      const message = err instanceof Error ? err.message : '删除失败'
      toast.error(message)
    }
  }

  async function handleBatchDelete() {
    if (selectedIds.length === 0) {
      toast.warning('请先选择要删除的题目')
      return
    }

    if (!confirm(`确定要删除选中的 ${selectedIds.length} 道题目吗？此操作不可撤销。`)) {
      return
    }

    try {
      await batchDeleteQuestions({ ids: selectedIds })
      toast.success(`成功删除 ${selectedIds.length} 道题目`)
      setSelectedIds([])
      loadQuestions()
    } catch (err) {
      const message = err instanceof Error ? err.message : '删除失败'
      toast.error(message)
    }
  }

  const totalPages = Math.ceil(total / pageSize)

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">题目列表</h1>
        <p className="text-muted-foreground mt-1">管理面试题库中的所有题目</p>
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
                  placeholder="题干关键词"
                  value={keyword}
                  onChange={(e) => setKeyword(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
                  className="pl-10"
                />
              </div>
            </div>

            <div className="w-40">
              <label className="text-sm text-muted-foreground mb-1 block">分类</label>
              <Select value={categoryId} onChange={(e) => {
                setCategoryId(e.target.value)
                setPage(1)
              }}>
                <option value="">全部分类</option>
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {'　'.repeat(cat.level)}
                    {cat.level > 0 ? '└ ' : ''}
                    {cat.name}
                  </option>
                ))}
              </Select>
            </div>

            <div className="w-32">
              <label className="text-sm text-muted-foreground mb-1 block">题型</label>
              <Select value={typeFilter} onChange={(e) => {
                setTypeFilter(e.target.value)
                setPage(1)
              }}>
                <option value="">全部题型</option>
                {Object.entries(QuestionTypeLabel).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </Select>
            </div>

            <div className="w-28">
              <label className="text-sm text-muted-foreground mb-1 block">难度</label>
              <Select value={difficultyFilter} onChange={(e) => {
                setDifficultyFilter(e.target.value)
                setPage(1)
              }}>
                <option value="">全部难度</option>
                {Object.entries(DifficultyLabel).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </Select>
            </div>

            <div className="w-28">
              <label className="text-sm text-muted-foreground mb-1 block">状态</label>
              <Select value={statusFilter} onChange={(e) => {
                setStatusFilter(e.target.value)
                setPage(1)
              }}>
                <option value="">全部状态</option>
                <option value="true">已启用</option>
                <option value="false">已禁用</option>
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

      {/* 题目列表 */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <div className="flex items-center gap-3">
            <CardTitle>题目列表</CardTitle>
            <Badge variant="secondary">共 {total} 条</Badge>
            {selectedIds.length > 0 && (
              <Badge variant="default">已选 {selectedIds.length} 条</Badge>
            )}
          </div>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={() => setImportOpen(true)}>
              <Upload className="w-4 h-4" />
              批量导入
            </Button>
            <Button size="sm" onClick={() => navigate('/question-bank/questions/new')}>
              <Plus className="w-4 h-4" />
              新增题目
            </Button>
          </div>
        </CardHeader>

        {/* 批量操作栏 */}
        {selectedIds.length > 0 && (
          <div className="px-6 pb-4">
            <div className="flex items-center gap-2 p-3 rounded-lg bg-primary/5 border border-primary/20">
              <span className="text-sm text-muted-foreground">批量操作：</span>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setMoveDialogOpen(true)}
              >
                <FolderOpen className="w-4 h-4" />
                移动分类
              </Button>
              <Button variant="destructive" size="sm" onClick={handleBatchDelete}>
                <Trash2 className="w-4 h-4" />
                批量删除
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setSelectedIds([])}
              >
                取消选择
              </Button>
            </div>
          </div>
        )}

        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-12">
                  <button
                    onClick={handleToggleAll}
                    className="text-muted-foreground hover:text-foreground"
                  >
                    {allSelected ? (
                      <CheckSquare className="w-5 h-5 text-primary" />
                    ) : someSelected ? (
                      <MinusSquare className="w-5 h-5 text-primary" />
                    ) : (
                      <Square className="w-5 h-5" />
                    )}
                  </button>
                </TableHead>
                <TableHead className="w-12">ID</TableHead>
                <TableHead className="min-w-[300px]">题干</TableHead>
                <TableHead className="w-24">题型</TableHead>
                <TableHead className="w-32">分类</TableHead>
                <TableHead className="w-20">难度</TableHead>
                <TableHead className="w-20">状态</TableHead>
                <TableHead className="w-40">创建时间</TableHead>
                <TableHead className="w-32">操作</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading && (
                <TableRow>
                  <TableCell colSpan={9} className="text-center py-8 text-muted-foreground">
                    加载中...
                  </TableCell>
                </TableRow>
              )}

              {!loading && questions.length === 0 && (
                <TableRow>
                  <TableCell colSpan={9} className="text-center py-8 text-muted-foreground">
                    暂无数据
                  </TableCell>
                </TableRow>
              )}

              {!loading &&
                questions.map((question) => (
                  <TableRow key={question.id}>
                    <TableCell>
                      <button
                        onClick={() => handleToggleSelect(question.id)}
                        className="text-muted-foreground hover:text-foreground"
                      >
                        {selectedIds.includes(question.id) ? (
                          <CheckSquare className="w-5 h-5 text-primary" />
                        ) : (
                          <Square className="w-5 h-5" />
                        )}
                      </button>
                    </TableCell>
                    <TableCell>{question.id}</TableCell>
                    <TableCell className="max-w-[400px]">
                      <div className="truncate" title={question.title}>
                        {question.title}
                      </div>
                    </TableCell>
                    <TableCell>
                      <QuestionTypeBadge type={question.type} />
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {question.category_name || '-'}
                    </TableCell>
                    <TableCell>
                      <DifficultyBadge difficulty={question.difficulty} />
                    </TableCell>
                    <TableCell>
                      <Badge variant={question.is_active ? 'success' : 'secondary'}>
                        {question.is_active ? '已启用' : '已禁用'}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {new Date(question.created_at).toLocaleDateString('zh-CN')}
                    </TableCell>
                    <TableCell>
                      <div className="flex gap-1">
                        <Button
                          variant="ghost"
                          size="icon"
                          title="查看"
                          onClick={() => navigate(`/question-bank/questions/${question.id}/edit`)}
                        >
                          <Eye className="w-4 h-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          title="编辑"
                          onClick={() => navigate(`/question-bank/questions/${question.id}/edit`)}
                        >
                          <Edit className="w-4 h-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          title="删除"
                          onClick={() => handleDelete(question.id, question.title)}
                        >
                          <Trash2 className="w-4 h-4 text-destructive" />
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

      {/* 导入弹窗 */}
      <ImportDialog
        open={importOpen}
        onClose={() => setImportOpen(false)}
        onSuccess={() => {
          loadQuestions()
        }}
      />

      {/* 移动分类弹窗 */}
      <MoveCategoryDialog
        open={moveDialogOpen}
        selectedIds={selectedIds}
        onClose={() => setMoveDialogOpen(false)}
        onSuccess={() => {
          loadQuestions()
          setSelectedIds([])
        }}
      />
    </div>
  )
}
