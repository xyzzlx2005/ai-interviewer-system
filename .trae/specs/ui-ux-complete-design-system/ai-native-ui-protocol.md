# AI 原生界面协议实施指南

> **文档版本**：v1.0  
> **编制日期**：2026-06-26  
> **适用项目**：AI 模拟面试官与职业规划系统  
> **参考来源**：魔珐星云「面试通」InterviewGo + UI 设计要素机器可解析映射表

---

## 一、核心理念：UI 作为机器认知基底

本项目的 UI 设计并非传统的视觉美学工程，而是一套**以状态机为内核、以语义属性为接口、以功能分区为拓扑的 AI 原生界面协议（AI-Native UI Protocol）**。

### 1.1 设计哲学

| 传统 UI 设计 | AI 原生 UI 设计 |
|------------|---------------|
| 给人看的画布 | 给 AI 读的程序 |
| 视觉优先 | 语义优先 |
| 静态布局 | 状态驱动 |
| 人工测试 | 机器可解析 |
| 文档描述 | 代码即文档 |

### 1.2 三层架构

```
┌─────────────────────────────────────────────────────────────┐
│  表现层（Presentation Layer）                                │
│  - 视觉样式（色彩、排版、间距）                              │
│  - 动画效果（状态切换、波形动画）                            │
│  - 响应式布局（Desktop-First）                              │
└─────────────────────────────────────────────────────────────┘
                            ↓
┌─────────────────────────────────────────────────────────────┐
│  语义层（Semantic Layer）                                    │
│  - data-* 属性（功能角色、状态、分区）                       │
│  - aria-* 标签（可访问性）                                  │
│  - JSON-LD 元数据（UI 设计模式）                            │
└─────────────────────────────────────────────────────────────┘
                            ↓
┌─────────────────────────────────────────────────────────────┐
│  状态机层（State Machine Layer）                             │
│  - avatarState（idle/listening/thinking/speaking/ended）    │
│  - 状态流转规则                                             │
│  - UI 联动逻辑                                              │
└─────────────────────────────────────────────────────────────┘
```

---

## 二、UI 设计要素的机器可解析映射表

### 2.1 色彩体系的语义编码

| 设计维度 | 博客实证描述 | 机器可读编码形式 | AI 解析意义 |
|---------|------------|----------------|-----------|
| **主背景色** | "大方、高科技感的暗蓝调大屏 UI 布局" | `<body data-ui-theme="dark-blue" data-bg="#0A192F">` | LLM 可将 `data-ui-theme` 作为 RAG 检索键，匹配"高科技面试场景"知识片段 |
| **强调色渐变** | 天蓝 `#38BDF8` → 靛蓝 `#818CF8` | `<div data-accent="brand-gradient" data-colors="#38BDF8,#818CF8">` | VLM 可训练渐变色分类器，识别品牌元素 |
| **状态语义色** | 5 种状态对应 5 种颜色 | `<div data-state="speaking" data-status-color="#F472B6">` | LLM 可根据颜色反推当前状态，验证 UI 一致性 |
| **压力等级色** | 温和(绿)→普通(黄)→高压(红) | `<div data-role="pressure-slider" data-level="high" data-color="#F87171">` | VLM 可识别压力等级，分析用户选择偏好 |

#### 实施规范

```html
<!-- 色彩系统语义属性 -->
<body 
  data-ui-theme="dark-blue"
  data-bg-deep="#0A192F"
  data-bg-surface="#112240"
  data-accent-primary="#38BDF8"
  data-accent-secondary="#818CF8"
>
  <!-- 状态语义色映射 -->
  <div 
    data-state-machine="avatarState"
    data-state-colors='{"idle":"#22D3EE","listening":"#34D399","thinking":"#FBBF24","speaking":"#F472B6","ended":"#94A3B8"}'
  >
    <!-- 压力等级色映射 -->
    <div 
      data-role="pressure-controller"
      data-level-colors='{"low":"#34D399","mid":"#FBBF24","high":"#F87171"}'
    >
      <!-- 组件实现 -->
    </div>
  </div>
</body>
```

