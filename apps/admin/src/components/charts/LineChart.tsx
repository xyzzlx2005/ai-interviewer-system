import { useMemo } from 'react'
import type { EChartsOption, LineSeriesOption } from 'echarts'
import BaseChart from './BaseChart'
import { lineChartDefault } from './theme'

export interface LineChartData {
  xAxis: string[]
  series: Array<{
    name: string
    data: number[]
    color?: string
  }>
}

export interface LineChartProps {
  data: LineChartData
  yAxisName?: string
  height?: number | string
  loading?: boolean
  empty?: boolean
  emptyText?: string
  smooth?: boolean
  areaStyle?: boolean
  showLegend?: boolean
  onChartReady?: (chart: unknown) => void
  className?: string
}

export function LineChart({
  data,
  yAxisName,
  height = 300,
  loading = false,
  empty = false,
  emptyText = '暂无数据',
  smooth = false,
  areaStyle = false,
  showLegend = true,
  onChartReady,
  className,
}: LineChartProps) {
  const option = useMemo<EChartsOption>(() => {
    const series: LineSeriesOption[] = data.series.map((s, index) => ({
      name: s.name,
      type: 'line',
      data: s.data,
      smooth,
      symbol: 'circle',
      symbolSize: 6,
      showSymbol: false,
      lineStyle: {
        width: 2,
        color: s.color,
      },
      itemStyle: {
        color: s.color,
      },
      areaStyle: areaStyle
        ? {
            color: {
              type: 'linear',
              x: 0,
              y: 0,
              x2: 0,
              y2: 1,
              colorStops: [
                {
                  offset: 0,
                  color: s.color
                    ? `${s.color}33`
                    : `rgba(37, 99, 235, ${0.2 - index * 0.05})`,
                },
                {
                  offset: 1,
                  color: s.color
                    ? `${s.color}00`
                    : 'rgba(37, 99, 235, 0)',
                },
              ],
            },
          }
        : undefined,
      emphasis: {
        focus: 'series',
        itemStyle: {
          borderWidth: 2,
        },
      },
    }))

    return {
      ...lineChartDefault,
      legend: showLegend
        ? {
            ...lineChartDefault.legend,
            show: data.series.length > 1,
          }
        : {
            show: false,
          },
      xAxis: {
        ...lineChartDefault.xAxis,
        data: data.xAxis,
      },
      yAxis: {
        ...lineChartDefault.yAxis,
        name: yAxisName,
        nameTextStyle: {
          color: '#64748b',
          fontSize: 12,
          padding: [0, 0, 0, -20],
        },
      },
      series,
    } as EChartsOption
  }, [data, yAxisName, smooth, areaStyle, showLegend])

  return (
    <BaseChart
      option={option}
      height={height}
      loading={loading}
      empty={empty || data.xAxis.length === 0}
      emptyText={emptyText}
      onChartReady={onChartReady}
      className={className}
    />
  )
}

export default LineChart
