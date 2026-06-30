# 完整版界面模型设计规范 — AI 原生面试舱界面协议

## Why

当前 Web 端（Task 10）已完成基础功能实现与初步视觉优化，但界面设计仍停留在"表单堆砌"层面，缺乏**面试场景沉浸感**与**状态驱动的动态反馈**。参考魔珐星云「面试通」的暗蓝调大屏舱体设计，结合 AI 原生界面协议（AI-Native UI Protocol）理念，需要将 UI 从"给人看的画布"升级为**以状态机为内核、以语义属性为接口、以功能分区为拓扑的机器认知基底**，同时保持伪 2D 数字人方案的技术约束。

## What Changes

* **视觉风格重构**：从浅色紫蓝渐变 → 暗蓝调深空科技风（#0A192F 主背景），营造"面试舱"沉浸感

* **布局重构**：面试房间页从简单双栏 → 三层分区（顶部控制栏 + 左右主体 + 底部信息栏）

* **状态机驱动 UI**：所有视觉元素绑定 `avatarState` 状态机（idle/listening/thinking/speaking/ended），状态变化驱动全局 UI 联动

* **AI 原生语义层**：通过 `data-*` 属性 + `aria-*` 标签 + JSON-LD 元数据，为后续 AI Agent 自动化测试/视觉理解提供机器可读基底

* **面试控制面板**：新增岗位切换矩阵、压力等级三档、实时状态指示器、底部信息栏（轮次/维度/速率）

* **设计 Token 系统**：建立完整颜色/排版/间距/阴影/圆角/动画 Token

* **响应式策略**：Desktop-First（面试舱为桌面端核心体验），移动端降级为简化单栏

* **可访问性标准**：WCAG 2.1 AA 合规

## Impact

* Affected specs: task10-web-portal（Web 端已实现基础）

* Affected code:

  * `apps/web/src/index.css`（设计 Token 重构）

  * `apps/web/src/pages/InterviewPage.tsx`（面试房间重构）

  * `apps/web/src/components/interview/InterviewRoom.tsx`（三层分区）

  * `apps/web/src/components/interview/DigitalHuman.tsx`（状态机绑定）

  * `apps/web/src/components/interview/digital-human-config.ts`（状态动效参数）

  * `apps/web/src/layouts/*`（全局布局适配暗蓝主题）

  * `apps/web/src/pages/LoginPage.tsx` / `RegisterPage.tsx`（暗蓝主题适配）

  * `apps/web/src/pages/PositionsPage.tsx`（暗蓝主题适配）

  * `apps/web/src/pages/ResumePage.tsx`（暗蓝主题适配）

  * `apps/web/src/pages/HistoryPage.tsx` / `HistoryDetailPage.tsx`（暗蓝主题适配）

***

## 一、设计 Token 系统

### Requirement: 暗蓝调设计 Token

系统 SHALL 提供基于暗蓝调（Dark Blue）的完整设计 Token 定义：

#### 1.1 色彩系统

| Token 名称             | 值                                           | 用途         |
| -------------------- | ------------------------------------------- | ---------- |
| `--bg-deep`          | `#0A192F`                                   | 主背景（深空蓝）   |
| `--bg-surface`       | `#112240`                                   | 卡片/面板背景    |
| `--bg-elevated`      | `#1A2F4A`                                   | 悬浮/弹出层     |
| `--bg-input`         | `#0D2137`                                   | 输入框背景      |
| `--text-primary`     | `#E2E8F0`                                   | 主文本（浅灰白）   |
| `--text-secondary`   | `#94A3B8`                                   | 次要文本       |
| `--text-muted`       | `#64748B`                                   | 弱化文本       |
| `--accent-primary`   | `#38BDF8`                                   | 主强调色（天蓝）   |
| `--accent-secondary` | `#818CF8`                                   | 次强调色（靛蓝紫）  |
| `--accent-gradient`  | `linear-gradient(135deg, #38BDF8, #818CF8)` | 品牌渐变       |
| `--status-idle`      | `#22D3EE`                                   | 待机态（青色）    |
| `--status-listening` | `#34D399`                                   | 倾听态（绿色）    |
| `--status-thinking`  | `#FBBF24`                                   | 思考态（琥珀色）   |
| `--status-speaking`  | `#F472B6`                                   | 播报态（粉色）    |
| `--status-ended`     | `#94A3B8`                                   | 结束态（灰色）    |
| `--border-default`   | `#1E3A5F`                                   | 默认边框       |
| `--border-active`    | `#38BDF8`                                   | 激活态边框      |
| `--success`          | `#34D399`                                   | 成功         |
| `--warning`          | `#FBBF24`                                   | 警告         |
| `--error`            | `#F87171`                                   | 错误         |
| `--pressure-low`     | `#34D399`                                   | 压力滑块-温和（绿） |
| `--pressure-mid`     | `#FBBF24`                                   | 压力滑块-普通（黄） |
| `--pressure-high`    | `#F87171`                                   | 压力滑块-高压（红） |