### 2.2 Typography 层级的功能指纹

| 文本层级 | 功能定位 | 机器可读编码 | AI 解析意义 |
|---------|---------|------------|-----------|
| **页面标题** | 标识当前页面 | `<h1 data-role="page-title">面试舱</h1>` | LLM 可快速定位页面类型 |
| **主 CTA 按钮** | 核心操作入口 | `<button data-role="primary-cta" aria-label="开启面试">` | LLM 可识别主要操作点 |
| **状态流式文本** | 实时状态反馈 | `<div data-role="status-stream" data-stream="true">轮次: 2/8</div>` | LLM 可提取实时状态信息 |
| **题目文本** | 面试内容展示 | `<div data-role="question-display" data-question-id="q1">` | LLM 可提取题目内容进行 NLP 分析 |
| **考核维度标签** | 评估指标提示 | `<span data-role="dimension-tag">核心胜任力</span>` | LLM 可构建评估维度图谱 |

#### 实施规范

```html
<!-- Typography 功能指纹 -->
<header data-role="top-nav" data-lifecycle="session-control">
  <h1 data-role="page-title" data-page="interview-room">面试舱</h1>
  <button data-role="primary-cta" aria-label="开启面试舱">开启舱体</button>
</header>

<main data-role="interaction-core">
  <!-- 题目显示区 -->
  <section data-role="question-display" data-question-id="q1" data-round="1">
    <h2 data-role="question-title">Q1. 请介绍你的项目经验</h2>
    <div data-role="question-text" data-stream="false">
      请详细描述你参与过的最具挑战性的项目...
    </div>
  </section>
  
  <!-- 状态流式显示 -->
  <footer data-role="status-footer" data-stream="true">
    <span data-role="round-indicator">轮次: 2/8</span>
    <span data-role="dimension-tag">核心胜任力</span>
    <span data-role="speed-indicator">答题速率: 2.1s/题</span>
  </footer>
</main>
```

### 2.3 Spacing 与 Grid 结构的拓扑定义

| 布局维度 | 博客实证描述 | 机器可读编码 | AI 解析意义 |
|---------|------------|------------|-----------|
| **左右分区** | "左侧常驻 9:16 半身数字人总监，右侧集成丰富的交互矩阵" | `<div data-layout="split-vertical" data-ratio="37.5:62.5">` | XPath 可稳定定位数字人容器 `/div[@data-layout='split-vertical']/aside[@data-zone='avatar']` |
| **数字人容器** | 9:16 比例半身头像 | `<aside data-zone="avatar" data-aspect="9:16" data-density="low">` | `data-density="low"` 提示该区域组件密度低，可用粗粒度 OCR |
| **控制面板** | 右侧集成丰富交互 | `<main data-zone="control-matrix" data-density="high">` | `data-density="high"` 提示需启用细粒度 LayoutLMv3 解析 |
| **底部信息栏** | 流式呈现轮次与关键词 | `<footer data-zone="status-footer" data-stream="true" data-waveform="active">` | `data-waveform="active"` 提示存在动态波形元素 |

#### 实施规范

```html
<!-- Grid 拓扑定义 -->
<div 
  class="ui-grid"
  data-layout="split-vertical"
  data-ratio="37.5:62.5"
  data-breakpoints='{"desktop":"split","tablet":"stack","mobile":"single"}'
>
  <!-- 左侧主视觉区 -->
  <aside 
    data-zone="avatar"
    data-aspect="9:16"
    data-density="low"
    data-sticky="true"
  >
    <div data-role="avatar-container">
      <!-- 数字人组件 -->
    </div>
  </aside>
  
  <!-- 右侧控制面板 -->
  <main 
    data-zone="control-matrix"
    data-density="high"
    data-components="role-selector,pressure-controller,question-display,answer-input"
  >
    <!-- 控制面板组件 -->
  </main>
</div>

<!-- 底部信息栏 -->
<footer 
  data-zone="status-footer"
  data-stream="true"
  data-waveform="active"
  data-update-frequency="1s"
>
  <!-- 状态信息 -->
</footer>
```

