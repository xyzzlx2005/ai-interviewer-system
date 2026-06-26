# UI 基础组件（ui）

项目 UI 组件目录，包含两类：

1. **shadcn/ui 生成组件**（button、card、dialog、input、textarea、tabs、badge、avatar、skeleton、separator、label、field、dropdown-menu、navigation-menu、alert-dialog、sonner）：由 `shadcn` CLI 生成，遵循 shadcn/ui 规范，此处不重复文档，参见 [shadcn/ui 官方文档](https://ui.shadcn.com/)。
2. **自定义业务状态组件**（`empty-state`、`error-state`）：本项目为统一列表/详情的空与错误状态而封装，文档见下。

> 设计规范真源：`.trae/specs/task10-web-portal/design-system.md` §7.8 空状态 / 错误状态

---

## 1. 目录结构

```text
components/ui/
├── empty-state.tsx        空状态组件（图标 + 标题 + 描述 + 可选 CTA）
├── error-state.tsx        错误状态组件（错误图标 + 标题 + 描述 + 可选重试）
├── badge.tsx              shadcn/ui（含 success/warning/info 语义变体扩展）
├── button.tsx             shadcn/ui
├── card.tsx               shadcn/ui
├── ...                    其余 shadcn/ui 组件
└── sonner.tsx             Toast 容器（基于 sonner）
```

---

## 2. EmptyState 空状态组件

### 2.1 职责

在列表/详情数据为空时，提供统一的「图标 + 标题 + 描述 + 可选 CTA」布局，避免各页面重复实现。居中排版，配 muted 圆形图标背景。

### 2.2 Props API

| Prop          | 类型                                     | 必填 | 说明                           |
| ------------- | ---------------------------------------- | ---- | ------------------------------ |
| `icon`        | `LucideIcon`                             | 是   | 装饰图标（lucide 图标组件）    |
| `title`       | `string`                                 | 是   | 主标题                         |
| `description` | `string`                                 | 是   | 辅助描述                       |
| `action`      | `{ label: string; onClick: () => void }` | 否   | 可选主操作按钮（如「去面试」） |

### 2.3 使用示例

```tsx
import { Inbox } from 'lucide-react'
import { EmptyState } from '@/components/ui/empty-state'

// 无 CTA
<EmptyState
  icon={Inbox}
  title="暂无岗位"
  description="当前分类下还没有可用岗位，请尝试切换其他分类"
/>

// 带 CTA
import { History } from 'lucide-react'
import { useNavigate } from 'react-router-dom'

const navigate = useNavigate()
<EmptyState
  icon={History}
  title="还没有面试记录"
  description="完成你的第一次模拟面试，这里将展示你的成绩与反馈"
  action={{ label: '去面试', onClick: () => navigate('/positions') }}
/>
```

---

## 3. ErrorState 错误状态组件

### 3.1 职责

在数据加载失败时，提供统一的「错误图标 + 标题 + 描述 + 可选重试」布局。用于接口 5xx / 网络异常 / 404 等场景，配合各页面的重试回调。

### 3.2 Props API

| Prop          | 类型         | 必填 | 默认值                           | 说明                                          |
| ------------- | ------------ | ---- | -------------------------------- | --------------------------------------------- |
| `icon`        | `LucideIcon` | 否   | `CircleAlert`                    | 错误图标                                      |
| `title`       | `string`     | 否   | `加载失败`                       | 错误标题                                      |
| `description` | `string`     | 否   | `网络连接失败，请检查网络后重试` | 错误描述                                      |
| `onRetry`     | `() => void` | 否   | -                                | 重试回调；不传则不显示重试按钮（如 404 场景） |
| `retryLabel`  | `string`     | 否   | `重试`                           | 重试按钮文案                                  |

### 3.3 使用示例

```tsx
import { ErrorState } from '@/components/ui/error-state'

// 网络错误 + 重试
<ErrorState description="网络连接失败，请检查网络后重试" onRetry={refetch} />

// 404 场景（无重试按钮）
<ErrorState
  title="面试记录不存在"
  description="该记录可能已被删除"
  onRetry={undefined}
/>
```

### 3.4 WCAG 可访问性

| 元素     | 颜色                    | 对比度 | 标准                      |
| -------- | ----------------------- | ------ | ------------------------- |
| 错误图标 | `text-destructive`      | 3:1+   | UI 组件合规（AA 3:1）     |
| 标题     | `text-foreground`       | 15.3:1 | 满足 AA 正常文本（4.5:1） |
| 描述     | `text-muted-foreground` | 4.57:1 | 满足 AA 正常文本（4.5:1） |

---

## 4. Badge 语义变体扩展

shadcn/ui 默认 Badge 变体基础上，本项目扩展了三个语义变体（见 `badge.tsx` 的 `badgeVariants`）：

| 变体          | 用途          | 使用场景         |
| ------------- | ------------- | ---------------- |
| `success`     | 成功 / 优秀   | 得分 ≥ 80        |
| `warning`     | 警告 / 良好   | 得分 60-79       |
| `destructive` | 错误 / 待提升 | 得分 < 60        |
| `info`        | 信息 / 进行中 | 面试状态：进行中 |

> 变体映射逻辑见 `@/lib/scores`（`getScoreBadge` / `getStatusBadge`），与 `badge.tsx` 的 `badgeVariants` 保持同步。

---

## 5. 设计取舍

- 自定义状态组件（`empty-state` / `error-state`）统一居中布局与图标背景，确保全站空/错误态视觉一致。
- `error-state` 的 `onRetry` 为可选，区分「可重试」（网络错误）与「不可重试」（404）场景。
- shadcn/ui 生成组件不重复文档，避免与官方文档脱节产生维护负担。
