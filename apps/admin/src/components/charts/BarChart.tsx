import { useMemo } from 'react'
import type { EChartsOption, BarSeriesOption } from 'echarts'
import BaseChart from './BaseChart'
import { barChartDefault } from './theme'

export interface BarChartData {
  xAxis: string[]
  series: Array<{
    name: string
    data: number[]
    color?: string
  }>
}

export interface BarChartProps {
  data: BarChartData
  horizontal?: boolean
  yAxisName?: string
  xAxisName?: string
  height?: number | string
  loading?: boolean
  empty?: boolean
  emptyText?: string
  showLegend?: boolean
  barWidth?: number | string
  onChartReady?: (chart: unknown) => void
  className?: string
}

export function BarChart({
  data,
  horizontal = false,
  yAxisName,
  xAxisName,
  height = 300,
  loading = false,
  empty = false,
  emptyText = '暂无数据',
  showLegend = true,
  barWidth,
  onChartReady,
  className,
}: BarChartProps) {
  const option = useMemo<EChartsOption>(() => {
    const series: BarSeriesOption[] = data.series.map((s) => ({
      name: s.name,
      type: 'bar',
      data: s.data,
      barWidth: barWidth ?? 'auto',
      itemStyle: {
        color: s.color,
        borderRadius: horizontal ? [0, 4, 4, 0] : [4, 4, 0, 0],
      },
      emphasis: {
        focus: 'series',
        itemStyle: {
          shadowBlur: 10,
          shadowColor: 'rgba(0, 0, 0, 0.1)',
        },
      },
    }))

    const baseOption = { ...barChartDefault }

    if (horizontal) {
      return {
        ...baseOption,
        legend: showLegend
          ? {
              ...baseOption.legend,
              show: data.series.length > 1,
            }
          : { show: false },
        xAxis: {
          ...baseOption.yAxis,
          type: 'value',
          name: xAxisName,
          nameTextStyle: {
            color: '#64748b',
            fontSize: 12,
          },
        },
        yAxis: {
          ...baseOption.xAxis,
          type: 'category',
          data: data.xAxis,
          name: yAxisName,
          nameTextStyle: {
            color: '#64748b',
            fontSize: 12,
            padding: [0, 0, 0, -20],
          },
        },
        series,
      } as EChartsOption
    }

    return {
      ...baseOption,
      legend: showLegend
        ? {
            ...baseOption.legend,
            show: data.series.length > 1,
          }
        : { show: false },
      xAxis: {
        ...baseOption.xAxis,
        data: data.xAxis,
        name: xAxisName,
        nameTextStyle: {
          color: '#64748b',
          fontSize: 12,
        },
      },
      yAxis: {
        ...baseOption.yAxis,
        name: yAxisName,
        nameTextStyle: {
          color: '#64748b',
          fontSize: 12,
          padding: [0, 0, 0, -20],
        },
      },
      series,
    } as EChartsOption
  }, [data, horizontal, xAxisName, yAxisName, showLegend, barWidth])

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

export default BarChart
