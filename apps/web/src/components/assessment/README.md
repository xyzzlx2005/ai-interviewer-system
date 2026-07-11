# 职业测评模块组件（assessment）

职业测评功能的核心交互组件群，实现「答题 → 提交 → 结果展示」的测评全流程，支持霍兰德和 MBTI 两种测评类型。

> 设计规范真源：`.trae/specs/task15-career-assessment/spec.md`
> API 契约真源：`docs/openapi.yaml` career 标签

---

## 1. 目录结构

```text
components/assessment/
├── QuestionPlayer.tsx        答题器（题目展示 + 选项交互 + 导航 + 自动保存）
├── AssessmentHistoryList.tsx  测评历史列表（卡片 + 状态 Badge + 继续/查看操作）
├── ReportContent.tsx          AI 分析报告展示（Markdown 渲染 + 降级警告）
├── HollandResult.tsx          霍兰德结果展示（3 字母代码 + 6 维度柱状图 + 排名）
└── MbtiResult.tsx             MBTI 结果展示（4 字母类型 + 4 维度百分比条）

types/
└── assessment.ts              测评类型定义（AssessmentQuestion / HollandScores / MbtiScores 等）
```

---

## 2. QuestionPlayer 组件

### 2.1 职责

测评答题器，提供单题展示、选项交互、题目导航和自动保存功能：

- 顶部进度条：显示「第 N / M 题」和百分比进度，支持 `role="progressbar"` 无障碍标记
- 题目卡片：题目标签（量表题/迫选题）+ 题目文本
- 选项区域：根据题型渲染不同布局
  - `likert`（量表题）：5 列网格，选项编号 1-5 + 选项文本
  - `forced`（迫选题）：纵向列表，选项 A/B + 选项文本
- 导航按钮：上一题 / 下一题 / 提交测评（最后一题）
- 自动保存：答题后 3 秒防抖保存，切题时立即保存

### 2.2 Props API

| 属性名 | 类型 | 默认值 | 说明 |
|--------|------|--------|------|
| `questions` | `AssessmentQuestion[]` | - | 必填，题目列表 |
| `currentIndex` | `number` | - | 必填，当前题目索引（从 0 开始） |
| `answers` | `Record<string, number \| string>` | - | 必填，已有答案映射（question_id → value） |
| `onAnswerChange` | `(questionId: number, value: number \| string) => void` | - | 必填，答案变更回调 |
| `onIndexChange` | `(index: number) => void` | - | 必填，切换题目索引回调 |
| `onSave` | `() => void` | - | 必填，保存进度回调 |
| `onSubmit` | `() => void` | - | 必填，提交测评回调（最后一题触发） |
| `isSubmitting` | `boolean` | `false` | 可选，提交中状态（禁用提交按钮） |

### 2.3 使用示例

```tsx
import { QuestionPlayer } from '@/components/assessment/QuestionPlayer'
import type { AssessmentQuestion } from '@/types/assessment'

function AssessmentPage({
  questions,
  currentIndex,
  answers,
}: {
  questions: AssessmentQuestion[]
  currentIndex: number
  answers: Record<string, number | string>
}) {
  return (
    <QuestionPlayer
      questions={questions}
      currentIndex={currentIndex}
      answers={answers}
      onAnswerChange={(qid, val) => console.log('答题', qid, val)}
      onIndexChange={(idx) => console.log('切题', idx)}
      onSave={() => console.log('保存进度')}
      onSubmit={() => console.log('提交测评')}
      isSubmitting={false}
    />
  )
}
```

### 2.4 自动保存策略

| 触发时机 | 行为 |
|---------|------|
| 答题后 | 启动 3 秒防抖计时器，到期后调用 `onSave` |
| 切换上一题/下一题 | 清除计时器，立即调用 `onSave` |
| 提交测评 | 清除计时器，调用 `onSubmit` |
| 组件卸载 | 清除计时器（`useEffect` cleanup） |