#### Scenario: 暗蓝调色彩应用

* **GIVEN** 开发者构建面试舱页面

* **WHEN** 使用 `bg-deep`、`bg-surface`、`text-primary` 等 Token

* **THEN** 页面呈现深空蓝背景 + 浅灰白文本 + 天蓝/靛蓝强调的科技感视觉

#### Scenario: 状态色语义映射

* **GIVEN** 数字人状态切换

* **WHEN** 状态从 idle → listening → thinking → speaking

* **THEN** 对应 UI 元素（状态指示器、边框光晕、底部栏高亮）自动切换为 青→绿→琥珀→粉 的语义色

### Requirement: 排版系统

| Token              | 值                                | 用途    |
| ------------------ | -------------------------------- | ----- |
| `--font-sans`      | `'Inter', system-ui, sans-serif` | 主字体   |
| `--font-mono`      | `'JetBrains Mono', monospace`    | 数据/代码 |
| `--text-xs`        | `0.75rem` (12px)                 | 辅助标签  |
| `--text-sm`        | `0.875rem` (14px)                | 次要文本  |
| `--text-base`      | `1rem` (16px)                    | 正文    |
| `--text-lg`        | `1.125rem` (18px)                | 小标题   |
| `--text-xl`        | `1.25rem` (20px)                 | 页面标题  |
| `--text-2xl`       | `1.5rem` (24px)                  | 区域标题  |
| `--text-3xl`       | `1.875rem` (30px)                | 大标题   |
| `--leading-tight`  | `1.25`                           | 标题行高  |
| `--leading-normal` | `1.625`                          | 正文行高  |

***

## 二、品牌视觉规范

### Requirement: 暗蓝调科技品牌视觉

系统 SHALL 定义统一的品牌视觉元素，营造"面试舱"沉浸感：

* **背景层**：`#0A192F` 纯色底 + 径向渐变光晕（天蓝 5% + 靛蓝 3%，固定定位）

* **网格纹理**：48px 间距的细线网格（`#1E3A5F` 10% 透明度），中心渐隐

* **品牌渐变**：天蓝 `#38BDF8` → 靛蓝 `#818CF8`，135° 角度

* **卡片风格**：`#112240` 背景 + `#1E3A5F` 边框 + 微弱内发光

* **图标风格**：Lucide React，统一天蓝色，24x24 viewBox

#### Scenario: 面试舱背景

* **GIVEN** 用户进入面试房间

* **WHEN** 页面渲染

* **THEN** 深空蓝背景 + 微弱网格纹理 + 数字人区域有径向光晕，营造科技舱体氛围

***

## 三、页面界面模型

### Requirement: 面试房间页（核心重构）

面试房间页 SHALL 采用三层分区布局，所有视觉元素绑定状态机：

