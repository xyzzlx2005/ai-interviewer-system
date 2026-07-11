# 职业路径模块组件（pathway）

职业路径图页（`/pathway/:positionId`）的展示与交互组件群，承接「浏览路径图 → 节点详情 → 技能学习进度」的可视化闭环。

> 设计规范真源：`.trae/specs/task16-career-pathway/spec.md`
> API 契约真源：`docs/openapi.yaml` career 标签
> 验收标准：宪法 S-03 职业路径图可交互（支持缩放、节点点击查看详情、路径阶段切换）

---

## 1. 目录结构

```text
components/pathway/
├── PathwayMap.tsx       路径图（SVG 可缩放/拖拽 + 节点连线 + 阶段分组）
├── PathwayDetail.tsx    节点/技能详情面板（描述 + 任务 + 里程碑 + 资源）
└── SkillTree.tsx        技能树（可折叠 + 进度条 + 状态指示器）

types/
└── pathway.ts          路径相关类型定义（与 openapi.yaml career 标签对齐）
```

---

## 2. PathwayMap 组件

### 2.1 职责

职业路径图核心组件，基于 SVG 实现。支持：
- 多阶段（phase）纵向分组布局，阶段间贝塞尔曲线连接
- 节点状态可视化（已完成/进行中/优先学习）
- 鼠标滚轮缩放（0.4x ~ 2.5x）、拖拽平移、重置视图
- 节点点击选中 + 悬停高亮 + 连线高亮

### 2.2 Props API

| Prop             | 类型             | 必填 | 默认值 | 说明                              |
| ---------------- | ---------------- | ---- | ------ | --------------------------------- |
| `phases`         | `PathwayPhase[]` | 是   | -      | 阶段列表（定义路径的阶段）        |
| `nodes`          | `PathwayNode[]`  | 是   | -      | 路径节点列表                      |
| `onNodeClick`    | `(node: PathwayNode) => void` | 否 | - | 节点点击回调（传给 PathwayDetail）|
| `selectedNodeId` | `string`         | 否   | -      | 当前选中节点 ID（高亮显示）       |

### PathwayPhase / PathwayNode 类型

```ts
interface PathwayPhase {
  index: number
  name: string
  duration: string
  description: string
  milestones: string[]
  promotion_criteria: string
}

interface PathwayNode {
  id: string
  phase_index: number
  order: number
  title: string
  description: string
  core_tasks: string[]
  milestones: string[]
  resources: ResourceItem[]
  mastery_criteria: string
  personalization_tag: string | null  // 'priority' | 'accelerate' | 'skip'
  is_completed: boolean
  is_current: boolean
}
```

### 2.3 使用示例

```tsx
import PathwayMap from '@/components/pathway/PathwayMap'
import type { PathwayPhase, PathwayNode } from '@/types/pathway'

function PathwayPage({ phases, nodes }: { phases: PathwayPhase[]; nodes: PathwayNode[] }) {
  const [selectedNodeId, setSelectedNodeId] = useState<string>()

  return (
    <PathwayMap
      phases={phases}
      nodes={nodes}
      onNodeClick={(node) => setSelectedNodeId(node.id)}
      selectedNodeId={selectedNodeId}
    />
  )
}
```

### 2.4 交互能力（满足 S-03 验收）

| 交互     | 操作方式                     | 缩放范围       |
| -------- | ---------------------------- | -------------- |
| 缩放     | 鼠标滚轮 / 工具栏 + - 按钮    | 0.4x ~ 2.5x    |
| 拖拽平移 | 鼠标左键按住拖拽             | 任意方向       |
| 重置视图 | 工具栏重置按钮               | 回到初始 viewBox |
| 节点选中 | 点击节点                     | 高亮 + 连线    |
| 节点悬停 | 鼠标悬停                     | 发光 + 连线高亮 |

### 2.5 设计取舍

- 纯 SVG 实现，不引入第三方图表库（如 D3 / ReactFlow），零依赖。
- 深色科技风视觉（`from-slate-900/50` 渐变背景 + 网格线装饰 + 青色光效）。
- 节点状态颜色：已完成（emerald）/ 进行中（cyan + 脉冲动画）/ 优先学习（amber）/ 默认（slate）。

---

## 3. PathwayDetail 组件

### 3.1 职责

