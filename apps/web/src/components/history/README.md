# 面试记录模块组件（history）

面试记录列表页（`/history`）与详情页（`/history/:id`）的展示组件群，承接「浏览历史 → 状态筛选 → 查看对话回放」的复盘闭环。

> 设计规范真源：`.trae/specs/task10-web-portal/design-system.md` §4.6 面试记录页
> API 契约真源：`docs/openapi.yaml` interview 标签

---

## 1. 目录结构

```text
components/history/
├── SessionList.tsx     面试记录列表（状态 Tabs + 卡片网格 + 加载/空/错误状态）
└── SessionDetail.tsx   面试记录详情（基本信息 + 成绩反馈 + 对话回放）

pages/
├── HistoryPage.tsx         列表页 controller（数据获取 + 状态筛选）
└── HistoryDetailPage.tsx   详情页 controller（加载详情 + 错误处理）
```

---

## 2. SessionList 组件

### 2.1 职责

面试记录列表容器，按状态渲染对应视图：

- 顶部 Tabs 状态筛选（全部 / 进行中 / 已结束）
- 记录卡片展示：岗位首字 Avatar + 岗位名称 + 状态 Badge + 得分 Badge + 开始时间，点击跳转详情
- 加载中显示 4 个 `SessionCardSkeleton` 骨架屏
- 空数据走 `EmptyState`（带「去面试」CTA 跳转 `/positions`）、错误走 `ErrorState`

### 2.2 Props API

| Prop             | 类型                                 | 必填 | 说明                           |
| ---------------- | ------------------------------------ | ---- | ------------------------------ |
| `sessions`       | `SessionListItem[]`                  | 是   | 面试记录数据                   |
| `loading`        | `boolean`                            | 是   | 是否加载中（显示骨架屏）       |
| `error`          | `string \| null`                     | 是   | 错误信息（非空时显示错误状态） |
| `filter`         | `SessionFilter`                      | 是   | 当前选中状态筛选               |
| `onFilterChange` | `(filter: SessionFilter) => void`    | 是   | 切换状态筛选回调               |
| `onItemClick`    | `(session: SessionListItem) => void` | 是   | 点击记录卡片回调（跳转详情）   |
| `onRetry`        | `() => void`                         | 是   | 重新加载回调                   |

### SessionFilter 与 SessionListItem 类型

```ts
// 「全部」+ openapi status 枚举
type SessionFilter = '全部' | '进行中' | '已结束'

interface SessionListItem {
  id: number
  position_title: string
  status: '进行中' | '已结束'
  final_score: number | null // 未结束时为 null
  start_time: string
  end_time: string | null // 未结束时为 null
}
```

### 2.3 使用示例

```tsx
import { SessionList } from '@/components/history/SessionList'
import type { SessionListItem } from '@/types/interview'

function MyHistoryPage() {
  const [sessions, setSessions] = useState<SessionListItem[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [filter, setFilter] = useState<SessionFilter>('全部')

  return (
    <SessionList
      sessions={sessions}
      loading={loading}
      error={error}
      filter={filter}
      onFilterChange={setFilter}
      onItemClick={(session) => navigate(`/history/${session.id}`)}
      onRetry={() => loadSessions()}
    />
  )
}
```

### 2.4 设计取舍

- 列表为受控组件，数据获取由父组件（`HistoryPage`）管理，本组件只负责按状态渲染。
- 空状态 CTA 跳转 `/positions` 为该组件固定业务语义，故内部使用 `useNavigate`，避免父组件传递额外回调。
- 记录卡片支持键盘操作（`role="button"` + `tabIndex={0}` + Enter/Space 触发跳转，满足 WCAG 可访问性）。

### 2.5 得分 / 状态映射

| 场景         | Badge variant | 文案   |
| ------------ | ------------- | ------ |
| 得分 ≥ 80    | `success`     | 优秀   |
| 得分 60-79   | `warning`     | 良好   |
| 得分 < 60    | `destructive` | 待提升 |
| 状态：进行中 | `info`        | 进行中 |
| 状态：已结束 | `secondary`   | 已结束 |

> 映射逻辑见 `@/lib/scores`（`getScoreBadge` / `getStatusBadge`），阈值集中管理避免硬编码。

---

## 3. SessionDetail 组件

### 3.1 职责

面试记录详情纯展示组件，包含三张卡片：

