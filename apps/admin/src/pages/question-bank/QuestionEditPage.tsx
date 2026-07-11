import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { toast } from 'sonner'
import {
  ArrowLeft,
  Save,
  X,
  Plus,
  Tag,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Select } from '@/components/ui/select'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import {
  getQuestionDetail,
  createQuestion,
  updateQuestion,
  getCategoryTree,
  flattenCategories,
} from '@/services/questionBank'
import {
  QuestionType,
  QuestionTypeLabel,
  Difficulty,
  DifficultyLabel,
  type QuestionOption,
  type QuestionCreateRequest,
} from '@/types/questionBank'
import { OptionsEditor } from './components/OptionsEditor'

const DEFAULT_OPTIONS: Record<QuestionType, QuestionOption[]> = {
  [QuestionType.SINGLE_CHOICE]: [
    { label: 'A', content: '', is_correct: false },
    { label: 'B', content: '', is_correct: false },
    { label: 'C', content: '', is_correct: false },
    { label: 'D', content: '', is_correct: false },
  ],
  [QuestionType.MULTIPLE_CHOICE]: [
    { label: 'A', content: '', is_correct: false },
    { label: 'B', content: '', is_correct: false },
    { label: 'C', content: '', is_correct: false },
    { label: 'D', content: '', is_correct: false },
  ],
  [QuestionType.TRUE_FALSE]: [
    { label: '正确', content: '正确', is_correct: true },
    { label: '错误', content: '错误', is_correct: false },
  ],
  [QuestionType.SHORT_ANSWER]: [],
  [QuestionType.ESSAY]: [],
  [QuestionType.CODING]: [],
}

