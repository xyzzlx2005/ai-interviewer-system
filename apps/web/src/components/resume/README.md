# ResumeForm 简历录入表单组件

> 职责：渲染 4 个多行文本框（教育背景 / 项目经历 / 技能特长 / 获奖情况），提供必填校验、实时字数统计与保存加载态。

## 用途

用于用户门户 Web 端简历录入页（`/resume`），承接简历的录入与编辑交互。表单内部自管校验与提交状态，父组件（`ResumePage`）仅提供初始数据与保存回调，职责单一、可复用。

## Props API

| Prop            | 类型                                           | 必填 | 说明                                           |
| --------------- | ---------------------------------------------- | ---- | ---------------------------------------------- |
| `defaultValues` | `Partial<ResumeFormValues>`                    | 否   | 表单初始值。编辑态传入已有简历；新建态不传     |
| `onSubmit`      | `(data: ResumeUpdateRequest) => Promise<void>` | 是   | 保存回调，接收校验通过的数据，抛错由父组件处理 |

### ResumeFormValues（内部表单值）

```ts
interface ResumeFormValues {
  education: string // 教育背景（必填）
  project_exp: string // 项目经历（必填）
  skills: string // 技能特长（必填）
  awards: string // 获奖情况（可选，空串视为未填）
}
```

### ResumeUpdateRequest（契约请求体，与 openapi.yaml 对齐）

```ts
interface ResumeUpdateRequest {
  education: string
  project_exp: string
  skills: string
  awards?: string
}
```

## 表单校验规则

| 字段          | 规则           | 错误提示                     |
| ------------- | -------------- | ---------------------------- |
| `education`   | 非空           | 教育背景为必填项，请完善信息 |
| `project_exp` | 非空           | 项目经历为必填项，请完善信息 |
| `skills`      | 非空           | 技能特长为必填项，请完善信息 |
| `awards`      | 无必填（可选） | -                            |

校验基于 `zod` schema，通过 `@hookform/resolvers/zod` 的 `zodResolver` 接入 `react-hook-form`。

## 字数提示

每个文本框右下角显示 `当前字数 / 建议 min-max 字`，超建议上限时文字标红（`text-destructive-deep`，满足 WCAG AA 4.84:1 对比度）。建议范围（设计规范 §4.3.3）：

| 字段     | 建议字数范围 |
| -------- | ------------ |
| 教育背景 | 100-500      |
| 项目经历 | 200-1000     |
| 技能特长 | 50-300       |
| 获奖情况 | 0-300        |

## 使用示例

```tsx
import { ResumeForm } from '@/components/resume/ResumeForm'
import { updateResume } from '@/services/resumeService'
import { toast } from 'sonner'

function MyResumePage() {
  async function handleSave(payload) {
    try {
      await updateResume(payload)
      toast.success('简历保存成功')
    } catch (err) {
      toast.error('保存失败')
    }
  }

  return (
    <ResumeForm
      defaultValues={{
        education: '2022-2026 某大学 计算机科学与技术 本科',
        project_exp: '在线协同文档系统...',
        skills: 'Python、React、FastAPI',
      }}
      onSubmit={handleSave}
    />
  )
}
```

## 关联 API 调用（openapi.yaml resume 标签）

| 方法 | 端点          | 用途                         | 调用位置                           |
| ---- | ------------- | ---------------------------- | ---------------------------------- |
| GET  | `/api/resume` | 加载已有简历（404 为新建态） | `ResumePage`                       |
| PUT  | `/api/resume` | 保存简历（upsert 语义）      | `ResumePage`（经 `onSubmit` 回调） |

## 设计约束

- 遵循 shadcn/ui 表单规范：使用 `FieldGroup` + `Field` + `FieldLabel`，间距用 `gap-*`，不使用 `space-y-*`
- 行内错误文本使用 `text-destructive-deep`（#dc2626，4.84:1 对比度，满足 WCAG AA 正常文本要求）
- 必填字段标签后加红色 `*` 标记
- 全中文界面，placeholder 提供填写示例
