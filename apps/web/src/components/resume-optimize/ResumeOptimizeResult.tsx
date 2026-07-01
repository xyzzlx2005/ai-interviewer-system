import { Sparkles, ArrowRight, Check, AlertTriangle } from 'lucide-react'
import { useMemo } from 'react'

import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { cn } from '@/lib/utils'
import { diffChars, diffStats } from '@/utils/diff'
import type { ImprovementItem, OptimizedContent } from '@/types/resume-optimize'

interface ResumeOptimizeResultProps {
  optimizeType: string
  isAiGenerated: boolean
  optimizedContent: OptimizedContent
  improvements: ImprovementItem[]
  overallSuggestions: string[]
}

// 简历字段显示名称映射
const FIELD_LABELS: Record<string, string> = {
  education: '教育经历',
  skills: '技能清单',
  project_exp: '项目经验',
  awards: '奖项荣誉',
}

// 改进类型显示名称
const IMPROVEMENT_TYPE_LABELS: Record<string, string> = {
  quantification: '量化描述',
  structure: '结构优化',
  wording: '表达优化',
  keyword: '关键词增强',
}

// 改进类型颜色
const IMPROVEMENT_TYPE_COLORS: Record<string, string> = {
  quantification: 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400',
  structure: 'bg-blue-500/15 text-blue-600 dark:text-blue-400',
  wording: 'bg-purple-500/15 text-purple-600 dark:text-purple-400',
  keyword: 'bg-amber-500/15 text-amber-600 dark:text-amber-400',
}