```
┌─────────────────────────────────────────────────────────────────────┐
│ 顶部控制栏  [data-role="top-nav"] [data-lifecycle="session-control"] │
│ [< 返回]    面试舱    [开启面试]              [结束面试]              │
├────────────────────────────────┬────────────────────────────────────┤
│                                │ 右侧控制面板                        │
│ 左侧主视觉区                   │ [data-zone="control-matrix"]        │
│ [data-zone="avatar"]           │                                     │
│ [data-aspect="9:16"]           │ ┌ 岗位切换矩阵 ─────────────────┐   │
│                                │ │ [data-subrole="role-selector"] │   │
│   9:16 半身数字人头像          │ │  [Java] [前端] [产品] [运营]   │   │
│   (状态机驱动动效)             │ └────────────────────────────────┘   │
│   [data-state-machine=         │                                     │
│    "avatarState"]              │ ┌ 压力等级调节 ─────────────────┐   │
│                                │ │ [data-subrole="pressure-ctrl"] │   │
│   状态指示器                   │ │  ○━━━━━━●━━━━━━━━━━━━━━○      │   │
│   ● 待机中 / ● 倾听中          │ │  温和面    普通面    高压面    │   │
│   ● 思考中 / ● 播报中          │ └────────────────────────────────┘   │
│                                │                                     │
│                                │ ┌ 当前题目 ─────────────────────┐   │
│                                │ │ [data-role="question-display"] │   │
│                                │ │  Q1. 请介绍...                │   │
│                                │ │  [▶ 播放语音]                 │   │
│                                │ └────────────────────────────────┘   │
│                                │                                     │
│                                │ ┌ 回答区域 ─────────────────────┐   │
│                                │ │ [data-role="answer-input"]     │   │
│                                │ │  [文字输入 / 语音输入]         │   │
│                                │ │  [提交回答]                    │   │
│                                │ └────────────────────────────────┘   │
├────────────────────────────────┴────────────────────────────────────┤
│ 底部信息栏  [data-role="status-footer"] [data-stream="true"]          │
│ 第 3 轮/共 8 轮 │ 考核维度：核心胜任力 │ 答题速率：2.1s/题 │ 波形   │
└─────────────────────────────────────────────────────────────────────┘
```

#### Scenario: 面试舱进入

* **GIVEN** 用户从岗位选择页点击"开始面试"

* **WHEN** 跳转至 `/interview/:id`

* **THEN** 三层分区布局渲染，数字人 idle 态（静止+呼吸灯），顶部栏显示"开启面试"按钮，底部栏显示"第 1 轮/共 8 轮"

#### Scenario: 状态机驱动 UI 联动

* **GIVEN** 面试进行中，数字人正在播报题目

* **WHEN** 状态从 speaking → listening（用户开始说话）

* **THEN** 头像动效从唇部缩放切换为前倾效果，状态指示器变绿"倾听中..."，底部栏闪烁"收音中..."，控制面板灰度降低 30%

#### Scenario: 全双工打断

* **GIVEN** 数字人正在播报长题目（speaking 态）

* **WHEN** 用户点击"停止播报"或开始语音输入

* **THEN** TTS 立即停止，状态切换至 listening，底部栏更新为"正在倾听..."，题目文本保持显示

### Requirement: 状态机与 UI 联动矩阵

系统 SHALL 定义 5 种状态的完整 UI 联动效果：

| 状态 | data-state  | 头像动效      | 状态指示器       | 底部栏           | 控制面板   | 波形   |
| -- | ----------- | --------- | ----------- | ------------- | ------ | ---- |
| 待机 | `idle`      | 静止+呼吸灯    | 青色"待机中"     | 显示岗位+总题数      | 可操作    | 待机波形 |
| 倾听 | `listening` | 头部前倾      | 绿色"倾听中..."  | 闪烁"收音中..."    | 灰度-30% | 录音波形 |
| 思考 | `thinking`  | 加载旋转      | 琥珀色"思考中..." | 显示"AI 分析中..." | 灰度-30% | 无    |
| 播报 | `speaking`  | 唇部缩放/整体缩放 | 粉色"播报中..."  | 高亮当前题目+关键词    | 灰度-30% | 播放波形 |
| 结束 | `ended`     | 静止        | 灰色"已结束"     | 显示总分+报告入口     | 禁用     | 无    |

#### Scenario: 状态切换视觉一致性

* **GIVEN** 任意状态切换发生

* **WHEN** `avatarState` 从 A → B

* **THEN** 头像动效、状态指示器、底部栏、控制面板灰度、波形 5 个维度同步切换，过渡时长 200ms

### Requirement: 登录/注册页（暗蓝主题适配）

登录/注册页 SHALL 适配暗蓝调主题：

* 背景：`#0A192F` 深空蓝 + 品牌光晕

* 左侧品牌区：深色渐变面板 + 天蓝/靛蓝渐变标语

* 右侧表单区：`#112240` 卡片背景 + 深色输入框 + 天蓝强调按钮

* 移动端：单栏堆叠

#### Scenario: 暗蓝调登录体验

* **GIVEN** 用户访问登录页

* **WHEN** 页面渲染

* **THEN** 深空蓝背景 + 科技感品牌区 + 深色表单，整体视觉与面试舱风格统一

### Requirement: 岗位选择页（暗蓝主题适配）

岗位选择页 SHALL 适配暗蓝调主题：

* 岗位卡片：`#112240` 背景 + 边框发光效果

