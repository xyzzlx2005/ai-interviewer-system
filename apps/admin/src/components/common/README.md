# 通用业务组件（common）

运营管理后台通用业务组件群，封装后台高频使用的交互模式（确认弹窗、空状态、状态标签）。

> 用于管理后台各管理页面的通用交互组件。

---

## 1. 目录结构

```text
components/common/
├── ConfirmDialog.tsx    确认弹窗（受控 + ESC 关闭 + loading 态 + destructive 变体）
├── EmptyState.tsx       空状态（图标 + 标题 + 描述 + 可选操作按钮）
└── StatusBadge.tsx      状态标签（文章发布状态映射 Badge）
```

---

## 2. ConfirmDialog 确认弹窗

### 2.1 职责

受控确认弹窗组件，用于删除用户、修改题库等敏感操作的二次确认。支持 ESC 关闭、遮罩点击关闭、loading 态禁用交互、destructive 变体（红色危险警告图标）。

### 2.2 Props API

| Prop              | 类型                            | 必填 | 默认值     | 说明                              |
| ----------------- | ------------------------------- | ---- | ---------- | --------------------------------- |
| `open`            | `boolean`                       | 是   | -          | 是否打开                          |
| `title`           | `string`                        | 是   | -          | 弹窗标题                          |
| `description`     | `string`                        | 否   | -          | 描述文案                          |
| `confirmText`     | `string`                        | 否   | `'确认'`   | 确认按钮文案                      |
| `cancelText`      | `string`                        | 否   | `'取消'`   | 取消按钮文案                      |
| `confirmVariant`  | `'default' \| 'destructive'`  | 否   | `'default'`| 确认按钮变体（destructive 红色 + 警告图标）|
| `onConfirm`       | `() => void \| Promise<void>`  | 是   | -          | 确认回调（支持异步）              |
| `onCancel`        | `() => void`                   | 是   | -          | 取消/关闭回调                      |
| `loading`         | `boolean`                       | 否   | `false`    | 处理中（禁用按钮 + 显示"处理中..."）|
| `className`       | `string`                        | 否   | -          | 附加类名                          |

### 2.3 使用示例

```tsx
import { ConfirmDialog } from '@/components/common/ConfirmDialog'
import { useState } from 'react'

function DeleteUserButton({ userId }: { userId: number }) {
  const [open, setOpen] = useState(false)
  const [loading, setLoading] = useState(false)

  async function handleConfirm() {
    setLoading(true)
    try {
      await deleteUser(userId)
      setOpen(false)
      toast.success('删除成功')
    } finally {
      setLoading(false)
    }
  }

  return (
    <>
      <Button variant="destructive" onClick={() => setOpen(true)}>
        删除用户
      </Button>
      <ConfirmDialog
        open={open}
        title="确认删除用户"
        description="此操作不可撤销，用户数据将被永久删除"
        confirmText="确认删除"
        confirmVariant="destructive"
        onConfirm={handleConfirm}
        onCancel={() => setOpen(false)}
        loading={loading}
      />
    </>
  )
}
```

### 2.4 设计取舍

- 基于 CSS transition 实现淡入 + 缩放动画（不依赖 shadcn/ui AlertDialog，保持轻量）。
- ESC 键关闭在 loading 时禁用，防止异步操作中断。
- `open=false` 后延迟 200ms 移除 DOM，确保退出动画完成。

---

## 3. EmptyState 空状态

### 3.1 职责

通用空状态组件，用于列表/表格数据为空时的占位展示。支持三种预设图标和自定义操作按钮。

### 3.2 Props API

| Prop          | 类型                              | 必填 | 默认值       | 说明                              |
| ------------- | --------------------------------- | ---- | ------------ | --------------------------------- |
| `title`       | `string`                          | 是   | -            | 主标题                            |
| `description` | `string`                          | 否   | -            | 辅助描述                          |
| `icon`        | `'default' \| 'search' \| 'error'` | 否 | `'default'` | 预设图标类型                     |
| `action`      | `React.ReactNode`                 | 否   | -            | 可选操作区域（如按钮）            |
| `className`   | `string`                          | 否   | -            | 附加类名                          |

### 3.3 使用示例

```tsx
import { EmptyState } from '@/components/common/EmptyState'
import { Button } from '@/components/ui/button'

// 默认空状态
<EmptyState
  title="暂无文章"
  description="点击下方按钮创建第一篇文章"
  action={<Button>新建文章</Button>}
/>

// 搜索无结果
<EmptyState
  title="未找到匹配结果"
  description="请尝试调整搜索关键词"
  icon="search"
/>

// 错误状态
<EmptyState
  title="加载失败"
  description="服务器异常，请稍后重试"
  icon="error"
/>
```

### 3.4 图标映射

| icon 值    | lucide 图标    | 适用场景       |
| ---------- | -------------- | -------------- |
| `default`  | `FileText`     | 数据为空       |
| `search`   | `Search`       | 搜索无结果     |
| `error`    | `AlertCircle`  | 加载失败       |

---

## 4. StatusBadge 状态标签

### 4.1 职责

文章状态标签组件，将文章发布状态映射为带颜色的 Badge。用于内容管理列表中的状态列展示。

### 4.2 Props API

| Prop        | 类型             | 必填 | 默认值 | 说明                |
| ----------- | ---------------- | ---- | ------ | ------------------- |
| `status`    | `ArticleStatus`  | 是   | -      | 文章状态枚举        |
| `className` | `string`         | 否   | -      | 附加类名            |

### ArticleStatus 类型

```ts
type ArticleStatus = 'draft' | 'published' | 'offline'
```

### 4.3 状态映射

| status      | 中文标签 | Badge variant | 说明       |
| ----------- | -------- | ------------- | ---------- |
| `draft`     | 草稿     | `secondary`   | 未发布     |
| `published` | 已发布   | `success`     | 正式发布   |
| `offline`   | 已下架   | `outline`     | 已下线     |

### 4.4 使用示例

```tsx
import { StatusBadge } from '@/components/common/StatusBadge'

function ArticleTable({ articles }: { articles: Article[] }) {
  return (
    <Table>
      {articles.map((article) => (
        <TableRow key={article.id}>
          <TableCell>{article.title}</TableCell>
          <TableCell>
            <StatusBadge status={article.status} />
          </TableCell>
        </TableRow>
      ))}
    </Table>
  )
}
```

### 4.5 设计取舍

- 状态映射集中在组件内部的 `statusConfig`，未匹配的状态降级为 `secondary` + 原始字符串。
- 依赖 shadcn/ui Badge 组件的 `success` 语义变体（web 端扩展，admin 端同步）。

---

## 5. 注意事项

- `ConfirmDialog` 为受控组件，父组件需管理 `open` 状态，`onCancel` 必须实现关闭逻辑。
- `EmptyState` 的 `action` 为 `ReactNode` 类型，灵活传入按钮或链接。
- `StatusBadge` 紧耦合文章状态枚举，如需通用状态标签请扩展 `statusConfig`。