保存状态提示：防抖保存期间显示「自动保存中...」动画文本，保存完成后保留 300ms 后消失。

### 2.5 答案值规则

| 题型 | 值类型 | 值范围 | 说明 |
|------|--------|--------|------|
| `likert` | `number` | 1-5 | 选项索引 + 1（5 级量表） |
| `forced` | `string` | `'A'` / `'B'` | `String.fromCharCode(65 + index)` |

### 2.6 交互约束

- 上一题按钮：第一题时禁用
- 下一题按钮：当前题未作答时禁用
- 提交按钮：最后一题且当前题未作答时禁用

---

## 3. AssessmentHistoryList 组件

### 3.1 职责

测评历史记录卡片列表，按时间倒序展示：

- 加载中：显示 3 个骨架屏卡片
- 空数据：显示「暂无测评记录」占位卡片
- 卡片信息：类型图标（渐变背景）、测评名称、状态 Badge、创建时间、类型代码
- 操作按钮：进行中 → 「继续」（跳转答题页）；已完成 → 「查看」（跳转结果页）

### 3.2 Props API

| 属性名 | 类型 | 默认值 | 说明 |
|--------|------|--------|------|
| `items` | `AssessmentListItem[]` | - | 必填，测评记录列表 |
| `isLoading` | `boolean` | `false` | 可选，是否加载中（显示骨架屏） |

### 3.3 使用示例

```tsx
import { AssessmentHistoryList } from '@/components/assessment/AssessmentHistoryList'
import type { AssessmentListItem } from '@/types/assessment'

function HistoryPage({ items, isLoading }: {
  items: AssessmentListItem[]
  isLoading: boolean
}) {
  return <AssessmentHistoryList items={items} isLoading={isLoading} />
}
```

### 3.4 测评类型映射

| `assessment_type` | 中文名称 | 图标渐变色 |
|-------------------|---------|-----------|
| `holland` | 霍兰德职业兴趣测评 | `from-emerald-500 to-teal-500` |
| `mbti` | MBTI 性格类型测评 | `from-violet-500 to-purple-500` |

### 3.5 状态映射

| `status` 值 | Badge variant | 文案 | 操作按钮 |
|------------|---------------|------|---------|
| `in_progress` | `secondary` | 进行中 | 「继续」→ `/assessment/{type}` |
| `completed` | `default` | 已完成 | 「查看」→ `/assessment/result/{id}` |

### 3.6 设计取舍

- 组件内部使用 `useNavigate` 进行路由跳转，不暴露跳转回调
- 列表在组件内按 `created_at` 倒序排序，无需父组件预排序
- 日期格式化统一使用 `@/lib/format` 的 `formatDateTime`（`YYYY-MM-DD HH:mm`）

---

## 4. ReportContent 组件

### 4.1 职责

展示 AI 分析报告内容，支持 Markdown 渲染和降级提示：

- 加载中：骨架屏卡片
- 空内容：显示「暂无报告内容」占位卡片
- 正常内容：Markdown 渲染 + Sparkles 图标标题
- 降级模式：顶部黄色警告条「AI 深度分析暂不可用」

### 4.2 Props API

| 属性名 | 类型 | 默认值 | 说明 |
|--------|------|--------|------|
| `content` | `string \| null` | - | 可选，报告内容（Markdown 格式或纯文本） |
| `isDegraded` | `boolean` | `false` | 可选，是否降级模式 |
| `isLoading` | `boolean` | `false` | 可选，是否加载中 |

### 4.3 使用示例

```tsx
import { ReportContent } from '@/components/assessment/ReportContent'

function ReportView({ content, isDegraded, isLoading }: {
  content?: string | null
  isDegraded: boolean
  isLoading: boolean
}) {
  return (
    <ReportContent
      content={content}
      isDegraded={isDegraded}
      isLoading={isLoading}
    />
  )
}
```

### 4.4 支持的 Markdown 语法

