## 1. 核心系统与技术栈

本项目采用 **Monorepo (pnpm workspace)** 架构，针对不同终端（Web 用户端、Admin 管理端、WeChat 小程序）实施了差异化的样式策略：

*   **Web & Admin 端**：基于 **Tailwind CSS v4** + **shadcn/ui (base-nova)**。
    *   使用 `@import 'tailwindcss'` 和 `tw-animate-css` 进行现代化构建。
    *   通过 `components.json` 配置 UI 库别名与基础色板。
    *   利用 `class-variance-authority (CVA)` 管理组件的多态变体（Variants）。
    *   使用 `tailwind-merge` 和 `clsx` (`cn` 工具函数) 处理类名冲突与条件渲染。
*   **WeChat 小程序端**：采用原生 **WXSS**。
    *   在 `app.wxss` 中定义全局 CSS 变量（Design Tokens）。
    *   提供了一套轻量级的 Utility-first 工具类（如 `.flex`, `.text-primary`, `.p-md`）以模拟 Tailwind 的开发体验。

## 2. 视觉风格与设计语言

### Web 用户端：赛博朋克/HUD 科技风
*   **主题基调**：深空黑背景 (`#0a0e1a`)，配合高对比度的霓虹光效。
    *   **主色 (Primary)**：青色 (`#00e5ff`)，用于核心交互与高亮。
    *   **次色 (Secondary)**：紫色 (`#7c4dff`)，用于辅助视觉层次。
    *   **强调色 (Accent)**：品红 (`#ff4081`)，用于警告或特殊状态。
*   **装饰系统**：
    *   **品牌背景 (`.brand-bg`)**：使用固定定位的径向渐变光晕（右上青、左下紫）。
    *   **网格纹理 (`.brand-grid`)**：覆盖全屏的 48px 网格，带有径向遮罩，增强 HUD 科技感。
    *   **玻璃拟态**：使用 `bg-glass-gradient` 实现半透明面板效果。
*   **字体系统**：
    *   正文：`DM Sans`
    *   标题：`Space Grotesk` (具有科技感的宽体字)
    *   代码/数据：`JetBrains Mono`

### Admin 管理端：专业清爽商务风
*   **主题基调**：浅色模式为主，背景为 `#f8fafc`，卡片为纯白。
*   **色彩体系**：
    *   **主色**：标准蓝 (`#2563eb`)，强调稳重与信任感。
    *   **侧边栏**：深色侧边栏 (`#0f172a`) 与浅色内容区形成对比，符合主流后台设计规范。
*   **字体**：统一使用 `Inter`，确保数字与英文字符在数据表格中的可读性。

### WeChat 小程序：简洁实用主义
*   **色彩**：以靛蓝 (`#6366F1`) 为主色，搭配标准的灰度文本色阶。
*   **单位**：全面使用 `rpx` 以适应不同宽度的手机屏幕。
*   **圆角与阴影**：定义了统一的 `--radius` 和 `--shadow` 变量，保持跨页面的一致性。

## 3. 架构约定与开发规范

### 样式组织
*   **CSS 变量驱动**：所有颜色、圆角、字体均通过 CSS 变量（如 `--primary`, `--background`）定义，并在 `@theme inline` 中映射为 Tailwind 的颜色工具类（如 `bg-primary`, `text-foreground`）。
*   **分层架构**：
    *   `@layer base`：重置默认样式，定义全局字体与光标行为。
    *   `@layer components`：定义复杂的组合样式（如 `.card-hover-glow`, `.brand-bg`）。
    *   `@layer utilities`：定义原子化工具类（如 `.text-brand-gradient`, `.ring-brand-glow`）。

### 动画与可访问性
*   **自定义动画**：定义了丰富的关键帧动画，如 `fade-in-up`（入场）、`pulse-glow`（呼吸灯）、`digital-human-sway`（数字人摆动）。
*   **WCAG 合规**：在 `@media (prefers-reduced-motion: reduce)` 中强制禁用了所有非必要的装饰性动画，并将平滑滚动降级为瞬时跳转，以照顾对动效敏感的用户。

### 组件开发规则
*   **Web 端按钮**：必须使用 `buttonVariants` CVA 配置，支持 `primary` (渐变发光), `secondary` (玻璃态), `outline` (霓虹边框) 等变体。
*   **Admin 端按钮**：遵循 shadcn/ui 标准变体（default, destructive, outline, ghost）。
*   **类名合并**：在所有 React 组件中，必须使用 `cn()` 函数来处理 `className` 属性，以确保 Tailwind 类的正确覆盖与合并。