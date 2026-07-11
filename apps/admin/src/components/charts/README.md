# 运营管理后台图表组件（charts）

基于 ECharts 的数据可视化图表组件库，封装了后台数据看板常用的图表类型，统一主题色板和默认配置。

> 技术栈：ECharts 5 + echarts-for-react

---

## 1. 目录结构

```text
components/charts/
├── BaseChart.tsx     图表基类（ECharts 实例管理 + resize + loading/empty 状态）
├── BarChart.tsx      柱状图（支持纵向/横向）
├── LineChart.tsx     折线图（支持平滑曲线 + 面积图）
├── PieChart.tsx      饼图/环形图（支持自定义半径和中心位置）
├── RadarChart.tsx    雷达图（支持多系列 + 填充区域）
├── StatCard.tsx     统计卡片（数值 + 图标 + 趋势 + 颜色主题）
├── theme.ts          图表主题配置（色板 + 默认 option + StatCard 颜色）
└── index.ts          统一导出入口
```

---

## 2. BaseChart 图表基类组件

### 2.1 职责

所有图表组件的基类，负责：

- ECharts 实例创建与生命周期管理
- 窗口 resize 自动适配（防抖 200ms）
- 加载中状态（ECharts 内置 loading）
- 空数据状态（SVG 图标 + 文案）
- 主题配置合并（`defaultChartOption` 与传入 option 浅合并）

### 2.2 Props API

| 属性名 | 类型 | 默认值 | 说明 |
|--------|------|--------|------|
| `option` | `EChartsOption` | - | 必填，ECharts 配置项 |
| `height` | `number \| string` | `300` | 可选，图表高度 |
| `loading` | `boolean` | `false` | 可选，是否显示加载动画 |
| `empty` | `boolean` | `false` | 可选，是否显示空数据状态 |
| `emptyText` | `string` | `'暂无数据'` | 可选，空数据提示文案 |
| `onChartReady` | `(chart: unknown) => void` | - | 可选，图表实例就绪回调 |
| `className` | `string` | - | 可选，附加类名 |
| `notMerge` | `boolean` | `true` | 可选，是否不合并配置（全量替换） |

### 2.3 使用示例

```tsx
import BaseChart from '@/components/charts/BaseChart'
import type { EChartsOption } from 'echarts'

const option: EChartsOption = {
  xAxis: { type: 'category', data: ['周一', '周二', '周三'] },
  yAxis: { type: 'value' },
  series: [{ type: 'bar', data: [120, 200, 150] }],
}

function MyChart() {
  return <BaseChart option={option} height={250} />
}
```

### 2.4 设计取舍

- resize 事件使用防抖（200ms），避免频繁 resize 导致性能问题
- `empty` 状态不渲染 ECharts 实例，直接展示 SVG 占位，节省资源
- `notMerge=true` 默认全量替换配置，避免多次渲染时配置残留问题

---

## 3. BarChart 柱状图组件

### 3.1 职责

柱状图/条形图组件，支持纵向（默认）和横向两种模式。

### 3.2 Props API

| 属性名 | 类型 | 默认值 | 说明 |
|--------|------|--------|------|
| `data` | `BarChartData` | - | 必填，图表数据 |
| `horizontal` | `boolean` | `false` | 可选，是否横向（条形图） |
| `yAxisName` | `string` | - | 可选，Y 轴名称 |
| `xAxisName` | `string` | - | 可选，X 轴名称 |
| `height` | `number \| string` | `300` | 可选，图表高度 |
| `loading` | `boolean` | `false` | 可选，加载中 |
| `empty` | `boolean` | `false` | 可选，空数据 |
| `emptyText` | `string` | `'暂无数据'` | 可选，空数据文案 |
| `showLegend` | `boolean` | `true` | 可选，是否显示图例（单系列自动隐藏） |
| `barWidth` | `number \| string` | `'auto'` | 可选，柱子宽度 |
| `onChartReady` | `(chart: unknown) => void` | - | 可选，实例就绪回调 |
| `className` | `string` | - | 可选，附加类名 |