1. **基本信息卡片**：岗位名称、状态 Badge、开始/结束时间
2. **成绩与反馈卡片**（仅已结束）：最终得分 + 等级 Badge + AI 反馈
3. **对话回放卡片**：完整对话日志，每轮含题号、追问标记、题目、回答、单题得分，`Separator` 分隔轮次

### 3.2 Props API

| Prop      | 类型            | 必填 | 说明                                                  |
| --------- | --------------- | ---- | ----------------------------------------------------- |
| `session` | `SessionDetail` | 是   | 面试详情数据（来自 GET /api/interview/sessions/{id}） |

### SessionDetail 类型（契约对齐）

```ts
interface SessionDetail {
  id: number
  position_title: string
  status: '进行中' | '已结束'
  final_score: number | null // 未结束时为 null
  feedback: string | null // 面试反馈（可选）
  dialogue_logs: DialogueLog[]
  start_time: string
  end_time: string | null
}

interface DialogueLog {
  question_id: number
  question_text: string
  answer: string
  score: number // 单题得分 0-100
  is_follow_up?: boolean // 是否为追问
}
```

### 3.3 使用示例

```tsx
import { SessionDetail } from '@/components/history/SessionDetail'
import type { SessionDetail as SessionDetailData } from '@/types/interview'

function MyHistoryDetailPage() {
  const [session, setSession] = useState<SessionDetailData | null>(null)

  if (!session) return <Skeleton />

  return <SessionDetail session={session} />
}
```

### 3.4 契约偏差说明（已知缺陷）

设计规范 §4.6.3 提到展示维度评分（专业能力 / 逻辑思维 / 沟通表达 / 岗位匹配度），但 **openapi SessionDetail schema 无 `dimension_scores` 字段**（仅 `EndSessionResponse` 含）。

遵循宪法原则 1（契约优先），本组件**不展示维度评分**，仅展示 `final_score` + `feedback`。维度评分仅在面试结束时的 `InterviewResult` 组件展示（来自 `endSession` 响应）。

### 3.5 设计取舍

- 纯展示组件，所有数据由父组件（`HistoryDetailPage`）传入，不含数据获取与错误处理逻辑，便于复用与测试。
- 时间格式化统一使用 `@/lib/format` 的 `formatDateTime`（`YYYY-MM-DD HH:mm`），null 显示为「—」。

---

## 4. 关联 API 调用（openapi.yaml interview 标签）

| 方法 | 端点                                   | 用途                   | 调用位置            |
| ---- | -------------------------------------- | ---------------------- | ------------------- |
| GET  | `/api/interview/sessions`              | 加载面试记录列表       | `HistoryPage`       |
| GET  | `/api/interview/sessions/{session_id}` | 加载面试详情（含回放） | `HistoryDetailPage` |

### 请求示例（列表，按状态筛选）

```http
GET /api/interview/sessions?status=已结束&limit=20
Authorization: Bearer <token>
```

### 响应示例（SessionListItem[]）

```json
[
  {
    "id": 101,
    "position_title": "前端开发工程师",
    "status": "已结束",
    "final_score": 82.5,
    "start_time": "2026-06-25T14:00:00Z",
    "end_time": "2026-06-25T14:25:00Z"
  }
]
```

### 响应示例（SessionDetail）

```json
{
  "id": 101,
  "position_title": "前端开发工程师",
  "status": "已结束",
  "final_score": 82.5,
  "feedback": "技术基础扎实，建议加强系统设计能力。",
  "dialogue_logs": [
    {
      "question_id": 1001,
      "question_text": "请做一个简短的自我介绍。",
      "answer": "我是...",
      "score": 85,
      "is_follow_up": false
    }
  ],
  "start_time": "2026-06-25T14:00:00Z",
  "end_time": "2026-06-25T14:25:00Z"
}
```

---

## 5. 错误处理

| HTTP 状态码 | error_code       | 中文提示               | 处理方式                                         |
| ----------- | ---------------- | ---------------------- | ------------------------------------------------ |
| 401         | AUTH_001/002/003 | 登录已过期，请重新登录 | 全局 `AuthEventListener` 登出 + 跳转登录页       |
| 404         | NOT_FOUND_004    | 面试记录不存在         | `HistoryDetailPage` 显示「面试记录不存在」错误态 |
| 500         | SERVER_001/002   | 服务器繁忙，请稍后重试 | 列表/详情显示 `ErrorState` + 重试按钮            |
