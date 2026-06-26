# 面试模块组件（interview）

模拟面试核心交互组件群，实现伪 2D 数字人面试官动画与面试流程闭环。

> 设计规范真源：`.trae/specs/task10-web-portal/design-system.md` §4 面试页面交互流程 / §5 数字人视觉规范
> API 契约真源：`docs/openapi.yaml` interview 标签

---

## 1. 目录结构

```text
components/interview/
├── DigitalHuman.tsx           伪 2D 数字人面试官组件
├── InterviewRoom.tsx          面试房间（数字人 + 题目 + 回答 + 结束确认）
├── InterviewResult.tsx        面试结果视图（总分 + 维度评分 + 反馈）
└── digital-human-config.ts    动画参数与频谱分析配置（集中管理魔法数字）

hooks/
└── use-audio-analyser.ts      Web Audio API 频谱分析 Hook（RMS 驱动缩放）

public/avatar/
└── interviewer.svg            静态头像素材（512x512 扁平化面试官半身像）

pages/
└── InterviewPage.tsx          面试流程 controller（状态机编排，串联上述组件）
```

---

## 2. DigitalHuman 组件

### 2.1 职责

渲染伪 2D 数字人面试官，根据 `status` 与 `audioUrl` 呈现三状态视觉差异：

- **speaking**（正在提问）：Web Audio API AnalyserNode 频谱 RMS 驱动整体 `scaleY` 缩放（1.0 → 1.2），accent 色光晕
- **thinking**（等待回答）：opacity 0.85 + grayscale(20%) + CSS 左右摆动 ±2°（周期 2.4s）
- **idle**（等待开始）：静态展示

### 2.2 Props API

```typescript
interface DigitalHumanProps {
  /** TTS 音频 URL，空字符串表示 TTS 降级（不播放，数字人静止） */
  audioUrl: string
  /** 当前数字人状态（父组件控制，由后端 avatar_state 经 AVATAR_STATE_MAP 映射） */
  status: DigitalHumanStatus // 'speaking' | 'thinking' | 'idle'
  /** 附加类名 */
  className?: string
  /** 音频播放完毕回调（通知父组件切 thinking） */
  onSpeakingEnd?: () => void
  /** 音频加载/播放失败回调（父组件降级） */
  onError?: () => void
}
```

### 2.3 使用示例

```tsx
import { DigitalHuman } from '@/components/interview/DigitalHuman'
;<DigitalHuman
  audioUrl={question.audio_url}
  status={avatarStatus}
  onSpeakingEnd={() => setAvatarStatus('thinking')}
  onError={() => setAvatarStatus('thinking')}
/>
```

### 2.4 设计取舍

- **整体 scaleY 缩放**（MVP 方案）：不做独立唇部分层动画，用整体缩放模拟"说话"动效，降低实现复杂度
- **不做视频流**（宪法 P-01）：纯静态 SVG + CSS/JS 动画
- **不引入第三方数字人 SDK**：100% 基于 Web Audio API 原生能力

---

## 3. Web Audio API 实现细节

### 3.1 连接拓扑（同源音频）

```text
HTMLAudioElement → MediaElementSourceNode → AnalyserNode → destination
```

### 3.2 RMS 计算与映射

```text
fftSize = 256  →  frequencyBinCount = 128
仅取低中频段 dataArray[0..64]（覆盖人声 85Hz-3.4kHz）
RMS = sqrt(Σ(dataArray[i]²) / 64)        // 0-255
normalized = min(RMS / 128, 1)            // 归一化到 0-1
scaleY = scaleMin + normalized * scaleRange  // 1.0 + normalized * 0.2
```

时域平滑：指数移动平均 `smoothRms = smoothRms * 0.7 + rms * 0.3`，避免抖动。

### 3.3 降级策略

| 场景                        | 策略                                                                   | 用户感知                 |
| --------------------------- | ---------------------------------------------------------------------- | ------------------------ |
| audioUrl 为空（TTS 降级）   | 不播放，数字人保持静止/thinking                                        | 仅看到题目文本，无音频   |
| 跨域音频                    | 直接 `audio.play()`，不接 MediaElementSource（避免静音），呼吸动画兜底 | 听到声音 + 呼吸缩放      |
| MediaElementSource 创建失败 | 降级为直接播放 + 呼吸动画                                              | 同上                     |
| Autoplay 被浏览器拦截       | 显示"点击播放提问"按钮，用户点击后 `ctx.resume()` 重试                 | 点击后正常播放           |
| AudioContext 不可用         | 呼吸动画兜底                                                           | 听到声音 + 呼吸缩放      |
| 音频加载/播放失败           | `onError` 回调，父组件切 thinking 态                                   | 题目文本已展示，用户透明 |

### 3.4 资源管理

- **AudioContext 单例**：跨题目复用（`ctxRef`），仅在组件卸载时 `close()` 释放
- **RAF 清理**：播放结束/切题/卸载时 `cancelAnimationFrame`
- **Source 断开**：每次切题 `source.disconnect()`，避免重复绑定报错

---

## 4. 面试流程状态机

### 4.1 页面状态机（InterviewPage）

```text
                    ┌──────────┐
                    │ loading  │ ← getSession 加载中
                    └────┬─────┘
                         │
            ┌────────────┼────────────┐
            ▼            ▼            ▼
     ┌───────────┐ ┌───────────┐ ┌────────────┐
     │interviewing│ │  result   │ │interrupted │
     └─────┬─────┘ └───────────┘ └────────────┘
           │           ▲
           │ is_finished=true
           │           │   ┌──────┐
           ├──────────►│    │error │ ← getSession 失败
           │           │    └──────┘
           │ onEnd     │
           └──────────►│
```