### BarChartData 类型

```ts
interface BarChartData {
  xAxis: string[]           // X 轴分类数据
  series: Array<{
    name: string            // 系列名称
    data: number[]          // 数据值
    color?: string          // 自定义颜色（可选）
  }>
}
```

### 3.3 使用示例

```tsx
import { BarChart } from '@/components/charts/BarChart'

function UserGrowthChart() {
  return (
    <BarChart
      data={{
        xAxis: ['1月', '2月', '3月', '4月', '5月'],
        series: [
          { name: '新增用户', data: [120, 200, 150, 80, 70] },
          { name: '活跃用户', data: [300, 400, 350, 280, 320] },
        ],
      }}
      height={300}
      yAxisName="人数"
    />
  )
}
```

### 3.4 设计取舍

- 横向模式自动交换 X/Y 轴配置
- 多系列时自动显示图例，单系列时隐藏图例
- 柱子圆角：纵向 `[4,4,0,0]`（上圆下直），横向 `[0,4,4,0]`（左直右圆）

---

## 4. LineChart 折线图组件

### 4.1 职责

折线图组件，支持平滑曲线和面积填充两种变体。

### 4.2 Props API

| 属性名 | 类型 | 默认值 | 说明 |
|--------|------|--------|------|
| `data` | `LineChartData` | - | 必填，图表数据 |
| `yAxisName` | `string` | - | 可选，Y 轴名称 |
| `height` | `number \| string` | `300` | 可选，图表高度 |
| `loading` | `boolean` | `false` | 可选，加载中 |
| `empty` | `boolean` | `false` | 可选，空数据 |
| `emptyText` | `string` | `'暂无数据'` | 可选，空数据文案 |
| `smooth` | `boolean` | `false` | 可选，是否平滑曲线 |
| `areaStyle` | `boolean` | `false` | 可选，是否面积填充 |
| `showLegend` | `boolean` | `true` | 可选，是否显示图例 |
| `onChartReady` | `(chart: unknown) => void` | - | 可选，实例就绪回调 |
| `className` | `string` | - | 可选，附加类名 |

### 4.3 使用示例

```tsx
import { LineChart } from '@/components/charts/LineChart'

function TrendChart() {
  return (
    <LineChart
      data={{
        xAxis: ['周一', '周二', '周三', '周四', '周五', '周六', '周日'],
        series: [{ name: '面试次数', data: [5, 8, 6, 10, 12, 7, 9] }],
      }}
      smooth
      areaStyle
      height={250}
    />
  )
}
```

### 4.4 设计取舍

- 面积填充使用线性渐变（从上到下渐透明），多系列时透明度递减
- `showSymbol: false` 默认不显示数据点，仅在 hover 时高亮
- 图例仅在多系列时显示

---

## 5. PieChart 饼图组件

### 5.1 职责

饼图/环形图组件，支持自定义半径和中心位置。

### 5.2 Props API

| 属性名 | 类型 | 默认值 | 说明 |
|--------|------|--------|------|
| `data` | `PieChartDataItem[]` | - | 必填，饼图数据 |
| `type` | `'pie' \| 'doughnut'` | `'pie'` | 可选，饼图类型（实心/环形） |
| `radius` | `number \| string \| [number \| string, number \| string]` | - | 可选，半径（环形为 `[inner, outer]`） |
| `height` | `number \| string` | `300` | 可选，图表高度 |
| `loading` | `boolean` | `false` | 可选，加载中 |
| `empty` | `boolean` | `false` | 可选，空数据 |
| `emptyText` | `string` | `'暂无数据'` | 可选，空数据文案 |
| `showLegend` | `boolean` | `true` | 可选，是否显示图例 |
| `center` | `(string \| number)[]` | `['40%', '50%']` | 可选，圆心位置 |
| `onChartReady` | `(chart: unknown) => void` | - | 可选，实例就绪回调 |
| `className` | `string` | - | 可选，附加类名 |

### PieChartDataItem 类型

```ts
interface PieChartDataItem {
  name: string       // 数据项名称
  value: number      // 数据值
  color?: string     // 自定义颜色（可选，默认使用色板循环）
}
```