### 2.4 Component Hierarchy 的意图树

| 组件层级 | 功能描述 | 机器可读编码 | AI 解析意义 |
|---------|---------|------------|-----------|
| **顶层控制区** | 生命周期控制 | `<nav data-role="top-nav" data-lifecycle="session-control">` | LLM 可生成操作链："点击 top-nav → start-interview" |
| **中央交互区** | 核心面试交互 | `<section data-role="interaction-core" data-subrole="role-selector,pressure-controller">` | LLM 可识别核心交互组件 |
| **底部状态栏** | 实时状态反馈 | `<footer data-role="status-footer" data-stream="true" data-waveform="active">` | LLM 可提取实时状态流 |

#### 实施规范

```html
<!-- Component Hierarchy 意图树 -->
<nav data-role="top-nav" data-lifecycle="session-control">
  <button data-action="go-back" aria-label="返回">← 返回</button>
  <h1 data-role="page-title">面试舱</h1>
  <button data-action="start-interview" data-role="primary-cta">开启舱体</button>
  <button data-action="end-interview" data-role="secondary-cta">退出会话</button>
</nav>

<section data-role="interaction-core" data-subrole="role-selector,pressure-controller">
  <!-- 岗位选择矩阵 -->
  <div data-subrole="role-selector" data-selection-mode="single">
    <button data-role="position-tag" data-position="java">Java 后端</button>
    <button data-role="position-tag" data-position="frontend">前端开发</button>
    <button data-role="position-tag" data-position="product">产品经理</button>
  </div>
  
  <!-- 压力等级控制 -->
  <div data-subrole="pressure-controller" data-levels="3">
    <input type="range" data-role="pressure-slider" data-min="1" data-max="3" />
    <span data-role="pressure-label">普通面</span>
  </div>
  
  <!-- 题目显示与回答输入 -->
  <div data-subrole="question-answer-pair">
    <div data-role="question-display"></div>
    <div data-role="answer-input"></div>
  </div>
</section>

<footer data-role="status-footer" data-stream="true" data-waveform="active">
  <span data-role="round-indicator">第 3 轮 / 共 8 轮</span>
  <span data-role="dimension-tag">核心胜任力</span>
  <span data-role="speed-indicator">答题速率: 2.1s/题</span>
  <canvas data-role="waveform-canvas" data-state="idle"></canvas>
</footer>
```

### 2.5 Responsive Behavior 的断点语义

| 响应式维度 | 博客实证描述 | 机器可读编码 | AI 解析意义 |
|-----------|------------|------------|-----------|
| **桌面端优先** | "大屏 UI 布局" + "9:16 半身数字人" | `<html data-responsive="desktop-first" data-primary-breakpoint="1024px">` | 避免 LLM 错误推断存在 mobile-view |
| **平板降级** | 未明确描述 | `<meta data-tablet-layout="stack" data-breakpoint="768-1023px">` | 提示平板端布局变化 |
| **移动端简化** | 未提及移动端 | `<meta data-mobile-layout="single" data-breakpoint="<768px" data-hide="waveform,pressure-slider">` | 提示移动端隐藏复杂组件 |

#### 实施规范

```html
<!-- Responsive Behavior 语义 -->
<html 
  data-responsive="desktop-first"
  data-breakpoints='{"desktop":">=1024px","tablet":"768-1023px","mobile":"<768px"}'
  data-layout-rules='{"desktop":"split","tablet":"stack","mobile":"single"}'
>
<head>
  <meta 
    name="viewport" 
    content="width=device-width, initial-scale=1"
    data-desktop-optimize="true"
  />
</head>
<body>
  <!-- 响应式容器 -->
  <div 
    data-layout="split-vertical"
    data-responsive-rules='{"desktop":"grid-cols-2","tablet":"grid-cols-1","mobile":"flex-col"}'
  >
    <!-- 组件实现 -->
  </div>
</body>
</html>
```

