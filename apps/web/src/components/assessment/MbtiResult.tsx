/**
 * MbtiResult MBTI结果组件
 *
 * 功能：
 *  - 4字母类型大卡片
 *  - 4维度百分比条
 *  - 每个维度显示左右两极的得分和占比
 */
import { SparklesIcon } from 'lucide-react'

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { cn } from '@/lib/utils'
import type { MbtiDimensionPole, MbtiScores } from '@/types/assessment'

interface MbtiResultProps {
  scores: MbtiScores
  mbtiType?: string
}

/** MBTI 维度中文名称映射 */
const DIMENSION_NAMES: Record<string, { left: string; right: string }> = {
  EI: { left: '外向', right: '内向' },
  SN: { left: '实感', right: '直觉' },
  TF: { left: '思考', right: '情感' },
  JP: { left: '判断', right: '感知' },
}

/** MBTI 类型描述 */
const MBTI_DESCRIPTIONS: Record<string, string> = {
  INTJ: '建筑师 - 富有想象力和战略性的思想家',
  INTP: '逻辑学家 - 具有创造力的发明家',
  ENTJ: '指挥官 - 大胆、富有想象力且意志强大的领导者',
  ENTP: '辩论家 - 聪明好奇的思想者',
  INFJ: '提倡者 - 安静而神秘，同时鼓舞人心且不知疲倦的理想主义者',
  INFP: '调停者 - 诗意、善良的利他主义者',
  ENFJ: '主人公 - 富有魅力且鼓舞人心的领导者',
  ENFP: '竞选者 - 热情、有创造力、社交自由的人',
  ISTJ: '物流师 - 实际且注重事实的个人',
  ISFJ: '守卫者 - 非常专注而温暖的守护者',
  ESTJ: '总经理 - 出色的管理者',
  ESFJ: '执政官 - 极有同情心、爱社交的人',
  ISTP: '鉴赏家 - 大胆而实际的实验家',
  ISFP: '探险家 - 灵活有魅力的艺术家',
  ESTP: '企业家 - 聪明、精力充沛且善于感知的人',
  ESFP: '表演者 - 自发的、精力充沛的表演者',
}

/** 计算 MBTI 4 字母类型 */
function computeMbtiType(scores: MbtiScores): string {
  const e = scores.EI.left_score >= scores.EI.right_score ? 'E' : 'I'
  const s = scores.SN.left_score >= scores.SN.right_score ? 'S' : 'N'
  const t = scores.TF.left_score >= scores.TF.right_score ? 'T' : 'F'
  const j = scores.JP.left_score >= scores.JP.right_score ? 'J' : 'P'
  return e + s + t + j
}

/** 维度数据数组 */
const DIMENSION_KEYS: Array<keyof MbtiScores> = ['EI', 'SN', 'TF', 'JP']

/** MBTI 维度颜色 */
const DIMENSION_COLORS: Record<string, { left: string; right: string }> = {
  EI: { left: 'from-amber-500 to-orange-500', right: 'from-blue-500 to-indigo-500' },
  SN: { left: 'from-green-500 to-emerald-500', right: 'from-purple-500 to-violet-500' },
  TF: { left: 'from-slate-500 to-gray-500', right: 'from-rose-500 to-pink-500' },
  JP: { left: 'from-cyan-500 to-teal-500', right: 'from-yellow-500 to-amber-500' },
}