### 5.3 使用示例

```tsx
import { PieChart } from '@/components/charts/PieChart'

function CategoryDistribution() {
  return (
    <PieChart
      data={[
        { name: '技术', value: 45 },
        { name: '产品', value: 25 },
        { name: '运营', value: 15 },
        { name: '设计', value: 15 },
      ]}
      type="doughnut"
      height={300}
    />
  )
}
```

### 5.4 设计取舍

- `doughnut` 类型默认 `radius=['45%', '70%']`，`pie` 类型默认 `radius='70%'`
- 图例为垂直方向（`orient: 'vertical'`），右侧居中
- 每个扇区有 2px 白色边框分隔，hover 时放大 8px 并显示标签
- 未指定 `color` 的数据项按 `chartColors` 色板循环取色

---

## 6. RadarChart 雷达图组件

### 6.1 职责

雷达图组件，支持多系列对比和区域填充。

### 6.2 Props API

| 属性名 | 类型 | 默认值 | 说明 |
|--------|------|--------|------|
| `indicators` | `RadarIndicator[]` | - | 必填，维度指标列表 |
| `series` | `RadarSeriesData[]` | - | 必填，系列数据列表 |
| `height` | `number \| string` | `300` | 可选，图表高度 |
| `loading` | `boolean` | `false` | 可选，加载中 |
| `empty` | `boolean` | `false` | 可选，空数据 |
| `emptyText` | `string` | `'暂无数据'` | 可选，空数据文案 |
| `showLegend` | `boolean` | `true` | 可选，是否显示图例 |
| `fillArea` | `boolean` | `true` | 可选，是否填充区域 |
| `onChartReady` | `(chart: unknown) => void` | - | 可选，实例就绪回调 |
| `className` | `string` | - | 可选，附加类名 |

### 类型定义

```ts
interface RadarIndicator {
  name: string    // 维度名称
  max: number     // 维度最大值
}

interface RadarSeriesData {
  name: string     // 系列名称
  data: number[]   // 各维度数据值
  color?: string   // 自定义颜色（可选）
}
```

### 6.3 使用示例

```tsx
import { RadarChart } from '@/components/charts/RadarChart'

function ScoreRadar() {
  return (
    <RadarChart
      indicators={[
        { name: '专业能力', max: 100 },
        { name: '逻辑思维', max: 100 },
        { name: '沟通表达', max: 100 },
        { name: '岗位匹配度', max: 100 },
        { name: '抗压能力', max: 100 },
      ]}
      series={[
        { name: '用户 A', data: [85, 72, 68, 90, 75] },
        { name: '平均分', data: [70, 65, 60, 75, 68] },
      ]}
      height={300}
    />
  )
}
```

### 6.4 设计取舍

- 雷达图为多边形（`shape: 'polygon'`），5 等分（`splitNumber: 5`）
- 区域填充使用半透明色（`color + '33'` 后缀），多系列可叠加
- 图例仅在多系列时显示

---

## 7. StatCard 统计卡片组件

### 7.1 职责

数据看板统计卡片，展示核心指标数值、图标、趋势变化。

### 7.2 Props API

| 属性名 | 类型 | 默认值 | 说明 |
|--------|------|--------|------|
| `title` | `string` | - | 必填，指标名称 |
| `value` | `number \| string` | - | 必填，指标数值（number 自动千分位格式化） |
| `icon` | `ReactNode` | - | 可选，右侧图标 |
| `trend` | `{ value: number; isUp: boolean; label?: string }` | - | 可选，趋势变化 |
| `color` | `StatCardColor` | `'blue'` | 可选，图标颜色主题 |
| `onClick` | `() => void` | - | 可选，点击回调（传入时变为可点击） |
| `className` | `string` | - | 可选，附加类名 |
| `suffix` | `string` | `''` | 可选，数值后缀（如 `%`、`人`） |

### StatCardColor 类型

```ts
type StatCardColor = 'blue' | 'green' | 'purple' | 'orange' | 'red'
```

