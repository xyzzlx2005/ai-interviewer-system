import { useEffect, useRef, useCallback } from 'react'
import ReactECharts from 'echarts-for-react'
import type { EChartsOption } from 'echarts'
import { defaultChartOption } from './theme'

export interface BaseChartProps {
  option: EChartsOption
  height?: number | string
  loading?: boolean
  empty?: boolean
  emptyText?: string
  onChartReady?: (chart: unknown) => void
  className?: string
  notMerge?: boolean
}

type ReactEChartsInstance = {
  getEchartsInstance: () => {
    resize: () => void
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    [key: string]: any
  }
}

export function BaseChart({
  option,
  height = 300,
  loading = false,
  empty = false,
  emptyText = '暂无数据',
  onChartReady,
  className,
  notMerge = true,
}: BaseChartProps) {
  const chartRef = useRef<ReactEChartsInstance | null>(null)

  const handleChartReady = useCallback(() => {
    if (chartRef.current && onChartReady) {
      const instance = chartRef.current.getEchartsInstance()
      onChartReady(instance)
    }
  }, [onChartReady])

  useEffect(() => {
    const handleResize = () => {
      if (chartRef.current) {
        const instance = chartRef.current.getEchartsInstance()
        instance.resize()
      }
    }

    let resizeTimer: ReturnType<typeof setTimeout> | null = null
    const debouncedResize = () => {
      if (resizeTimer) {
        clearTimeout(resizeTimer)
      }
      resizeTimer = setTimeout(handleResize, 200)
    }

    window.addEventListener('resize', debouncedResize)
    return () => {
      window.removeEventListener('resize', debouncedResize)
      if (resizeTimer) {
        clearTimeout(resizeTimer)
      }
    }
  }, [])

  const mergedOption: EChartsOption = {
    ...defaultChartOption,
    ...option,
  } as EChartsOption

  if (empty) {
    return (
      <div
        className={className}
        style={{ height }}
        role="img"
        aria-label={emptyText}
      >
        <div className="h-full flex flex-col items-center justify-center text-muted-foreground">
          <svg
            className="w-12 h-12 mb-3 opacity-40"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={1.5}
              d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z"
            />
          </svg>
          <p className="text-sm">{emptyText}</p>
        </div>
      </div>
    )
  }

  return (
    <div className={className} style={{ height }}>
      <ReactECharts
        ref={chartRef as never}
        option={mergedOption}
        notMerge={notMerge}
        lazyUpdate={false}
        showLoading={loading}
        loadingOption={{
          text: '加载中...',
          color: '#2563eb',
          textColor: '#64748b',
          maskColor: 'rgba(255, 255, 255, 0.8)',
          zlevel: 0,
          spinnerRadius: 15,
          lineWidth: 2,
        }}
        onChartReady={handleChartReady}
        style={{ height: '100%', width: '100%' }}
        opts={{
          renderer: 'canvas',
        }}
      />
    </div>
  )
}

export default BaseChart
