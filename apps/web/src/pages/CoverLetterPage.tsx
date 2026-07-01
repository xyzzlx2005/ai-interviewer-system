import { FileText, Copy, Check, History, ArrowLeft, Loader2, ChevronDown } from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { toast } from 'sonner'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Textarea } from '@/components/ui/textarea'
import { ErrorState } from '@/components/ui/error-state'
import { Skeleton } from '@/components/ui/skeleton'
import { ApiError } from '@/services/api'
import { formatDateTime } from '@/lib/format'
import { generateCoverLetter, getCoverLetterHistory } from '@/services/resumeOptimizeService'
import { getPositions } from '@/services/positionService'
import type {
  CoverLetterHistoryItem,
  CoverLetterResponse,
  CoverLetterStyle,
} from '@/types/resume-optimize'
import type { PositionItem } from '@/types/position'

type TabType = 'generate' | 'history'

export function CoverLetterPage() {
  const navigate = useNavigate()
  const [activeTab, setActiveTab] = useState<TabType>('generate')
  const [positionId, setPositionId] = useState<number | null>(null)
  const [jobDescription, setJobDescription] = useState('')
  const [style, setStyle] = useState<CoverLetterStyle>('professional')
  const [positions, setPositions] = useState<PositionItem[]>([])
  const [isGenerating, setIsGenerating] = useState(false)
  const [result, setResult] = useState<CoverLetterResponse | null>(null)
  const [copied, setCopied] = useState(false)
  const [historyItems, setHistoryItems] = useState<CoverLetterHistoryItem[]>([])
  const [historyLoading, setHistoryLoading] = useState(false)
  const [historyError, setHistoryError] = useState('')

  // 风格选项
  const styleOptions = [
    { value: 'professional', label: '专业正式', desc: '适合传统行业、大厂' },
    { value: 'passionate', label: '热情真诚', desc: '适合创业公司、创意岗' },
    { value: 'concise', label: '简洁有力', desc: '适合技术岗、效率优先' },
  ]

  // 加载岗位列表
  useEffect(() => {
    void getPositions().then((data) => {
      setPositions(data)
    })
  }, [])

  // 加载历史记录
  const loadHistory = useCallback(async () => {
    setHistoryLoading(true)
    setHistoryError('')
    try {
      const data = await getCoverLetterHistory({ page: 1, page_size: 20 })
      setHistoryItems(data.items)
    } catch (err) {
      const message = err instanceof ApiError ? err.message : '加载历史记录失败'
      setHistoryError(message)
    } finally {
      setHistoryLoading(false)
    }
  }, [])

  useEffect(() => {
    if (activeTab === 'history' && historyItems.length === 0) {
      void loadHistory()
    }
  }, [activeTab, historyItems.length, loadHistory])

  // 生成求职信
  const handleGenerate = useCallback(async () => {
    setIsGenerating(true)
    setResult(null)
    try {
      const data = await generateCoverLetter({
        position_id: positionId ?? undefined,
        job_description: jobDescription || undefined,
        style,
      })
      setResult(data)
      toast.success('求职信生成成功')
      void loadHistory()
    } catch (err) {
      const message = err instanceof ApiError ? err.message : '生成失败，请稍后重试'
      toast.error(message, { duration: 5000 })
    } finally {
      setIsGenerating(false)
    }
  }, [positionId, jobDescription, style, loadHistory])

  // 复制内容
  const handleCopy = useCallback(async () => {
    if (!result) return
    try {
      await navigator.clipboard.writeText(result.content)
      setCopied(true)
      toast.success('已复制到剪贴板')
      setTimeout(() => setCopied(false), 2000)
    } catch {
      toast.error('复制失败')
    }
  }, [result])

  return (
    <div
      className="mx-auto w-full max-w-4xl animate-fade-in"
      data-page="cover-letter"
      data-role="feature-page"
    >
      {/* 页面标题 */}
      <div className="relative mb-6 flex items-center gap-4 overflow-hidden rounded-xl border border-border/60 bg-card p-5 shadow-sm">
        <div
          className="pointer-events-none absolute -top-8 -right-8 size-32 rounded-full bg-brand-gradient opacity-[0.06] blur-2xl"
          aria-hidden="true"
        />
        <Button
          variant="ghost"
          size="icon"
          className="shrink-0"
          onClick={() => navigate('/resume')}
          aria-label="返回简历"
        >
          <ArrowLeft className="size-5" />
        </Button>
        <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-blue-500 to-indigo-600 shadow-md shadow-blue-500/20">
          <FileText className="size-5 text-white" aria-hidden="true" />
        </div>
        <div className="flex flex-1 flex-col gap-1">
          <h1 className="text-xl font-semibold tracking-tight">AI 求职信生成</h1>
          <p className="text-sm text-muted-foreground">根据你的简历和目标岗位，生成个性化求职信</p>
        </div>
      </div>

      <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as TabType)} className="w-full">
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="generate">
            <FileText className="mr-2 size-4" />
            生成求职信
          </TabsTrigger>
          <TabsTrigger value="history">
            <History className="mr-2 size-4" />
            历史记录
          </TabsTrigger>
        </TabsList>

        {/* 生成面板 */}
        <TabsContent value="generate" className="mt-4">
          {!result ? (
            <Card>
              <CardContent className="pt-6">
                <div className="flex flex-col gap-6">
                  {/* 目标岗位 */}
                  <div className="flex flex-col gap-3">
                    <label className="text-sm font-medium text-foreground">目标岗位（可选）</label>
                    <div className="relative">
                      <select
                        value={positionId ?? ''}
                        onChange={(e) =>
                          setPositionId(e.target.value ? Number(e.target.value) : null)
                        }
                        className="w-full appearance-none rounded-lg border border-input bg-background px-3 py-2 pr-10 text-sm text-foreground shadow-sm transition-colors focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20"
                      >
                        <option value="">选择目标岗位</option>
                        {positions.map((pos) => (
                          <option key={pos.id} value={pos.id}>
                            {pos.title}
                          </option>
                        ))}
                      </select>
                      <ChevronDown className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                    </div>
                  </div>

                  {/* 岗位描述 */}
                  <div className="flex flex-col gap-3">
                    <label className="text-sm font-medium text-foreground">岗位描述（可选）</label>
                    <Textarea
                      value={jobDescription}
                      onChange={(e) => setJobDescription(e.target.value)}
                      placeholder="粘贴目标岗位的 JD，让 AI 更有针对性地生成求职信..."
                      className="min-h-[120px] resize-y"
                    />
                  </div>

                  {/* 风格选择 */}
                  <div className="flex flex-col gap-3">
                    <label className="text-sm font-medium text-foreground">写作风格</label>
                    <div className="grid grid-cols-3 gap-3">
                      {styleOptions.map((option) => (
                        <button
                          key={option.value}
                          type="button"
                          onClick={() => setStyle(option.value as CoverLetterStyle)}
                          className={`flex flex-col items-center gap-1.5 rounded-xl border p-4 text-left transition-all ${
                            style === option.value
                              ? 'border-accent bg-accent/5 shadow-sm'
                              : 'border-border hover:border-muted-foreground/30'
                          }`}
                        >
                          <span className="text-sm font-medium">{option.label}</span>
                          <span className="text-xs text-muted-foreground">{option.desc}</span>
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* 生成按钮 */}
                  <Button
                    size="lg"
                    onClick={handleGenerate}
                    disabled={isGenerating}
                    className="w-full"
                  >
                    {isGenerating ? (
                      <>
                        <Loader2 className="mr-2 size-4 animate-spin" />
                        AI 生成中，请稍候...
                      </>
                    ) : (
                      <>
                        <FileText className="mr-2 size-4" />
                        生成求职信
                      </>
                    )}
                  </Button>
                </div>
              </CardContent>
            </Card>
          ) : (
            <Card className="overflow-hidden">
              <div className="h-1 w-full bg-gradient-to-r from-blue-500 to-indigo-600" />
              <CardContent className="pt-5">
                <div className="mb-4 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Badge
                      variant="outline"
                      className={`border-transparent text-xs ${
                        result.is_ai_generated
                          ? 'bg-accent/10 text-accent'
                          : 'bg-amber-500/10 text-amber-600 dark:text-amber-400'
                      }`}
                    >
                      {result.is_ai_generated ? 'AI 生成' : '模板生成'}
                    </Badge>
                    <Badge
                      variant="outline"
                      className="border-transparent bg-muted text-xs text-muted-foreground"
                    >
                      {styleOptions.find((s) => s.value === style)?.label || style}
                    </Badge>
                  </div>
                  <Button variant="outline" size="sm" onClick={handleCopy}>
                    {copied ? (
                      <>
                        <Check className="mr-1.5 size-4" />
                        已复制
                      </>
                    ) : (
                      <>
                        <Copy className="mr-1.5 size-4" />
                        复制
                      </>
                    )}
                  </Button>
                </div>

                <div className="rounded-xl bg-muted/30 p-6">
                  <pre className="whitespace-pre-wrap text-sm leading-relaxed text-foreground font-sans">
                    {result.content}
                  </pre>
                </div>

                <div className="mt-4 flex gap-3">
                  <Button variant="outline" onClick={() => setResult(null)} className="flex-1">
                    重新生成
                  </Button>
                </div>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        {/* 历史记录 */}
        <TabsContent value="history" className="mt-4">
          {historyLoading ? (
            <Card>
              <CardContent className="pt-6">
                <div className="flex flex-col gap-3">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <Skeleton key={i} className="h-16 w-full rounded-lg" />
                  ))}
                </div>
              </CardContent>
            </Card>
          ) : historyError ? (
            <ErrorState description={historyError} onRetry={loadHistory} />
          ) : historyItems.length === 0 ? (
            <Card>
              <CardContent className="flex flex-col items-center gap-3 py-12">
                <History className="size-12 text-muted-foreground/40" />
                <p className="text-sm text-muted-foreground">暂无求职信历史记录</p>
                <Button variant="outline" size="sm" onClick={() => setActiveTab('generate')}>
                  去生成
                </Button>
              </CardContent>
            </Card>
          ) : (
            <Card>
              <CardContent className="pt-6">
                <div className="flex flex-col gap-3">
                  {historyItems.map((item) => (
                    <div key={item.id} className="flex items-center gap-4 rounded-lg border p-4">
                      <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-blue-500/15 text-blue-600 dark:text-blue-400">
                        <FileText className="size-5" />
                      </div>
                      <div className="flex flex-1 flex-col gap-1">
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-medium">
                            {item.position_title || '未指定岗位'}
                          </span>
                          <Badge
                            variant="outline"
                            className="border-transparent text-[10px] bg-muted text-muted-foreground"
                          >
                            {item.style}
                          </Badge>
                        </div>
                        <p className="text-xs text-muted-foreground">
                          {item.is_ai_generated ? 'AI 生成' : '模板生成'}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="text-xs text-muted-foreground">
                          {formatDateTime(item.created_at)}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}
        </TabsContent>
      </Tabs>
    </div>
  )
}
