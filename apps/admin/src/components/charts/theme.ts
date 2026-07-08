import type { ECOption } from '@/lib/echarts'

// 主色板 - 10 种分类色
export const chartColors = [
  '#2563eb', // 蓝
  '#10b981', // 绿
  '#8b5cf6', // 紫
  '#f59e0b', // 橙
  '#ef4444', // 红
  '#06b6d4', // 青
  '#ec4899', // 粉
  '#84cc16', // 黄绿
  '#f97316', // 深橙
  '#6366f1', // 靛蓝
]

// 状态色
export const statusColors = {
  success: '#10b981',
  warning: '#f59e0b',
  danger: '#ef4444',
  info: '#3b82f6',
  secondary: '#64748b',
}

// StatCard 颜色主题
export const statCardColors = {
  blue: {
    text: 'text-blue-600',
    bg: 'bg-blue-50',
    border: 'border-blue-100',
    hex: '#2563eb',
  },
  green: {
    text: 'text-green-600',
    bg: 'bg-green-50',
    border: 'border-green-100',
    hex: '#10b981',
  },
  purple: {
    text: 'text-purple-600',
    bg: 'bg-purple-50',
    border: 'border-purple-100',
    hex: '#8b5cf6',
  },
  orange: {
    text: 'text-orange-600',
    bg: 'bg-orange-50',
    border: 'border-orange-100',
    hex: '#f59e0b',
  },
  red: {
    text: 'text-red-600',
    bg: 'bg-red-50',
    border: 'border-red-100',
    hex: '#ef4444',
  },
}

export type StatCardColor = keyof typeof statCardColors

// 全局默认配置
export const defaultChartOption: ECOption = {
  color: chartColors,
  textStyle: {
    fontFamily:
      "Inter, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif",
    fontSize: 12,
    color: '#64748b',
  },
  tooltip: {
    trigger: 'axis',
    backgroundColor: 'rgba(15, 23, 42, 0.95)',
    borderWidth: 0,
    padding: [10, 14],
    textStyle: {
      color: '#ffffff',
      fontSize: 12,
    },
    axisPointer: {
      type: 'line',
      lineStyle: {
        color: '#e2e8f0',
        width: 1,
      },
    },
  },
  legend: {
    top: 0,
    right: 0,
    textStyle: {
      color: '#64748b',
      fontSize: 12,
    },
    itemWidth: 12,
    itemHeight: 8,
    itemGap: 16,
  },
  grid: {
    left: 0,
    right: 20,
    top: 40,
    bottom: 0,
    containLabel: true,
  },
}

// 折线图默认配置
export const lineChartDefault: ECOption = {
  ...defaultChartOption,
  tooltip: {
    ...defaultChartOption.tooltip,
    trigger: 'axis',
  },
  xAxis: {
    type: 'category',
    boundaryGap: false,
    axisLine: {
      lineStyle: {
        color: '#e2e8f0',
      },
    },
    axisLabel: {
      color: '#64748b',
      fontSize: 12,
    },
    axisTick: {
      show: false,
    },
  },
  yAxis: {
    type: 'value',
    splitLine: {
      lineStyle: {
        color: '#f1f5f9',
        type: 'dashed',
      },
    },
    axisLabel: {
      color: '#64748b',
      fontSize: 12,
    },
  },
}

// 柱状图默认配置
export const barChartDefault: ECOption = {
  ...defaultChartOption,
  tooltip: {
    ...defaultChartOption.tooltip,
    trigger: 'axis',
    axisPointer: {
      type: 'shadow',
    },
  },
  xAxis: {
    type: 'category',
    axisLine: {
      lineStyle: {
        color: '#e2e8f0',
      },
    },
    axisLabel: {
      color: '#64748b',
      fontSize: 12,
    },
    axisTick: {
      show: false,
    },
  },
  yAxis: {
    type: 'value',
    splitLine: {
      lineStyle: {
        color: '#f1f5f9',
        type: 'dashed',
      },
    },
    axisLabel: {
      color: '#64748b',
      fontSize: 12,
    },
  },
}

// 饼图默认配置
export const pieChartDefault: ECOption = {
  ...defaultChartOption,
  tooltip: {
    ...defaultChartOption.tooltip,
    trigger: 'item',
    formatter: '{b}: {c} ({d}%)',
  },
  legend: {
    ...defaultChartOption.legend,
    orient: 'vertical',
    right: 0,
    top: 'center',
  },
}

// 雷达图默认配置
export const radarChartDefault: ECOption = {
  ...defaultChartOption,
  tooltip: {
    ...defaultChartOption.tooltip,
    trigger: 'item',
  },
  radar: {
    indicator: [],
    shape: 'polygon',
    splitNumber: 5,
    axisName: {
      color: '#64748b',
      fontSize: 12,
    },
    splitLine: {
      lineStyle: {
        color: '#e2e8f0',
      },
    },
    splitArea: {
      show: true,
      areaStyle: {
        color: ['#ffffff', '#f8fafc'],
      },
    },
    axisLine: {
      lineStyle: {
        color: '#e2e8f0',
      },
    },
  },
}