* 分类 Tabs：深色胶囊 + 天蓝激活态

* 开始面试按钮：品牌渐变（天蓝→靛蓝）

#### Scenario: 暗蓝调岗位浏览

* **GIVEN** 用户访问岗位选择页

* **WHEN** 浏览岗位列表

* **THEN** 深色卡片 + 边框发光 + 天蓝交互元素，科技感一致

### Requirement: 简历录入页 / 历史记录页 / 404 页（暗蓝主题适配）

所有页面 SHALL 统一适配暗蓝调主题，保持视觉一致性。

***

## 四、AI 原生界面协议（AI-Native UI Protocol）

### Requirement: data-\* 语义属性层

系统 SHALL 在关键 UI 元素上添加 `data-*` 语义属性，构成机器可读的 UI 意图树：

| 属性               | 值                                                                                                    | 用途       |
| ---------------- | ---------------------------------------------------------------------------------------------------- | -------- |
| `data-role`      | `top-nav` / `question-display` / `answer-input` / `status-footer` / `avatar-zone` / `control-matrix` | 元素功能角色   |
| `data-state`     | `idle` / `listening` / `thinking` / `speaking` / `ended`                                             | 当前状态机状态  |
| `data-zone`      | `avatar` / `control-matrix`                                                                          | 功能分区     |
| `data-layout`    | `split-vertical`                                                                                     | 布局类型     |
| `data-ratio`     | `37.5:62.5`                                                                                          | 分区比例     |
| `data-stream`    | `true` / `false`                                                                                     | 是否实时流式更新 |
| `data-lifecycle` | `session-control`                                                                                    | 生命周期控制区  |
| `data-subrole`   | `role-selector` / `pressure-controller` / `status-indicator`                                         | 子功能角色    |

#### Scenario: AI Agent 解析 UI 意图

* **GIVEN** AI 自动化测试工具扫描页面

* **WHEN** 读取 `data-role` + `data-state` 属性

* **THEN** 可构建 UI 意图树（如 `top-nav → session-control → start-interview`），自动生成测试脚本

#### Scenario: VLM 视觉对齐

* **GIVEN** 视觉语言模型（VLM）分析页面截图

* **WHEN** 结合 `data-state` 属性值

* **THEN** 可将状态值作为分类标签，实现状态-画面精准对齐

### Requirement: JSON-LD UI 元数据

系统 SHALL 在 `<head>` 中注入 JSON-LD 结构化元数据，描述当前页面的 UI 设计模式：

```json
{
  "@context": "https://schema.org/",
  "@type": "WebApplication",
  "name": "MockAI Interview",
  "uiDesignPattern": {
    "layout": {
      "type": "asymmetric-split",
      "ratio": "37.5%-left-62.5%-right",
      "zones": ["avatar-zone", "control-matrix", "status-footer"]
    },
    "colorScheme": {
      "base": "dark-blue",
      "accentGradient": ["#38BDF8", "#818CF8"],
      "semanticMapping": {
        "idle": "cyan",
        "listening": "green",
        "thinking": "amber",
        "speaking": "pink",
        "ended": "gray"
      }
    },
    "typography": {
      "hierarchy": ["page-title", "primary-cta", "status-stream"],
      "accessibility": "aria-label mandatory on all interactive elements"
    },
    "stateDrivenUI": true,
    "stateMachine": ["idle", "listening", "thinking", "speaking", "ended"]
  }
}
```

#### Scenario: 浏览器内 AI Agent 消费元数据

* **GIVEN** 页面 `<head>` 包含 JSON-LD

* **WHEN** 浏览器内 AI Agent 读取 `<script type="application/ld+json">`

* **THEN** 可直接获取布局类型、色彩方案、状态机定义，无需解析 HTML DOM

***

## 五、组件库规范

### Requirement: 暗蓝调组件风格

所有 22 个 shadcn/ui 组件 SHALL 适配暗蓝调风格：

* Button：深色背景 + 天蓝边框/文字，主按钮用品牌渐变

* Card：`#112240` 背景 + `#1E3A5F` 边框

* Input：`#0D2137` 背景 + 天蓝焦点边框

* Badge：深色背景 + 语义色边框

* Tabs：深色胶囊 + 天蓝激活态

* Dialog/AlertDialog：`#112240` 背景 + 深色遮罩

#### Scenario: 组件暗蓝调一致性

* **GIVEN** 开发者使用任意 shadcn/ui 组件

