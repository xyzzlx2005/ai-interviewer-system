# 简历优化结果组件（resume-optimize）

简历优化结果展示组件，承接「AI 优化 / 规则模板降级 → 逐段改进对比 → 总体建议」的优化结果展示闭环。

> 设计规范真源：`.trae/specs/task17-resume-optimize/spec.md`
> API 契约真源：`docs/openapi.yaml` resume-optimize 标签
> 验收标准：宪法 S-04 简历优化效果（优化前后对比可展示，AI 改写有明确改进点说明）
> 降级策略：宪法 P-03（AI 不可用时降级为规则模板改写建议）

---

## 1. 目录结构

```text
components/resume-optimize/
└── ResumeOptimizeResult.tsx    简历优化结果展示（概览 + 逐段 diff + 总体建议）

types/
└── resume-optimize.ts         简历优化相关类型定义

utils/
└── diff.ts                   字符级 diff 工具（diffChars / diffStats）
```

---

## 2. ResumeOptimizeResult 组件

### 2.1 职责

展示简历优化结果，包含三个区域：
1. **结果概览卡片**：AI 生成 / 规则模板标识、优化项数量、优化类型、已优化字段标签
2. **逐段改进点**：按简历字段分组，每项展示原文 → 优化后的字符级 diff 对比、改进类型 Badge、增减字数统计、改进原因
3. **总体建议**：编号列表展示整体优化建议

### 2.2 Props API

| Prop                 | 类型                  | 必填 | 默认值 | 说明                              |
| -------------------- | --------------------- | ---- | ------ | --------------------------------- |
| `optimizeType`       | `string`             | 是   | -      | 优化类型（`full`/`skills`/`projects`）|
| `isAiGenerated`      | `boolean`            | 是   | -      | 是否 AI 生成（false 为规则模板降级）|
| `optimizedContent`   | `OptimizedContent`   | 是   | -      | 优化后的各字段内容                 |
| `improvements`       | `ImprovementItem[]`  | 是   | -      | 逐段改进项列表                     |
| `overallSuggestions` | `string[]`           | 是   | -      | 总体建议列表                       |

### OptimizedContent 类型

```ts
interface OptimizedContent {
  education?: string
  skills?: string
  project_exp?: string
  awards?: string
}
```

### ImprovementItem 类型

```ts
interface ImprovementItem {
  section: string                    // 字段名（education/skills/project_exp/awards）
  original_text: string             // 原文
  optimized_text: string            // 优化后文本
  improvement_type: 'quantification' | 'structure' | 'wording' | 'keyword'
  reason: string                    // 改进原因说明
}
```

### 2.3 使用示例

```tsx
import { ResumeOptimizeResult } from '@/components/resume-optimize/ResumeOptimizeResult'
import type { OptimizeResumeResponse } from '@/types/resume-optimize'

function OptimizeResultPage({ result }: { result: OptimizeResumeResponse }) {
  return (
    <ResumeOptimizeResult
      optimizeType={result.optimize_type}
      isAiGenerated={result.is_ai_generated}
      optimizedContent={result.optimized_content}
      improvements={result.improvements}
      overallSuggestions={result.overall_suggestions}
    />
  )
}
```

### 2.4 改进类型映射

| improvement_type | 中文名   | 颜色             | 说明                     |
| ---------------- | -------- | ---------------- | ------------------------ |
| `quantification` | 量化描述 | emerald（绿）    | 增加具体数据/量化指标     |
| `structure`      | 结构优化 | blue（蓝）       | 调整段落/列表结构         |
| `wording`        | 表达优化 | purple（紫）     | 优化措辞/语气             |
| `keyword`        | 关键词增强 | amber（橙）    | 补充岗位相关关键词        |

### 2.5 Diff 对比展示（满足 S-04）

每个改进项使用字符级 diff（`diffChars`）渲染对比：
- **原文区**（红色背景）：删除内容带删除线，保留内容半透明
- **优化后区**（绿色背景）：新增内容带高亮背景，保留内容半透明
- **统计**：显示 `+N 字 / -M 字` 增减量

### 2.6 降级策略（宪法 P-03）

| 场景              | `isAiGenerated` | 展示效果                                   | 用户感知                       |
| ----------------- | --------------- | ------------------------------------------ | ------------------------------ |
| AI 正常           | `true`          | 蓝紫色主题 + "AI 智能优化完成" + "AI 生成" Badge | AI 深度优化                   |
| AI 不可用（降级） | `false`         | 橙色主题 + "模板优化建议" + "规则模板" Badge     | 提示 AI 暂不可用，展示基础建议 |

### 2.7 设计取舍

- diff 渲染使用项目自研的 `@/utils/diff`（`diffChars` / `diffStats`），不引入外部 diff 库。
- 改进项按 `section` 字段分组展示，每组对应一个简历字段的卡片。
- 概览卡片顶部色条根据 AI / 模板动态变色，视觉区分明显。

---

## 3. 关联 API 调用（openapi.yaml resume-optimize 标签）

| 方法 | 端点                            | 用途                   | 调用位置             |
| ---- | ------------------------------- | ---------------------- | -------------------- |
| POST | `/api/resume/optimize`         | 触发简历优化           | OptimizePage         |
| GET  | `/api/resume/optimize/{id}`    | 获取优化结果详情       | OptimizeResultPage   |
| GET  | `/api/resume/optimize/history` | 优化历史列表           | OptimizeHistoryPage  |
| POST | `/api/resume/optimize/{id}/apply` | 应用优化到简历      | OptimizeResultPage   |