组件内置简单 Markdown 渲染器（不引入大型依赖）：

| 语法 | 说明 |
|------|------|
| `# / ## / ###` | 三级标题 |
| `- / *` | 无序列表 |
| `**text**` | 粗体（行内） |
| 普通文本 | 段落 |

### 4.5 降级模式

`isDegraded` 为 `true` 时，在报告内容上方显示黄色警告条：

- 图标：`AlertTriangleIcon`
- 标题：「AI 深度分析暂不可用」
- 描述：当前展示的是基础评估报告。AI 服务恢复后可点击"重新生成"获取完整深度分析

### 4.6 设计取舍

- Markdown 渲染为组件内联实现（`renderSimpleMarkdown` 函数），不依赖 `MarkdownRenderer` 组件，避免循环引用
- 支持行内粗体渲染（`**text**` → `<strong>`），其他行内语法不支持

---

## 5. HollandResult 组件

### 5.1 职责

展示霍兰德职业兴趣测评结果：

- **3 字母代码徽章卡片**：取分最高的 3 个维度，每个字母以渐变色方块展示
- **6 维度得分柱状图**：按得分从高到低排序，每维度含名称、得分、进度条、描述
- **排名徽章**：前三名维度的卡片展示

### 5.2 Props API

| 属性名 | 类型 | 默认值 | 说明 |
|--------|------|--------|------|
| `scores` | `HollandScores` | - | 必填，六维度得分（R/I/A/S/E/C） |
| `hollandCode` | `string` | - | 可选，3 字母代码。不传时按得分自动计算 |

### 5.3 使用示例

```tsx
import { HollandResult } from '@/components/assessment/HollandResult'
import type { HollandScores } from '@/types/assessment'

function ResultView({ scores }: { scores: HollandScores }) {
  return <HollandResult scores={scores} />
}
```

### 5.4 六维度映射

| 代码 | 名称 | 颜色渐变 | 描述 |
|------|------|---------|------|
| R | 现实型 | `from-red-500 to-orange-500` | 喜欢动手操作、机械、工具相关工作 |
| I | 研究型 | `from-blue-500 to-cyan-500` | 喜欢研究、分析、探索理论问题 |
| A | 艺术型 | `from-purple-500 to-pink-500` | 喜欢创意、艺术、设计与表达 |
| S | 社会型 | `from-green-500 to-emerald-500` | 喜欢帮助他人、教育、社会服务 |
| E | 企业型 | `from-amber-500 to-yellow-500` | 喜欢领导、管理、说服与商业 |
| C | 常规型 | `from-slate-500 to-gray-500` | 喜欢整理、规章、事务性工作 |

### 5.5 代码计算逻辑

若不传入 `hollandCode`，组件按得分从高到低取前 3 个维度的字母拼接：

```text
scores = { R: 40, I: 35, A: 20, S: 15, E: 10, C: 5 }
→ 排序后取前 3：R(40) > I(35) > A(20)
→ hollandCode = "RIA"
```

### 5.6 设计取舍

- 柱状图为纯 CSS/SVG 实现（进度条 + 渐变色），不引入图表库
- 得分进度条宽度按 `score / maxScore` 计算，`maxScore` 取所有维度最大值与 50 的较大值
- 可访问性：进度条使用 `role="progressbar"` + `aria-valuenow/min/max`

---

## 6. MbtiResult 组件

### 6.1 职责

展示 MBTI 性格类型测评结果：

- **4 字母类型大卡片**：每个字母以渐变色方块展示 + 类型描述
- **4 维度偏好分析**：每维度显示左右两极得分和占比，双色进度条
- **维度说明卡片**：4 个维度主导极的概览

### 6.2 Props API

| 属性名 | 类型 | 默认值 | 说明 |
|--------|------|--------|------|
| `scores` | `MbtiScores` | - | 必填，四维度得分数据 |
| `mbtiType` | `string` | - | 可选，4 字母类型代码。不传时按得分自动计算 |