* **WHEN** 组件渲染

* **THEN** 自动呈现暗蓝调科技风格，无需额外样式覆盖

***

## 六、交互模式规范

### Requirement: 状态驱动的交互模式

| 交互   | 触发条件       | UI 响应                                                |
| ---- | ---------- | ---------------------------------------------------- |
| 开启面试 | 点击"开启面试"按钮 | 按钮 loading → 数字人 speaking → TTS 播报第一题 → 底部栏更新轮次      |
| 提交回答 | 点击"提交回答"   | 按钮 loading → 数字人 thinking → 等待 AI 响应 → speaking 播报反馈 |
| 打断播报 | 用户开始语音输入   | TTS 停止 → 数字人 listening → 底部栏"收音中..."                 |
| 结束面试 | 点击"结束面试"   | AlertDialog 确认 → 数字人 ended → 跳转报告页                   |
| 切换岗位 | 点击岗位标签     | 标签高亮 → AI 出题方向同步变化                                   |
| 调节压力 | 拖动/选择压力等级  | 滑块颜色渐变（绿→黄→红）→ AI 追问犀利度变化                            |

### Requirement: 降级 UI 反馈

| 降级场景        | UI 呈现                                |
| ----------- | ------------------------------------ |
| DeepSeek 超时 | 弹窗"AI 正在思考中"，题目切换为题库预置题              |
| TTS 失败      | `audio_status = "unavailable"`，仅显示文字 |
| 语音识别失败      | Toast"未识别到有效语音，请尝试文字输入"              |
| 网络断开        | 离线提示 + 自动重试 3 次 + 引导检查网络             |
| 服务不可用       | 友好错误页"面试官暂时不在"                       |

***

## 七、响应式断点策略

### Requirement: Desktop-First 响应式

| 断点      | 宽度         | 面试舱布局               | 其他页面  |
| ------- | ---------- | ------------------- | ----- |
| desktop | >= 1024px  | 三层分区完整展示（37.5:62.5） | 双栏/网格 |
| tablet  | 768-1023px | 上下堆叠（数字人在上，控制在下）    | 双栏    |
| mobile  | < 768px    | 简化单栏（隐藏波形/压力滑块）     | 单栏    |

#### Scenario: 移动端降级

* **GIVEN** 用户使用手机访问面试舱

* **WHEN** 屏幕宽度 < 768px

* **THEN** 数字人缩至顶部（16:9 比例），控制面板堆叠在下方，底部信息栏简化为轮次+维度

***

## 八、可访问性标准

### Requirement: WCAG 2.1 AA 合规

* 颜色对比度：暗蓝背景上的浅灰白文本 >= 7:1（超过 AA 标准）

* 状态色不仅依赖颜色：状态指示器 = 颜色 + 文字 + 图标三重标识

* 焦点状态：天蓝色焦点环（`outline: 2px solid #38BDF8`）

* 键盘导航：所有控制面板元素可通过 Tab/Enter 操作

* ARIA：所有图标按钮有 `aria-label`，状态变化有 `aria-live="polite"` 通知

***

## 九、设计决策记录

| 决策     | 选择                      | 原因                             | 取舍                   |
| ------ | ----------------------- | ------------------------------ | -------------------- |
| 主色调    | 暗蓝 #0A192F              | 参考 InterviewGo 高科技舱体风格，营造沉浸感   | 暗色主题对色弱用户需额外对比度验证    |
| 强调色    | 天蓝 #38BDF8 + 靛蓝 #818CF8 | 与暗蓝底形成高对比，科技感强                 | 放弃之前的紫蓝渐变，需全局重构      |
| 状态色    | 青/绿/琥珀/粉/灰              | 参考 InterviewGo 状态机，语义清晰        | 5 种状态色增加设计复杂度        |
| 布局比例   | 37.5:62.5               | 参考 InterviewGo 9:16 数字人 + 控制面板 | 数字人区域比之前更大，压缩控制区     |
| 响应式策略  | Desktop-First           | 面试舱核心体验在桌面端                    | 移动端体验降级，非等功能         |
| AI 语义层 | data-\* + JSON-LD       | 为后续 AI 自动化测试/视觉理解铺路            | 增加 HTML 属性复杂度，但不影响渲染 |
| 压力滑块   | 三档选择（温和/普通/高压）          | 降低 UI 复杂度，参考数字人参考.md 建议        | 放弃连续滑块，精度降低          |

