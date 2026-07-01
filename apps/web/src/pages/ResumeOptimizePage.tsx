import { Wand2, History, ArrowLeft, Check, Loader2, ChevronDown } from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { toast } from 'sonner'

import { ResumeOptimizeResult } from '@/components/resume-optimize/ResumeOptimizeResult'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { ErrorState } from '@/components/ui/error-state'
import { Skeleton } from '@/components/ui/skeleton'
import { ApiError } from '@/services/api'
import { formatDateTime } from '@/lib/format'
import {
  applyOptimization,
  getOptimizeDetail,
  getOptimizeHistory,
  optimizeResume,
} from '@/services/resumeOptimizeService'
import { getPositions } from '@/services/positionService'
import type {
  OptimizeHistoryItem,
  OptimizeResumeResponse,
  OptimizeType,
} from '@/types/resume-optimize'
import type { PositionItem } from '@/types/position'

type TabType = 'optimize' | 'history'

export function ResumeOptimizePage() {
  const navigate = useNavigate()
  const [activeTab, setActiveTab] = useState<TabType>('optimize')
  const [optimizeType, setOptimizeType] = useState<OptimizeType>('full')
  const [targetPositionId, setTargetPositionId] = useState<number | null>(null)
  const [positions, setPositions] = useState<PositionItem[]>([])
  const [isOptimizing, setIsOptimizing] = useState(false)
  const [optimizeResult, setOptimizeResult] = useState<OptimizeResumeResponse | null>(null)
  const [historyItems, setHistoryItems] = useState<OptimizeHistoryItem[]>([])
  const [historyLoading, setHistoryLoading] = useState(false)
  const [historyError, setHistoryError] = useState('')
  const [selectedHistoryId, setSelectedHistoryId] = useState<number | null>(null)
  const [detailLoading, setDetailLoading] = useState(false)
  const [isApplying, setIsApplying] = useState(false)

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
      const data = await getOptimizeHistory({ page: 1, page_size: 20 })
      setHistoryItems(data.items)
    } catch (err) {
      const message = err instanceof ApiError ? err.message : '加载历史记录失败'
      setHistoryError(message)
    } finally {
      setHistoryLoading(false)
    }
  }, [])

  // 切换到历史标签时加载
  useEffect(() => {
    if (activeTab === 'history' && historyItems.length === 0) {
      void loadHistory()
    }
  }, [activeTab, historyItems.length, loadHistory])

  // 发起优化
  const handleOptimize = useCallback(async () => {
    setIsOptimizing(true)
    setOptimizeResult(null)
    try {
      const result = await optimizeResume({
        target_position_id: targetPositionId ?? undefined,
        optimize_type: optimizeType,
      })
      setOptimizeResult(result)
      toast.success('简历优化完成')
      // 刷新历史记录
      void loadHistory()
    } catch (err) {
      const message = err instanceof ApiError ? err.message : '优化失败，请稍后重试'
      toast.error(message, { duration: 5000 })
    } finally {
      setIsOptimizing(false)
    }
  }, [optimizeType, targetPositionId, loadHistory])

  // 查看历史详情
  const handleViewDetail = useCallback(async (id: number) => {
    setDetailLoading(true)
    setSelectedHistoryId(id)
    setOptimizeResult(null)
    try {
      const result = await getOptimizeDetail(id)
      setOptimizeResult(result)
      setActiveTab('optimize')
    } catch (err) {
      const message = err instanceof ApiError ? err.message : '加载详情失败'
      toast.error(message, { duration: 5000 })
    } finally {
      setDetailLoading(false)
    }
  }, [])

  // 应用优化结果
  const handleApply = useCallback(async () => {
    if (!optimizeResult) return

    const confirmed = window.confirm(
      '确定要将优化结果应用到简历吗？\n\n应用后将覆盖你当前的简历内容，此操作不可撤销。\n建议先确认优化结果符合预期再应用。',
    )
    if (!confirmed) return

    setIsApplying(true)
    try {
      await applyOptimization(optimizeResult.optimization_id)
      toast.success('优化结果已应用到简历')
      // 刷新历史记录
      void loadHistory()
      // 跳转回简历页面
      setTimeout(() => {
        navigate('/resume')
      }, 1500)
    } catch (err) {
      const message = err instanceof ApiError ? err.message : '应用失败，请稍后重试'
      toast.error(message, { duration: 5000 })
    } finally {
      setIsApplying(false)
    }
  }, [optimizeResult, navigate, loadHistory])

  return (
    <div
      className="mx-auto w-full max-w-4xl animate-fade-in"
      data-page="resume-optimize"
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
        <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-brand-gradient shadow-md shadow-accent/20">
          <Wand2 className="size-5 text-white" aria-hidden="true" />
        </div>
        <div className="flex flex-1 flex-col gap-1">
          <h1 className="text-xl font-semibold tracking-tight">简历智能优化</h1>
          <p className="text-sm text-muted-foreground">AI 帮你润色简历内容，提升面试通过率</p>
        </div>
      </div>

      <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as TabType)} className="w-full">
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="optimize">
            <Wand2 className="mr-2 size-4" />
            智能优化
          </TabsTrigger>
          <TabsTrigger value="history">
            <History className="mr-2 size-4" />
            历史记录
          </TabsTrigger>
        </TabsList>

        {/* 优化面板 */}
        <TabsContent value="optimize" className="mt-4">
          {!optimizeResult ? (
            <Card>
              <CardContent className="pt-6">
                <div className="flex flex-col gap-6">
                  {/* 优化类型选择 */}
                  <div className="flex flex-col gap-3">
                    <label className="text-sm font-medium text-foreground">优化范围</label>
                    <div className="grid grid-cols-3 gap-3">
                      {[
                        { value: 'full', label: '全面优化', desc: '全部内容' },
                        { value: 'skills', label: '仅技能', desc: '技能清单' },
                        { value: 'projects', label: '仅项目', desc: '项目经验' },
                      ].map((option) => (
                        <button
                          key={option.value}
                          type="button"
                          onClick={() => setOptimizeType(option.value as OptimizeType)}
                          className={`flex flex-col items-center gap-1.5 rounded-xl border p-4 text-left transition-all ${
                            optimizeType === option.value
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

                  {/* 目标岗位 */}
                  <div className="flex flex-col gap-3">
                    <label className="text-sm font-medium text-foreground">目标岗位（可选）</label>
                    <div className="relative">
                      <select
                        value={targetPositionId ?? ''}
                        onChange={(e) =>
                          setTargetPositionId(e.target.value ? Number(e.target.value) : null)
                        }
                        className="w-full appearance-none rounded-lg border border-input bg-background px-3 py-2 pr-10 text-sm text-foreground shadow-sm transition-colors focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20"
                      >
                        <option value="">选择目标岗位，优化更有针对性</option>
                        {positions.map((pos) => (
                          <option key={pos.id} value={pos.id}>
                            {pos.title}
                          </option>
                        ))}
                      </select>
                      <ChevronDown className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                    </div>
                    <p className="text-xs text-muted-foreground">
                      选择目标岗位后，AI 会根据岗位要求进行针对性优化
                    </p>
                  </div>

                  {/* 开始优化按钮 */}
                  <Button
                    size="lg"
                    onClick={handleOptimize}
                    disabled={isOptimizing}
                    className="w-full"
                  >
                    {isOptimizing ? (
                      <>
                        <Loader2 className="mr-2 size-4 animate-spin" />
                        AI 优化中，请稍候...
                      </>
                    ) : (
                      <>
                        <Wand2 className="mr-2 size-4" />
                        开始智能优化
                      </>
                    )}
                  </Button>
                </div>
              </CardContent>
            </Card>
          ) : detailLoading ? (
            <Card>
              <CardContent className="pt-6">
                <div className="flex flex-col gap-4">
                  <Skeleton className="h-24 w-full rounded-xl" />
                  <Skeleton className="h-40 w-full rounded-xl" />
                  <Skeleton className="h-32 w-full rounded-xl" />
                </div>
              </CardContent>
            </Card>
          ) : (
            <div className="flex flex-col gap-4">
              <ResumeOptimizeResult
                optimizeType={optimizeResult.optimize_type}
                isAiGenerated={optimizeResult.is_ai_generated}
                optimizedContent={optimizeResult.optimized_content}
                improvements={optimizeResult.improvements}
                overallSuggestions={optimizeResult.overall_suggestions}
              />

              {/* 操作按钮 */}
              <div className="flex gap-3">
                <Button
                  variant="outline"
                  onClick={() => setOptimizeResult(null)}
                  className="flex-1"
                >
                  重新优化
                </Button>
                <Button onClick={handleApply} disabled={isApplying} className="flex-1">
                  {isApplying ? (
                    <>
                      <Loader2 className="mr-2 size-4 animate-spin" />
                      应用中...
                    </>
                  ) : (
                    <>
                      <Check className="mr-2 size-4" />
                      应用到简历
                    </>
                  )}
                </Button>
              </div>
            </div>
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
                <p className="text-sm text-muted-foreground">暂无优化历史记录</p>
                <Button variant="outline" size="sm" onClick={() => setActiveTab('optimize')}>
                  去优化
                </Button>
              </CardContent>
            </Card>
          ) : (
            <Card>
              <CardContent className="pt-6">
                <div className="flex flex-col gap-3">
                  {historyItems.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => void handleViewDetail(item.id)}
                      className={`flex items-center gap-4 rounded-lg border p-4 text-left transition-colors hover:border-accent/40 hover:bg-accent/5 ${
                        selectedHistoryId === item.id
                          ? 'border-accent/60 bg-accent/10 shadow-sm'
                          : ''
                      }`}
                    >
                      <div
                        className={`flex size-10 shrink-0 items-center justify-center rounded-lg ${
                          item.is_ai_generated
                            ? 'bg-accent/15 text-accent'
                            : 'bg-amber-500/15 text-amber-600 dark:text-amber-400'
                        }`}
                      >
                        <Wand2 className="size-5" />
                      </div>
                      <div className="flex flex-1 flex-col gap-1">
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-medium">
                            {item.optimize_type === 'full'
                              ? '全面优化'
                              : item.optimize_type === 'skills'
                                ? '技能优化'
                                : '项目优化'}
                          </span>
                          <Badge
                            variant="outline"
                            className="border-transparent text-[10px] bg-muted text-muted-foreground"
                          >
                            {item.is_ai_generated ? 'AI 生成' : '模板'}
                          </Badge>
                          {item.is_applied && (
                            <Badge
                              variant="outline"
                              className="border-transparent text-[10px] bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                            >
                              已应用
                            </Badge>
                          )}
                        </div>
                        <p className="text-xs text-muted-foreground">
                          {item.target_position || '无指定岗位'}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="text-xs text-muted-foreground">
                          {formatDateTime(item.created_at)}
                        </p>
                      </div>
                    </button>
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