### 2.6 Visual Consistency 的状态机绑定

| 视觉一致性维度 | 博客实证描述 | 机器可读编码 | AI 解析意义 |
|--------------|------------|------------|-----------|
| **状态驱动视觉** | "待机状态波形显示" + "播报姿态" + "唇形同步" | `<div data-state-machine="avatarState" data-states="idle,listening,thinking,speaking,ended">` | VLM 可将 `data-states` 作为分类标签训练集 |
| **状态流转** | 状态切换丝滑 | `<div data-transition="smooth" data-duration="200ms">` | LLM 可将状态流转作为 FSM 输入，预测下一步 UI 变化 |
| **波形联动** | 待机/录音/播放三种波形 | `<canvas data-role="waveform" data-bind-state="true" data-wave-types="idle,recording,playing">` | VLM 可识别波形类型与状态对应关系 |

#### 实施规范

```html
<!-- Visual Consistency 状态机绑定 -->
<div 
  id="avatar-canvas"
  data-state-machine="avatarState"
  data-states="idle,listening,thinking,speaking,ended"
  data-current-state="idle"
  data-transition-duration="200ms"
>
  <!-- 数字人头像 -->
  <img 
    data-role="avatar-image"
    data-state-bind="avatarState"
    data-effect-bind='{"speaking":"scaleY(rms)","listening":"tilt-forward","thinking":"rotate-loading"}'
  />
  
  <!-- 状态指示器 -->
  <div 
    data-role="status-indicator"
    data-state-bind="avatarState"
    data-color-bind='{"idle":"#22D3EE","listening":"#34D399","thinking":"#FBBF24","speaking":"#F472B6","ended":"#94A3B8"}'
  >
    <span data-role="status-text">待机中</span>
    <span data-role="status-icon">●</span>
  </div>
</div>

<!-- 波形联动 -->
<canvas 
  data-role="waveform-canvas"
  data-bind-state="true"
  data-wave-types="idle,recording,playing"
  data-state-wave-map='{"idle":"idle-wave","listening":"recording-wave","speaking":"playing-wave"}'
></canvas>
```

---

## 三、UI 状态机与布局联动逻辑

### 3.1 完整状态流转图（Mermaid）

```mermaid
stateDiagram-v2
    [*] --> idle: 页面加载完成
    
    idle --> listening: 用户开始说话/点击语音输入
    idle --> speaking: 点击"开启面试"（TTS 播报第一题）
    
    listening --> thinking: ASR 识别完成
    listening --> idle: 用户取消输入
    
    thinking --> speaking: LLM 返回结果 + TTS 合成完成
    thinking --> idle: 超时/错误
    
    speaking --> listening: 用户打断（VAD 检测到语音）
    speaking --> thinking: 播报结束，等待用户回答
    speaking --> ended: 面试结束（最后一题播报完成）
    
    ended --> [*]: 跳转报告页
    
    note right of idle
        UI 动作:
        - 波形动画启动（待机波形）
        - 数字人眼神微动
        - 底部栏显示"待机中 | 准备就绪"
        - 控制面板可操作
    end note
    
    note right of listening
        UI 动作:
        - 唇形同步停止
        - 底部栏高亮"正在追问：[题目]"
        - 压力滑块保持当前值（不重置）
        - 控制面板灰度 -30%
        - 波形切换为录音波形
    end note
    
    note right of thinking
        UI 动作:
        - 数字人点头动画
        - 底部栏闪烁"收音中…"（3s 后转"请继续"）
        - 岗位矩阵灰度降低 30%
        - 波形停止
    end note
    
    note right of speaking
        UI 动作:
        - 唇形同步播放（RMS 驱动 scaleY）
        - 底部栏高亮当前题目 + 关键词
        - 压力滑块保持当前值
        - 控制面板灰度 -30%
        - 波形切换为播放波形
    end note
    
    note right of ended
        UI 动作:
        - 数字人静止 + 灰度效果
        - 底部栏显示总分 + 报告入口
        - 控制面板禁用
        - 波形停止
    end note
```