节点/技能详情面板，展示在路径图或技能树右侧。根据传入数据渲染两种视图：
- **路径节点详情**：标题、阶段、状态 Badge、描述、核心任务、里程碑、掌握标准、推荐资源
- **技能详情**：标题、层级、状态、进度条、学习状态更新按钮、描述、学习目标、掌握标准、推荐资源

### 3.2 Props API

| Prop               | 类型              | 必填 | 默认值 | 说明                                |
| ------------------ | ----------------- | ---- | ------ | ----------------------------------- |
| `node`             | `PathwayNode`     | 否   | -      | 路径节点数据（与 skill 二选一）      |
| `skill`            | `SkillTreeNode`   | 否   | -      | 技能数据（与 node 二选一）           |
| `positionId`       | `number`          | 是   | -      | 岗位 ID（用于更新技能进度）           |
| `onProgressUpdate` | `() => void`      | 否   | -      | 技能进度更新后的回调（刷新数据）      |

### 3.3 使用示例

```tsx
import PathwayDetail from '@/components/pathway/PathwayDetail'
import type { PathwayNode, SkillTreeNode } from '@/types/pathway'

function DetailPanel({
  selectedNode,
  selectedSkill,
  positionId,
  onRefresh,
}: {
  selectedNode?: PathwayNode | null
  selectedSkill?: SkillTreeNode | null
  positionId: number
  onRefresh: () => void
}) {
  return (
    <PathwayDetail
      node={selectedNode}
      skill={selectedSkill}
      positionId={positionId}
      onProgressUpdate={onRefresh}
    />
  )
}
```

### 3.4 设计取舍

- 当 `node` 和 `skill` 都为空时，显示"点击节点查看详情"占位提示。
- 技能详情内置状态更新功能（未开始/学习中/已掌握），直接调用 `updateSkillProgress` 服务。
- 路径节点为只读展示，不涉及状态更新。

---

## 4. SkillTree 组件

### 4.1 职责

技能树组件，可折叠的多级技能列表。每项展示技能名称、状态指示器、进度条，支持点击选中。

### 4.2 Props API

| Prop               | 类型                | 必填 | 默认值 | 说明                              |
| ------------------ | ------------------- | ---- | ------ | --------------------------------- |
| `skills`           | `SkillTreeNode[]`   | 是   | -      | 技能树数据（含 children 递归）     |
| `onSkillClick`     | `(skill: SkillTreeNode) => void` | 否 | - | 技能点击回调 |
| `selectedSkillId`  | `string`            | 否   | -      | 当前选中技能 ID（高亮显示）         |

### SkillTreeNode 类型

```ts
interface SkillTreeNode {
  id: string
  name: string
  level: number
  description: string
  children: SkillTreeNode[]
  learning_goal: string
  resources: ResourceItem[]
  mastery_criteria: string
  status: 'not_started' | 'learning' | 'mastered'
  progress: number
  is_priority: boolean
}
```

### 4.3 使用示例

```tsx
import SkillTree from '@/components/pathway/SkillTree'
import type { SkillTreeNode } from '@/types/pathway'

function SkillTreePanel({ skills }: { skills: SkillTreeNode[] }) {
  const [selectedId, setSelectedId] = useState<string>()

  return (
    <SkillTree
      skills={skills}
      onSkillClick={(skill) => setSelectedId(skill.id)}
      selectedSkillId={selectedId}
    />
  )
}
```

### 4.4 设计取舍

- 前 2 层（level < 2）默认展开，更深层默认折叠。
- 状态颜色：已掌握（emerald）/ 学习中（blue）/ 未开始（slate）。
- AI 推荐技能（`is_priority`）显示"推荐"标签。

---

## 5. 关联 API 调用（openapi.yaml career 标签）

| 方法 | 端点                                          | 用途                         | 调用位置             |
| ---- | --------------------------------------------- | ---------------------------- | -------------------- |
| GET  | `/api/career/pathways/{position_id}`         | 获取路径详情（阶段 + 节点）  | PathwayPage          |
| GET  | `/api/career/pathways/{position_id}/skills`  | 获取技能树                   | PathwayPage          |
| PUT  | `/api/career/pathways/{position_id}/skills/progress` | 更新技能进度         | PathwayDetail        |
| POST | `/api/career/pathways/{position_id}/personalize`     | AI 个性化路径         | PathwayPage          |
