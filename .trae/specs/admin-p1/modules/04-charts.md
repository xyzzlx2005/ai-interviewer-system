# 图表组件模块 - 详细设计文档

> **模块**: 图表组件 (admin-charts)  
> **优先级**: P1  
> **依赖模块**: admin-dashboard, admin-interviews, admin-users  
> **技术栈**: ECharts 6.x + echarts-for-react

---

## 1. 模块概述

### 1.1 功能目标

提供运营后台通用的图表组件库，基于 ECharts 封装常用图表类型，支持响应式布局、主题切换、数据加载状态等，为仪表盘和各统计页面提供一致的可视化能力。

### 1.2 设计原则

| 原则 | 说明 |
|------|------|
| **一致性** | 所有图表使用统一的配色、字体、间距规范 |
| **可复用性** | 通用图表组件封装，业务数据通过 props 传入 |
| **响应式** | 自动适应容器大小，支持窗口 resize |
| **加载状态** | 统一的 loading 动画和空状态展示 |
| **性能优化** | 按需引入 ECharts 模块，减少包体积 |

---

## 2. 图表类型清单

### 2.1 基础图表

| 图表类型 | 组件名 | 用途 | 优先级 |
|---------|--------|------|--------|
| 折线图 | `LineChart` | 趋势分析（用户增长、面试趋势） | P1 |
| 柱状图 | `BarChart` | 对比分析（得分分布、岗位对比） | P1 |
| 饼图 | `PieChart` | 占比分析（用户来源、岗位分布） | P1 |
| 雷达图 | `RadarChart` | 多维度评估（5维度能力画像） | P1 |
| 数据卡片 | `StatCard` | 核心指标展示（数字 + 趋势） | P1 |

### 2.2 高级图表（P2）

| 图表类型 | 组件名 | 用途 | 优先级 |
|---------|--------|------|--------|
| 面积图 | `AreaChart` | 堆积趋势（多指标叠加） | P2 |
| 热力图 | `HeatmapChart` | 活跃度热力（日活热力） | P2 |
| 漏斗图 | `FunnelChart` | 转化漏斗（注册-面试-完成） | P2 |
| 词云 | `WordCloudChart` | 关键词云 | P2 |
| 双轴图 | `DualAxisChart` | 双指标对比（次数+得分） | P2 |

---

## 3. 技术选型

### 3.1 ECharts 6.x

| 特性 | 说明 |
|------|------|
| **版本** | 6.x（与用户门户保持一致） |
| **React 绑定** | echarts-for-react 3.x |
| **主题** | 自定义浅色系主题，匹配后台设计风格 |
| **按需引入** | 只引入用到的图表类型和组件 |

### 3.2 为什么不用 Recharts / Chart.js

| 库 | 不使用原因 |
|----|-----------|
| Recharts | 配置灵活度不如 ECharts，复杂图表能力弱 |
| Chart.js | 图表类型少，不支持雷达图/热力图等 |
| AntV/G2 | 学习成本高，社区资源相对少 |

**决策**: 统一使用 ECharts，与用户门户保持技术栈一致，降低维护成本。

---

## 4. 组件设计

### 4.1 基础封装: BaseChart

通用属性：

```typescript
interface BaseChartProps {
  option: EChartsOption           // ECharts 配置
  height?: number | string        // 图表高度，默认 300px
  loading?: boolean               // 是否显示加载动画
  empty?: boolean                 // 是否为空状态
  emptyText?: string              // 空状态文字
  theme?: 'light' | 'dark'        // 主题
  onChartReady?: (instance: ECharts) => void  // 实例就绪回调
}
```

### 4.2 StatCard 数据卡片

**Props**:
```typescript
interface StatCardProps {
  title: string                   // 指标名称
  value: string | number          // 数值
  icon?: ReactNode                // 图标
  trend?: {                       // 趋势（可选）
    value: number                 // 变化百分比
    isUp: boolean                 // 上升/下降
  }
  color?: 'blue' | 'green' | 'purple' | 'orange' | 'red'
  onClick?: () => void            // 点击事件
}
```

**布局**:
```
┌─────────────────────────┐
│  用户总数         [图标] │
│                         │
│  1,234                  │
│  ▲ 12.5% 较上周         │
└─────────────────────────┘
```

### 4.3 LineChart 折线图

**Props**:
```typescript
interface LineChartProps {
  data: {
    xAxis: string[]              // X 轴数据
    series: {                    // 数据系列
      name: string
      data: number[]
      color?: string
      smooth?: boolean
      areaStyle?: boolean
    }[]
  }
  yAxisName?: string
  height?: number
  loading?: boolean
}
```

### 4.4 BarChart 柱状图

**Props**:
```typescript
interface BarChartProps {
  data: {
    xAxis: string[]
    series: {
      name: string
      data: number[]
      color?: string
    }[]
  }
  horizontal?: boolean           // 是否横向柱状图
  yAxisName?: string
  height?: number
  loading?: boolean
}
```

### 4.5 PieChart 饼图

**Props**:
```typescript
interface PieChartProps {
  data: {
    name: string
    value: number
    color?: string
  }[]
  type?: 'pie' | 'doughnut'      // 饼图 / 环形图
  radius?: string | number
  height?: number
  loading?: boolean
  showLegend?: boolean
}
```

### 4.6 RadarChart 雷达图

**Props**:
```typescript
interface RadarChartProps {
  indicators: {                  // 指标项
    name: string
    max: number
  }[]
  series: {
    name: string
    data: number[]
    color?: string
    areaStyle?: boolean
  }[]
  height?: number
  loading?: boolean
}
```

---

## 5. 主题与配色

### 5.1 主色调（浅色系后台）

