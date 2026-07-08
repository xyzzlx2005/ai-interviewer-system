import { useMemo } from 'react'
import type { EChartsOption, PieSeriesOption } from 'echarts'
import BaseChart from './BaseChart'
import { pieChartDefault, chartColors } from './theme'

export interface PieChartDataItem {
  name: string
  value: number
  color?: string
}

export type PieChartType = 'pie' | 'doughnut'

export interface PieChartProps {
  data: PieChartDataItem[]
  type?: PieChartType
  radius?: number | string | [number | string, number | string]
  height?: number | string
  loading?: boolean
  empty?: boolean
  emptyText?: string
  showLegend?: boolean
  center?: (string | number)[]
  onChartReady?: (chart: unknown) => void
  className?: string
}

export function PieChart({
  data,
  type = 'pie',
  radius,
  height = 300,
  loading = false,
  empty = false,
  emptyText = '暂无数据',
  showLegend = true,
  center = ['40%', '50%'],
  onChartReady,
  className,
}: PieChartProps) {
  const option = useMemo<EChartsOption>(() => {
    const defaultRadius = type === 'doughnut' ? ['45%', '70%'] : '70%'
    const finalRadius = radius ?? defaultRadius

    const pieData = data.map((item, index) => ({
      ...item,
      itemStyle: {
        color: item.color ?? chartColors[index % chartColors.length],
      },
    }))

    const series: PieSeriesOption = {
      name: '数据统计',
      type: 'pie',
      radius: finalRadius,
      center,
      data: pieData,
      avoidLabelOverlap: true,
      itemStyle: {
        borderRadius: 4,
        borderColor: '#ffffff',
        borderWidth: 2,
      },
      label: {
        show: false,
      },
      labelLine: {
        show: false,
      },
      emphasis: {
        scale: true,
        scaleSize: 8,
        label: {
          show: true,
          fontSize: 14,
          fontWeight: 'bold',
          color: '#0f172a',
        },
        itemStyle: {
          shadowBlur: 20,
          shadowOffsetX: 0,
          shadowColor: 'rgba(0, 0, 0, 0.15)',
        },
      },
    }

    return {
      ...pieChartDefault,
      legend: showLegend
        ? {
            ...pieChartDefault.legend,
            show: true,
          }
        : { show: false },
      series: [series],
    } as EChartsOption
  }, [data, type, radius, showLegend, center])

  return (
    <BaseChart
      option={option}
      height={height}
      loading={loading}
      empty={empty || data.length === 0}
      emptyText={emptyText}
      onChartReady={onChartReady}
      className={className}
    />
  )
}

export default PieChart