export function MbtiResult({ scores, mbtiType }: MbtiResultProps) {
  const type = mbtiType || computeMbtiType(scores)
  const description = MBTI_DESCRIPTIONS[type] || '独特的性格类型'

  return (
    <div className="space-y-6" data-role="mbti-result">
      {/* 4字母类型大卡片 */}
      <Card className="overflow-hidden" data-role="mbti-type-card">
        <div
          className="h-1.5 w-full bg-gradient-to-r from-accent via-primary to-accent"
          aria-hidden="true"
        />
        <CardHeader className="pb-2">
          <CardTitle className="flex items-center gap-2 text-lg">
            <SparklesIcon className="size-5 text-accent" />
            MBTI 性格类型
          </CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col items-center gap-4 pt-4">
          <div className="relative flex items-center justify-center" data-role="mbti-type-display">
            <div
              className="absolute inset-0 bg-gradient-to-br from-accent/20 to-primary/20 blur-3xl rounded-full"
              aria-hidden="true"
            />
            <div className="relative flex items-center gap-1 sm:gap-2">
              {type.split('').map((letter, idx) => (
                <div
                  key={idx}
                  className="flex size-14 items-center justify-center rounded-2xl bg-gradient-to-br from-accent to-primary text-3xl font-bold text-white shadow-xl sm:size-20 sm:text-5xl"
                  style={{ animationDelay: `${idx * 150}ms` }}
                >
                  {letter}
                </div>
              ))}
            </div>
          </div>
          <div className="text-center">
            <p className="text-base font-semibold text-foreground">{description}</p>
            <p className="mt-1 text-xs text-muted-foreground">你的 MBTI 人格类型</p>
          </div>
        </CardContent>
      </Card>

      {/* 4维度百分比条 */}
      <Card data-role="mbti-dimensions-card">
        <CardHeader className="pb-2">
          <CardTitle className="flex items-center gap-2 text-lg">四维度偏好分析</CardTitle>
        </CardHeader>
        <CardContent className="pt-4">
          <div className="space-y-6">
            {DIMENSION_KEYS.map((dimKey) => {
              const dim = scores[dimKey]
              const total = dim.left_score + dim.right_score
              const leftPercent = total > 0 ? (dim.left_score / total) * 100 : 50
              const rightPercent = total > 0 ? (dim.right_score / total) * 100 : 50
              const names = DIMENSION_NAMES[dimKey]
              const colors = DIMENSION_COLORS[dimKey]

              return (
                <div
                  key={dimKey}
                  className="space-y-2"
                  data-role="mbti-dimension-item"
                  data-dimension={dimKey}
                >
                  {/* 维度标题和得分 */}
                  <div className="flex items-center justify-between text-sm">
                    <div className="flex items-center gap-2">
                      <span
                        className={cn(
                          'flex size-6 items-center justify-center rounded-md text-xs font-bold text-white bg-gradient-to-br',
                          colors.left,
                        )}
                      >
                        {dim.left}
                      </span>
                      <span className="font-medium text-foreground">{names.left}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs text-muted-foreground">
                        {dim.left_score} 题 ({Math.round(leftPercent)}%)
                      </span>
                      <span className="text-xs text-muted-foreground">vs</span>
                      <span className="text-xs text-muted-foreground">
                        {dim.right_score} 题 ({Math.round(rightPercent)}%)
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="font-medium text-foreground">{names.right}</span>
                      <span
                        className={cn(
                          'flex size-6 items-center justify-center rounded-md text-xs font-bold text-white bg-gradient-to-br',
                          colors.right,
                        )}
                      >
                        {dim.right}
                      </span>
                    </div>
                  </div>

                  {/* 百分比条 */}
                  <div
                    className="relative h-4 w-full overflow-hidden rounded-full bg-muted"
                    role="progressbar"
                    aria-valuenow={Math.round(leftPercent)}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-label={`${names.left} vs ${names.right} 偏好`}
                  >
                    <div
                      className={cn(
                        'absolute left-0 top-0 h-full bg-gradient-to-r transition-all duration-700 ease-out',
                        colors.left,
                      )}
                      style={{ width: `${leftPercent}%` }}
                    />
                    <div
                      className={cn(
                        'absolute right-0 top-0 h-full bg-gradient-to-l transition-all duration-700 ease-out',
                        colors.right,
                      )}
                      style={{ width: `${rightPercent}%` }}
                    />
                    {/* 中间分隔线 */}
                    <div className="absolute left-1/2 top-0 h-full w-0.5 -translate-x-1/2 bg-white/30" />
                  </div>

                  {/* 偏好说明 */}
                  <div className="flex justify-between text-xs text-muted-foreground">
                    <span>{leftPercent >= 50 ? '← 偏好左侧' : ''}</span>
                    <span>{rightPercent > 50 ? '偏好右侧 →' : ''}</span>
                  </div>
                </div>
              )
            })}
          </div>
        </CardContent>
      </Card>

      {/* 维度说明卡片 */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2" data-role="mbti-dimension-legend">
        {DIMENSION_KEYS.map((dimKey) => {
          const names = DIMENSION_NAMES[dimKey]
          const dim = scores[dimKey]
          const dominant: MbtiDimensionPole =
            dim.left_score >= dim.right_score ? dim.left : dim.right
          const dominantName = dim.left_score >= dim.right_score ? names.left : names.right

          return (
            <div
              key={dimKey}
              className="rounded-xl border border-border/60 bg-card p-3"
              data-role="mbti-dimension-legend-item"
            >
              <div className="flex items-center gap-2">
                <span className="text-sm font-bold text-accent">{dimKey}</span>
                <span className="text-xs text-muted-foreground">
                  主导：
                  <span className="font-medium text-foreground">
                    {dominant} ({dominantName})
                  </span>
                </span>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
