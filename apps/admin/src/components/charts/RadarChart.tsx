import { useMemo } from 'react'
import type { EChartsOption, RadarSeriesOption } from 'echarts'
import BaseChart from './BaseChart'
import { radarChartDefault, chartColors } from './theme'

export interface RadarIndicator {
  name: string
  max: number
}

export interface RadarSeriesData {
  name: string
  data: number[]
  color?: string
}

export interface RadarChartProps {
  indicators: RadarIndicator[]
  series: RadarSeriesData[]
  height?: number | string
  loading?: boolean
  empty?: boolean
  emptyText?: string
  showLegend?: boolean
  fillArea?: boolean
  onChartReady?: (chart: unknown) => void
  className?: string
}

export function RadarChart({
  indicators,
  series,
  height = 300,
  loading = false,
  empty = false,
  emptyText = '暂无数据',
  showLegend = true,
  fillArea = true,
  onChartReady,
  className,
}: RadarChartProps) {
  const option = useMemo<EChartsOption>(() => {
    const radarSeries: RadarSeriesOption[] = series.map((s, index) => ({
      name: s.name,
      type: 'radar',
      data: [
        {
          value: s.data,
          name: s.name,
          itemStyle: {
            color: s.color ?? chartColors[index % chartColors.length],
          },
          lineStyle: {
            color: s.color ?? chartColors[index % chartColors.length],
            width: 2,
          },
          areaStyle: fillArea
            ? {
                color: s.color
                  ? `${s.color}33`
                  : `${chartColors[index % chartColors.length]}33`,
              }
            : undefined,
        },
      ],
      symbol: 'circle',
      symbolSize: 6,
    }))

    return {
      ...radarChartDefault,
      legend: showLegend
        ? {
            ...radarChartDefault.legend,
            show: series.length > 1,
          }
        : { show: false },
      radar: {
        ...radarChartDefault.radar,
        indicator: indicators,
      },
      series: radarSeries,
    } as EChartsOption
  }, [indicators, series, showLegend, fillArea])

  return (
    <BaseChart
      option={option}
      height={height}
      loading={loading}
      empty={empty || indicators.length === 0}
      emptyText={emptyText}
      onChartReady={onChartReady}
      className={className}
    />
  )
}

export default RadarChart