### 6.3 使用示例

```tsx
import { MbtiResult } from '@/components/assessment/MbtiResult'
import type { MbtiScores } from '@/types/assessment'

function ResultView({ scores }: { scores: MbtiScores }) {
  return <MbtiResult scores={scores} />
}
```

### 6.4 四维度映射

| 维度 key | 左极 | 右极 | 左色 | 右色 |
|---------|------|------|------|------|
| EI | 外向（E） | 内向（I） | `from-amber-500 to-orange-500` | `from-blue-500 to-indigo-500` |
| SN | 实感（S） | 直觉（N） | `from-green-500 to-emerald-500` | `from-purple-500 to-violet-500` |
| TF | 思考（T） | 情感（F） | `from-slate-500 to-gray-500` | `from-rose-500 to-pink-500` |
| JP | 判断（J） | 感知（P） | `from-cyan-500 to-teal-500` | `from-yellow-500 to-amber-500` |

### 6.5 类型计算逻辑

若不传入 `mbtiType`，组件按每维度得分高低自动计算 4 字母类型：

```text
EI: left_score >= right_score ? 'E' : 'I'
SN: left_score >= right_score ? 'S' : 'N'
TF: left_score >= right_score ? 'T' : 'F'
JP: left_score >= right_score ? 'J' : 'P'
→ 拼接为 4 字母代码（如 "INTJ"）
```

### 6.6 16 种类型描述

组件内置 16 种 MBTI 类型的中文描述（如 INTJ → "建筑师 - 富有想象力和战略性的思想家"），未匹配时显示"独特的性格类型"。

### 6.7 设计取舍

- 百分比条为双色（左极 + 右极），中间白色分隔线标记 50% 位置
- 得分相等时（`left_score >= right_score`）偏好左侧
- 4 字母方块带入场动画延迟（`animationDelay: idx * 150ms`）
- 可访问性：进度条使用 `role="progressbar"` + `aria-valuenow/min/max`

---

## 7. 关联 API 调用（openapi.yaml career 标签）

| 方法 | 端点 | 用途 | 调用位置 |
|------|------|------|---------|
| POST | `/api/career/assessments/{type}/start` | 开始测评（获取题目） | `AssessmentPage` |
| PUT | `/api/career/assessments/{id}/progress` | 保存答题进度 | `AssessmentPage` |
| POST | `/api/career/assessments/{id}/submit` | 提交测评 | `AssessmentPage` |
| GET | `/api/career/assessments` | 获取测评历史列表 | `AssessmentHistoryPage` |
| GET | `/api/career/assessments/{id}` | 获取测评详情（含结果） | `AssessmentResultPage` |

---

## 8. 降级策略

测评报告响应包含 `is_degraded` 和 `report_status` 字段：

| `report_status` | 含义 | 前端处理 |
|-----------------|------|---------|
| `none` | 未生成报告 | 不显示报告区域 |
| `generating` | 报告生成中 | 显示加载提示 |
| `completed` | 报告已就绪 | 正常展示 `ReportContent` |
| `failed` | 生成失败 | `ReportContent` 的 `isDegraded=true`，展示基础报告 + 降级警告 |

降级时组件展示基础评估报告（评分公式计算 + 模板化评语），并提示用户 AI 服务恢复后可重新生成（宪法 P-03 降级策略）。

---

## 9. 注意事项

- `QuestionPlayer` 的自动保存计时器使用 `useRef` 存储，避免组件重渲染时丢失
- `HollandResult` 和 `MbtiResult` 的代码计算逻辑在前端完成，后端 `type_code` 字段优先使用
- `ReportContent` 的 Markdown 渲染器与 `article/MarkdownRenderer` 是独立实现，测评报告仅支持基础语法（标题/列表/粗体/段落）
- `AssessmentHistoryList` 内部使用 `useNavigate` 进行路由跳转，需在 `Router` 上下文内使用
