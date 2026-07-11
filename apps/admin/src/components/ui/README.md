# UI 基础组件（ui）

运营管理后台 UI 组件目录，全部基于 [shadcn/ui](https://ui.shadcn.com/) 规范生成。

> shadcn/ui 组件遵循官方规范，此处不重复文档，参见 [shadcn/ui 官方文档](https://ui.shadcn.com/docs/components)。

---

## 1. 目录结构

```text
components/ui/
├── badge.tsx        徽章组件（含 secondary/success/outline 语义变体）
├── button.tsx       按钮（variant: default/destructive/outline/secondary/ghost/link）
├── card.tsx         卡片容器
├── input.tsx        输入框
├── label.tsx        标签
├── select.tsx       下拉选择
├── switch.tsx       开关
├── table.tsx        表格
└── textarea.tsx     多行文本框
```

---

## 2. 组件清单

| 组件     | 说明                          | 主要 variant                            |
| -------- | ----------------------------- | --------------------------------------- |
| Badge    | 状态/分类标签                  | `default` / `secondary` / `success` / `outline` / `destructive` |
| Button   | 操作按钮                      | `default` / `destructive` / `outline` / `secondary` / `ghost` / `link` |
| Card     | 卡片容器（Header/Content/Footer） | -                                  |
| Input    | 文本输入                      | -                                       |
| Label    | 表单标签                      | -                                       |
| Select   | 下拉选择                      | -                                       |
| Switch   | 开关切换                      | -                                       |
| Table    | 数据表格                      | -                                       |
| Textarea | 多行文本                      | -                                       |

---

## 3. 使用示例

### 3.1 Button

```tsx
import { Button } from '@/components/ui/button'

<Button variant="default">保存</Button>
<Button variant="destructive">删除</Button>
<Button variant="outline" size="sm">取消</Button>
```

### 3.2 Badge

```tsx
import { Badge } from '@/components/ui/badge'

<Badge variant="success">已发布</Badge>
<Badge variant="secondary">草稿</Badge>
<Badge variant="outline">已下架</Badge>
```

### 3.3 Card

```tsx
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card'

<Card>
  <CardHeader>
    <CardTitle>用户管理</CardTitle>
    <CardDescription>管理平台注册用户</CardDescription>
  </CardHeader>
  <CardContent>
    {/* 表格内容 */}
  </CardContent>
</Card>
```

### 3.4 Table

```tsx
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '@/components/ui/table'

<Table>
  <TableHeader>
    <TableRow>
      <TableHead>用户名</TableHead>
      <TableHead>状态</TableHead>
    </TableRow>
  </TableHeader>
  <TableBody>
    <TableRow>
      <TableCell>admin</TableCell>
      <TableCell>正常</TableCell>
    </TableRow>
  </TableBody>
</Table>
```

---

## 4. 注意事项

- 所有 UI 组件由 `shadcn` CLI 生成，遵循 shadcn/ui 规范，不手动修改核心逻辑。
- Badge 的 `success` 变体为项目扩展（非 shadcn/ui 默认），用于状态展示。
- 详细 API 与更多用法参见 [shadcn/ui 官方文档](https://ui.shadcn.com/docs/components)。
- 如需新增 shadcn/ui 组件，使用 `pnpm dlx shadcn@latest add <component>` 命令。