### 3.2 状态-UI 联动矩阵

| 状态 | data-state | 头像动效 | 状态指示器 | 底部栏 | 控制面板 | 波形 |
|-----|-----------|---------|-----------|-------|---------|-----|
| **待机** | `idle` | 静止 + 呼吸灯 | 青色"待机中" | 显示岗位 + 总题数 | 可操作 | 待机波形 |
| **倾听** | `listening` | 头部前倾 | 绿色"倾听中..." | 闪烁"收音中..." | 灰度 -30% | 录音波形 |
| **思考** | `thinking` | 加载旋转 | 琥珀色"思考中..." | 显示"AI 分析中..." | 灰度 -30% | 无 |
| **播报** | `speaking` | 唇部缩放/整体缩放 | 粉色"播报中..." | 高亮当前题目 + 关键词 | 灰度 -30% | 播放波形 |
| **结束** | `ended` | 静止 + 灰度 | 灰色"已结束" | 显示总分 + 报告入口 | 禁用 | 无 |

### 3.3 状态切换的 JSON Schema（供 AI 自动生成测试脚本）

```json
{
  "$schema": "http://json-schema.org/draft-07/schema#",
  "title": "Avatar State UI Effects",
  "type": "object",
  "properties": {
    "state": {
      "type": "string",
      "enum": ["idle", "listening", "thinking", "speaking", "ended"]
    },
    "ui_effects": {
      "type": "array",
      "items": {
        "type": "object",
        "properties": {
          "element": {
            "type": "string",
            "description": "CSS 选择器或 data-* 属性选择器"
          },
          "action": {
            "type": "string",
            "description": "动作类型"
          },
          "value": {
            "type": ["string", "number", "boolean"]
          },
          "style": {
            "type": "string"
          },
          "duration": {
            "type": "string",
            "pattern": "^\\d+ms$"
          }
        },
        "required": ["element", "action"]
      }
    }
  },
  "required": ["state", "ui_effects"]
}
```

### 3.4 状态切换示例（JSON 实例）

```json
{
  "state": "speaking",
  "ui_effects": [
    {
      "element": "#avatar-canvas img[data-role='avatar-image']",
      "action": "scaleY",
      "value": "rms-to-scale(audioAnalyser.rms)",
      "style": "transform-origin: bottom center; transition: transform 60ms linear"
    },
    {
      "element": "footer[data-role='status-footer']",
      "action": "update-text",
      "value": "正在追问：系统设计原则",
      "style": "highlight"
    },
    {
      "element": "div[data-subrole='pressure-controller']",
      "action": "freeze-value",
      "value": true
    },
    {
      "element": "main[data-zone='control-matrix']",
      "action": "apply-filter",
      "value": "grayscale(30%)",
      "duration": "200ms"
    },
    {
      "element": "canvas[data-role='waveform-canvas']",
      "action": "switch-wave-type",
      "value": "playing-wave"
    }
  ]
}
```

```json
{
  "state": "listening",
  "ui_effects": [
    {
      "element": "#avatar-canvas img[data-role='avatar-image']",
      "action": "tilt-forward",
      "value": "rotateX(5deg)",
      "duration": "200ms"
    },
    {
      "element": "div[data-role='status-indicator']",
      "action": "update-text",
      "value": "倾听中...",
      "style": "color: #34D399"
    },
    {
      "element": "footer[data-role='status-footer']",
      "action": "blink-text",
      "value": "收音中...",
      "duration": "1000ms"
    },
    {
      "element": "main[data-zone='control-matrix']",
      "action": "apply-filter",
      "value": "grayscale(30%)",
      "duration": "200ms"
    },
    {
      "element": "canvas[data-role='waveform-canvas']",
      "action": "switch-wave-type",
      "value": "recording-wave"
    }
  ]
}
```

---