| 状态         | 触发条件                                   | 渲染                    |
| ------------ | ------------------------------------------ | ----------------------- |
| loading      | 初次加载 / 重试                            | 骨架屏                  |
| interviewing | 会话进行中 + 有首题                        | InterviewRoom           |
| result       | 已结束会话 / 提交后 is_finished / 手动结束 | InterviewResult         |
| error        | getSession 失败                            | 错误卡片 + 重试按钮     |
| interrupted  | 进行中会话但无首题（刷新场景）             | 中断提示 + 返回岗位选择 |

### 4.2 数字人状态协调

```text
新题目到达 (audio_url 非空)  → speaking  → 音频播放结束 → thinking
新题目到达 (audio_url 为空)  → thinking（TTS 降级，用户透明）
提交回答中                  → thinking
题目用完 (is_finished)       → 自动 endSession → result
```

### 4.3 首题来源（契约缺陷处理）

`SessionDetail` 契约不含 `current_question` 字段，无法通过 `getSession` 恢复进行中会话的当前题目：

- **正常流程**：岗位页 `createSession` 后 `navigate('/interview/:id', { state: { currentQuestion } })` 携带首题
- **刷新场景**：`location.state` 丢失 → 进入 `interrupted` 状态，提示用户重新开始

---

## 5. InterviewRoom 组件

### 5.1 职责

面试房间视图：左侧数字人 + 右侧题目与回答输入，响应式布局（移动端上下堆叠，桌面端左右并排）。

### 5.2 Props API

```typescript
interface InterviewRoomProps {
  question: QuestionWithAudio // 当前题目（含 audio_url 与 avatar_state）
  questionIndex: number // 题号（从 1 开始）
  positionTitle?: string // 岗位名称
  currentScore: number // 当前累计得分
  avatarStatus: DigitalHumanStatus // 数字人状态
  isSubmitting: boolean // 提交中（禁用输入与按钮）
  onSubmit: (answer: string) => void
  onEnd: () => void // AlertDialog 确认后触发
  onSpeakingEnd: () => void
  onError: () => void
  className?: string
}
```

### 5.3 交互细节

- 题目切换（`question.question_id` 变化）自动清空回答框
- 空回答校验：`toast.error('请输入回答后再提交')`
- 结束面试：受控 AlertDialog（非 Trigger），确认时 `setEndOpen(false) + onEnd()`
- 桌面端数字人 `lg:sticky lg:top-14` 保持可见

---

## 6. InterviewResult 组件

### 6.1 职责

展示最终总分（大号数字 + 等级 Badge）、四维度评分（原生进度条）、AI 反馈（滚动区），并提供"查看对话回放"与"再来一次"操作。

### 6.2 得分等级

| 分数  | 等级   | Badge variant | 进度条颜色     |
| ----- | ------ | ------------- | -------------- |
| ≥80   | 优秀   | success       | bg-success     |
| 60-79 | 良好   | warning       | bg-warning     |
| <60   | 待提升 | destructive   | bg-destructive |

### 6.3 维度标签映射

```text
professional  → 专业能力
logic         → 逻辑思维
communication → 沟通表达
match         → 岗位匹配度
```

> `dimension_scores` 为可选字段，缺失时仅展示总分与反馈。

---

## 7. 契约对齐

所有组件严格遵循 `docs/openapi.yaml` 契约，关键映射：

| 后端字段                                   | 前端类型                     | 说明                                                          |
| ------------------------------------------ | ---------------------------- | ------------------------------------------------------------- |
| `avatar_state: '说话'\|'思考'\|'静止'`     | `DigitalHumanStatus`         | 经 `AVATAR_STATE_MAP` 映射为 `'speaking'\|'thinking'\|'idle'` |
| `QuestionWithAudio.audio_url`              | `DigitalHumanProps.audioUrl` | 空字符串表示 TTS 降级                                         |
| `NextQuestionResponse.is_finished`         | 自动结束触发器               | `true` 时自动调用 `endSession`                                |
| `EndSessionResponse.dimension_scores`      | 可选维度评分                 | 缺失时仅展示总分                                              |
| `SessionDetail.status: '进行中'\|'已结束'` | 状态机分支                   | 已结束直接展示结果                                            |

---

## 8. 配置参数（digital-human-config.ts）

```typescript
DIGITAL_HUMAN_CONFIG = {
  size: 256, // 桌面端尺寸
  sizeMobile: 192, // 移动端尺寸
  speaking: {
    scaleMin: 1.0, // 静音 scaleY
    scaleMax: 1.2, // 峰值 scaleY
    scaleRange: 0.2, // 缩放范围
    transitionMs: 60, // 缩放过渡
    smoothing: 0.3, // RMS 平滑系数
  },
  thinking: {
    swayDeg: 2, // 摆动角度
    swayPeriodMs: 2400, // 摆动周期
    opacity: 0.85, // 透明度
    grayscale: '20%', // 灰度
  },
}

AUDIO_ANALYSER_CONFIG = {
  fftSize: 256,
  frequencyBinCount: 128,
  smoothingTimeConstant: 0.6,
  rmsRangeStart: 0, // RMS 计算频段起始
  rmsRangeEnd: 64, // RMS 计算频段结束（人声低中频）
  rmsNormalizeFactor: 128,
}
```

参数集中管理，便于二期调优，避免魔法数字散落。
