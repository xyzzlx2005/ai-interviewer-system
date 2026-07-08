import { useEffect, useState, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  TrendingUpIcon,
  DollarSignIcon,
  UsersIcon,
  ZapIcon,
  BarChart3Icon,
  PieChartIcon,
  ArrowUpRightIcon,
  ArrowDownRightIcon,
  MinusIcon,
  SparklesIcon,
  AlertTriangleIcon,
  RefreshCwIcon,
  ChevronDownIcon,
} from 'lucide-react'
import ReactECharts from 'echarts-for-react'

import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Skeleton } from '@/components/ui/skeleton'
import { Badge } from '@/components/ui/badge'
import {
  getIndustryOverview,
  getSalaryTrend,
  getDemandTrend,
  getSkillRanking,
  getIndustryAnalysis,
  getComparablePositions,
} from '@/services/industryService'
import { formatDateTime } from '@/lib/format'
import type {
  IndustryOverviewResponse,
  SalaryTrendResponse,
  DemandTrendResponse,
  SkillRankingResponse,
  IndustryAnalysisResponse,
  ComparablePositionItem,
} from '@/types/industry'
import { INDUSTRIES, CITIES, EXPERIENCE_LEVELS, PERIOD_TYPES } from '@/types/industry'

/**
 * 行业数据洞察首页
 *
 * 功能：
 * - 概览统计卡片
 * - 薪资趋势折线图
 * - 需求趋势柱状图
 * - 技能热度排行
 * - AI 行业分析
 * - 热门岗位排行
 */