## 四、AI 可消费的 UI 设计模式（JSON-LD）

### 4.1 完整 JSON-LD 结构

```json
{
  "@context": "https://schema.org/",
  "@type": "WebApplication",
  "name": "MockAI Interview",
  "description": "AI 模拟面试官与职业规划系统 - 伪 2D 数字人面试舱",
  "url": "https://mockai-interview.example.com",
  
  "uiDesignPattern": {
    "@type": "SoftwareApplicationDesignPattern",
    "layout": {
      "type": "asymmetric-split",
      "ratio": "37.5%-left-62.5%-right",
      "zones": [
        {
          "name": "avatar-zone",
          "aspectRatio": "9:16",
          "density": "low",
          "sticky": true
        },
        {
          "name": "control-matrix",
          "density": "high",
          "components": [
            "role-selector",
            "pressure-controller",
            "question-display",
            "answer-input"
          ]
        },
        {
          "name": "status-footer",
          "stream": true,
          "waveform": true,
          "updateFrequency": "1s"
        }
      ],
      "responsiveStrategy": "desktop-first",
      "breakpoints": {
        "desktop": {
          "minWidth": "1024px",
          "layout": "split-vertical"
        },
        "tablet": {
          "minWidth": "768px",
          "maxWidth": "1023px",
          "layout": "stack-vertical"
        },
        "mobile": {
          "maxWidth": "767px",
          "layout": "single-column",
          "hideComponents": ["waveform", "pressure-slider"]
        }
      }
    },
    
    "colorScheme": {
      "base": "dark-blue",
      "baseColor": "#0A192F",
      "surfaceColor": "#112240",
      "accentGradient": ["#38BDF8", "#818CF8"],
      "semanticMapping": {
        "idle": {
          "color": "#22D3EE",
          "name": "cyan",
          "meaning": "待机状态"
        },
        "listening": {
          "color": "#34D399",
          "name": "green",
          "meaning": "倾听状态"
        },
        "thinking": {
          "color": "#FBBF24",
          "name": "amber",
          "meaning": "思考状态"
        },
        "speaking": {
          "color": "#F472B6",
          "name": "pink",
          "meaning": "播报状态"
        },
        "ended": {
          "color": "#94A3B8",
          "name": "gray",
          "meaning": "结束状态"
        }
      },
      "pressureLevels": {
        "low": "#34D399",
        "mid": "#FBBF24",
        "high": "#F87171"
      }
    },
    
    "typography": {
      "hierarchy": [
        {
          "level": 1,
          "role": "page-title",
          "fontSize": "1.875rem",
          "fontWeight": "bold"
        },
        {
          "level": 2,
          "role": "primary-cta",
          "fontSize": "1rem",
          "fontWeight": "600"
        },
        {
          "level": 3,
          "role": "status-stream",
          "fontSize": "0.875rem",
          "fontWeight": "500"
        }
      ],
      "fontFamily": {
        "primary": "'Inter', system-ui, sans-serif",
        "mono": "'JetBrains Mono', monospace"
      },
      "accessibility": "aria-label mandatory on all interactive elements"
    },
    
    "stateDrivenUI": {
      "enabled": true,
      "stateMachine": {
        "name": "avatarState",
        "states": ["idle", "listening", "thinking", "speaking", "ended"],
        "transitions": [
          {
            "from": "idle",
            "to": "listening",
            "trigger": "user-start-speaking"
          },
          {
            "from": "idle",
            "to": "speaking",
            "trigger": "start-interview"
          },
          {
            "from": "listening",
            "to": "thinking",
            "trigger": "asr-complete"
          },
          {
            "from": "thinking",
            "to": "speaking",
            "trigger": "llm-response-ready"
          },
          {
            "from": "speaking",
            "to": "listening",
            "trigger": "user-interrupt"
          },
          {
            "from": "speaking",
            "to": "thinking",
            "trigger": "speaking-complete"
          },
          {
            "from": "speaking",
            "to": "ended",
            "trigger": "interview-end"
          }
        ]
      },
      "uiBinding": {
        "avatarEffects": true,
        "statusIndicator": true,
        "footerStream": true,
        "controlPanelFilter": true,
        "waveformAnimation": true
      }
    },
    
    "accessibility": {
      "wcagLevel": "AA",
      "colorContrast": ">=7:1",
      "keyboardNavigation": true,
      "ariaLabels": true,
      "ariaLive": "polite",
      "focusIndicator": "2px solid #38BDF8"
    }
  },
  
  "applicationCategory": "Education",
  "operatingSystem": "Web Browser",
  "offers": {
    "@type": "Offer",
    "price": "0",
    "priceCurrency": "CNY"
  }
}
```

