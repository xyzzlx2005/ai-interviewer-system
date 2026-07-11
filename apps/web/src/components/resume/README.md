# 简历模块组件（resume）

简历录入与管理的展示组件群，承接「文件上传解析 → 解析结果审核 → 手动录入/编辑」的简历全流程。

> 设计规范真源：`.trae/specs/task10-web-portal/design-system.md`
> API 契约真源：`docs/openapi.yaml` resume 标签

---

## 1. 目录结构

```text
components/resume/
├── ResumeUploader.tsx       简历文件上传组件（拖拽 + 点击上传，PDF/DOCX）
├── ParseResultReview.tsx    解析结果审核组件（置信度展示 + 可编辑 + 应用到表单）
└── ResumeForm.tsx           简历手动录入表单（4 个多行文本框 + 校验 + 字数统计）

types/
└── resume.ts                简历类型定义（ResumeUpdateRequest / ParseResumeResponse / ExtractedData 等）
```

---

## 2. ResumeForm 简历录入表单组件

> 职责：渲染 4 个多行文本框（教育背景 / 项目经历 / 技能特长 / 获奖情况），提供必填校验、实时字数统计与保存加载态。

### 2.1 用途

用于用户门户 Web 端简历录入页（`/resume`），承接简历的录入与编辑交互。表单内部自管校验与提交状态，父组件（`ResumePage`）仅提供初始数据与保存回调，职责单一、可复用。

### 2.2 Props API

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

### 2.3 表单校验规则

| 字段          | 规则           | 错误提示                     |
| ------------- | -------------- | ---------------------------- |
| `education`   | 非空           | 教育背景为必填项，请完善信息 |
| `project_exp` | 非空           | 项目经历为必填项，请完善信息 |
| `skills`      | 非空           | 技能特长为必填项，请完善信息 |
| `awards`      | 无必填（可选） | -                            |

校验基于 `zod` schema，通过 `@hookform/resolvers/zod` 的 `zodResolver` 接入 `react-hook-form`。

### 2.4 字数提示

每个文本框右下角显示 `当前字数 / 建议 min-max 字`，超建议上限时文字标红（`text-destructive-deep`，满足 WCAG AA 4.84:1 对比度）。建议范围（设计规范 §4.3.3）：

| 字段     | 建议字数范围 |
| -------- | ------------ |
| 教育背景 | 100-500      |
| 项目经历 | 200-1000     |
| 技能特长 | 50-300       |
| 获奖情况 | 0-300        |

### 2.5 使用示例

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

---

## 3. ResumeUploader 简历文件上传组件

### 3.1 职责

提供简历文件上传功能，支持拖拽和点击两种方式：

- 支持格式：PDF、DOCX
- 文件大小限制：5MB
- 上传状态四态：idle（待上传）/ uploading（上传中）/ success（成功）/ error（失败）
- 拖拽上传：dragover 高亮 + drop 读取文件
- 点击上传：触发隐藏 `<input type="file">`
- 上传成功后回调 `onParseSuccess` 传递解析结果
- 上传失败展示错误信息，支持重新上传

### 3.2 Props API

| 属性名 | 类型 | 默认值 | 说明 |
|--------|------|--------|------|
| `onParseSuccess` | `(result: ParseResumeResponse) => void` | - | 必填，解析成功回调 |
| `disabled` | `boolean` | `false` | 可选，是否禁用上传 |

### 3.3 使用示例

```tsx
import { useState } from 'react'
import { ResumeUploader } from '@/components/resume/ResumeUploader'
import type { ParseResumeResponse } from '@/types/resume'

function UploadSection() {
  const [parseResult, setParseResult] = useState<ParseResumeResponse | null>(null)

  return (
    <>
      <ResumeUploader onParseSuccess={(result) => setParseResult(result)} />
      {parseResult && <ParseResultReview result={parseResult} onApply={...} />}
    </>
  )
}
```

### 3.4 文件校验规则

| 校验项 | 规则 | 错误提示 |
|--------|------|---------|
| 文件格式 | `.pdf` 或 `.docx` | 仅支持 PDF 和 DOCX 格式的文件 |
| 文件大小 | ≤ 5MB（5 * 1024 * 1024 bytes） | 文件大小不能超过 5MB |

### 3.5 状态流转

```text
idle → uploading → success（调用 onParseSuccess）
                → error（显示错误信息）→ 重新上传 → idle
success → 重新上传 → idle
error → 重新上传 → idle
```

### 3.6 设计取舍

- 文件校验在前端完成（格式 + 大小），避免无效文件上传浪费带宽
- 拖拽区域使用 `border-dashed` 虚线边框 + 状态变色（成功绿、错误红、拖拽蓝）
- 隐藏 `<input type="file">` 通过 `fileInputRef.current?.click()` 触发，保持自定义 UI 风格
- 可访问性：拖拽区域使用 `role="button"` + `tabIndex`，支持键盘操作

