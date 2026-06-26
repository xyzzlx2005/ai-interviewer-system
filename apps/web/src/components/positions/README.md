# 岗位选择模块组件（positions）

岗位选择页（`/positions`）的展示与交互组件群，承接「浏览岗位 → 分类筛选 → 创建面试会话」的入口闭环。

> 设计规范真源：`.trae/specs/task10-web-portal/design-system.md` §4.4 岗位选择页 / §6.2.3 响应式网格 / §7.6 骨架屏
> API 契约真源：`docs/openapi.yaml` content 标签

---

## 1. 目录结构

```text
components/positions/
├── PositionCard.tsx     岗位卡片（Avatar 首字图标 + 名称 + 分类 Badge + 开始面试按钮）
└── PositionList.tsx     岗位列表（分类 Tabs + 响应式网格 + 加载/空/错误状态）

pages/
└── PositionsPage.tsx    页面 controller（数据获取 + 创建会话 + 跳转面试）
```

---

## 2. PositionCard 组件

### 2.1 职责

展示单个岗位信息并承接「开始面试」点击交互：

- 顶部 Avatar（取岗位名首字作为 Fallback 图标）+ 岗位名称 + 分类 Badge
- 底部「开始面试」按钮，内置加载态（创建会话期间禁用 + Loader2 旋转图标）
- 悬停微交互：`shadow` 抬升 + 上移 0.5，`focus-within` 焦点环可见（WCAG 可访问性）

### 2.2 Props API

| Prop       | 类型                               | 必填 | 说明                                                   |
| ---------- | ---------------------------------- | ---- | ------------------------------------------------------ |
| `position` | `PositionItem`                     | 是   | 岗位数据，字段与 openapi.yaml PositionItem 一一对应    |
| `onStart`  | `(position: PositionItem) => void` | 是   | 点击「开始面试」回调，由父组件发起 createSession 请求  |
| `loading`  | `boolean`                          | 否   | 是否正在为该岗位创建会话（按钮显示加载态），默认 false |

### PositionItem 类型（契约对齐）

```ts
interface PositionItem {
  id: number
  title: string
  category: string
  icon?: string // 图标 URL 或 emoji（可选）
}
```

### 2.3 使用示例

```tsx
import { PositionCard } from '@/components/positions/PositionCard'
import type { PositionItem } from '@/types/position'

function MyPositionGrid({
  positions,
  creatingId,
  onStart,
}: {
  positions: PositionItem[]
  creatingId: number | null
  onStart: (position: PositionItem) => void
}) {
  return positions.map((position) => (
    <PositionCard
      key={position.id}
      position={position}
      onStart={onStart}
      loading={creatingId === position.id}
    />
  ))
}
```

### 2.4 设计取舍

- 卡片只负责展示与点击回调，创建会话的网络请求由父组件（`PositionsPage`）统一管理，避免每张卡片各自维护请求状态。
- Avatar Fallback 统一使用岗位名首字（`icon` 字段格式不确定，用首字更稳健）。

---

## 3. PositionList 组件

### 3.1 职责

岗位列表容器，按状态渲染对应视图：

- 顶部 Tabs 分类筛选（全部 / 技术 / 产品 / 运营 / 市场 / 设计）
- 响应式网格：移动端单列、平板双列（`md:grid-cols-2`）、桌面三列（`lg:grid-cols-3`）
- 加载中显示 6 个 `PositionCardSkeleton` 骨架屏
- 空数据走 `EmptyState`、错误走 `ErrorState`（统一状态组件）

### 3.2 Props API

| Prop               | 类型                                   | 必填 | 说明                                      |
| ------------------ | -------------------------------------- | ---- | ----------------------------------------- |
| `positions`        | `PositionItem[]`                       | 是   | 岗位数据                                  |
| `loading`          | `boolean`                              | 是   | 是否加载中（显示骨架屏）                  |
| `error`            | `string \| null`                       | 是   | 错误信息（非空时显示错误状态）            |
| `category`         | `PositionCategory`                     | 是   | 当前选中分类                              |
| `onCategoryChange` | `(category: PositionCategory) => void` | 是   | 切换分类回调                              |
| `onStart`          | `(position: PositionItem) => void`     | 是   | 点击「开始面试」回调                      |
| `creatingId`       | `number \| null`                       | 是   | 正在创建会话的岗位 ID（该卡片按钮加载态） |
| `onRetry`          | `() => void`                           | 是   | 重新加载回调（错误状态重试按钮）          |

### PositionCategory 类型

```ts
type PositionCategory = '技术' | '产品' | '运营' | '市场' | '设计' | '全部'
```

> 分类枚举与 openapi.yaml `GET /api/positions` 的 `category` 查询参数一致。

### 3.3 使用示例

```tsx
import { PositionList } from '@/components/positions/PositionList'
import type { PositionCategory, PositionItem } from '@/types/position'

function MyPositionsPage() {
  const [positions, setPositions] = useState<PositionItem[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [category, setCategory] = useState<PositionCategory>('全部')
  const [creatingId, setCreatingId] = useState<number | null>(null)

  async function handleStart(position: PositionItem) {
    setCreatingId(position.id)
    try {
      // 调用 POST /api/interview/sessions 创建会话
      // 成功后跳转 /interview/:session_id
    } finally {
      setCreatingId(null)
    }
  }

  return (
    <PositionList
      positions={positions}
      loading={loading}
      error={error}
      category={category}
      onCategoryChange={setCategory}
      onStart={handleStart}
      creatingId={creatingId}
      onRetry={() => loadPositions()}
    />
  )
}
```

### 3.4 设计取舍

- 列表为受控组件，数据获取由父组件管理，本组件只负责按状态渲染，便于复用与测试。
- 内容区渲染优先级：错误 > 加载 > 空 > 列表，避免加载完成瞬间的空状态闪烁。

---

## 4. 关联 API 调用（openapi.yaml content 标签）

| 方法 | 端点                           | 用途                         | 调用位置                 |
| ---- | ------------------------------ | ---------------------------- | ------------------------ |
| GET  | `/api/positions`               | 加载岗位列表（可按分类筛选） | `PositionsPage`          |
| GET  | `/api/positions/{position_id}` | 获取岗位详情（可选）         | 未使用（MVP 卡片已足够） |
| POST | `/api/interview/sessions`      | 创建面试会话（含第一题）     | `PositionsPage`          |

### 请求示例

```http
GET /api/positions?category=技术
```

### 响应示例（PositionItem[]）

```json
[
  { "id": 1, "title": "前端开发工程师", "category": "技术" },
  { "id": 2, "title": "后端开发工程师", "category": "技术" }
]
```

### 创建会话请求 / 响应

```http
POST /api/interview/sessions
Content-Type: application/json

{ "position_id": 1, "difficulty": 3 }
```

```json
{
  "session_id": 101,
  "status": "进行中",
  "current_question": {
    "question_id": 1001,
    "question_text": "请做一个简短的自我介绍。",
    "audio_url": "/audio/1001.mp3",
    "avatar_state": "说话"
  }
}
```

> 创建会话成功后，`PositionsPage` 通过 `navigate('/interview/:id', { state: { currentQuestion } })` 携带首题跳转面试页。