### 4.2 JSON-LD 注入方式

```html
<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>AI 模拟面试官与职业规划系统</title>
  
  <!-- JSON-LD UI 元数据 -->
  <script type="application/ld+json">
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
  </script>
</head>
<body>
  <!-- 应用内容 -->
</body>
</html>
```

### 4.3 浏览器内 AI Agent 消费示例

```javascript
// 浏览器内 AI Agent 读取 JSON-LD 元数据
function readUIDesignPattern() {
  const ldJson = document.querySelector('script[type="application/ld+json"]');
  if (!ldJson) return null;
  
  const data = JSON.parse(ldJson.textContent);
  return data.uiDesignPattern;
}

// 使用示例
const pattern = readUIDesignPattern();
console.log('布局类型:', pattern.layout.type);
console.log('分区比例:', pattern.layout.ratio);
console.log('状态机:', pattern.stateDrivenUI.stateMachine.states);

// AI Agent 可根据元数据自动生成测试脚本
function generateTestScript(pattern) {
  const states = pattern.stateDrivenUI.stateMachine.states;
  const transitions = pattern.stateDrivenUI.stateMachine.transitions;
  
  // 生成状态切换测试用例
  return transitions.map(t => ({
    test: `从 ${t.from} 切换到 ${t.to}`,
    trigger: t.trigger,
    expectedUI: pattern.stateDrivenUI.uiBinding
  }));
}
```

---

## 五、实施指南与最佳实践

### 5.1 data-* 属性命名规范

| 属性名 | 取值规范 | 示例 |
|-------|---------|-----|
| `data-role` | kebab-case，描述功能角色 | `data-role="question-display"` |
| `data-state` | 小写，状态机状态值 | `data-state="speaking"` |
| `data-zone` | kebab-case，功能分区名 | `data-zone="control-matrix"` |
| `data-layout` | kebab-case，布局类型 | `data-layout="split-vertical"` |
| `data-ratio` | 冒号分隔的比例 | `data-ratio="37.5:62.5"` |
| `data-stream` | 布尔值字符串 | `data-stream="true"` |
| `data-lifecycle` | kebab-case，生命周期阶段 | `data-lifecycle="session-control"` |
| `data-subrole` | kebab-case，子功能角色 | `data-subrole="pressure-controller"` |
| `data-density` | low/medium/high | `data-density="high"` |
| `data-aspect` | 冒号分隔的宽高比 | `data-aspect="9:16"` |

### 5.2 状态机实现建议

```typescript
// 状态机类型定义
type AvatarState = 'idle' | 'listening' | 'thinking' | 'speaking' | 'ended';

// 状态机 Hook
function useAvatarStateMachine() {
  const [state, setState] = useState<AvatarState>('idle');
  
  const transition = (to: AvatarState, trigger: string) => {
    console.log(`[State Machine] ${state} → ${to} (trigger: ${trigger})`);
    setState(to);
    
    // 触发 UI 联动
    document.body.setAttribute('data-current-state', to);
  };
  
  return { state, transition };
}

// 使用示例
function InterviewRoom() {
  const { state, transition } = useAvatarStateMachine();
  
  const handleStartInterview = () => {
    transition('speaking', 'start-interview');
    // 播放 TTS
  };
  
  const handleUserSpeaking = () => {
    transition('listening', 'user-start-speaking');
    // 开始录音
  };
  
  const handleASRComplete = () => {
    transition('thinking', 'asr-complete');
    // 调用 LLM
  };
  
  return (
    <div data-state={state}>
      {/* 组件实现 */}
    </div>
  );
}
```