export function ResumeOptimizeResult({
  optimizeType,
  isAiGenerated,
  optimizedContent,
  improvements,
  overallSuggestions,
}: ResumeOptimizeResultProps) {
  // 计算每个改进项的 diff 片段
  const improvementDiffs = useMemo(() => {
    return improvements.map((item) => ({
      ...item,
      diffSegments: diffChars(item.original_text, item.optimized_text),
      stats: diffStats(diffChars(item.original_text, item.optimized_text)),
    }))
  }, [improvements])

  // 按字段分组
  const groupedImprovements = useMemo(() => {
    const groups: Record<string, typeof improvementDiffs> = {}
    for (const item of improvementDiffs) {
      if (!groups[item.section]) {
        groups[item.section] = []
      }
      groups[item.section].push(item)
    }
    return groups
  }, [improvementDiffs])

  return (
    <div className="flex flex-col gap-6">
      {/* 结果概览 */}
      <Card
        className={cn(
          'overflow-hidden border',
          isAiGenerated ? 'border-accent/30' : 'border-amber-500/30',
        )}
      >
        <div
          className={cn(
            'h-1 w-full',
            isAiGenerated
              ? 'bg-gradient-to-r from-accent to-indigo-500'
              : 'bg-gradient-to-r from-amber-400 to-orange-500',
          )}
          aria-hidden="true"
        />
        <CardContent className="pt-5">
          <div className="flex items-start gap-4">
            <div
              className={cn(
                'flex size-12 shrink-0 items-center justify-center rounded-xl shadow-md',
                isAiGenerated
                  ? 'bg-brand-gradient shadow-accent/20'
                  : 'bg-gradient-to-br from-amber-400 to-orange-500 shadow-orange-500/20',
              )}
            >
              <Sparkles className="size-6 text-white" />
            </div>
            <div className="flex flex-1 flex-col gap-2">
              <div className="flex items-center gap-2">
                <h3 className="text-lg font-semibold">
                  {isAiGenerated ? 'AI 智能优化完成' : '模板优化建议'}
                </h3>
                <Badge
                  variant="outline"
                  className={cn(
                    'border-transparent text-xs',
                    isAiGenerated
                      ? 'bg-accent/10 text-accent'
                      : 'bg-amber-500/10 text-amber-600 dark:text-amber-400',
                  )}
                >
                  {isAiGenerated ? 'AI 生成' : '规则模板'}
                </Badge>
              </div>
              <p className="text-sm text-muted-foreground">
                {isAiGenerated
                  ? '已基于你的简历内容和目标岗位要求进行智能优化'
                  : 'AI 服务暂不可用，以下是基于规则模板的优化建议'}
              </p>
              <div className="flex flex-wrap gap-4 pt-2">
                <div className="flex items-center gap-1.5 text-sm">
                  <Check className="size-4 text-emerald-500" />
                  <span className="text-muted-foreground">
                    优化项：
                    <span className="font-medium text-foreground">{improvements.length}</span>
                  </span>
                </div>
                <div className="flex items-center gap-1.5 text-sm">
                  <Check className="size-4 text-emerald-500" />
                  <span className="text-muted-foreground">
                    优化类型：
                    <span className="font-medium text-foreground">
                      {optimizeType === 'full'
                        ? '全面优化'
                        : optimizeType === 'skills'
                          ? '仅技能'
                          : '仅项目'}
                    </span>
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* 优化字段概览 */}
          <div className="mt-5 flex flex-wrap gap-2">
            {Object.entries(optimizedContent).map(([key, value]) =>
              value ? (
                <Badge
                  key={key}
                  variant="outline"
                  className="border-emerald-500/20 bg-emerald-500/5 text-emerald-600 dark:text-emerald-400"
                >
                  {FIELD_LABELS[key] || key} 已优化
                </Badge>
              ) : null,
            )}
          </div>
        </CardContent>
      </Card>

      {/* 逐段改进点 */}
      {improvements.length > 0 && (
        <div className="flex flex-col gap-4">
          <h3 className="text-base font-semibold">逐段改进点</h3>
          {Object.entries(groupedImprovements).map(([section, items]) => (
            <Card key={section}>
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-medium text-muted-foreground">
                  {FIELD_LABELS[section] || section}
                </CardTitle>
              </CardHeader>
              <CardContent className="pt-0">
                <div className="flex flex-col gap-4">
                  {items.map((item, idx) => (
                    <div
                      key={idx}
                      className="flex flex-col gap-3 rounded-xl border bg-muted/30 p-4"
                    >
                      <div className="flex items-center justify-between">
                        <Badge
                          variant="outline"
                          className={cn(
                            'border-transparent text-xs',
                            IMPROVEMENT_TYPE_COLORS[item.improvement_type] ||
                              'bg-muted text-muted-foreground',
                          )}
                        >
                          {IMPROVEMENT_TYPE_LABELS[item.improvement_type] || item.improvement_type}
                        </Badge>
                        <span className="text-xs text-muted-foreground">
                          +{item.stats.added} 字 / -{item.stats.removed} 字
                        </span>
                      </div>

                      <div className="flex flex-col gap-2">
                        <div className="flex items-center gap-2 text-xs">
                          <span className="text-rose-500 font-medium">原文</span>
                          <ArrowRight className="size-3 text-muted-foreground" />
                          <span className="text-emerald-500 font-medium">优化后</span>
                        </div>
                        <div className="flex flex-col gap-2 text-sm leading-relaxed">
                          {/* 原文（删除线样式） */}
                          <div className="rounded-lg bg-rose-500/5 p-3 text-rose-700 dark:text-rose-300">
                            {item.diffSegments.map((seg, segIdx) =>
                              seg.type === 'removed' ? (
                                <span key={segIdx} className="line-through opacity-70">
                                  {seg.value}
                                </span>
                              ) : seg.type === 'unchanged' ? (
                                <span key={segIdx} className="opacity-70">
                                  {seg.value}
                                </span>
                              ) : null,
                            )}
                          </div>
                          {/* 优化后 */}
                          <div className="rounded-lg bg-emerald-500/5 p-3 text-emerald-700 dark:text-emerald-300">
                            {item.diffSegments.map((seg, segIdx) =>
                              seg.type === 'added' ? (
                                <span key={segIdx} className="bg-emerald-500/20 font-medium">
                                  {seg.value}
                                </span>
                              ) : seg.type === 'unchanged' ? (
                                <span key={segIdx} className="opacity-70">
                                  {seg.value}
                                </span>
                              ) : null,
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-start gap-2 rounded-lg bg-muted/50 p-3">
                        <AlertTriangle className="size-4 shrink-0 text-amber-500 mt-0.5" />
                        <p className="text-xs text-muted-foreground">{item.reason}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* 总体建议 */}
      {overallSuggestions.length > 0 && (
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base font-semibold">总体改进建议</CardTitle>
          </CardHeader>
          <CardContent className="pt-0">
            <ul className="flex flex-col gap-2">
              {overallSuggestions.map((suggestion, idx) => (
                <li key={idx} className="flex items-start gap-3 text-sm">
                  <span className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full bg-accent/15 text-xs font-medium text-accent">
                    {idx + 1}
                  </span>
                  <span className="text-muted-foreground leading-relaxed">{suggestion}</span>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
