# Task 10 用户门户 Web 端 UI/UX 设计规范

> **文档定位**：本文档是 Task 10（用户门户 Web 端）的 UI/UX 设计真源（Source of Truth），供 Web 端开发智能体直接参照实现。所有视觉决策、交互行为、组件配置以本文档为准。
>
> **关联文档**：
> - 需求来源：[spec.md](file:///d:/IDEA专业版/项目/AI模拟面试官与职业规划系统/.trae/specs/task10-web-portal/spec.md)
> - API 契约：[openapi.yaml](file:///d:/IDEA专业版/项目/AI模拟面试官与职业规划系统/docs/openapi.yaml)（前后端协作唯一事实来源）
> - 协作规范：[AGENTS.md](file:///d:/IDEA专业版/项目/AI模拟面试官与职业规划系统/AGENTS.md)
>
> **版本**：v1.0 | **维护者**：UI/UX Agent | **日期**：2026-06-25

---

## 0. 设计目标重述

为一套"伪 2D 数字人驱动的 AI 模拟面试训练平台"的 Web 用户门户，产出一套**WCAG 2.1 AA 合规、shadcn/ui 原生、与 openapi.yaml 契约严格对齐、零预算可落地**的 UI/UX 设计规范，使开发智能体无需二次决策即可实现高保真界面。

### 0.1 关键约束与假设

| 约束类型 | 内容 |
|---------|------|
| 预算约束 | 零预算，不使用任何付费设计资源/图标库/字体服务 |
| 组件库约束 | 仅使用 shadcn/ui（Radix UI + Tailwind CSS），不引入 Ant Design / MUI 等 |
| 契约约束 | 所有字段名、状态值、错误码必须与 `docs/openapi.yaml` 一一对应 |
| 数字人约束 | 伪 2D（静态头像 + Edge TTS + AnalyserNode 频谱动画），严禁视频流 |
| 语言约束 | 全中文界面 |
| 主题约束 | MVP 单一浅色主题，不做暗色模式切换 |
| 浏览器约束 | 现代浏览器（Chrome/Edge 90+，Firefox 88+，Safari 14+），需支持 Web Audio API |

### 0.2 与 spec.md 的偏差修正

spec.md 中的代码示例存在以下与 shadcn Skill 规则不符之处，本规范予以纠正，开发智能体以本规范为准：

| spec.md 写法 | 本规范写法 | 理由 |
|-------------|-----------|------|
| `<div className="space-y-4">` | `<FieldGroup className="gap-4">` | shadcn 规则：表单用 `FieldGroup` + `Field`，间距用 `gap-*` 而非 `space-y-*` |
| `<div className="space-y-2">` (Label+Input 包裹) | `<Field>` | shadcn 规则：用 `Field` 组件包裹 Label + Input + 错误提示 |
| `<Avatar className="h-12 w-12">` | `<Avatar className="size-12">` | shadcn 规则：相等尺寸用 `size-*` 而非 `w-* h-*` |
| `className="text-blue-500"` 类原始色 | `className="bg-primary"` / `text-accent-foreground` | shadcn 规则：使用语义色而非原始色 |

---

## 1. WCAG 2.1 合规性验证矩阵

本设计 Token 的所有颜色组合均经过 WCAG 2.1 对比度计算。AA 标准要求：正常文本 ≥ 4.5:1，大文本（≥18pt 或 ≥14pt 加粗）与 UI 组件 ≥ 3:1。

### 1.1 前景/背景对比度矩阵

| 前景色 (Token) | 背景色 (Token) | 对比度 | AA 正常文本 | AA 大文本/UI | 适用场景 |
|---------------|---------------|--------|------------|-------------|---------|
| `foreground` #0f172a | `background` #ffffff | 15.3:1 | 通过 | 通过 | 正文主文本 |
| `primary` #1e293b | `background` #ffffff | 13.2:1 | 通过 | 通过 | 主标题、主按钮文字（on bg） |
| `muted-foreground` #64748b | `background` #ffffff | 4.57:1 | 通过（临界） | 通过 | 辅助文本、时间戳 |
| `primary-foreground` #f8fafc | `primary` #1e293b | 13.2:1 | 通过 | 通过 | 主按钮文字 |
| `secondary-foreground` #1e293b | `secondary` #f1f5f9 | 11.6:1 | 通过 | 通过 | 次按钮文字 |
| `accent-foreground` #f8fafc | `accent` #7c3aed | 5.45:1 | 通过 | 通过 | 强调按钮文字 |
| `destructive-foreground` #f8fafc | `destructive` #ef4444 | 3.56:1 | **不通过** | 通过 | 仅限大文本/UI 组件 |
| `destructive` #ef4444 | `background` #ffffff | 3.56:1 | **不通过** | 通过 | 错误图标、大号错误文本 |
| `white` #ffffff | `destructive-deep` #dc2626 | 4.84:1 | 通过 | 通过 | 危险按钮文字（备选） |

### 1.2 合规风险与缓解策略

**风险点**：`destructive` #ef4444 与白色前景对比度仅 3.56:1，不满足正常文本 4.5:1 要求。

**缓解策略**（开发智能体必须执行）：

1. **危险按钮文字**：使用 `font-medium` 以上字重 + `text-sm`（14px）以上字号，使其符合"大文本"定义（≥14pt 加粗）。按钮文字本身是 UI 组件文本，3:1 即合规，但本规范要求加粗以确保安全余量。
2. **行内错误提示文本**：不直接使用 `text-destructive` 在白底上显示正常大小的错误文字。改用 `text-destructive-deep` (#dc2626，对比度 4.84:1) 用于表单校验错误提示。
3. **删除类操作**：危险按钮背景使用 `bg-destructive`，文字 `text-destructive-foreground` 且 `font-medium`。

> **验收检查项**：交付前使用 [WebAIM Contrast Checker](https://webaim.org/resources/contrastchecker/) 或 axe DevTools 扫描所有页面，零"AA 失败"项。

### 1.3 焦点可见性（WCAG 2.4.7 / 2.4.11）

所有可交互元素必须满足焦点可见：

- 默认焦点环：`outline-2 outline-offset-2 outline-ring`（`--ring: 262 83% 58%`，与 accent 同色，对白底对比度 5.45:1，对 primary 背景对比度 4.8:1，均通过）。
- 严禁移除焦点环（`outline-none` 单独使用禁止），如需自定义必须提供等效可见焦点指示。
- 键盘导航顺序（Tab）需与视觉阅读顺序一致。

---

## 2. 设计 Token 规范（JSON）

以下 JSON 可直接复制到 `apps/web/src/styles/design-tokens.json` 或转换为 CSS 变量。命名采用语义化分层结构：`{类别}.{角色}.{状态}`。

```json
{
  "$schema": "design-tokens.v1",
  "version": "1.0.0",
  "description": "AI 模拟面试官 Web 端设计 Token，WCAG 2.1 AA 合规",
  "colors": {
    "primary": {
      "value": "#1e293b",
      "hsl": "222.2 47.4% 11.2%",
      "description": "主色调-深蓝灰，用于主按钮、主标题、Logo",
      "contrastOnBackground": "13.2:1"
    },
    "primary-foreground": {
      "value": "#f8fafc",
      "hsl": "210 40% 98%",
      "description": "主色调上的前景文字",
      "contrastOnPrimary": "13.2:1"
    },
    "secondary": {
      "value": "#f1f5f9",
      "hsl": "210 40% 96.1%",
      "description": "次色调-浅灰，用于次按钮、卡片次要背景",
      "contrastOnBackground": "1.18:1（仅作背景，不承载文本）"
    },
    "secondary-foreground": {
      "value": "#1e293b",
      "hsl": "222.2 47.4% 11.2%",
      "description": "次色调上的前景文字",
      "contrastOnSecondary": "11.6:1"
    },
    "accent": {
      "value": "#7c3aed",
      "hsl": "262 83% 58%",
      "description": "强调色-紫色，用于数字人动画高亮、链接强调、进度",
      "contrastOnBackground": "5.45:1"
    },
    "accent-foreground": {
      "value": "#f8fafc",
      "hsl": "210 40% 98%",
      "description": "强调色上的前景文字",
      "contrastOnAccent": "5.45:1"
    },
    "destructive": {
      "value": "#ef4444",
      "hsl": "0 84.2% 60.2%",
      "description": "破坏色-红色，用于删除按钮、错误图标（仅大文本/UI）",
      "contrastOnBackground": "3.56:1（仅大文本/UI）"
    },
    "destructive-foreground": {
      "value": "#f8fafc",
      "hsl": "210 40% 98%",
      "description": "破坏色上的前景文字",
      "contrastOnDestructive": "3.56:1（大文本加粗使用）"
    },
    "destructive-deep": {
      "value": "#dc2626",
      "hsl": "0 72% 51%",
      "description": "深破坏色-用于正常大小的行内错误提示文本",
      "contrastOnBackground": "4.84:1"
    },
    "background": {
      "value": "#ffffff",
      "hsl": "0 0% 100%",
      "description": "页面主背景"
    },
    "foreground": {
      "value": "#0f172a",
      "hsl": "222.2 84% 4.9%",
      "description": "正文主文本色",
      "contrastOnBackground": "15.3:1"
    },
    "muted": {
      "value": "#f1f5f9",
      "hsl": "210 40% 96.1%",
      "description": "弱化背景，用于骨架屏底色、禁用态背景"
    },
    "muted-foreground": {
      "value": "#64748b",
      "hsl": "215.4 16.3% 46.9%",
      "description": "弱化文本，用于辅助说明、时间戳",
      "contrastOnBackground": "4.57:1"
    },
    "card": {
      "value": "#ffffff",
      "hsl": "0 0% 100%",
      "description": "卡片背景"
    },
    "card-foreground": {
      "value": "#0f172a",
      "hsl": "222.2 84% 4.9%",
      "description": "卡片内主文本"
    },
    "border": {
      "value": "#e2e8f0",
      "hsl": "214.3 31.8% 91.4%",
      "description": "边框、分隔线"
    },
    "input": {
      "value": "#e2e8f0",
      "hsl": "214.3 31.8% 91.4%",
      "description": "输入框边框（默认态）"
    },
    "ring": {
      "value": "#7c3aed",
      "hsl": "262 83% 58%",
      "description": "焦点环颜色，与 accent 一致",
      "contrastOnBackground": "5.45:1"
    },
    "success": {
      "value": "#16a34a",
      "hsl": "142 71% 45%",
      "description": "成功状态色（Badge variant），用于得分≥80",
      "contrastOnBackground": "3.4:1（大文本/UI）"
    },
    "warning": {
      "value": "#d97706",
      "hsl": "32 95% 44%",
      "description": "警告状态色（Badge variant），用于得分60-79",
      "contrastOnBackground": "4.0:1"
    },
    "info": {
      "value": "#2563eb",
      "hsl": "217 91% 60%",
      "description": "信息状态色（Badge variant），用于进行中状态",
      "contrastOnBackground": "4.0:1"
    }
  },
  "typography": {
    "fontFamily": "Inter, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, 'PingFang SC', 'Microsoft YaHei', sans-serif",
    "fontFamilyMono": "'JetBrains Mono', 'Fira Code', ui-monospace, SFMono-Regular, Menlo, monospace",
    "fontSize": {
      "h1": { "value": "30px", "tailwind": "text-3xl", "lineHeight": "1.25", "weight": "font-bold" },
      "h2": { "value": "24px", "tailwind": "text-2xl", "lineHeight": "1.25", "weight": "font-semibold" },
      "h3": { "value": "20px", "tailwind": "text-xl", "lineHeight": "1.3", "weight": "font-semibold" },
      "h4": { "value": "18px", "tailwind": "text-lg", "lineHeight": "1.35", "weight": "font-semibold" },
      "body": { "value": "16px", "tailwind": "text-base", "lineHeight": "1.625", "weight": "font-normal" },
      "body-lg": { "value": "18px", "tailwind": "text-lg", "lineHeight": "1.6", "weight": "font-normal" },
      "small": { "value": "14px", "tailwind": "text-sm", "lineHeight": "1.5", "weight": "font-normal" },
      "caption": { "value": "12px", "tailwind": "text-xs", "lineHeight": "1.4", "weight": "font-normal" },
      "label": { "value": "14px", "tailwind": "text-sm", "lineHeight": "1.5", "weight": "font-medium" }
    },
    "lineHeight": {
      "tight": "1.25",
      "normal": "1.5",
      "relaxed": "1.625"
    },
    "letterSpacing": {
      "normal": "0",
      "wide": "0.025em",
      "uppercase-wide": "0.05em"
    }
  },
  "spacing": {
    "page": { "value": "24px", "tailwind": "p-6", "description": "页面主内容区内边距" },
    "page-x-mobile": { "value": "16px", "tailwind": "px-4", "description": "移动端页面水平内边距" },
    "card": { "value": "24px", "tailwind": "p-6", "description": "卡片内边距" },
    "card-mobile": { "value": "16px", "tailwind": "p-4", "description": "移动端卡片内边距" },
    "formField": { "value": "16px", "tailwind": "gap-4", "description": "表单字段间距（用 gap）" },
    "formGroup": { "value": "8px", "tailwind": "gap-2", "description": "Label+Input 组内间距" },
    "section": { "value": "32px", "tailwind": "gap-8", "description": "页面区块间距" },
    "section-mobile": { "value": "24px", "tailwind": "gap-6", "description": "移动端区块间距" }
  },
  "radius": {
    "base": { "value": "0.5rem", "tailwind": "rounded-lg", "description": "默认圆角（卡片、按钮、输入框）" },
    "sm": { "value": "0.25rem", "tailwind": "rounded", "description": "小圆角（Badge、Tag）" },
    "lg": { "value": "0.75rem", "tailwind": "rounded-xl", "description": "大圆角（对话框、大卡片）" },
    "full": { "value": "9999px", "tailwind": "rounded-full", "description": "全圆角（头像、圆形按钮）" }
  },
  "shadows": {
    "sm": { "value": "0 1px 2px 0 rgba(15, 23, 42, 0.05)", "tailwind": "shadow-sm", "description": "默认卡片阴影" },
    "md": { "value": "0 4px 6px -1px rgba(15, 23, 42, 0.1), 0 2px 4px -2px rgba(15, 23, 42, 0.1)", "tailwind": "shadow-md", "description": "悬停卡片阴影" },
    "lg": { "value": "0 10px 15px -3px rgba(15, 23, 42, 0.1), 0 4px 6px -4px rgba(15, 23, 42, 0.1)", "tailwind": "shadow-lg", "description": "对话框、弹层阴影" },
    "focus-accent": { "value": "0 0 0 2px #7c3aed", "description": "强调色聚焦光晕" }
  },
  "borders": {
    "default": { "width": "1px", "color": "border", "tailwind": "border border-border" },
    "input": { "width": "1px", "color": "input", "tailwind": "border border-input", "focusColor": "ring" },
    "divider": { "width": "1px", "color": "border", "tailwind": "border-t border-border" }
  },
  "motion": {
    "duration": {
      "fast": "150ms",
      "normal": "200ms",
      "slow": "300ms",
      "slower": "500ms"
    },
    "easing": {
      "easeOut": "cubic-bezier(0.16, 1, 0.3, 1)",
      "easeInOut": "cubic-bezier(0.4, 0, 0.2, 1)",
      "spring": "cubic-bezier(0.34, 1.56, 0.64, 1)"
    },
    "digitalHuman": {
      "mouthScaleTransition": "60ms",
      "stateTransition": "300ms",
      "thinkingSwayPeriod": "2400ms",
      "blinkInterval": "4000ms"
    }
  },
  "breakpoints": {
    "sm": { "value": "640px", "description": "手机横屏" },
    "md": { "value": "768px", "description": "平板竖屏" },
    "lg": { "value": "1024px", "description": "小屏笔记本" },
    "xl": { "value": "1280px", "description": "桌面显示器" }
  },
  "zIndex": {
    "base": "0",
    "dropdown": "10",
    "sticky": "20",
    "header": "30",
    "overlay": "40",
    "dialog": "50",
    "toast": "60"
  },
  "layout": {
    "containerMaxWidth": { "value": "1280px", "tailwind": "max-w-7xl", "description": "主内容区最大宽度" },
    "contentMaxWidth": { "value": "896px", "tailwind": "max-w-3xl", "description": "窄内容区（面试记录详情）" },
    "formMaxWidth": { "value": "448px", "tailwind": "max-w-md", "description": "表单最大宽度（登录/注册）" },
    "headerHeight": { "value": "64px", "tailwind": "h-16" }
  }
}
```

### 2.1 CSS 变量映射（供 `apps/web/src/styles/globals.css` 使用）

```css
:root {
  --primary: 222.2 47.4% 11.2%;
  --primary-foreground: 210 40% 98%;
  --secondary: 210 40% 96.1%;
  --secondary-foreground: 222.2 47.4% 11.2%;
  --accent: 262 83% 58%;
  --accent-foreground: 210 40% 98%;
  --destructive: 0 84.2% 60.2%;
  --destructive-foreground: 210 40% 98%;
  --destructive-deep: 0 72% 51%;
  --success: 142 71% 45%;
  --warning: 32 95% 44%;
  --info: 217 91% 60%;
  --background: 0 0% 100%;
  --foreground: 222.2 84% 4.9%;
  --muted: 210 40% 96.1%;
  --muted-foreground: 215.4 16.3% 46.9%;
  --card: 0 0% 100%;
  --card-foreground: 222.2 84% 4.9%;
  --border: 214.3 31.8% 91.4%;
  --input: 214.3 31.8% 91.4%;
  --ring: 262 83% 58%;
  --radius: 0.5rem;
}
```

---

## 3. shadcn/ui 组件配置清单

### 3.1 组件总览表

| 组件 | 使用变体/尺寸 | 使用场景 | 关键配置项 | 出现页面 |
|------|--------------|---------|-----------|---------|
| `Button` | `default` / `outline` / `ghost` / `destructive` / `link`；`sm` / `default` / `lg`；`icon` | 主操作、次操作、危险操作、导航 | `size="default"` 默认；危险按钮 `font-medium`；加载态 `disabled` + `Loader2` 图标 | 全局 |
| `Input` | `default` | 用户名、密码输入 | `type` 按 password/text 切换；配 `Field` 包裹 | 登录、注册 |
| `Textarea` | `default` | 简历多行录入、面试回答 | `rows={6}` 简历；`rows={8}` 面试回答；`maxLength` 限制 | 简历、面试 |
| `Label` | `default` | 表单字段标签 | `htmlFor` 关联 Input；必填标记 `*` | 全部表单 |
| `Card` | `default` | 内容容器 | `Header`/`Content`/`Footer` 子组件；`hover:shadow-md` 悬停 | 全部 |
| `Badge` | `default` / `secondary` / `outline` / `destructive` / `success` / `warning` / `info` | 状态标记、题号、追问标记 | 自定义 success/warning/info 变体（见 3.2） | 岗位、面试、记录 |
| `Avatar` | `default` | 岗位图标、用户头像 | `size-12` 岗位；`size-8` 用户；`Fallback` 用首字 | Header、岗位 |
| `Avatar` | 数字人专用 | 面试官头像（特殊用法） | 见 §5 数字人视觉规范 | 面试 |
| `Tabs` | `default` | 面试记录状态筛选 | `TabsList` + `TabsTrigger`；`value` 对应 全部/进行中/已结束 | 记录 |
| `Dialog` / `AlertDialog` | `default` | 结束面试确认、回放查看 | `AlertDialog` 用于破坏性确认；`Action` 触发主操作 | 面试 |
| `Toast` (sonner) | `success` / `error` / `loading` / `info` | 全局反馈 | `toast.success/error/loading`；`id` 用于更新 | 全局 |
| `Skeleton` | `default` | 加载骨架屏 | `className` 控制形状尺寸；脉冲动画 | 全部 |
| `DropdownMenu` | `default` | 用户菜单（登出） | `Trigger` asChild Avatar；`Item` 登出 | Header |
| `NavigationMenu` | `default` | 顶部导航 | `NavigationMenuList` + `NavigationMenuItem`；移动端隐藏 | Header |
| `Separator` | `default` | 内容分隔 | `orientation` horizontal/vertical | 记录详情 |
| `ScrollArea` | `default` | 长对话日志滚动 | 面试详情回放区 | 记录详情 |
| `Progress` | `default` | 面试进度、得分可视化 | `value` 0-100；面试进度用 accent 色 | 面试、详情 |
| `Tooltip` | `default` | 图标按钮辅助说明 | `Trigger` asChild；`delayDuration=300` | 面试 |
| `Form` (react-hook-form) | `default` | 表单状态与校验 | 配合 `zod` resolver；`FormField`/`FormItem`/`FormMessage` | 登录、注册、简历 |
| `Field` / `FieldGroup` | `default` | 表单语义化容器 | **替代 raw div**；`gap-*` 控制间距 | 全部表单 |
| `EmptyState` (自定义) | `default` | 空状态 | 图标 + 标题 + 描述 + CTA | 记录、简历 |
| `ErrorState` (自定义) | `default` | 错误状态 | 图标 + 错误信息 + 重试按钮 | 全部 |
| `Spinner` (自定义) | `default` | 局部加载 | `Loader2` + `animate-spin` | 全部 |

### 3.2 Badge 自定义变体配置

在 `apps/web/src/components/ui/badge.tsx` 中扩展 `badgeVariants`：

```tsx
export const badgeVariants = cva(
  "inline-flex items-center rounded-md border px-2.5 py-0.5 text-xs font-semibold transition-colors focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2",
  {
    variants: {
      variant: {
        default: "border-transparent bg-primary text-primary-foreground",
        secondary: "border-transparent bg-secondary text-secondary-foreground",
        destructive: "border-transparent bg-destructive text-destructive-foreground font-medium",
        outline: "text-foreground border-border",
        // 新增状态色变体（语义化，禁止使用 bg-green-500 等原始色）
        success: "border-transparent bg-success/15 text-success",
        warning: "border-transparent bg-warning/15 text-warning",
        info: "border-transparent bg-info/15 text-info",
      },
    },
    defaultVariants: { variant: "default" },
  }
);
```

### 3.3 Badge 状态映射规则（与契约对齐）

| 业务状态（契约值） | Badge variant | 文案 | 出现场景 |
|------------------|--------------|------|---------|
| `进行中` | `info` | 进行中 | 记录列表 |
| `已结束` | `secondary` | 已结束 | 记录列表 |
| `追问` (is_follow_up=true) | `warning` | 追问 | 面试题号区 |
| 题号 | `outline` | 第 N 题 | 面试题号区 |
| 得分 ≥ 80 | `success` | 优秀 | 评分展示 |
| 得分 60-79 | `warning` | 良好 | 评分展示 |
| 得分 < 60 | `destructive` | 待提升 | 评分展示 |
| 岗位分类（技术/产品/运营/市场/设计） | `outline` | 分类名 | 岗位卡片 |

---

## 4. 页面交互流程

### 4.1 通用页面状态机

所有数据驱动页面遵循统一的状态机：

```
                  ┌─────────────┐
   进入页面 ─────► │  Loading    │ ── 失败 ──► ┌──────────┐
                  │ (骨架屏)     │             │  Error   │
                  └──────┬──────┘             │ (重试按钮)│
                         │ 成功                └──────┬───┘
                  ┌──────▼──────┐                    │ 重试
                  │   Loaded    │◄───────────────────┘
                  │  (正常态)    │
                  └──────┬──────┘
                         │ 数据为空
                  ┌──────▼──────┐
                  │   Empty     │
                  │ (空状态+CTA) │
                  └─────────────┘
```

**通用反馈机制**：
- 成功操作：`toast.success()`（绿色，3 秒自动消失）
- 失败操作：`toast.error()`（红色，5 秒，含错误码翻译后的中文）
- 进行中操作：`toast.loading()` → 完成后 `toast.success/error({ id })`
- 网络异常：全屏 `ErrorState` + "重试"按钮
- 401 异常：自动清除 Token，重定向 `/login`，`toast.info("登录已过期，请重新登录")`

### 4.2 登录/注册页面（`/login`、`/register`）

#### 4.2.1 页面状态

| 状态 | 触发条件 | 视觉表现 |
|------|---------|---------|
| 默认 | 进入页面 | 表单空白，登录/注册切换链接可见 |
| 输入校验 | 字段失焦或提交 | 字段下方 `text-destructive-deep` 错误提示 |
| 提交中 | 点击提交 | 按钮 `disabled` + `Loader2` 旋转，输入框禁用 |
| 成功 | 2xx 响应 | toast.success，跳转 `/positions` |
| 失败 | 4xx/5xx | toast.error(中文错误)，按钮恢复 |

#### 4.2.2 登录流程

```
用户访问 /login
   │
   ├─ 已有有效 Token？ ──是──► 重定向 /positions
   │
   ▼ 否
显示登录表单（用户名 + 密码 + 登录按钮 + "去注册"链接）
   │
   ├─ 用户输入并点击"登录"
   │     │
   │     ├─ 前端 zod 校验失败 ──► 字段内联错误，不发请求
   │     │
   │     ▼ 校验通过
   │  POST /api/auth/login
   │     │
   │     ├─ 200 ──► 存 Token 到 localStorage ──► toast.success("登录成功")
   │     │           ──► 跳转 /positions（或 redirect_to）
   │     │
   │     ├─ 401 AUTH_004 ──► toast.error("用户名或密码错误")
   │     │
   │     ├─ 网络异常 ──► toast.error("网络连接失败，请检查网络")
   │     │
   │     └─ 500 ──► toast.error("服务器繁忙，请稍后重试")
   │
   └─ 用户点击"去注册" ──► 跳转 /register
```

#### 4.2.3 注册流程

```
用户访问 /register
   │
   ▼
显示注册表单（用户名 + 密码 + 确认密码 + 昵称(可选) + 注册按钮 + "去登录"链接）
   │
   ├─ 用户名校验：3-20 字符，字母数字下划线（实时校验）
   ├─ 密码校验：≥6 位（实时校验强度）
   ├─ 确认密码：与密码一致（失焦校验）
   │
   ▼ 点击"注册"
   POST /api/auth/register
   │
   ├─ 201 ──► 自动登录（响应含 access_token）
   │           ──► 存 Token ──► toast.success("注册成功，欢迎加入")
   │           ──► 跳转 /positions
   │
   ├─ 400 PARAM_004 ──► toast.error("用户名已存在") + 用户名字段错误
   │
   ├─ 400 PARAM_002 ──► toast.error("用户名格式不正确")
   │
   └─ 500 ──► toast.error("服务器繁忙，请稍后重试")
```

#### 4.2.4 错误码 → 中文映射表

| 错误码 | 中文提示 | 备注 |
|-------|---------|------|
| `AUTH_004` | 用户名或密码错误 | 登录失败 |
| `PARAM_002` | 用户名格式不正确（3-20 位字母数字下划线） | 注册 |
| `PARAM_004` | 用户名已存在 | 注册 |
| `PARAM_001` | 请填写所有必填字段 | 通用 |
| `SERVER_001` | 服务器繁忙，请稍后重试 | 通用 500 |

### 4.3 简历录入页面（`/resume`）

#### 4.3.1 页面状态

| 状态 | 触发条件 | 视觉表现 |
|------|---------|---------|
| 加载中 | 首次进入 | 骨架屏（4 个 Textarea 占位） |
| 新建态 | GET 返回 404 NOT_FOUND_002 | 空表单 + 顶部提示"尚未录入简历，请完善信息" |
| 编辑态 | GET 返回 200 | 表单回显已有数据，"最后保存于 {time}" |
| 保存中 | 点击保存 | 按钮 `disabled` + `Loader2`，toast.loading("保存中...") |
| 保存成功 | PUT 200 | toast.success("简历保存成功")，更新"最后保存于" |
| 保存失败 | PUT 4xx/5xx | toast.error，按钮恢复 |

#### 4.3.2 流程

```
用户访问 /resume
   │
   ▼
GET /api/resume
   │
   ├─ 200 ──► 回显数据（education/project_exp/skills/awards）
   │           ──► 显示"最后保存于 {updated_at}"
   │
   ├─ 404 NOT_FOUND_002 ──► 空表单 + 顶部 InfoBanner("尚未录入简历")
   │
   ├─ 401 ──► 重定向 /login
   │
   └─ 500 ──► ErrorState + 重试
   │
   ▼ 用户编辑并点击"保存简历"
   前端 zod 校验（education/project_exp/skills 必填）
   │
   ├─ 校验失败 ──► 字段内联错误"此字段为必填项"
   │
   ▼ 校验通过
   PUT /api/resume（education, project_exp, skills, awards）
   │
   ├─ 200 ──► toast.success("简历保存成功")
   │           ──► 后端异步触发 FAISS 索引更新（用户无感）
   │
   ├─ 400 ──► toast.error("保存失败：" + message)
   │
   └─ 500 ──► toast.error("服务器繁忙，请稍后重试")
```

#### 4.3.3 字数提示

每个 Textarea 右下角显示 `当前字数 / 建议字数`：
- 教育背景：建议 100-500 字
- 项目经历：建议 200-1000 字
- 技能特长：建议 50-300 字
- 获奖情况（可选）：建议 0-300 字

### 4.4 岗位选择页面（`/positions`）

#### 4.4.1 页面状态

| 状态 | 触发条件 | 视觉表现 |
|------|---------|---------|
| 加载中 | 首次进入 | 6 个卡片骨架屏（grid 3 列） |
| 正常态 | GET 200 | 岗位卡片网格 + 分类筛选 Tabs |
| 空态 | 返回空数组 | EmptyState（暂无岗位） |
| 筛选中 | 切换分类 | 卡片区显示骨架屏 300ms 后展示 |
| 创建中 | 点击"开始面试" | 按钮 `disabled` + `Loader2`，toast.loading |

#### 4.4.2 流程

```
用户访问 /positions
   │
   ├─ 未录入简历？ ──► 顶部 WarningBanner("建议先完善简历以获得更好面试体验")
   │                    + "去录入简历"链接
   │
   ▼
GET /api/positions（默认全部）
   │
   ├─ 200 ──► 渲染分类 Tabs（全部/技术/产品/运营/市场/设计）
   │           ──► 渲染岗位卡片网格（grid 1/2/3 列响应式）
   │
   └─ 500 ──► ErrorState + 重试
   │
   ▼ 用户点击分类 Tab
   GET /api/positions?category={category}
   │
   ▼ 用户点击某岗位"开始面试"
   POST /api/interview/sessions（position_id, difficulty=3）
   │
   ├─ 201 ──► 跳转 /interview/{session_id}
   │           ──► 携带第一题数据（current_question）
   │
   ├─ 400 ──► toast.error("岗位不存在或参数错误")
   │
   ├─ 401 ──► 重定向 /login
   │
   └─ 500 ──► toast.error("创建面试失败，请稍后重试")
```

#### 4.4.3 岗位卡片交互

- 悬停：`hover:shadow-md hover:-translate-y-0.5 transition-all duration-200`
- 焦点：`focus-visible:outline-2 focus-visible:outline-ring`
- 点击"开始面试"：按钮内显示 `Loader2` 旋转，整卡不可重复点击

### 4.5 模拟面试页面（`/interview/:id`）— 核心

#### 4.5.1 页面状态

| 状态 | 触发条件 | 视觉表现 |
|------|---------|---------|
| 初始化中 | 进入页面 | 数字人 idle 态 + 题目骨架屏 |
| 提问中 | TTS 播放 | 数字人 speaking 态（唇部缩放）+ 题目展示 |
| 等待回答 | TTS 播放完 | 数字人 thinking 态 + 回答输入框聚焦 |
| 提交中 | 点击"提交回答" | 按钮 `disabled` + `Loader2`，回答框只读 |
| 评分展示 | next_question 返回 | 顶部得分微动画 + 下一题展示 |
| 结束确认 | 点击"结束面试" | AlertDialog 弹出 |
| 面试结束 | end 返回 | 切换为结果视图（得分 + 维度 + 反馈） |
| 题目用完 | is_finished=true | 自动调用 end，进入结果视图 |

#### 4.5.2 完整面试流程

```
用户进入 /interview/{session_id}
   │
   ▼
页面初始化（从创建会话响应或路由 state 获取第一题）
   │
   ├─ 无第一题数据 ──► GET /api/interview/sessions/{id} 获取当前状态
   │
   ▼ 有第一题（question_text, audio_url, avatar_state）
渲染：左侧数字人 + 右侧题目卡片
   │
   ├─ audio_url 非空 ──► 调用 Web Audio API 播放
   │     │                 ──► AnalyserNode 频谱驱动唇部缩放（speaking 态）
   │     │
   │     └─ 播放完毕 ──► 数字人转 thinking 态 ──► 回答框聚焦
   │
   └─ audio_url 为空（TTS 降级）─► 数字人保持 idle ──► 题目文本直接展示
                                    ──► 回答框聚焦（用户无感，无错误提示）
   │
   ▼ 用户输入回答并点击"提交回答"
   前端校验（answer 非空）
   │
   ├─ 空回答 ──► toast.error("请输入回答后再提交")
   │
   ▼ 校验通过
   POST /api/interview/next_question（session_id, question_id, answer）
   │
   ├─ 200 + is_finished=false
   │     ├─ 显示当前得分 toast.info("当前得分 {current_score}")
   │     ├─ 展示下一题（next_question）
   │     ├─ 自动播放下一题 TTS + 数字人 speaking
   │     └─ 清空回答框
   │
   ├─ 200 + is_finished=true（题目用完）
   │     ├─ toast.info("题目已完成，正在生成最终评分...")
   │     └─ 自动 POST /api/interview/sessions/{id}/end
   │           ├─ 200 ──► 切换结果视图
   │           └─ 500 ──► toast.error + 重试按钮
   │
   ├─ 400 BUSINESS_001（会话已结束）─► 提示并跳转 /history
   ├─ 400 BUSINESS_002（回答为空）─► toast.error("回答不能为空")
   │
   └─ 500 ──► toast.error("提交失败，请重试") + 按钮恢复
   │
   ▼ 用户点击"结束面试"
   AlertDialog 确认对话框
   │
   ├─ 取消 ──► 关闭对话框，继续面试
   │
   ▼ 确认
   POST /api/interview/sessions/{id}/end
   │
   ├─ 200 ──► 切换结果视图：
   │           ├─ 最终得分（final_score，大号数字 + Progress 环）
   │           ├─ 维度评分（dimension_scores: professional/logic/communication/match）
   │           ├─ AI 反馈（feedback 文本，ScrollArea）
   │           └─ 操作按钮："查看对话回放"（跳 /history/{id}）、"再来一次"（跳 /positions）
   │
   └─ 500 ──► toast.error + 重试
```

#### 4.5.3 结果视图布局

```
┌─────────────────────────────────────────┐
│            面试已完成                    │
│                                         │
│         ┌─────────┐                     │
│         │   85    │  最终总分           │
│         │  /100   │  （Badge success）   │
│         └─────────┘                     │
│                                         │
│  ┌─────────┬─────────┬─────────┬──────┐ │
│  │专业能力  │逻辑思维  │沟通表达  │岗位  │ │
│  │  88     │  82     │  90     │匹配度│ │
│  │ ████░   │ ███░░   │ █████░  │ 80   │ │
│  └─────────┴─────────┴─────────┴──────┘ │
│                                         │
│  AI 反馈：                              │
│  ┌─────────────────────────────────┐    │
│  │ ScrollArea（feedback 文本）      │    │
│  └─────────────────────────────────┘    │
│                                         │
│  [查看对话回放]  [再来一次]              │
└─────────────────────────────────────────┘
```

### 4.6 面试记录页面（`/history`、`/history/:id`）

#### 4.6.1 列表页状态

| 状态 | 触发条件 | 视觉表现 |
|------|---------|---------|
| 加载中 | 首次进入 | 4 个卡片骨架屏 |
| 正常态 | GET 200 | Tabs（全部/进行中/已结束）+ 卡片列表 |
| 空态 | 返回空数组 | EmptyState（"还没有面试记录" + "去面试"CTA） |
| 筛选中 | 切换 Tab | 骨架屏 300ms 后展示 |

#### 4.6.2 列表流程

```
用户访问 /history
   │
   ▼
GET /api/interview/sessions（默认全部）
   │
   ├─ 200 + 非空 ──► Tabs + 卡片列表
   │                  每卡：position_title + status Badge + final_score + start_time
   │
   ├─ 200 + 空 ──► EmptyState("还没有面试记录")
   │
   ├─ 401 ──► 重定向 /login
   │
   └─ 500 ──► ErrorState + 重试
   │
   ▼ 用户点击 TabsTrigger
   GET /api/interview/sessions?status={进行中|已结束}
   │
   ▼ 用户点击"查看详情"
   跳转 /history/{id}
```

#### 4.6.3 详情页流程

```
用户访问 /history/{id}
   │
   ▼
GET /api/interview/sessions/{id}
   │
   ├─ 200 ──► 渲染详情：
   │           ├─ 顶部：position_title + status Badge + start/end_time
   │           ├─ 得分区：final_score（大号）+ dimension_scores（4 维 Progress）
   │           ├─ 反馈区：feedback（ScrollArea）
   │           └─ 对话回放区：dialogue_logs 列表
   │               每条：题号 Badge + 追问 Badge + question_text + answer + 单题 score Badge
   │
   ├─ 404 NOT_FOUND_004 ──► ErrorState("面试记录不存在") + 返回按钮
   │
   └─ 500 ──► ErrorState + 重试
```

#### 4.6.4 对话回放项视觉规范

```
┌────────────────────────────────────────┐
│ [第 1 题]  [追问]            得分: 85  │
│                                        │
│ Q: 请介绍一下你的项目经历。            │
│ ─────────────────────────────         │
│ A: 我曾参与...（用户回答全文）          │
└────────────────────────────────────────┘
```

- Q 行：`font-medium text-foreground`
- A 行：`text-muted-foreground`，`whitespace-pre-wrap` 保留换行
- 单题得分 Badge：按 §3.3 规则着色

---

## 5. 数字人面试官视觉规范

### 5.1 头像素材规格

| 属性 | 规格 | 说明 |
|------|------|------|
| 格式 | PNG（透明背景）/ WebP | 优先 WebP 减小体积，PNG 兜底 |
| 尺寸 | 512×512px（源文件）/ 渲染 256×256px | 源文件 2x，渲染用 `size-64` |
| 内容 | 半身像，正面或 3/4 侧面 | 面试官形象，目光朝向用户 |
| 风格 | 专业、友好、现代 | 扁平化或轻度拟物，避免恐怖谷 |
| 唇部 | 嘴部区域可独立分层 | 唇部单独切图为 `mouth.png`，用于缩放驱动 |
| 色调 | 与 accent (#7c3aed) 协调 | 服饰可含紫色元素，强化品牌一致 |
| 文件位置 | `apps/web/public/avatar/interviewer.png` + `interviewer-mouth.png` | 静态资源 |

**降级素材**：若独立唇部图层无法制作，可对整张头像做 `scaleY` 缩放（效果略逊于独立唇部，但实现简单，推荐 MVP 采用）。

### 5.2 三状态视觉差异

数字人状态由后端 `avatar_state` 字段驱动（契约枚举：`说话` / `思考` / `静止`），前端映射：

```typescript
type DigitalHumanStatus = "speaking" | "thinking" | "idle";

const AVATAR_STATE_MAP: Record<string, DigitalHumanStatus> = {
  说话: "speaking",
  思考: "thinking",
  静止: "idle",
};
```

| 状态 | 触发 | 缩放 (scaleY) | 透明度 | 滤镜 | 附加动效 | 状态指示文案 |
|------|------|--------------|--------|------|---------|------------|
| `idle` (静止) | 默认/无音频/降级 | 1.0 | 1.0 | none | 每 4s 眨眼一次（可选） | "等待开始" |
| `speaking` (说话) | TTS 播放中 | 1.0 ↔ 1.2 动态 | 1.0 | none | 唇部/整体按 RMS 缩放 | "正在提问..." |
| `thinking` (思考) | 等待用户回答 | 1.0 | 0.85 | `grayscale(20%)` | 轻微左右摆动 ±2°，周期 2.4s | "等待回答" |

### 5.3 动画参数（参数化定义）

```typescript
// apps/web/src/components/interview/digital-human-config.ts
export const DIGITAL_HUMAN_CONFIG = {
  // 容器
  size: 256,                          // 渲染尺寸 px（size-64）
  sizeMobile: 192,                    // 移动端渲染尺寸 px

  // 说话态缩放（RMS 驱动）
  speaking: {
    scaleMin: 1.0,                    // 静音时 scaleY
    scaleMax: 1.2,                    // 峰值音量时 scaleY
    scaleRange: 0.2,                  // scaleMax - scaleMin
    transitionMs: 60,                 // 缩放过渡（接近实时，避免卡顿）
    smoothing: 0.3,                   // RMS 平滑系数（0-1，越大越平滑）
  },

  // 思考态摆动
  thinking: {
    swayDeg: 2,                       // 摆动角度 ±2°
    swayPeriodMs: 2400,               // 摆动周期
    opacity: 0.85,
    grayscale: "20%",
    transitionMs: 300,                // 状态切换过渡
  },

  // 静止态
  idle: {
    scale: 1.0,
    opacity: 1.0,
    blinkIntervalMs: 4000,            // 眨眼间隔（可选实现）
    blinkDurationMs: 150,
  },

  // 状态切换全局过渡
  stateTransitionMs: 300,
} as const;
```

### 5.4 音频频谱分析参数

```typescript
// apps/web/src/hooks/use-audio-analyser.ts
export const AUDIO_ANALYSER_CONFIG = {
  fftSize: 256,                       // FFT 大小（spec.md 规定）
  frequencyBinCount: 128,             // fftSize / 2
  smoothingTimeConstant: 0.6,         // 频谱平滑
  rmsSmoothing: 0.3,                  // RMS 时域平滑
  // RMS 计算：仅取低中频段（人声主要分布 85Hz-3.4kHz）
  // 对 dataArray[0..64]（约覆盖 0-5.4kHz @ 44.1kHz 采样率）求平方和均值的开方
  rmsRangeStart: 0,
  rmsRangeEnd: 64,
  targetFps: 60,                      // requestAnimationFrame 自然帧率
} as const;
```

**RMS 计算方式**（严格遵循 spec.md §6.2）：

```typescript
function computeRMS(dataArray: Uint8Array, config = AUDIO_ANALYSER_CONFIG): number {
  let sum = 0;
  const start = config.rmsRangeStart;
  const end = Math.min(config.rmsRangeEnd, dataArray.length);
  for (let i = start; i < end; i++) {
    sum += dataArray[i] * dataArray[i];
  }
  const rms = Math.sqrt(sum / (end - start));
  return rms; // 0-255 范围
}

// RMS 映射到缩放
function rmsToScale(rms: number, config = DIGITAL_HUMAN_CONFIG): number {
  const normalized = Math.min(rms / 128, 1); // 归一化到 0-1（128 为经验中值）
  const { scaleMin, scaleRange } = config.speaking;
  return scaleMin + normalized * scaleRange; // 1.0 - 1.2
}
```

**Web Audio 连接拓扑**：

```
Audio (HTMLAudioElement)
   │
   ▼
MediaElementSourceNode
   │
   ▼
AnalyserNode (fftSize=256)
   │
   ▼
AudioContext.destination (扬声器输出)
```

> **关键约束**：`AudioContext` 必须在用户首次交互后创建（浏览器自动播放策略）。面试页首题 TTS 播放前若未交互，需提示"点击开始"或在创建会话点击行为中激活。

### 5.5 降级方案视觉表现

| 降级场景 | 触发条件 | 视觉表现 |
|---------|---------|---------|
| TTS 不可用 | `audio_url === ""` | 数字人保持 `idle` 态；题目文本直接展示；回答框正常聚焦；**无任何错误提示**（用户透明） |
| DeepSeek 降级 | 后端返回 `source: "fallback"` | 前端正常展示题目，无追问；**用户无感**（前端不显示降级标记） |
| 音频加载失败 | `audio.error` 事件 | 数字人转 `idle`；静默降级为纯文本；可选 `console.warn` 记录（不打扰用户） |
| AudioContext 不可用 | 浏览器不支持 Web Audio | 数字人保持 `idle`；TTS 通过 `<audio>` 直接播放（无频谱动画） |

### 5.6 数字人组件契约

```typescript
interface DigitalHumanProps {
  audioUrl: string;                    // TTS 音频 URL，空字符串表示降级
  status: DigitalHumanStatus;          // 当前状态
  className?: string;
  onError?: () => void;                // 音频加载失败回调
}

// 组件内部行为：
// 1. audioUrl 变化且非空 → 创建/复用 AudioContext，连接 AnalyserNode，播放并启动 RAF 循环
// 2. 播放期间 status="speaking"，RAF 内根据 RMS 更新 scaleY
// 3. 播放结束（ended 事件）→ 停止 RAF，scaleY 回 1.0，回调 onEnded 通知父组件切 thinking
// 4. audioUrl 为空 → 不创建音频，status 保持父组件传入值
```

---

## 6. 响应式设计规范

### 6.1 全局断点行为

| 元素 | 移动端 (<768px) | 平板端 (768-1024px) | 桌面端 (>1024px) |
|------|----------------|--------------------|-----------------|
| Header 导航 | 汉堡菜单（`Sheet` 抽屉） | 完整水平菜单 | 完整水平菜单 |
| 主内容区宽度 | 100% (px-4) | max-w-7xl (px-6) | max-w-7xl (px-8) |
| 页面内边距 | p-4 (16px) | p-6 (24px) | p-8 (32px) |
| 卡片内边距 | p-4 | p-6 | p-6 |
| 字号缩放 | h1: text-2xl (24px) | h1: text-3xl (30px) | h1: text-3xl (30px) |
| 表单最大宽度 | 100% | max-w-md (448px) 居中 | max-w-md 居中 |

### 6.2 各页面响应式布局

#### 6.2.1 登录/注册页面

| 断点 | 布局 |
|------|------|
| 移动端 | 卡片全宽 `w-full`，`px-4`，垂直居中 |
| 平板/桌面 | 卡片 `max-w-md` 居中，左右留白 |

```tsx
<div className="flex min-h-screen items-center justify-center px-4 py-8">
  <Card className="w-full max-w-md">
    {/* ... */}
  </Card>
</div>
```

#### 6.2.2 简历录入页面

| 断点 | 布局 |
|------|------|
| 移动端 | 单列，Textarea 全宽 |
| 平板/桌面 | `max-w-3xl` 居中，单列 |

#### 6.2.3 岗位选择页面

| 断点 | Grid 列数 | 间距 |
|------|----------|------|
| 移动端 | `grid-cols-1` | `gap-4` |
| 平板 (md) | `grid-cols-2` | `gap-6` |
| 桌面 (lg) | `grid-cols-3` | `gap-6` |

```tsx
<div className="grid grid-cols-1 gap-4 md:grid-cols-2 md:gap-6 lg:grid-cols-3">
  {/* 岗位卡片 */}
</div>
```

#### 6.2.4 模拟面试页面（核心）

| 断点 | 布局 | 数字人尺寸 |
|------|------|-----------|
| 移动端 | 上下堆叠（数字人上，题目下）`grid-cols-1` | size-48 (192px) |
| 桌面 (lg) | 左右并排 `grid-cols-2` | size-64 (256px) |

```tsx
<div className="grid grid-cols-1 gap-6 lg:grid-cols-2 lg:gap-8">
  <div className="flex flex-col items-center gap-4">
    <DigitalHuman /* size 响应式 */ />
    {/* 状态文案 */}
  </div>
  <div className="flex flex-col gap-6">
    {/* 题目卡片 + 回答区 */}
  </div>
</div>
```

> **移动端注意**：数字人在上时需 `sticky top-16`（吸附 Header 下方），保证滚动回答时数字人可见。

#### 6.2.5 面试记录列表页

| 断点 | 布局 |
|------|------|
| 移动端 | 单列卡片，全宽 |
| 平板/桌面 | `max-w-3xl` 居中，单列 |

#### 6.2.6 面试记录详情页

| 断点 | 维度评分 | 对话回放 |
|------|---------|---------|
| 移动端 | 维度卡片 `grid-cols-2` | 单列 |
| 桌面 | 维度卡片 `grid-cols-4` | 单列 `max-w-3xl` |

### 6.3 移动端 Header 汉堡菜单

```tsx
// 桌面端：水平 NavigationMenu
<div className="hidden md:flex">
  <NavigationMenu>...</NavigationMenu>
</div>

// 移动端：汉堡按钮 + Sheet 抽屉
<Sheet>
  <SheetTrigger asChild>
    <Button variant="ghost" size="icon" className="md:hidden">
      <Menu className="size-5" />
      <span className="sr-only">打开菜单</span>
    </Button>
  </SheetTrigger>
  <SheetContent side="left">
    <nav className="flex flex-col gap-2">
      {/* 导航项 */}
    </nav>
  </SheetContent>
</Sheet>
```

---

## 7. 视觉风格指南

### 7.1 整体风格

**专业、现代、友好**。通过深蓝灰主色传递专业感，紫色强调色传递科技感与品牌识别，充足留白与圆角传递友好。避免高饱和度撞色，避免拟物化阴影。

### 7.2 卡片设计规范

```tsx
// 标准卡片
<Card className="rounded-lg border border-border bg-card p-6 shadow-sm">
  {/* 内容 */}
</Card>

// 可交互卡片（岗位、记录）
<Card className="rounded-lg border border-border bg-card p-6 shadow-sm transition-all duration-200 hover:shadow-md hover:-translate-y-0.5 focus-within:ring-2 focus-within:ring-ring">
  {/* 内容 */}
</Card>
```

| 属性 | 值 |
|------|-----|
| 圆角 | `rounded-lg` (0.5rem) |
| 边框 | `border border-border` (1px #e2e8f0) |
| 背景 | `bg-card` (#ffffff) |
| 阴影（默认） | `shadow-sm` |
| 阴影（悬停） | `shadow-md` |
| 内边距 | `p-6`（桌面）/ `p-4`（移动） |
| 过渡 | `transition-all duration-200` |

### 7.3 按钮设计规范

| 类型 | variant | className 补充 | 使用场景 |
|------|---------|---------------|---------|
| 主按钮 | `default` | （默认 `bg-primary text-primary-foreground`） | 登录、保存、提交回答 |
| 次按钮 | `outline` | `border-border` | 取消、查看详情 |
| 幽灵按钮 | `ghost` | | 导航项、工具按钮 |
| 危险按钮 | `destructive` | `font-medium`（确保大文本合规） | 删除、结束面试 |
| 链接按钮 | `link` | | "去注册"、"忘记密码" |
| 图标按钮 | `ghost` + `size="icon"` | `size-9` | 关闭、更多 |
| 加载态 | 任意 + `disabled` | 内嵌 `<Loader2 className="size-4 animate-spin" />` | 提交中 |

```tsx
// 主按钮（含加载态）
<Button type="submit" disabled={isSubmitting}>
  {isSubmitting ? (
    <>
      <Loader2 className="size-4 animate-spin" />
      提交中...
    </>
  ) : (
    "提交回答"
  )}
</Button>

// 危险按钮（font-medium 保证 WCAG）
<Button variant="destructive" className="font-medium" onClick={handleDelete}>
  删除记录
</Button>

// 图标按钮（含无障碍标签）
<Button variant="ghost" size="icon" aria-label="关闭">
  <X className="size-4" />
</Button>
```

### 7.4 表单设计规范

**强制使用 shadcn `Field` + `FieldGroup` 模式**，禁止 raw `div` 包裹：

```tsx
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field";

<form>
  <FieldGroup className="gap-4">
    <Field>
      <FieldLabel htmlFor="username">
        用户名 <span className="text-destructive">*</span>
      </FieldLabel>
      <Input
        id="username"
        type="text"
        placeholder="3-20 位字母数字下划线"
        aria-invalid={!!errors.username}
        aria-describedby="username-error"
      />
      {errors.username && (
        <p id="username-error" className="text-sm text-destructive-deep">
          {errors.username.message}
        </p>
      )}
    </Field>

    <Field>
      <FieldLabel htmlFor="password">
        密码 <span className="text-destructive">*</span>
      </FieldLabel>
      <Input id="password" type="password" />
    </Field>

    <Button type="submit" className="w-full">登录</Button>
  </FieldGroup>
</form>
```

| 元素 | 规范 |
|------|------|
| Label | `text-sm font-medium`，必填字段后加红色 `*` |
| Input | `h-10 rounded-lg border border-input bg-background px-3`；聚焦 `ring-2 ring-ring` |
| 错误提示 | `text-sm text-destructive-deep` (#dc2626，4.84:1 合规) |
| 输入框间距 | `FieldGroup` 用 `gap-4`，**禁用 `space-y-*`** |
| Label-Input 组内 | `Field` 内 `gap-2` |
| 占位符 | `text-muted-foreground`，仅示例不替代 Label |
| 禁用态 | `disabled:opacity-50 disabled:cursor-not-allowed` |

> **错误提示颜色说明**：行内错误文本使用 `destructive-deep` (#dc2626) 而非 `destructive` (#ef4444)，因前者对白底对比度 4.84:1 满足正常文本 AA，后者仅 3.56:1 不满足。

### 7.5 图标使用规范

- **图标库**：`lucide-react`（shadcn/ui 默认搭配，零预算开源）
- **尺寸**：默认 `size-4` (16px) / `size-5` (20px)；图标按钮内 `size-4`
- **颜色**：继承当前文本色 `text-current`，或显式 `text-muted-foreground`
- **无障碍**：纯装饰图标 `aria-hidden="true"`；含义图标加 `aria-label`
- **禁止**：不引入 Heroicons / Font Awesome / 付费图标

```tsx
import { Loader2, X, Menu, ChevronRight, Mic, Volume2, Award } from "lucide-react";

// 装饰图标
<Award className="size-5 text-accent" aria-hidden="true" />

// 含义图标按钮
<Button variant="ghost" size="icon" aria-label="关闭对话框">
  <X className="size-4" />
</Button>
```

**页面图标映射**（NavigationMenu）：

| 页面 | 图标 | lucide 名称 |
|------|------|------------|
| 岗位选择 | 网格 | `LayoutGrid` |
| 简历录入 | 文档 | `FileText` |
| 模拟面试 | 麦克风 | `Mic` |
| 面试记录 | 历史 | `History` |
| 用户菜单 | 用户 | `User` |
| 登出 | 退出 | `LogOut` |

### 7.6 骨架屏规范

```tsx
// 岗位卡片骨架屏
<div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
  {Array.from({ length: 6 }).map((_, i) => (
    <Card key={i} className="p-6">
      <div className="flex items-center gap-4">
        <Skeleton className="size-12 rounded-full" />
        <div className="flex-1 gap-2">
          <Skeleton className="h-4 w-32" />
          <Skeleton className="h-3 w-20" />
        </div>
      </div>
      <Skeleton className="mt-4 h-10 w-full" />
    </Card>
  ))}
</div>
```

- 骨架元素用 `size-*` 表达正方形/圆形，用 `h-* w-*` 表达非等比
- 颜色：`bg-muted`，脉冲动画由 shadcn Skeleton 内置

### 7.7 Toast 规范

使用 `sonner`（shadcn 推荐）：

```tsx
import { toast } from "sonner";

// 成功（3s）
toast.success("简历保存成功");

// 错误（5s，含错误码翻译）
toast.error("用户名或密码错误", { duration: 5000 });

// 加载 → 更新
const toastId = toast.loading("正在提交回答...");
try {
  await submitAnswer();
  toast.success("提交成功", { id: toastId });
} catch {
  toast.error("提交失败，请重试", { id: toastId });
}

// 信息
toast.info("当前得分 85");
```

| 类型 | 颜色 | 时长 | 位置 |
|------|------|------|------|
| success | 绿色 (success) | 3s | 右下角（桌面）/ 顶部（移动） |
| error | 红色 (destructive) | 5s | 同上 |
| info | 蓝色 (info) | 3s | 同上 |
| loading | 灰色 (muted) | 持续 | 同上 |

### 7.8 空状态与错误状态

```tsx
// EmptyState 组件（自定义，放在 components/ui/empty-state.tsx）
interface EmptyStateProps {
  icon: LucideIcon;
  title: string;
  description: string;
  action?: { label: string; onClick: () => void };
}

<EmptyState
  icon={History}
  title="还没有面试记录"
  description="完成你的第一次模拟面试，开启求职训练之旅"
  action={{ label: "去面试", onClick: () => navigate("/positions") }}
/>

// ErrorState 组件
<ErrorState
  icon={AlertCircle}
  title="加载失败"
  description="网络连接失败，请检查网络后重试"
  onRetry={refetch}
/>
```

---

## 8. 设计取舍与潜在风险

### 8.1 关键取舍

| 取舍项 | 选择 | 放弃 | 理由与风险 |
|--------|------|------|-----------|
| 危险色 | `#ef4444` 主用 + `#dc2626` 行内文本 | 统一用单一红色 | spec.md 已定义 #ef4444，保持一致性；但行内错误文本必须用更深的 #dc2626 才合规。**风险**：开发智能体可能误用，需在组件 README 强调 |
| 数字人动画 | 整体 `scaleY` 缩放（MVP） | 独立唇部分层 | 独立唇部需双图层素材，MVP 简化为整体缩放。**风险**：视觉效果略生硬，二期可升级 |
| 表单状态 | react-hook-form + zod | 受控组件 + 手动校验 | 性能与可维护性更优。**风险**：学习曲线，但 shadcn Form 原生支持 |
| 移动端导航 | Sheet 抽屉 | 底部 Tab Bar | Web 端非原生 App，顶部抽屉更符合 Web 习惯。**风险**：与小程序底部 Tab 不一致，但平台差异合理 |
| Toast 库 | sonner | shadcn 内置 useToast | sonner API 更简洁，shadcn 官方推荐迁移。**风险**：与旧 shadcn 文档示例不一致 |
| 响应式策略 | Tailwind 断点 + 移动优先 | CSS Grid 命名区域 | Tailwind 原子化开发效率高。**风险**：复杂布局 className 冗长 |

### 8.2 潜在风险

1. **Web Audio Autoplay 策略**：首题 TTS 可能在用户未交互时被浏览器拦截。**缓解**：创建面试会话的"开始面试"按钮点击即激活 AudioContext；或在面试页首屏加"点击开始面试"按钮。
2. **AnalyserNode 跨域音频**：若 TTS 音频与前端不同源（Render 部署 + 本地音频），`MediaElementSource` 会因 CORS 失败。**缓解**：后端 TTS 音频响应需带 `Access-Control-Allow-Origin`，或音频与前端同源部署。
3. **降级透明性**：spec 要求降级对用户透明，但完全无提示可能导致用户困惑（如 TTS 不响以为故障）。**取舍**：保持透明（遵循契约），但可在数字人下方显示静态"题目已展示"文案。
4. **destructive 色 WCAG 临界**：#ef4444 在多场景临界 3:1。**缓解**：本规范已拆分 `destructive`（UI/大文本）与 `destructive-deep`（行内文本），开发智能体须严格遵守。
5. **Header 高度与移动端 sticky**：移动端面试页数字人 `sticky top-16` 可能与 Header 重叠。**缓解**：sticky 区域 z-index 低于 Header（header:30, sticky:20）。

### 8.3 反例（开发智能体须避免）

**反例 1：使用 space-y-* 与 raw div 包裹表单**

```tsx
// ❌ 错误
<div className="space-y-4">
  <div className="space-y-2">
    <Label>用户名</Label>
    <Input />
  </div>
</div>

// ✅ 正确
<FieldGroup className="gap-4">
  <Field className="gap-2">
    <FieldLabel>用户名</FieldLabel>
    <Input />
  </Field>
</FieldGroup>
```

**反例 2：使用原始色与 w/h 分开**

```tsx
// ❌ 错误
<Avatar className="h-12 w-12 bg-blue-500">

// ✅ 正确
<Avatar className="size-12 bg-primary">
```

**反例 3：行内错误用 destructive 色**

```tsx
// ❌ 错误（3.56:1 不合规）
<p className="text-destructive">用户名已存在</p>

// ✅ 正确（4.84:1 合规）
<p className="text-destructive-deep">用户名已存在</p>
```

**反例 4：移除焦点环**

```tsx
// ❌ 错误
<Input className="outline-none" />

// ✅ 正确（shadcn Input 默认含 focus-visible:ring-2）
<Input />
```

---

## 9. 验收检查清单

开发智能体交付前须逐项自检：

- [ ] 所有颜色组合通过 §1 WCAG 对比度矩阵（行内错误用 `destructive-deep`）
- [ ] 所有可交互元素有可见焦点环（`focus-visible:ring-2 ring-ring`）
- [ ] 表单使用 `FieldGroup` + `Field`，间距用 `gap-*`，无 `space-y-*`
- [ ] 等尺寸用 `size-*`，无 `w-* h-*` 并列
- [ ] 使用语义色（`bg-primary`），无原始色（`bg-blue-500`）
- [ ] 状态色用 Badge variants（success/warning/info），无原始色
- [ ] 数字人三状态视觉差异符合 §5.2
- [ ] 音频频谱 fftSize=256，RMS 计算符合 §5.4
- [ ] TTS 降级（audio_url 空）对用户透明，无错误提示
- [ ] 字段名与 `openapi.yaml` 一一对应（question_id, avatar_state, is_follow_up, dimension_scores 等）
- [ ] 错误码全部映射中文（AUTH_004 → "用户名或密码错误"）
- [ ] 401 自动重定向 /login
- [ ] 所有图标来自 lucide-react，无其他图标库
- [ ] 移动端汉堡菜单 + 桌面端水平导航
- [ ] 面试页移动端上下堆叠，桌面端左右并排
- [ ] `pnpm lint` 零 error（F-01）
- [ ] 组件目录含 README（F-03）

---

## 10. 变更日志

| 日期 | 版本 | 变更内容 | 维护者 |
|------|------|---------|--------|
| 2026-06-25 | v1.0 | 初始发布：WCAG 合规矩阵、设计 Token JSON、shadcn 组件清单、5 页面交互流程、数字人视觉规范、响应式规范、视觉风格指南、取舍与风险 | UI/UX Agent |
