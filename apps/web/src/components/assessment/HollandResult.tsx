/**
 * HollandResult 霍兰德结果组件
 *
 * 功能：
 *  - 6维度柱状图（纯CSS/SVG，不引入图表库）
 *  - 3字母代码徽章
 *  - 显示各维度得分（10-50分），从高到低排序
 */
import { AwardIcon } from 'lucide-react'

import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { cn } from '@/lib/utils'
import type { HollandScores } from '@/types/assessment'

interface HollandResultProps {
  scores: HollandScores
  hollandCode?: string
}

/** 维度中文名称映射 */
const DIMENSION_NAMES: Record<keyof HollandScores, string> = {
  R: '现实型',
  I: '研究型',
  A: '艺术型',
  S: '社会型',
  E: '企业型',
  C: '常规型',
}

/** 维度颜色映射 */
const DIMENSION_COLORS: Record<keyof HollandScores, string> = {
  R: 'from-red-500 to-orange-500',
  I: 'from-blue-500 to-cyan-500',
  A: 'from-purple-500 to-pink-500',
  S: 'from-green-500 to-emerald-500',
  E: 'from-amber-500 to-yellow-500',
  C: 'from-slate-500 to-gray-500',
}

/** 维度描述 */
const DIMENSION_DESCRIPTIONS: Record<keyof HollandScores, string> = {
  R: '喜欢动手操作、机械、工具相关工作',
  I: '喜欢研究、分析、探索理论问题',
  A: '喜欢创意、艺术、设计与表达',
  S: '喜欢帮助他人、教育、社会服务',
  E: '喜欢领导、管理、说服与商业',
  C: '喜欢整理、规章、事务性工作',
}

/** 计算霍兰德 3 字母代码 */
function computeHollandCode(scores: HollandScores): string {
  const entries = Object.entries(scores) as [keyof HollandScores, number][]
  entries.sort((a, b) => b[1] - a[1])
  return entries
    .slice(0, 3)
    .map(([key]) => key)
    .join('')
}

/** 按得分从高到低排序的维度数组 */
function getSortedDimensions(
  scores: HollandScores,
): Array<{ key: keyof HollandScores; score: number }> {
  const entries = Object.entries(scores) as [keyof HollandScores, number][]
  entries.sort((a, b) => b[1] - a[1])
  return entries.map(([key, score]) => ({ key, score }))
}

export function HollandResult({ scores, hollandCode }: HollandResultProps) {
  const code = hollandCode || computeHollandCode(scores)
  const sorted = getSortedDimensions(scores)
  const maxScore = Math.max(...Object.values(scores), 50)

  return (
    <div className="space-y-6" data-role="holland-result">
      {/* 3字母代码徽章卡片 */}
      <Card className="overflow-hidden" data-role="holland-code-card">
        <div className="h-1.5 w-full bg-gradient-to-r from-accent to-primary" aria-hidden="true" />
        <CardHeader className="pb-2">
          <CardTitle className="flex items-center gap-2 text-lg">
            <AwardIcon className="size-5 text-accent" />
            霍兰德职业兴趣代码
          </CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col items-center gap-4 pt-4">
          <div className="flex items-center gap-2" data-role="holland-code-badge">
            {code.split('').map((letter, idx) => (
              <div
                key={idx}
                className={cn(
                  'flex size-14 items-center justify-center rounded-xl text-2xl font-bold text-white shadow-lg sm:size-16 sm:text-3xl',
                  'bg-gradient-to-br',
                  DIMENSION_COLORS[letter as keyof HollandScores],
                )}
                style={{ animationDelay: `${idx * 100}ms` }}
              >
                {letter}
              </div>
            ))}
          </div>
          <div className="text-center">
            <p className="text-sm font-medium text-foreground">
              {code
                .split('')
                .map((l) => DIMENSION_NAMES[l as keyof HollandScores])
                .join(' · ')}
            </p>
            <p className="mt-1 text-xs text-muted-foreground">你的主导职业兴趣类型</p>
          </div>
        </CardContent>
      </Card>

      {/* 6维度柱状图 */}
      <Card data-role="holland-chart-card">
        <CardHeader className="pb-2">
          <CardTitle className="flex items-center gap-2 text-lg">六维度得分分布</CardTitle>
        </CardHeader>
        <CardContent className="pt-4">
          <div className="space-y-4">
            {sorted.map(({ key, score }) => {
              const percentage = (score / maxScore) * 100
              return (
                <div
                  key={key}
                  className="space-y-1.5"
                  data-role="holland-dimension-item"
                  data-dimension={key}
                  data-score={score}
                >
                  <div className="flex items-center justify-between text-sm">
                    <div className="flex items-center gap-2">
                      <span
                        className={cn(
                          'flex size-6 items-center justify-center rounded-md text-xs font-bold text-white',
                          'bg-gradient-to-br',
                          DIMENSION_COLORS[key],
                        )}
                      >
                        {key}
                      </span>
                      <span className="font-medium text-foreground">{DIMENSION_NAMES[key]}</span>
                    </div>
                    <span className="font-semibold text-foreground">{score} 分</span>
                  </div>
                  <div
                    className="h-3 w-full overflow-hidden rounded-full bg-muted"
                    role="progressbar"
                    aria-valuenow={score}
                    aria-valuemin={0}
                    aria-valuemax={50}
                    aria-label={`${DIMENSION_NAMES[key]}得分`}
                  >
                    <div
                      className={cn(
                        'h-full rounded-full bg-gradient-to-r transition-all duration-700 ease-out',
                        DIMENSION_COLORS[key],
                      )}
                      style={{ width: `${percentage}%` }}
                    />
                  </div>
                  <p className="text-xs text-muted-foreground">{DIMENSION_DESCRIPTIONS[key]}</p>
                </div>
              )
            })}
          </div>
        </CardContent>
      </Card>

      {/* 排名徽章 */}
      <div className="grid grid-cols-3 gap-3" data-role="holland-ranking">
        {sorted.slice(0, 3).map(({ key, score }, idx) => (
          <Badge
            key={key}
            variant="outline"
            className="flex flex-col items-center gap-1 p-3 h-auto border-border/60"
          >
            <span className="text-xs text-muted-foreground">第 {idx + 1} 名</span>
            <span
              className={cn(
                'text-2xl font-bold bg-gradient-to-br bg-clip-text text-transparent',
                DIMENSION_COLORS[key],
              )}
            >
              {key}
            </span>
            <span className="text-xs text-foreground/80">{score} 分</span>
          </Badge>
        ))}
      </div>
    </div>
  )
}