export default function QuestionEditPage() {
  const navigate = useNavigate()
  const { id } = useParams<{ id: string }>()
  const isEdit = id !== undefined

  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState(false)

  // 表单数据
  const [type, setType] = useState<QuestionType>(QuestionType.SINGLE_CHOICE)
  const [title, setTitle] = useState('')
  const [categoryId, setCategoryId] = useState<string>('')
  const [difficulty, setDifficulty] = useState<Difficulty>(Difficulty.MEDIUM)
  const [options, setOptions] = useState<QuestionOption[]>([])
  const [answer, setAnswer] = useState('')
  const [analysis, setAnalysis] = useState('')
  const [keywordInput, setKeywordInput] = useState('')
  const [keywords, setKeywords] = useState<string[]>([])
  const [isActive, setIsActive] = useState(true)

  // 分类列表
  const [categories, setCategories] = useState<Array<{ id: number; name: string; level: number }>>([])

  useEffect(() => {
    loadCategories()
    if (isEdit && id) {
      loadQuestion(Number(id))
    } else {
      setOptions(DEFAULT_OPTIONS[QuestionType.SINGLE_CHOICE])
    }
  }, [id, isEdit])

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

  async function loadQuestion(questionId: number) {
    setLoading(true)
    try {
      const question = await getQuestionDetail(questionId)
      setType(question.type)
      setTitle(question.title)
      setCategoryId(question.category_id ? String(question.category_id) : '')
      setDifficulty(question.difficulty)
      setOptions(question.options)
      setAnswer(question.answer)
      setAnalysis(question.analysis || '')
      setKeywords(question.keywords || [])
      setIsActive(question.is_active)
    } catch (err) {
      const message = err instanceof Error ? err.message : '加载题目失败'
      toast.error(message)
    } finally {
      setLoading(false)
    }
  }

  function handleTypeChange(newType: QuestionType) {
    setType(newType)
    // 切换题型时重置选项
    setOptions(DEFAULT_OPTIONS[newType] || [])
  }

  function handleKeywordKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'Enter' || e.key === ',' || e.key === '，') {
      e.preventDefault()
      addKeyword()
    } else if (e.key === 'Backspace' && keywordInput === '' && keywords.length > 0) {
      // 删除最后一个关键词
      setKeywords(keywords.slice(0, -1))
    }
  }

  function addKeyword() {
    const trimmed = keywordInput.trim()
    if (trimmed && !keywords.includes(trimmed)) {
      setKeywords([...keywords, trimmed])
    }
    setKeywordInput('')
  }

  function removeKeyword(keyword: string) {
    setKeywords(keywords.filter((k) => k !== keyword))
  }

  function validateForm(): string | null {
    if (!title.trim()) {
      return '请输入题干'
    }
    if (
      (type === QuestionType.SINGLE_CHOICE || type === QuestionType.MULTIPLE_CHOICE) &&
      options.some((o) => !o.content.trim())
    ) {
      return '请填写所有选项内容'
    }
    if (
      (type === QuestionType.SINGLE_CHOICE || type === QuestionType.TRUE_FALSE) &&
      !options.some((o) => o.is_correct)
    ) {
      return '请选择正确答案'
    }
    if (
      type === QuestionType.MULTIPLE_CHOICE &&
      options.filter((o) => o.is_correct).length < 2
    ) {
      return '多选题至少需要两个正确答案'
    }
    if (
      (type === QuestionType.SHORT_ANSWER ||
        type === QuestionType.ESSAY ||
        type === QuestionType.CODING) &&
      !answer.trim()
    ) {
      return '请填写参考答案'
    }
    return null
  }

  function buildPayload(): QuestionCreateRequest {
    let finalAnswer = answer
    const finalOptions = options

    if (type === QuestionType.SINGLE_CHOICE || type === QuestionType.TRUE_FALSE) {
      const correctOption = options.find((o) => o.is_correct)
      if (correctOption) {
        finalAnswer = correctOption.label
      }
    } else if (type === QuestionType.MULTIPLE_CHOICE) {
      const correctLabels = options
        .filter((o) => o.is_correct)
        .map((o) => o.label)
        .sort()
        .join('')
      finalAnswer = correctLabels
    }

    return {
      title: title.trim(),
      type,
      category_id: categoryId ? Number(categoryId) : null,
      difficulty,
      options: finalOptions,
      answer: finalAnswer,
      analysis: analysis.trim() || undefined,
      keywords,
      is_active: isActive,
    }
  }

  async function handleSave() {
    const error = validateForm()
    if (error) {
      toast.error(error)
      return
    }

    const payload = buildPayload()
    setSaving(true)
    try {
      if (isEdit && id) {
        await updateQuestion(Number(id), payload)
        toast.success('更新成功')
      } else {
        const result = await createQuestion(payload)
        toast.success('创建成功')
        // 跳转到编辑页
        navigate(`/question-bank/questions/${result.id}/edit`, { replace: true })
        return
      }
      // 编辑模式下重新加载
      if (id) {
        loadQuestion(Number(id))
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : '保存失败'
      toast.error(message)
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <p className="text-muted-foreground">加载中...</p>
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
        <div>
          <h1 className="text-2xl font-bold">
            {isEdit ? '编辑题目' : '新增题目'}
          </h1>
          <p className="text-muted-foreground mt-1">
            {isEdit ? '修改题目信息和选项' : '创建一道新的面试题目'}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* 主内容区 */}
        <div className="lg:col-span-2 space-y-6">
          {/* 基本信息 */}
          <Card>
            <CardHeader>
              <CardTitle>基本信息</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {/* 题干 */}
              <div className="space-y-2">
                <Label htmlFor="title">
                  题干 <span className="text-destructive">*</span>
                </Label>
                <textarea
                  id="title"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="请输入题目内容"
                  rows={4}
                  className="w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50 resize-y min-h-[100px]"
                />
              </div>

              {/* 选项编辑器 */}
              <OptionsEditor
                type={type}
                options={options}
                onChange={setOptions}
              />

              {/* 参考答案（简答/论述/编程） */}
              {(type === QuestionType.SHORT_ANSWER ||
                type === QuestionType.ESSAY ||
                type === QuestionType.CODING) && (
                <div className="space-y-2">
                  <Label htmlFor="answer">
                    参考答案 <span className="text-destructive">*</span>
                  </Label>
                  <textarea
                    id="answer"
                    value={answer}
                    onChange={(e) => setAnswer(e.target.value)}
                    placeholder="请输入参考答案"
                    rows={6}
                    className="w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50 resize-y min-h-[150px] font-mono"
                  />
                </div>
              )}

              {/* 解析 */}
              <div className="space-y-2">
                <Label htmlFor="analysis">题目解析</Label>
                <textarea
                  id="analysis"
                  value={analysis}
                  onChange={(e) => setAnalysis(e.target.value)}
                  placeholder="请输入题目解析（选填）"
                  rows={4}
                  className="w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50 resize-y min-h-[100px]"
                />
              </div>
            </CardContent>
          </Card>
        </div>

        {/* 右侧设置 */}
        <div className="space-y-6">
          {/* 属性设置 */}
          <Card>
            <CardHeader>
              <CardTitle>属性设置</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {/* 题型 */}
              <div className="space-y-2">
                <Label htmlFor="type">
                  题型 <span className="text-destructive">*</span>
                </Label>
                <Select
                  id="type"
                  value={type}
                  onChange={(e) => handleTypeChange(e.target.value as QuestionType)}
                >
                  {Object.entries(QuestionTypeLabel).map(([value, label]) => (
                    <option key={value} value={value}>
                      {label}
                    </option>
                  ))}
                </Select>
              </div>

              {/* 分类 */}
              <div className="space-y-2">
                <Label htmlFor="category">所属分类</Label>
                <Select
                  id="category"
                  value={categoryId}
                  onChange={(e) => setCategoryId(e.target.value)}
                >
                  <option value="">未分类</option>
                  {categories.map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {'　'.repeat(cat.level)}
                      {cat.level > 0 ? '└ ' : ''}
                      {cat.name}
                    </option>
                  ))}
                </Select>
              </div>

              {/* 难度 */}
              <div className="space-y-2">
                <Label htmlFor="difficulty">
                  难度 <span className="text-destructive">*</span>
                </Label>
                <Select
                  id="difficulty"
                  value={difficulty}
                  onChange={(e) => setDifficulty(e.target.value as Difficulty)}
                >
                  {Object.entries(DifficultyLabel).map(([value, label]) => (
                    <option key={value} value={value}>
                      {label}
                    </option>
                  ))}
                </Select>
              </div>

              {/* 状态 */}
              <div className="space-y-2">
                <Label>启用状态</Label>
                <div className="flex items-center gap-3">
                  <button
                    onClick={() => setIsActive(!isActive)}
                    className={`relative w-11 h-6 rounded-full transition-colors ${
                      isActive ? 'bg-primary' : 'bg-muted'
                    }`}
                  >
                    <span
                      className={`absolute top-1 w-4 h-4 rounded-full bg-white transition-transform shadow-sm ${
                        isActive ? 'left-6' : 'left-1'
                      }`}
                    />
                  </button>
                  <span className="text-sm">
                    {isActive ? '已启用' : '已禁用'}
                  </span>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* 关键词 */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Tag className="w-4 h-4" />
                关键词
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {/* 已添加的关键词 */}
              <div className="flex flex-wrap gap-2 min-h-[32px]">
                {keywords.length === 0 && (
                  <span className="text-sm text-muted-foreground">暂无关键词</span>
                )}
                {keywords.map((keyword) => (
                  <span
                    key={keyword}
                    className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-secondary text-secondary-foreground text-xs"
                  >
                    {keyword}
                    <button
                      onClick={() => removeKeyword(keyword)}
                      className="text-muted-foreground hover:text-foreground"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </span>
                ))}
              </div>

              {/* 输入框 */}
              <div className="flex gap-2">
                <Input
                  value={keywordInput}
                  onChange={(e) => setKeywordInput(e.target.value)}
                  onKeyDown={handleKeywordKeyDown}
                  onBlur={() => keywordInput.trim() && addKeyword()}
                  placeholder="输入关键词，按回车添加"
                />
                <Button
                  variant="outline"
                  size="icon"
                  onClick={addKeyword}
                  disabled={!keywordInput.trim()}
                >
                  <Plus className="w-4 h-4" />
                </Button>
              </div>

              <p className="text-xs text-muted-foreground">
                关键词用于智能评分和题目检索，建议添加 3-5 个
              </p>
            </CardContent>
          </Card>

          {/* 操作按钮 */}
          <Card>
            <CardContent className="pt-6 flex gap-2">
              <Button
                variant="outline"
                className="flex-1"
                onClick={() => navigate(-1)}
                disabled={saving}
              >
                取消
              </Button>
              <Button className="flex-1" onClick={handleSave} disabled={saving}>
                <Save className="w-4 h-4" />
                {saving ? '保存中...' : '保存'}
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}