| 用途 | 颜色 | 色值 |
|------|------|------|
| 主色 | 蓝色 | `#3b82f6` |
| 成功 | 绿色 | `#10b981` |
| 警告 | 橙色 | `#f59e0b` |
| 危险 | 红色 | `#ef4444` |
| 信息 | 靛蓝 | `#6366f1` |
| 次要 | 灰色 | `#64748b` |

### 5.2 分类色板（10 色）

```javascript
const categoryColors = [
  '#3b82f6',  // blue-500
  '#10b981',  // emerald-500
  '#f59e0b',  // amber-500
  '#ef4444',  // red-500
  '#6366f1',  // indigo-500
  '#8b5cf6',  // violet-500
  '#ec4899',  // pink-500
  '#06b6d4',  // cyan-500
  '#84cc16',  // lime-500
  '#f97316',  // orange-500
]
```

### 5.3 全局配置

```typescript
// ECharts 全局默认配置
const defaultOption = {
  textStyle: {
    fontFamily: 'Inter, system-ui, sans-serif',
    fontSize: 12,
    color: '#64748b',
  },
  grid: {
    left: 40,
    right: 20,
    top: 40,
    bottom: 30,
    containLabel: true,
  },
  tooltip: {
    trigger: 'axis',
    backgroundColor: 'rgba(15, 23, 42, 0.9)',
    borderColor: 'transparent',
    textStyle: { color: '#fff' },
    padding: [8, 12],
  },
  legend: {
    top: 0,
    right: 0,
    icon: 'circle',
    itemWidth: 8,
    itemHeight: 8,
    textStyle: { color: '#64748b' },
  },
  animationDuration: 800,
  animationEasing: 'cubicOut',
}
```

---

## 6. 性能优化

### 6.1 按需引入

```typescript
// src/lib/echarts.ts
import * as echarts from 'echarts/core'

// 图表类型
import {
  LineChart,
  BarChart,
  PieChart,
  RadarChart,
} from 'echarts/charts'

// 组件
import {
  TitleComponent,
  TooltipComponent,
  LegendComponent,
  GridComponent,
  RadarComponent,
  ToolboxComponent,
  DataZoomComponent,
} from 'echarts/components'

// 渲染器
import { CanvasRenderer } from 'echarts/renderers'

// 注册
echarts.use([
  LineChart,
  BarChart,
  PieChart,
  RadarChart,
  TitleComponent,
  TooltipComponent,
  LegendComponent,
  GridComponent,
  RadarComponent,
  CanvasRenderer,
])

export { echarts }
```

### 6.2 性能要点

| 优化点 | 说明 |
|--------|------|
| **懒加载** | 图表组件使用 React.lazy，首屏不加载 |
| **防抖 resize** | 窗口 resize 时防抖 200ms，避免频繁重绘 |
| **大数据优化** | 数据点 > 1000 时开启采样降采样 |
| **实例复用** | 同一路由下复用 ECharts 实例，不重复创建 |
| **避免重绘** | option 深比较，未变化时不调用 setOption |

---

## 7. 数据格式约定

### 7.1 趋势数据接口格式

```typescript
interface TrendDataPoint {
  date: string           // 'YYYY-MM-DD'
  value: number
}

interface TrendResponse {
  xAxis: string[]        // 日期数组
  series: {
    name: string
    data: number[]
  }[]
}
```

### 7.2 分布数据接口格式

```typescript
interface DistributionItem {
  name: string
  value: number
}

interface DistributionResponse {
  items: DistributionItem[]
}
```

### 7.3 对比数据接口格式

```typescript
interface CompareDataPoint {
  category: string
  values: {
    name: string
    value: number
  }[]
}
```

---

## 8. 在仪表盘中的应用

### 8.1 数据看板布局

```
┌─────────────┬─────────────┬─────────────┬─────────────┐
│  用户总数    │  面试总数    │  简历总数    │  文章总数    │
│  StatCard   │  StatCard   │  StatCard   │  StatCard   │
├─────────────┴─────────────┴─────────────┴─────────────┤
│                                                         │
│              用户增长趋势 (LineChart)                   │
│                                                         │
├─────────────────────────────────────────────────────────┤
│                                                         │
│  岗位分布 (PieChart)     │     得分分布 (BarChart)      │
│                         │                              │
└─────────────────────────────────────────────────────────┘
```

### 8.2 面试统计看板布局

```
┌─────────────┬─────────────┬─────────────┬─────────────┐
│  今日面试    │  平均得分    │  完成率      │  用户活跃    │
│  StatCard   │  StatCard   │  StatCard   │  StatCard   │
├─────────────┴─────────────┴─────────────┴─────────────┤
│                                                         │
│             面试趋势 (双轴: 次数 + 平均分)              │
│                                                         │
├─────────────────────────────────────────────────────────┤
│                                                         │
│  岗位分布 (Pie)  │  得分分布 (Bar)  │  维度雷达 (Radar)│
│                 │                 │                    │
└─────────────────────────────────────────────────────────┘
```

---

## 9. 开发任务分解

### 前端任务

1. 创建 ECharts 按需引入配置（`src/lib/echarts.ts`）
2. 创建 BaseChart 基础组件
3. 实现 StatCard 数据卡片组件
4. 实现 LineChart 折线图组件
5. 实现 BarChart 柱状图组件
6. 实现 PieChart 饼图组件
7. 实现 RadarChart 雷达图组件
8. 封装通用加载状态和空状态
9. 响应式适配（resize 防抖）
10. 仪表盘页面集成图表
11. 面试统计页面集成图表
12. 组件 README 文档

### 后端任务（配合数据接口）

1. 仪表盘统计接口优化（返回图表所需数据格式）
2. 面试趋势统计接口
3. 面试岗位分布接口
4. 面试得分分布接口
5. 5 维度平均分接口
