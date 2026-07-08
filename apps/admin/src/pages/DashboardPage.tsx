import { useEffect, useState } from 'react'
import { toast } from 'sonner'
import { Users, MessageSquare, FileText, BookOpen, TrendingUp, Activity, Clock, Zap } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { StatCard, LineChart, PieChart, BarChart } from '@/components/charts'
import {
  getDashboardSummary,
  getUserGrowth,
  getPositionDistribution,
  getScoreDistribution,
  type DashboardSummary,
  type UserGrowthResponse,
  type PositionDistributionItem,
  type ScoreDistributionResponse,
} from '@/services/dashboard'

const statCards = [
  {
    title: '用户总数',
    key: 'total_users' as const,
    trendKey: 'week_growth_users' as const,
    icon: Users,
    color: 'blue' as const,
  },
  {
    title: '面试总次数',
    key: 'total_interviews' as const,
    trendKey: 'week_growth_interviews' as const,
    icon: MessageSquare,
    color: 'green' as const,
  },
  {
    title: '简历总数',
    key: 'total_resumes' as const,
    trendKey: null,
    icon: FileText,
    color: 'purple' as const,
  },
  {
    title: '文章总数',
    key: 'total_articles' as const,
    trendKey: null,
    icon: BookOpen,
    color: 'orange' as const,
  },
]

const trendCards = [
  {
    title: '今日新增用户',
    key: 'today_new_users' as const,
    icon: TrendingUp,
    suffix: '人',
  },
  {
    title: '今日面试次数',
    key: 'today_interviews' as const,
    icon: Activity,
    suffix: '次',
  },
  {
    title: '7日活跃用户',
    key: 'active_users_7d' as const,
    icon: Zap,
    suffix: '人',
  },
  {
    title: '平均面试时长',
    key: 'avg_interview_duration' as const,
    icon: Clock,
    suffix: '分钟',
  },
]

export default function DashboardPage() {
  const [data, setData] = useState<DashboardSummary | null>(null)
  const [userGrowth, setUserGrowth] = useState<UserGrowthResponse | null>(null)
  const [positionDist, setPositionDist] = useState<PositionDistributionItem[]>([])
  const [scoreDist, setScoreDist] = useState<ScoreDistributionResponse | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    loadAllData()
  }, [])

  async function loadAllData() {
    try {
      setLoading(true)
      const [summary, growth, positions, scores] = await Promise.all([
        getDashboardSummary(),
        getUserGrowth(7),
        getPositionDistribution(),
        getScoreDistribution(),
      ])
      setData(summary)
      setUserGrowth(growth)
      setPositionDist(positions)
      setScoreDist(scores)
    } catch (err) {
      const message = err instanceof Error ? err.message : '加载失败'
      toast.error(message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">数据看板</h1>
        <p className="text-muted-foreground mt-1">查看系统核心数据概览</p>
      </div>

      {/* 核心指标 */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {statCards.map((card) => {
          const Icon = card.icon
          const value = data?.[card.key] ?? 0
          const trendValue = card.trendKey ? data?.[card.trendKey] ?? 0 : null

          return (
            <StatCard
              key={card.key}
              title={card.title}
              value={loading ? 0 : value}
              icon={<Icon className="w-6 h-6" />}
              color={card.color}
              trend={
                trendValue !== null
                  ? {
                      value: trendValue,
                      isUp: trendValue >= 0,
                      label: '较上周',
                    }
                  : undefined
              }
            />
          )
        })}
      </div>

      {/* 趋势指标 */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {trendCards.map((card) => {
          const Icon = card.icon
          const value = data?.[card.key] ?? 0

          return (
            <Card key={card.key}>
              <CardContent className="p-6">
                <div className="flex items-center gap-4">
                  <div className="p-2 rounded-lg bg-secondary">
                    <Icon className="w-5 h-5 text-muted-foreground" />
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">{card.title}</p>
                    <p className="text-xl font-semibold mt-1">
                      {loading ? '...' : value.toLocaleString()} {card.suffix}
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          )
        })}
      </div>

      {/* 图表区域 - 第一行 */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">用户增长趋势</CardTitle>
          </CardHeader>
          <CardContent>
            <LineChart
              data={userGrowth ?? { xAxis: [], series: [] }}
              height={260}
              smooth
              areaStyle
              loading={loading}
            />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">岗位分布</CardTitle>
          </CardHeader>
          <CardContent>
            <PieChart
              data={positionDist}
              type="doughnut"
              height={260}
              loading={loading}
            />
          </CardContent>
        </Card>
      </div>

      {/* 图表区域 - 第二行 */}
      <div className="grid grid-cols-1 gap-6">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">面试得分分布</CardTitle>
          </CardHeader>
          <CardContent>
            <BarChart
              data={scoreDist ?? { xAxis: [], series: [] }}
              height={280}
              yAxisName="人数"
              loading={loading}
            />
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