### 5.3 波形动画实现建议

```typescript
// 波形类型
type WaveType = 'idle' | 'recording' | 'playing';

// 波形动画 Hook
function useWaveformAnimation(state: AvatarState) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    
    // 根据状态选择波形类型
    let waveType: WaveType = 'idle';
    if (state === 'listening') waveType = 'recording';
    if (state === 'speaking') waveType = 'playing';
    
    canvas.setAttribute('data-wave-type', waveType);
    
    // 渲染波形
    const renderWave = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      
      // 根据 waveType 绘制不同波形
      if (waveType === 'idle') {
        // 待机波形：平缓正弦波
        drawSineWave(ctx, canvas, 0.3, '#22D3EE');
      } else if (waveType === 'recording') {
        // 录音波形：随机波动
        drawRandomWave(ctx, canvas, 0.7, '#34D399');
      } else if (waveType === 'playing') {
        // 播放波形：RMS 驱动
        drawRMSWave(ctx, canvas, audioAnalyser.rms, '#F472B6');
      }
      
      requestAnimationFrame(renderWave);
    };
    
    renderWave();
  }, [state]);
  
  return canvasRef;
}
```

### 5.4 可访问性检查清单

- [ ] 所有图标按钮有 `aria-label`
- [ ] 状态指示器 = 颜色 + 文字 + 图标三重标识
- [ ] 焦点状态为天蓝色焦点环（`outline: 2px solid #38BDF8`）
- [ ] 所有控制面板元素可通过 Tab/Enter 操作
- [ ] 状态变化有 `aria-live="polite"` 通知
- [ ] 暗蓝背景（#0A192F）上浅灰白文本（#E2E8F0）对比度 >= 7:1
- [ ] 提供 `prefers-reduced-motion` 支持

---

## 六、验收标准

### 6.1 data-* 属性验收

- [ ] 面试舱页面关键元素已添加 `data-role` 属性
- [ ] 面试舱页面已添加 `data-state` 属性
- [ ] 面试舱页面已添加 `data-zone` 属性
- [ ] 面试舱页面已添加 `data-layout` 和 `data-ratio` 属性
- [ ] 面试舱页面已添加 `data-stream` 属性
- [ ] 面试舱页面已添加 `data-lifecycle` 属性
- [ ] 面试舱页面已添加 `data-subrole` 属性

### 6.2 JSON-LD 验收

- [ ] `index.html` 中已注入 JSON-LD `<script type="application/ld+json">`
- [ ] JSON-LD 包含布局类型、色彩方案、状态机定义
- [ ] JSON-LD 格式正确，可被浏览器解析

### 6.3 状态机验收

- [ ] 5 种状态（idle/listening/thinking/speaking/ended）视觉区分清晰
- [ ] 状态切换过渡时长 200ms
- [ ] 状态切换时 UI 联动正确（控制面板灰度、底部栏内容、波形动画）
- [ ] 全双工打断逻辑正确

### 6.4 可访问性验收

- [ ] WCAG 2.1 AA 合规
- [ ] 键盘导航正常
- [ ] ARIA 标签完整

---

## 七、参考资源

1. **魔珐星云「面试通」** - 全语音 AI 数字人模拟面试官
2. **数字人参考.md** - 伪 2D 数字人面试官原型设计参考文档
3. **UI 设计要素机器可解析映射表** - 用户提供的设计要素编码规范
4. **WCAG 2.1 AA** - Web Content Accessibility Guidelines

---

## 八、变更日志

| 日期 | 版本 | 变更内容 | 维护者 |
|------|------|---------|--------|
| 2026-06-26 | v1.0 | 初始发布：AI 原生界面协议实施指南 | UI/UX Agent |
