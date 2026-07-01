/**
 * 职业测评主页（/assessment）
 *
 * 功能：
 *  - 两种测评入口卡片（霍兰德/MBTI）
 *  - 历史记录列表
 *  - 未完成的测评显示"继续作答"按钮
 */
import { useCallback, useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { CompassIcon, SparklesIcon, UserIcon, ClockIcon, PlayIcon } from 'lucide-react'
import { toast } from 'sonner'

import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { AssessmentHistoryList } from '@/components/assessment/AssessmentHistoryList'
import { getAssessmentList } from '@/services/assessmentService'
import type { AssessmentListItem, AssessmentType } from '@/types/assessment'
import { cn } from '@/lib/utils'

/** 测评类型配置 */
const ASSESSMENT_CARDS: Array<{
  type: AssessmentType
  title: string
  description: string
  icon: React.ReactNode
  gradient: string
  duration: string
  questions: string
}> = [
  {
    type: 'holland',
    title: '霍兰德职业兴趣测评',
    description: '发现你的职业兴趣类型，找到最适合你的职业方向',
    icon: <CompassIcon className="size-6" />,
    gradient: 'from-emerald-500 to-teal-500',
    duration: '约 5-10 分钟',
    questions: '60 道题',
  },
  {
    type: 'mbti',
    title: 'MBTI 性格类型测评',
    description: '了解你的性格类型，发挥优势，提升职场竞争力',
    icon: <UserIcon className="size-6" />,
    gradient: 'from-violet-500 to-purple-500',
    duration: '约 10-15 分钟',
    questions: '93 道题',
  },
]

export function AssessmentHomePage() {
  const navigate = useNavigate()
  const [history, setHistory] = useState<AssessmentListItem[]>([])
  const [isLoading, setIsLoading] = useState(true)

  const loadHistory = useCallback(async () => {
    try {
      setIsLoading(true)
      const data = await getAssessmentList()
      setHistory(data)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : '加载历史记录失败')
    } finally {
      setIsLoading(false)
    }
  }, [])

  useEffect(() => {
    void loadHistory()
  }, [loadHistory])

  function handleStart(type: AssessmentType) {
    navigate(`/assessment/${type}`)
  }

  const inProgressList = history.filter((item) => item.status === 'in_progress')

  return (
    <div className="mx-auto w-full max-w-4xl space-y-8" data-role="assessment-home">
      {/* 页面标题 */}
      <div className="space-y-2 text-center sm:text-left">
        <div className="flex items-center justify-center gap-2 sm:justify-start">
          <div className="flex size-10 items-center justify-center rounded-xl bg-gradient-to-br from-accent to-primary text-white shadow-md">
            <SparklesIcon className="size-5" />
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">职业测评</h1>
        </div>
        <p className="text-sm text-muted-foreground">
          通过专业测评，了解你的职业兴趣与性格特质，发现最适合你的职业方向
        </p>
      </div>

      {/* 进行中的测评 */}
      {inProgressList.length > 0 && (
        <div className="space-y-3" data-role="in-progress-section">
          <div className="flex items-center gap-2">
            <ClockIcon className="size-4 text-amber-500" />
            <h2 className="text-sm font-medium text-foreground">继续作答</h2>
          </div>
          <div className="space-y-3">
            {inProgressList.map((item) => (
              <Card
                key={item.id}
                className="overflow-hidden border-amber-200/50 bg-amber-50/50 dark:border-amber-900/30 dark:bg-amber-950/20"
                data-role="in-progress-card"
              >
                <CardContent className="p-4">
                  <div className="flex items-center gap-4">
                    <div
                      className={cn(
                        'flex size-12 flex-shrink-0 items-center justify-center rounded-xl bg-gradient-to-br text-white shadow-md',
                        item.type === 'holland'
                          ? 'from-emerald-500 to-teal-500'
                          : 'from-violet-500 to-purple-500',
                      )}
                    >
                      {item.type === 'holland' ? (
                        <CompassIcon className="size-5" />
                      ) : (
                        <UserIcon className="size-5" />
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <h3 className="truncate text-sm font-medium text-foreground">
                          {item.type === 'holland' ? '霍兰德职业兴趣测评' : 'MBTI 性格类型测评'}
                        </h3>
                        <Badge variant="secondary" className="flex-shrink-0 text-[10px]">
                          进行中
                        </Badge>
                      </div>
                      <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-amber-200/50 dark:bg-amber-900/30">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-amber-500 to-orange-500"
                          style={{ width: `${item.progress}%` }}
                        />
                      </div>
                      <p className="mt-1 text-xs text-muted-foreground">已完成 {item.progress}%</p>
                    </div>
                    <Button
                      size="sm"
                      onClick={() => navigate(`/assessment/${item.type}`)}
                      className="flex-shrink-0 gap-1.5"
                    >
                      <PlayIcon className="size-3.5" />
                      继续
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      )}

      {/* 测评入口卡片 */}
      <div className="space-y-3" data-role="assessment-entries">
        <h2 className="text-sm font-medium text-foreground">开始测评</h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {ASSESSMENT_CARDS.map((card) => (
            <Card
              key={card.type}
              className="group overflow-hidden transition-all duration-300 hover:shadow-lg hover:-translate-y-0.5"
              data-role="assessment-entry-card"
              data-type={card.type}
            >
              <CardContent className="p-0">
                <div className={cn('h-1.5 w-full bg-gradient-to-r', card.gradient)} />
                <div className="p-5">
                  <div className="flex items-start gap-4">
                    <div
                      className={cn(
                        'flex size-12 flex-shrink-0 items-center justify-center rounded-xl bg-gradient-to-br text-white shadow-md transition-transform duration-300 group-hover:scale-110',
                        card.gradient,
                      )}
                    >
                      {card.icon}
                    </div>
                    <div className="min-w-0 flex-1">
                      <h3 className="text-base font-semibold text-foreground">{card.title}</h3>
                      <p className="mt-1 text-xs text-muted-foreground line-clamp-2">
                        {card.description}
                      </p>
                    </div>
                  </div>

                  <div className="mt-4 flex items-center justify-between">
                    <div className="flex items-center gap-3 text-xs text-muted-foreground">
                      <span className="flex items-center gap-1">
                        <ClockIcon className="size-3" />
                        {card.duration}
                      </span>
                      <span>{card.questions}</span>
                    </div>
                    <Button size="sm" onClick={() => handleStart(card.type)} className="gap-1.5">
                      开始测评
                      <PlayIcon className="size-3.5" />
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>

      {/* 历史记录 */}
      <div className="space-y-3" data-role="history-section">
        <h2 className="text-sm font-medium text-foreground">测评记录</h2>
        <AssessmentHistoryList items={history} isLoading={isLoading} />
      </div>
    </div>
  )
}
