import { Mic, Copy, Check, ArrowLeft, Loader2, Clock, ChevronDown } from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { toast } from 'sonner'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { ApiError } from '@/services/api'
import { generateSelfIntro } from '@/services/resumeOptimizeService'
import { getPositions } from '@/services/positionService'
import type { PositionItem } from '@/types/position'
import type { SelfIntroDuration, SelfIntroResponse } from '@/types/resume-optimize'

export function SelfIntroPage() {
  const navigate = useNavigate()
  const [positionId, setPositionId] = useState<number | null>(null)
  const [duration, setDuration] = useState<SelfIntroDuration>('2min')
  const [positions, setPositions] = useState<PositionItem[]>([])
  const [isGenerating, setIsGenerating] = useState(false)
  const [result, setResult] = useState<SelfIntroResponse | null>(null)
  const [copied, setCopied] = useState(false)

  // 时长选项
  const durationOptions = [
    { value: '1min', label: '1 分钟', desc: '电梯演讲，精简凝练' },
    { value: '2min', label: '2 分钟', desc: '标准长度，重点突出' },
    { value: '3min', label: '3 分钟', desc: '详细展开，内容丰富' },
  ]

  // 加载岗位列表
  useEffect(() => {
    void getPositions().then((data) => {
      setPositions(data)
    })
  }, [])

  // 生成自我介绍
  const handleGenerate = useCallback(async () => {
    setIsGenerating(true)
    setResult(null)
    try {
      const data = await generateSelfIntro({
        position_id: positionId ?? undefined,
        duration,
      })
      setResult(data)
      toast.success('自我介绍稿生成成功')
    } catch (err) {
      const message = err instanceof ApiError ? err.message : '生成失败，请稍后重试'
      toast.error(message, { duration: 5000 })
    } finally {
      setIsGenerating(false)
    }
  }, [positionId, duration])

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

  // 估算字数
  const estimatedWords = result ? result.content.replace(/\s/g, '').length : 0

  return (
    <div
      className="mx-auto w-full max-w-4xl animate-fade-in"
      data-page="self-intro"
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
        <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-purple-500 to-pink-600 shadow-md shadow-purple-500/20">
          <Mic className="size-5 text-white" aria-hidden="true" />
        </div>
        <div className="flex flex-1 flex-col gap-1">
          <h1 className="text-xl font-semibold tracking-tight">AI 自我介绍生成</h1>
          <p className="text-sm text-muted-foreground">
            根据你的简历和目标岗位，生成个性化自我介绍稿
          </p>
        </div>
      </div>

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
                    onChange={(e) => setPositionId(e.target.value ? Number(e.target.value) : null)}
                    className="w-full appearance-none rounded-lg border border-input bg-background px-3 py-2 pr-10 text-sm text-foreground shadow-sm transition-colors focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20"
                  >
                    <option value="">选择目标岗位，让自我介绍更有针对性</option>
                    {positions.map((pos) => (
                      <option key={pos.id} value={pos.id}>
                        {pos.title}
                      </option>
                    ))}
                  </select>
                  <ChevronDown className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                </div>
              </div>

              {/* 时长选择 */}
              <div className="flex flex-col gap-3">
                <label className="text-sm font-medium text-foreground">时长选择</label>
                <div className="grid grid-cols-3 gap-3">
                  {durationOptions.map((option) => (
                    <button
                      key={option.value}
                      type="button"
                      onClick={() => setDuration(option.value as SelfIntroDuration)}
                      className={`flex flex-col items-center gap-1.5 rounded-xl border p-4 text-left transition-all ${
                        duration === option.value
                          ? 'border-accent bg-accent/5 shadow-sm'
                          : 'border-border hover:border-muted-foreground/30'
                      }`}
                    >
                      <div className="flex items-center gap-1.5">
                        <Clock className="size-4 text-muted-foreground" />
                        <span className="text-sm font-medium">{option.label}</span>
                      </div>
                      <span className="text-xs text-muted-foreground">{option.desc}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* 生成按钮 */}
              <Button size="lg" onClick={handleGenerate} disabled={isGenerating} className="w-full">
                {isGenerating ? (
                  <>
                    <Loader2 className="mr-2 size-4 animate-spin" />
                    AI 生成中，请稍候...
                  </>
                ) : (
                  <>
                    <Mic className="mr-2 size-4" />
                    生成自我介绍稿
                  </>
                )}
              </Button>
            </div>
          </CardContent>
        </Card>
      ) : (
        <Card className="overflow-hidden">
          <div className="h-1 w-full bg-gradient-to-r from-purple-500 to-pink-600" />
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
                  {durationOptions.find((d) => d.value === duration)?.label || duration}
                </Badge>
                <Badge
                  variant="outline"
                  className="border-transparent bg-muted text-xs text-muted-foreground"
                >
                  约 {estimatedWords} 字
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
    </div>
  )
}