### 7.3 使用示例

```tsx
import { StatCard } from '@/components/charts/StatCard'
import { Users } from 'lucide-react'

function Dashboard() {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      <StatCard
        title="总用户数"
        value={1234}
        suffix="人"
        icon={<Users />}
        color="blue"
        trend={{ value: 12.5, isUp: true, label: '较上月' }}
      />
      <StatCard
        title="今日面试"
        value={56}
        suffix="场"
        icon={<Video />}
        color="green"
        trend={{ value: 3.2, isUp: false, label: '较昨日' }}
      />
    </div>
  )
}
```

### 7.4 颜色主题

| `color` | 文字色 | 背景色 | 边框色 |
|---------|--------|--------|--------|
| `blue` | `text-blue-600` | `bg-blue-50` | `border-blue-100` |
| `green` | `text-green-600` | `bg-green-50` | `border-green-100` |
| `purple` | `text-purple-600` | `bg-purple-50` | `border-purple-100` |
| `orange` | `text-orange-600` | `bg-orange-50` | `border-orange-100` |
| `red` | `text-red-600` | `bg-red-50` | `border-red-100` |

### 7.5 设计取舍

- `value` 为 `number` 类型时自动调用 `toLocaleString()` 千分位格式化
- 可点击时（`onClick` 传入）添加 hover 动画（`hover:shadow-md hover:-translate-y-0.5`）和键盘支持（Enter/Space）
- 趋势上升为绿色 `TrendingUp`，下降为红色 `TrendingDown`

---

## 8. 主题配置（theme.ts）

### 8.1 色板（chartColors）

10 种分类色，按顺序循环使用：

| 索引 | 色值 | 颜色 |
|------|------|------|
| 0 | `#2563eb` | 蓝 |
| 1 | `#10b981` | 绿 |
| 2 | `#8b5cf6` | 紫 |
| 3 | `#f59e0b` | 橙 |
| 4 | `#ef4444` | 红 |
| 5 | `#06b6d4` | 青 |
| 6 | `#ec4899` | 粉 |
| 7 | `#84cc16` | 黄绿 |
| 8 | `#f97316` | 深橙 |
| 9 | `#6366f1` | 靛蓝 |

### 8.2 状态色（statusColors）

| 名称 | 色值 | 用途 |
|------|------|------|
| `success` | `#10b981` | 成功/增长 |
| `warning` | `#f59e0b` | 警告/待处理 |
| `danger` | `#ef4444` | 危险/下降 |
| `info` | `#3b82f6` | 信息/提示 |
| `secondary` | `#64748b` | 次要/中性 |

### 8.3 默认配置

`defaultChartOption` 提供全局默认样式：

- 字体：Inter 系统字体栈，12px，`#64748b`
- tooltip：深色背景（`rgba(15,23,42,0.95)`），白色文字
- legend：右上角，12px
- grid：`containLabel: true`，自动包含标签

各类图表在此基础上扩展自己的默认配置（`lineChartDefault` / `barChartDefault` / `pieChartDefault` / `radarChartDefault`）。

---

## 9. 统一导出（index.ts）

所有组件和类型通过 `index.ts` 统一导出，使用时可从单一入口导入：

```tsx
import {
  BaseChart,
  StatCard,
  BarChart,
  LineChart,
  PieChart,
  RadarChart,
  chartColors,
  statusColors,
  statCardColors,
} from '@/components/charts'
```

---

## 10. 注意事项

- 所有图表组件底层使用 `echarts-for-react`，需确保项目中已安装 `echarts` 和 `echarts-for-react` 依赖
- `BaseChart` 的 resize 事件监听在组件卸载时自动清理，无需手动管理
- 空数据状态（`empty=true` 或数据为空数组）不渲染 ECharts 实例，展示 SVG 占位
- `StatCard` 的 `trend.value` 为百分比数值（如 `12.5` 表示 12.5%），组件自动添加 `%` 符号
- 图表渲染使用 `canvas` 渲染器（`opts={{ renderer: 'canvas' }}`），性能优于 SVG