---

## 4. ParseResultReview 解析结果审核组件

### 4.1 职责

展示简历文件解析结果，支持人工审核和编辑后应用到表单：

- 头部：解析结果标题 + 总体置信度 Badge（高/中/低）+ 文件名和字符数
- 解析警告：有 `warnings` 时显示黄色警告条
- 提取内容详情：教育背景、技能特长、项目经历三个字段，每字段含置信度 Badge
- 编辑模式：点击「编辑内容」切换为可编辑 Textarea，可修正解析结果
- 应用到表单：点击「应用到表单」将编辑后的数据传递给父组件

### 4.2 Props API

| 属性名 | 类型 | 默认值 | 说明 |
|--------|------|--------|------|
| `result` | `ParseResumeResponse` | - | 必填，解析结果数据 |
| `onApply` | `(data: ExtractedData) => void` | - | 必填，应用到表单回调 |
| `onClose` | `() => void` | - | 可选，关闭回调（传入时显示取消按钮） |

### 4.3 使用示例

```tsx
import { ParseResultReview } from '@/components/resume/ParseResultReview'
import type { ParseResumeResponse, ExtractedData } from '@/types/resume'

function ReviewSection({ result }: { result: ParseResumeResponse }) {
  function handleApply(data: ExtractedData) {
    // 将解析数据填充到 ResumeForm
    setFormValues({
      education: data.education ?? '',
      skills: data.skills ?? '',
      project_exp: data.project_exp ?? '',
    })
  }

  return (
    <ParseResultReview
      result={result}
      onApply={handleApply}
      onClose={() => setShowReview(false)}
    />
  )
}
```

### 4.4 置信度映射

| 分数范围 | 级别 | Badge variant | 文案 |
|---------|------|---------------|------|
| ≥ 0.8 | 高 | `success` | 高 |
| 0.5-0.79 | 中 | `warning` | 中 |
| < 0.5 | 低 | `destructive` | 低 |

总体置信度为三个字段（education / skills / project_exp）的算术平均值。

### 4.5 编辑模式

| 模式 | 展示方式 | 说明 |
|------|---------|------|
| 查看模式 | `<p>` 文本展示 | 只读，解析结果直接展示在带边框区域 |
| 编辑模式 | `<Textarea>` | 可编辑，用户可修正解析结果 |

切换按钮文案：查看模式 → "编辑内容"；编辑模式 → "完成编辑"

### 4.6 设计取舍

- 编辑模式下仅支持教育背景、技能特长、项目经历三个字段的编辑（获奖情况需手动录入）
- 应用到表单时空字符串转为 `null`，与 `ExtractedData` 类型对齐
- 详情区域支持折叠/展开（`showDetails` 状态），默认展开
- 解析使用后端 PDF/DOCX 解析服务（PyPDF2 / python-docx），前端不处理文件内容

---

## 5. 关联 API 调用（openapi.yaml resume 标签）

| 方法 | 端点 | 用途 | 调用位置 |
| ---- | ------------- | ---------------------------- | ---------------------------------- |
| GET  | `/api/resume` | 加载已有简历（404 为新建态） | `ResumePage`                       |
| PUT  | `/api/resume` | 保存简历（upsert 语义）      | `ResumePage`（经 `onSubmit` 回调） |
| POST | `/api/resume/parse` | 上传文件并解析 | `ResumeUploader`（`parseResume` 服务） |

### ParseResumeResponse 响应示例

```json
{
  "success": true,
  "file_name": "张三_简历.pdf",
  "file_type": "pdf",
  "raw_text_length": 1520,
  "extracted_data": {
    "education": "2022-2026 XX大学 计算机科学与技术 本科",
    "skills": "Python, React, FastAPI, PostgreSQL, Docker",
    "project_exp": "在线协同文档系统 - 主导开发..."
  },
  "confidence": {
    "education": 0.95,
    "skills": 0.88,
    "project_exp": 0.72
  },
  "warnings": ["项目经历部分内容可能不完整"]
}
```

---

## 6. 设计约束

- 遵循 shadcn/ui 表单规范：使用 `FieldGroup` + `Field` + `FieldLabel`，间距用 `gap-*`，不使用 `space-y-*`
- 行内错误文本使用 `text-destructive-deep`（#dc2626，4.84:1 对比度，满足 WCAG AA 正常文本要求）
- 必填字段标签后加红色 `*` 标记
- 全中文界面，placeholder 提供填写示例
- `ResumeUploader` 的文件校验在前端完成，格式和大小不合规直接拒绝，不发请求
- `ParseResultReview` 的解析使用后端开源库（PyPDF2 / python-docx），不引入第三方付费 OCR API（宪法 P-06.1）