export function IndustryPage() {
  const navigate = useNavigate()
  const [activeTab, setActiveTab] = useState('overview')
  const [industryCode, setIndustryCode] = useState('internet')
  const [positionCode, setPositionCode] = useState('frontend')
  const [cityCode, setCityCode] = useState('beijing')
  const [experienceLevel, setExperienceLevel] = useState('mid')
  const [periodType, setPeriodType] = useState('year')

  const [overview, setOverview] = useState<IndustryOverviewResponse | null>(null)
  const [salaryTrend, setSalaryTrend] = useState<SalaryTrendResponse | null>(null)
  const [demandTrend, setDemandTrend] = useState<DemandTrendResponse | null>(null)
  const [skillRanking, setSkillRanking] = useState<SkillRankingResponse | null>(null)
  const [analysis, setAnalysis] = useState<IndustryAnalysisResponse | null>(null)
  const [positions, setPositions] = useState<ComparablePositionItem[]>([])

  const [loading, setLoading] = useState(true)
  const [analysisLoading, setAnalysisLoading] = useState(false)

  const loadOverview = useCallback(async () => {
    try {
      setLoading(true)
      const [overviewData, salaryData, demandData, skillData, posData] = await Promise.all([
        getIndustryOverview({ industry_code: industryCode }),
        getSalaryTrend({
          industry_code: industryCode,
          position_code: positionCode,
          city_code: cityCode,
          experience_level: experienceLevel,
        }),
        getDemandTrend({
          industry_code: industryCode,
          position_code: positionCode,
          city_code: cityCode,
          period_type: periodType,
        }),
        getSkillRanking({ industry_code: industryCode, top_technical: 20, top_soft: 10 }),
        getComparablePositions({ industry_code: industryCode, city_code: cityCode }),
      ])
      setOverview(overviewData)
      setSalaryTrend(salaryData)
      setDemandTrend(demandData)
      setSkillRanking(skillData)
      setPositions(posData.items)
    } catch (err) {
      console.error('加载行业数据失败:', err)
    } finally {
      setLoading(false)
    }
  }, [industryCode, positionCode, cityCode, experienceLevel, periodType])

  const loadAnalysis = useCallback(async () => {
    try {
      setAnalysisLoading(true)
      const data = await getIndustryAnalysis({
        industry_code: industryCode,
        position_code: positionCode,
        city_code: cityCode,
      })
      setAnalysis(data)
    } catch (err) {
      console.error('加载行业分析失败:', err)
    } finally {
      setAnalysisLoading(false)
    }
  }, [industryCode, positionCode, cityCode])

  useEffect(() => {
    loadOverview()
  }, [loadOverview])

  useEffect(() => {
    if (activeTab === 'analysis') {
      loadAnalysis()
    }
  }, [activeTab, loadAnalysis])

  function handleIndustryChange(value: string) {
    setIndustryCode(value)
  }

  function handlePositionChange(value: string) {
    setPositionCode(value)
  }

  function handleCityChange(value: string) {
    setCityCode(value)
  }

  function handleExperienceChange(value: string) {
    setExperienceLevel(value)
  }

  function handlePeriodChange(value: string) {
    setPeriodType(value)
  }

  function handleGoToCompare() {
    navigate('/industry/compare')
  }

  // 薪资趋势图配置
  const salaryChartOption = salaryTrend
    ? {
        tooltip: { trigger: 'axis' },
        legend: { data: ['P25', 'P50(中位数)', 'P75', 'P90'], bottom: 0 },
        grid: { left: '3%', right: '4%', bottom: '15%', top: '10%', containLabel: true },
        xAxis: {
          type: 'category',
          boundaryGap: false,
          data: salaryTrend.data.map((d) => d.year),
        },
        yAxis: { type: 'value', name: '薪资(K/月)' },
        series: [
          {
            name: 'P25',
            type: 'line',
            smooth: true,
            data: salaryTrend.data.map((d) => d.p25),
            lineStyle: { type: 'dashed' },
            itemStyle: { color: '#94a3b8' },
          },
          {
            name: 'P50(中位数)',
            type: 'line',
            smooth: true,
            data: salaryTrend.data.map((d) => d.p50),
            lineStyle: { width: 3 },
            itemStyle: { color: '#3b82f6' },
            areaStyle: { opacity: 0.1 },
          },
          {
            name: 'P75',
            type: 'line',
            smooth: true,
            data: salaryTrend.data.map((d) => d.p75),
            lineStyle: { type: 'dashed' },
            itemStyle: { color: '#8b5cf6' },
          },
          {
            name: 'P90',
            type: 'line',
            smooth: true,
            data: salaryTrend.data.map((d) => d.p90),
            lineStyle: { type: 'dashed' },
            itemStyle: { color: '#ec4899' },
          },
        ],
      }
    : {}

  // 需求趋势图配置
  const demandChartOption = demandTrend
    ? {
        tooltip: { trigger: 'axis' },
        legend: { data: ['需求量', '供给量'], bottom: 0 },
        grid: { left: '3%', right: '4%', bottom: '15%', top: '10%', containLabel: true },
        xAxis: {
          type: 'category',
          data: demandTrend.data.map((d) => d.period),
        },
        yAxis: [
          { type: 'value', name: '人数', position: 'left' },
          { type: 'value', name: '供需比', position: 'right', min: 0, max: 3 },
        ],
        series: [
          {
            name: '需求量',
            type: 'bar',
            data: demandTrend.data.map((d) => d.demand_count),
            itemStyle: { color: '#3b82f6' },
          },
          {
            name: '供给量',
            type: 'bar',
            data: demandTrend.data.map((d) => d.supply_count),
            itemStyle: { color: '#94a3b8' },
          },
          {
            name: '供需比',
            type: 'line',
            yAxisIndex: 1,
            smooth: true,
            data: demandTrend.data.map((d) => d.demand_ratio),
            itemStyle: { color: '#f59e0b' },
            lineStyle: { width: 2 },
          },
        ],
      }
    : {}

  // 技能排行图配置
  const skillChartOption = skillRanking
    ? {
        tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' } },
        grid: { left: '3%', right: '8%', bottom: '3%', top: '3%', containLabel: true },
        xAxis: { type: 'value' },
        yAxis: {
          type: 'category',
          data: [...skillRanking.technical_skills.slice(0, 15)].reverse().map((s) => s.skill_name),
        },
        series: [
          {
            name: '热度指数',
            type: 'bar',
            data: [...skillRanking.technical_skills.slice(0, 15)]
              .reverse()
              .map((s) => s.heat_score),
            itemStyle: {
              color: {
                type: 'linear',
                x: 0,
                y: 0,
                x2: 1,
                y2: 0,
                colorStops: [
                  { offset: 0, color: '#60a5fa' },
                  { offset: 1, color: '#3b82f6' },
                ],
              },
              borderRadius: [0, 4, 4, 0],
            },
            label: {
              show: true,
              position: 'right',
              formatter: '{c}',
              fontSize: 11,
              color: '#64748b',
            },
          },
        ],
      }
    : {}

  function getGrowthIcon(yoy: number) {
    if (yoy > 5) return <ArrowUpRightIcon className="size-4 text-emerald-500" />
    if (yoy < -5) return <ArrowDownRightIcon className="size-4 text-rose-500" />
    return <MinusIcon className="size-4 text-slate-400" />
  }

  function getGrowthColor(yoy: number) {
    if (yoy > 5) return 'text-emerald-600'
    if (yoy < -5) return 'text-rose-600'
    return 'text-slate-500'
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8">
      {/* 页面标题区 */}
      <div className="mb-8">
        <div className="inline-flex items-center gap-2 rounded-full bg-primary/10 px-4 py-1.5 text-sm font-medium text-primary mb-4">
          <BarChart3Icon className="size-4" />
          行业洞察
        </div>
        <h1 className="text-3xl font-bold tracking-tight mb-2">行业数据与发展趋势</h1>
        <p className="text-muted-foreground max-w-2xl">
          实时追踪行业薪资水平、人才需求、技能热度等关键指标，AI
          深度分析行业发展趋势，助你做出更明智的职业决策。
        </p>
      </div>

      {/* 筛选器 */}
      <Card className="p-4 mb-6">
        <div className="flex flex-wrap items-center gap-4">
          <div className="flex items-center gap-2">
            <span className="text-sm text-muted-foreground whitespace-nowrap">行业：</span>
            <div className="relative">
              <select
                value={industryCode}
                onChange={(e) => handleIndustryChange(e.target.value)}
                className="w-[140px] appearance-none rounded-lg border border-input bg-background px-3 py-2 pr-10 text-sm text-foreground shadow-sm transition-colors focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20"
              >
                {INDUSTRIES.map((ind) => (
                  <option key={ind.code} value={ind.code}>
                    {ind.name}
                  </option>
                ))}
              </select>
              <ChevronDownIcon className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-sm text-muted-foreground whitespace-nowrap">岗位：</span>
            <div className="relative">
              <select
                value={positionCode}
                onChange={(e) => handlePositionChange(e.target.value)}
                className="w-[140px] appearance-none rounded-lg border border-input bg-background px-3 py-2 pr-10 text-sm text-foreground shadow-sm transition-colors focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20"
              >
                {positions.map((p) => (
                  <option key={p.position_code} value={p.position_code}>
                    {p.position_name}
                  </option>
                ))}
              </select>
              <ChevronDownIcon className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-sm text-muted-foreground whitespace-nowrap">城市：</span>
            <div className="relative">
              <select
                value={cityCode}
                onChange={(e) => handleCityChange(e.target.value)}
                className="w-[120px] appearance-none rounded-lg border border-input bg-background px-3 py-2 pr-10 text-sm text-foreground shadow-sm transition-colors focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20"
              >
                {CITIES.map((city) => (
                  <option key={city.code} value={city.code}>
                    {city.name}
                  </option>
                ))}
              </select>
              <ChevronDownIcon className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-sm text-muted-foreground whitespace-nowrap">经验：</span>
            <div className="relative">
              <select
                value={experienceLevel}
                onChange={(e) => handleExperienceChange(e.target.value)}
                className="w-[100px] appearance-none rounded-lg border border-input bg-background px-3 py-2 pr-10 text-sm text-foreground shadow-sm transition-colors focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20"
              >
                {EXPERIENCE_LEVELS.map((lvl) => (
                  <option key={lvl.code} value={lvl.code}>
                    {lvl.name}
                  </option>
                ))}
              </select>
              <ChevronDownIcon className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            </div>
          </div>
          <div className="ml-auto">
            <Button onClick={handleGoToCompare} variant="outline" className="gap-2">
              <PieChartIcon className="size-4" />
              岗位对比
            </Button>
          </div>
        </div>
      </Card>

      {/* Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
        <TabsList className="grid w-full grid-cols-5">
          <TabsTrigger value="overview" className="gap-2">
            <BarChart3Icon className="size-4" />
            概览
          </TabsTrigger>
          <TabsTrigger value="salary" className="gap-2">
            <DollarSignIcon className="size-4" />
            薪资趋势
          </TabsTrigger>
          <TabsTrigger value="demand" className="gap-2">
            <UsersIcon className="size-4" />
            需求趋势
          </TabsTrigger>
          <TabsTrigger value="skills" className="gap-2">
            <ZapIcon className="size-4" />
            技能排行
          </TabsTrigger>
          <TabsTrigger value="analysis" className="gap-2">
            <SparklesIcon className="size-4" />
            AI 分析
          </TabsTrigger>
        </TabsList>

        {/* 概览 Tab */}
        <TabsContent value="overview" className="space-y-6">
          {/* 统计卡片 */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {loading ? (
              Array.from({ length: 4 }).map((_, i) => (
                <Card key={i} className="p-5">
                  <Skeleton className="h-4 w-20 mb-3" />
                  <Skeleton className="h-8 w-28 mb-2" />
                  <Skeleton className="h-3 w-16" />
                </Card>
              ))
            ) : overview ? (
              <>
                <Card className="p-5">
                  <div className="text-sm text-muted-foreground mb-2 flex items-center gap-2">
                    <DollarSignIcon className="size-4 text-blue-500" />
                    平均薪资
                  </div>
                  <div className="text-2xl font-bold">{overview.stats.avg_salary.toFixed(0)}K</div>
                  <div
                    className={`text-sm mt-1 flex items-center gap-1 ${getGrowthColor(overview.stats.salary_yoy)}`}
                  >
                    {getGrowthIcon(overview.stats.salary_yoy)}
                    {overview.stats.salary_yoy > 0 ? '+' : ''}
                    {overview.stats.salary_yoy.toFixed(2)}% 同比
                  </div>
                </Card>
                <Card className="p-5">
                  <div className="text-sm text-muted-foreground mb-2 flex items-center gap-2">
                    <UsersIcon className="size-4 text-emerald-500" />
                    年度需求
                  </div>
                  <div className="text-2xl font-bold">
                    {(overview.stats.total_demand / 10000).toFixed(1)}万
                  </div>
                  <div
                    className={`text-sm mt-1 flex items-center gap-1 ${getGrowthColor(overview.stats.demand_yoy)}`}
                  >
                    {getGrowthIcon(overview.stats.demand_yoy)}
                    {overview.stats.demand_yoy > 0 ? '+' : ''}
                    {overview.stats.demand_yoy.toFixed(1)}% 同比
                  </div>
                </Card>
                <Card className="p-5">
                  <div className="text-sm text-muted-foreground mb-2 flex items-center gap-2">
                    <TrendingUpIcon className="size-4 text-amber-500" />
                    供需比
                  </div>
                  <div className="text-2xl font-bold">{overview.stats.demand_ratio.toFixed(2)}</div>
                  <div className="text-sm mt-1 text-slate-500">
                    {overview.stats.demand_ratio > 1 ? '人才紧缺' : '供大于求'}
                  </div>
                </Card>
                <Card className="p-5">
                  <div className="text-sm text-muted-foreground mb-2 flex items-center gap-2">
                    <ZapIcon className="size-4 text-purple-500" />
                    最热门岗位
                  </div>
                  <div className="text-xl font-bold">{overview.stats.hot_position}</div>
                  <div className="text-sm mt-1 text-slate-500">
                    最热技能：{overview.stats.hot_skill}
                  </div>
                </Card>
              </>
            ) : null}
          </div>

          {/* 图表行 */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card className="p-5">
              <div className="flex items-start justify-between mb-4">
                <div>
                  <h3 className="font-semibold">薪资趋势</h3>
                  <p className="text-xs text-muted-foreground mt-1">
                    P25/P50/P75/P90 表示薪资分位数，P50 即中位数
                  </p>
                </div>
              </div>
              {loading || !salaryTrend ? (
                <Skeleton className="h-[300px] w-full" />
              ) : (
                <ReactECharts option={salaryChartOption} style={{ height: 300 }} />
              )}
            </Card>
            <Card className="p-5">
              <div className="flex items-start justify-between mb-4">
                <div>
                  <h3 className="font-semibold">需求趋势</h3>
                  <p className="text-xs text-muted-foreground mt-1">
                    供需比 &gt; 1 表示人才紧缺，&lt; 1 表示供大于求
                  </p>
                </div>
              </div>
              {loading || !demandTrend ? (
                <Skeleton className="h-[300px] w-full" />
              ) : (
                <ReactECharts option={demandChartOption} style={{ height: 300 }} />
              )}
            </Card>
          </div>

          {/* 热门岗位 + 技能排行 */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <Card className="p-5 lg:col-span-2">
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-semibold">热门岗位 TOP 5</h3>
                <Button variant="ghost" size="sm" onClick={handleGoToCompare} className="text-sm">
                  查看对比 <ArrowUpRightIcon className="size-3 ml-1" />
                </Button>
              </div>
              {loading || !overview ? (
                <div className="space-y-3">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <Skeleton key={i} className="h-12 w-full" />
                  ))}
                </div>
              ) : (
                <div className="space-y-3">
                  {overview.hot_positions.map((pos, idx) => (
                    <div
                      key={pos.position_code}
                      className="flex items-center justify-between p-3 rounded-lg hover:bg-slate-50 transition-colors cursor-pointer"
                      onClick={() => setPositionCode(pos.position_code)}
                    >
                      <div className="flex items-center gap-3">
                        <div
                          className={`size-7 rounded-full flex items-center justify-center text-sm font-bold ${
                            idx === 0
                              ? 'bg-amber-100 text-amber-700'
                              : idx === 1
                                ? 'bg-slate-100 text-slate-600'
                                : idx === 2
                                  ? 'bg-orange-100 text-orange-700'
                                  : 'bg-slate-50 text-slate-500'
                          }`}
                        >
                          {idx + 1}
                        </div>
                        <div>
                          <div className="font-medium">{pos.position_name}</div>
                          <div className="text-sm text-muted-foreground">
                            需求量 {(pos.demand_count / 10000).toFixed(1)}万
                          </div>
                        </div>
                      </div>
                      <div
                        className={`text-sm flex items-center gap-1 ${getGrowthColor(pos.yoy_growth)}`}
                      >
                        {getGrowthIcon(pos.yoy_growth)}
                        {pos.yoy_growth > 0 ? '+' : ''}
                        {pos.yoy_growth.toFixed(1)}%
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </Card>

            <Card className="p-5">
              <h3 className="font-semibold mb-4">热门技能 TOP 10</h3>
              {loading || !skillRanking ? (
                <div className="space-y-2">
                  {Array.from({ length: 10 }).map((_, i) => (
                    <Skeleton key={i} className="h-8 w-full" />
                  ))}
                </div>
              ) : (
                <div className="space-y-2">
                  {skillRanking.technical_skills.slice(0, 10).map((skill) => (
                    <div key={skill.skill_name} className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="text-xs text-slate-400 w-5">{skill.rank}</span>
                        <span className="text-sm">{skill.skill_name}</span>
                      </div>
                      <Badge
                        variant={skill.yoy_growth > 0 ? 'default' : 'secondary'}
                        className="text-xs"
                      >
                        {skill.yoy_growth > 0 ? '+' : ''}
                        {skill.yoy_growth.toFixed(0)}%
                      </Badge>
                    </div>
                  ))}
                </div>
              )}
            </Card>
          </div>

          {/* 数据声明 */}
          {overview?.data_disclaimer && (
            <div className="mt-4 p-3 bg-slate-50 dark:bg-slate-900/50 rounded-lg border border-slate-200 dark:border-slate-800">
              <p className="text-xs text-slate-500 dark:text-slate-400">
                ℹ️ {overview.data_disclaimer}
              </p>
            </div>
          )}
        </TabsContent>

        {/* 薪资趋势 Tab */}
        <TabsContent value="salary">
          <Card className="p-5">
            <h3 className="font-semibold mb-2">薪资分位趋势图</h3>
            <p className="text-sm text-muted-foreground mb-4">
              展示不同分位的薪资水平变化，P50 为中位数薪资
            </p>
            {loading || !salaryTrend ? (
              <Skeleton className="h-[400px] w-full" />
            ) : (
              <ReactECharts option={salaryChartOption} style={{ height: 400 }} />
            )}
          </Card>
        </TabsContent>

        {/* 需求趋势 Tab */}
        <TabsContent value="demand">
          <Card className="p-5">
            <div className="flex items-center justify-between mb-2">
              <h3 className="font-semibold">人才供需趋势图</h3>
              <div className="relative">
                <select
                  value={periodType}
                  onChange={(e) => handlePeriodChange(e.target.value)}
                  className="w-[120px] appearance-none rounded-lg border border-input bg-background px-3 py-2 pr-10 text-sm text-foreground shadow-sm transition-colors focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20"
                >
                  {PERIOD_TYPES.map((p) => (
                    <option key={p.code} value={p.code}>
                      {p.name}
                    </option>
                  ))}
                </select>
                <ChevronDownIcon className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              </div>
            </div>
            <p className="text-sm text-muted-foreground mb-4">展示岗位需求量、供给量及供需比变化</p>
            {loading || !demandTrend ? (
              <Skeleton className="h-[400px] w-full" />
            ) : (
              <ReactECharts option={demandChartOption} style={{ height: 400 }} />
            )}
          </Card>
        </TabsContent>

        {/* 技能排行 Tab */}
        <TabsContent value="skills">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <Card className="p-5 lg:col-span-2">
              <h3 className="font-semibold mb-2">技术技能热度 TOP 15</h3>
              <p className="text-sm text-muted-foreground mb-4">
                基于岗位需求数据统计的技能热度指数
              </p>
              {loading || !skillRanking ? (
                <Skeleton className="h-[500px] w-full" />
              ) : (
                <ReactECharts option={skillChartOption} style={{ height: 500 }} />
              )}
            </Card>
            <Card className="p-5">
              <h3 className="font-semibold mb-4">软技能 TOP 10</h3>
              {loading || !skillRanking ? (
                <div className="space-y-2">
                  {Array.from({ length: 10 }).map((_, i) => (
                    <Skeleton key={i} className="h-8 w-full" />
                  ))}
                </div>
              ) : (
                <div className="space-y-3">
                  {skillRanking.soft_skills.map((skill) => (
                    <div key={skill.skill_name} className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="text-xs text-slate-400 w-5">{skill.rank}</span>
                        <span className="text-sm">{skill.skill_name}</span>
                      </div>
                      <div className="text-sm text-slate-500">{skill.heat_score.toFixed(0)}</div>
                    </div>
                  ))}
                </div>
              )}
            </Card>
          </div>
        </TabsContent>

        {/* AI 分析 Tab */}
        <TabsContent value="analysis">
          <Card className="p-6">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <SparklesIcon className="size-5 text-primary" />
                <h3 className="font-semibold text-lg">AI 行业深度分析</h3>
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={loadAnalysis}
                disabled={analysisLoading}
                className="gap-2"
              >
                <RefreshCwIcon className={`size-4 ${analysisLoading ? 'animate-spin' : ''}`} />
                重新生成
              </Button>
            </div>

            {analysis?.is_degraded && (
              <div className="mb-4 p-3 bg-amber-50 border border-amber-200 rounded-lg flex items-start gap-3">
                <AlertTriangleIcon className="size-5 text-amber-500 mt-0.5 shrink-0" />
                <div>
                  <div className="font-medium text-amber-800">AI 深度分析暂不可用</div>
                  <div className="text-sm text-amber-700">
                    当前展示基础行业概览，AI 服务恢复后将自动生成深度分析
                  </div>
                </div>
              </div>
            )}

            {analysisLoading ? (
              <div className="space-y-4">
                <Skeleton className="h-5 w-32" />
                <Skeleton className="h-20 w-full" />
                <Skeleton className="h-5 w-32" />
                <Skeleton className="h-24 w-full" />
                <Skeleton className="h-5 w-32" />
                <Skeleton className="h-20 w-full" />
                <Skeleton className="h-5 w-32" />
                <Skeleton className="h-16 w-full" />
              </div>
            ) : analysis ? (
              <div className="space-y-6">
                <div>
                  <h4 className="font-medium text-blue-700 mb-2 flex items-center gap-2">
                    <BarChart3Icon className="size-4" />
                    一、行业现状
                  </h4>
                  <p className="text-slate-600 leading-relaxed whitespace-pre-line">
                    {analysis.content.current_situation}
                  </p>
                </div>
                <div>
                  <h4 className="font-medium text-emerald-700 mb-2 flex items-center gap-2">
                    <TrendingUpIcon className="size-4" />
                    二、驱动因素
                  </h4>
                  <p className="text-slate-600 leading-relaxed whitespace-pre-line">
                    {analysis.content.driving_factors}
                  </p>
                </div>
                <div>
                  <h4 className="font-medium text-purple-700 mb-2 flex items-center gap-2">
                    <SparklesIcon className="size-4" />
                    三、未来展望
                  </h4>
                  <p className="text-slate-600 leading-relaxed whitespace-pre-line">
                    {analysis.content.future_outlook}
                  </p>
                </div>
                <div>
                  <h4 className="font-medium text-amber-700 mb-2 flex items-center gap-2">
                    <AlertTriangleIcon className="size-4" />
                    四、风险提示
                  </h4>
                  <p className="text-slate-600 leading-relaxed whitespace-pre-line">
                    {analysis.content.risk_warning}
                  </p>
                </div>
                <div className="pt-4 border-t text-sm text-slate-400 flex items-center justify-between">
                  <span>生成时间：{formatDateTime(analysis.generated_at)}</span>
                  <span>数据来源：演示数据，仅供参考</span>
                </div>
              </div>
            ) : (
              <div className="text-center py-12 text-slate-500">加载失败，请点击重新生成</div>
            )}
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  )
}
