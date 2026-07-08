import { useEffect, useState, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  ArrowLeftIcon,
  PieChartIcon,
  TrendingUpIcon,
  DollarSignIcon,
  GraduationCapIcon,
  BriefcaseIcon,
} from 'lucide-react'
import ReactECharts from 'echarts-for-react'

import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { getPositionCompare, getComparablePositions } from '@/services/industryService'
import type {
  PositionCompareItem,
  ComparablePositionItem,
  PositionCompareResponse,
} from '@/types/industry'

/**
 * 岗位对比页面
 *
 * 功能：
 * - 选择多个岗位进行对比（最多 3 个）
 * - 五维雷达图对比
 * - 薪资、需求、核心技能等详细对比
 */
export function IndustryComparePage() {
  const navigate = useNavigate()
  const industryCode = 'internet'
  const cityCode = 'beijing'

  const [availablePositions, setAvailablePositions] = useState<ComparablePositionItem[]>([])
  const [selectedCodes, setSelectedCodes] = useState<string[]>(['frontend', 'backend'])
  const [compareData, setCompareData] = useState<PositionCompareItem[]>([])
  const [loading, setLoading] = useState(true)
  const [compareLoading, setCompareLoading] = useState(false)
  const [compareResponse, setCompareResponse] = useState<PositionCompareResponse | null>(null)

  const loadPositions = useCallback(async () => {
    try {
      setLoading(true)
      const data = await getComparablePositions({
        industry_code: industryCode,
        city_code: cityCode,
      })
      setAvailablePositions(data.items)
    } catch (err) {
      console.error('加载岗位列表失败:', err)
    } finally {
      setLoading(false)
    }
  }, [industryCode, cityCode])

  const loadCompareData = useCallback(async () => {
    if (selectedCodes.length < 2) return
    try {
      setCompareLoading(true)
      const data = await getPositionCompare({
        position_codes: selectedCodes.join(','),
        industry_code: industryCode,
        city_code: cityCode,
      })
      setCompareData(data.positions)
      setCompareResponse(data)
    } catch (err) {
      console.error('加载岗位对比失败:', err)
    } finally {
      setCompareLoading(false)
    }
  }, [selectedCodes, industryCode, cityCode])

  useEffect(() => {
    loadPositions()
  }, [loadPositions])

  useEffect(() => {
    if (selectedCodes.length >= 2) {
      loadCompareData()
    }
  }, [loadCompareData, selectedCodes.length])

  function handleTogglePosition(code: string) {
    setSelectedCodes((prev) => {
      if (prev.includes(code)) {
        return prev.filter((c) => c !== code)
      }
      if (prev.length >= 3) {
        return prev
      }
      return [...prev, code]
    })
  }

  // 雷达图配置
  const radarChartOption =
    compareData.length >= 2
      ? {
          tooltip: {},
          legend: {
            data: compareData.map((p) => p.position_name),
            bottom: 0,
          },
          radar: {
            indicator: [
              { name: '薪资水平', max: 100 },
              { name: '需求热度', max: 100 },
              { name: '入门门槛', max: 100 },
              { name: '发展前景', max: 100 },
              { name: '工作压力', max: 100 },
            ],
            radius: '60%',
          },
          series: [
            {
              type: 'radar',
              data: compareData.map((p) => ({
                value: [
                  p.dimensions.salary_level,
                  p.dimensions.demand_heat,
                  p.dimensions.entry_barrier,
                  p.dimensions.growth_potential,
                  p.dimensions.work_pressure,
                ],
                name: p.position_name,
                areaStyle: { opacity: 0.2 },
              })),
            },
          ],
        }
      : {}

  const colors = ['#3b82f6', '#8b5cf6', '#ec4899']

  return (
    <div className="mx-auto max-w-7xl px-4 py-8">
      {/* 返回按钮 */}
      <Button variant="ghost" onClick={() => navigate('/industry')} className="mb-4 -ml-2">
        <ArrowLeftIcon className="size-4 mr-2" />
        返回行业洞察
      </Button>

      {/* 页面标题 */}
      <div className="mb-8">
        <div className="inline-flex items-center gap-2 rounded-full bg-primary/10 px-4 py-1.5 text-sm font-medium text-primary mb-4">
          <PieChartIcon className="size-4" />
          岗位对比
        </div>
        <h1 className="text-3xl font-bold tracking-tight mb-2">多维度岗位对比分析</h1>
        <p className="text-muted-foreground max-w-2xl">
          从薪资、需求、门槛、发展、压力五个维度全面对比不同岗位，帮你找到最适合的职业方向。
        </p>
      </div>

      {/* 岗位选择区 */}
      <Card className="p-5 mb-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-semibold">选择对比岗位（最多 3 个）</h3>
          <div className="text-sm text-slate-500">
            已选 <span className="font-medium text-primary">{selectedCodes.length}</span> / 3
          </div>
        </div>

        {loading ? (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            {Array.from({ length: 8 }).map((_, i) => (
              <Skeleton key={i} className="h-16 w-full" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            {availablePositions.map((pos) => {
              const isSelected = selectedCodes.includes(pos.position_code)
              return (
                <button
                  key={pos.position_code}
                  onClick={() => handleTogglePosition(pos.position_code)}
                  disabled={!isSelected && selectedCodes.length >= 3}
                  className={`p-3 rounded-lg border-2 text-left transition-all ${
                    isSelected
                      ? 'border-primary bg-primary/5'
                      : selectedCodes.length >= 3
                        ? 'border-slate-100 bg-slate-50 opacity-50 cursor-not-allowed'
                        : 'border-slate-200 hover:border-slate-300 hover:bg-slate-50'
                  }`}
                >
                  <div className="font-medium text-sm mb-1">{pos.position_name}</div>
                  <div className="text-xs text-slate-500">
                    均薪 {pos.avg_salary.toFixed(0)}K · {pos.category}
                  </div>
                  {isSelected && (
                    <div className="mt-2">
                      <Badge variant="default" className="text-xs">
                        已选
                      </Badge>
                    </div>
                  )}
                </button>
              )
            })}
          </div>
        )}
      </Card>

      {/* 对比结果 */}
      {selectedCodes.length >= 2 ? (
        <div className="space-y-6">
          {/* 雷达图 */}
          <Card className="p-5">
            <h3 className="font-semibold mb-2">五维能力对比</h3>
            <p className="text-xs text-muted-foreground mb-4">
              数据基于薪资水平、市场需求、岗位门槛、成长空间、工作强度综合评估，分值 0-100，仅供参考
            </p>
            {compareLoading ? (
              <Skeleton className="h-[400px] w-full" />
            ) : (
              <ReactECharts option={radarChartOption} style={{ height: 400 }} />
            )}
          </Card>

          {/* 详细对比 */}
          {compareData.length >= 2 && (
            <div className="overflow-x-auto">
              <Card className="overflow-hidden">
                <table className="w-full">
                  <thead>
                    <tr className="bg-slate-50">
                      <th className="text-left p-4 font-medium text-slate-600 w-40">对比维度</th>
                      {compareData.map((pos, i) => (
                        <th key={pos.position_code} className="text-center p-4">
                          <div
                            className="font-semibold"
                            style={{ color: colors[i % colors.length] }}
                          >
                            {pos.position_name}
                          </div>
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    <tr>
                      <td className="p-4 text-slate-600">
                        <div className="flex items-center gap-2">
                          <DollarSignIcon className="size-4 text-blue-500" />
                          平均薪资
                        </div>
                      </td>
                      {compareData.map((pos) => (
                        <td key={pos.position_code} className="p-4 text-center">
                          <span className="text-lg font-bold">{pos.avg_salary.toFixed(0)}K</span>
                        </td>
                      ))}
                    </tr>
                    <tr>
                      <td className="p-4 text-slate-600">
                        <div className="flex items-center gap-2">
                          <TrendingUpIcon className="size-4 text-emerald-500" />
                          需求热度
                        </div>
                      </td>
                      {compareData.map((pos) => (
                        <td key={pos.position_code} className="p-4 text-center">
                          <div>
                            <span className="font-medium">{pos.demand_count.toLocaleString()}</span>
                            <span className="text-slate-400 text-sm ml-1">个岗位</span>
                          </div>
                          <div
                            className={`text-sm mt-1 ${
                              pos.demand_yoy > 0 ? 'text-emerald-600' : 'text-rose-600'
                            }`}
                          >
                            {pos.demand_yoy > 0 ? '+' : ''}
                            {pos.demand_yoy.toFixed(1)}% 同比
                          </div>
                        </td>
                      ))}
                    </tr>
                    <tr>
                      <td className="p-4 text-slate-600">
                        <div className="flex items-center gap-2">
                          <GraduationCapIcon className="size-4 text-purple-500" />
                          学历要求
                        </div>
                      </td>
                      {compareData.map((pos) => (
                        <td key={pos.position_code} className="p-4 text-center">
                          {pos.education_requirement}
                        </td>
                      ))}
                    </tr>
                    <tr>
                      <td className="p-4 text-slate-600">
                        <div className="flex items-center gap-2">
                          <BriefcaseIcon className="size-4 text-amber-500" />
                          核心技能
                        </div>
                      </td>
                      {compareData.map((pos) => (
                        <td key={pos.position_code} className="p-4">
                          <div className="flex flex-wrap gap-1.5 justify-center">
                            {pos.core_skills.map((skill) => (
                              <Badge key={skill} variant="secondary" className="text-xs">
                                {skill}
                              </Badge>
                            ))}
                          </div>
                        </td>
                      ))}
                    </tr>
                    <tr>
                      <td className="p-4 text-slate-600">薪资水平</td>
                      {compareData.map((pos) => (
                        <td key={pos.position_code} className="p-4 text-center">
                          <div className="flex items-center justify-center gap-2">
                            <div className="w-24 h-2 bg-slate-100 rounded-full overflow-hidden">
                              <div
                                className="h-full bg-blue-500 rounded-full"
                                style={{ width: `${pos.dimensions.salary_level}%` }}
                              />
                            </div>
                            <span className="text-sm w-8">{pos.dimensions.salary_level}</span>
                          </div>
                        </td>
                      ))}
                    </tr>
                    <tr>
                      <td className="p-4 text-slate-600">入门门槛</td>
                      {compareData.map((pos) => (
                        <td key={pos.position_code} className="p-4 text-center">
                          <div className="flex items-center justify-center gap-2">
                            <div className="w-24 h-2 bg-slate-100 rounded-full overflow-hidden">
                              <div
                                className="h-full bg-purple-500 rounded-full"
                                style={{ width: `${pos.dimensions.entry_barrier}%` }}
                              />
                            </div>
                            <span className="text-sm w-8">{pos.dimensions.entry_barrier}</span>
                          </div>
                        </td>
                      ))}
                    </tr>
                    <tr>
                      <td className="p-4 text-slate-600">发展前景</td>
                      {compareData.map((pos) => (
                        <td key={pos.position_code} className="p-4 text-center">
                          <div className="flex items-center justify-center gap-2">
                            <div className="w-24 h-2 bg-slate-100 rounded-full overflow-hidden">
                              <div
                                className="h-full bg-emerald-500 rounded-full"
                                style={{ width: `${pos.dimensions.growth_potential}%` }}
                              />
                            </div>
                            <span className="text-sm w-8">{pos.dimensions.growth_potential}</span>
                          </div>
                        </td>
                      ))}
                    </tr>
                    <tr>
                      <td className="p-4 text-slate-600">工作压力</td>
                      {compareData.map((pos) => (
                        <td key={pos.position_code} className="p-4 text-center">
                          <div className="flex items-center justify-center gap-2">
                            <div className="w-24 h-2 bg-slate-100 rounded-full overflow-hidden">
                              <div
                                className="h-full bg-amber-500 rounded-full"
                                style={{ width: `${pos.dimensions.work_pressure}%` }}
                              />
                            </div>
                            <span className="text-sm w-8">{pos.dimensions.work_pressure}</span>
                          </div>
                        </td>
                      ))}
                    </tr>
                  </tbody>
                </table>
              </Card>
            </div>
          )}

          {/* 数据声明 */}
          {compareResponse?.data_disclaimer && (
            <div className="p-3 bg-slate-50 dark:bg-slate-900/50 rounded-lg border border-slate-200 dark:border-slate-800">
              <p className="text-xs text-slate-500 dark:text-slate-400">
                ℹ️ {compareResponse.data_disclaimer}
              </p>
            </div>
          )}
        </div>
      ) : (
        <Card className="p-12 text-center">
          <PieChartIcon className="size-12 mx-auto text-slate-300 mb-4" />
          <h3 className="font-medium text-lg mb-2">选择至少 2 个岗位开始对比</h3>
          <p className="text-slate-500 text-sm">从上方岗位列表中点击选择要对比的岗位</p>
        </Card>
      )}
    </div>
  )
}
