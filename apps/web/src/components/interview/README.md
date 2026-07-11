# 面试模块组件（interview）

模拟面试核心交互组件群，实现伪 2D 数字人面试官动画与面试流程闭环。

> 设计规范真源：`.trae/specs/task10-web-portal/design-system.md` §4 面试页面交互流程 / §5 数字人视觉规范
> API 契约真源：`docs/openapi.yaml` interview 标签

---

## 1. 目录结构

```text
components/interview/
├── DigitalHuman.tsx              伪 2D 数字人面试官组件（AnalyserNode 频谱驱动）
├── InterviewRoom.tsx             面试房间（数字人 + 题目 + 回答 + 结束确认）
├── InterviewResult.tsx           面试结果视图（总分 + 维度评分 + 反馈）
├── digital-human-config.ts       动画参数与频谱分析配置（集中管理魔法数字）
│
├── QuestionDisplay.tsx           题目展示区（TTS 降级时打字机效果）
├── VoiceInput.tsx                语音输入可视化组件（VoiceWaveform + VolumeMeter + Button）
├── VoiceInputController.tsx     麦克风采集 + VAD + ASR 识别控制器
├── RealtimeVoiceInput.tsx        Web Speech API 实时语音识别组件
├── Waveform.tsx                  Canvas 波形动画组件（idle / recording / playing / silent）
├── StatusIndicator.tsx           5 态状态指示器（idle / listening / thinking / speaking / ended）
├── StatusFooter.tsx              底部信息栏（轮次 + 状态文本 + 速率/总分 + 波形）
├── RoleSelector.tsx              岗位切换矩阵（单选标签组，AI 原生界面协议 §2.4）
├── PressureController.tsx       压力等级三档控制器（温和面 / 普通面 / 高压面）
├── EndInterviewDialog.tsx        结束面试确认弹窗（继续 / 稍后 / 确认结束）
└── CandidateQuestionDialog.tsx   候选人反问弹窗（输入问题 → AI 回答 + 评分 + 分类）

hooks/
├── use-audio-analyser.ts         Web Audio API 频谱分析 Hook（RMS 驱动缩放）
├── use-microphone.ts             麦克风采集 Hook（getUserMedia 封装）
├── use-audio-recorder.ts          音频片段录制 Hook（MediaRecorder 封装）
└── use-vad.ts                    VAD 语音活动检测 Hook（双阈值 + 持续时间判定）

public/avatar/
└── interviewer.svg               静态头像素材（512x512 扁平化面试官半身像）

pages/
└── InterviewPage.tsx             面试流程 controller（状态机编排，串联上述组件）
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

## 7. QuestionDisplay 组件

### 7.1 职责

展示当前题目文本，支持 TTS 降级时的打字机效果（逐字显示，模拟数字人"说话"）。显示题号徽章、岗位名称、当前得分。

### 7.2 Props API

| Prop            | 类型                 | 必填 | 说明                                       |
| --------------- | -------------------- | ---- | ------------------------------------------ |
| `questionId`    | `number \| string`  | 是   | 题目 ID，变化时重置打字机                  |
| `questionText`  | `string`             | 是   | 题目文本                                   |
| `audioUrl`      | `string \| null`     | 否   | TTS 音频 URL，为空表示 TTS 降级，启用打字机 |
| `questionIndex` | `number`             | 是   | 题号（从 1 开始）                          |
| `positionTitle` | `string`             | 否   | 岗位名称                                   |
| `currentScore`  | `number`             | 是   | 当前累计得分                               |
| `className`     | `string`             | 否   | 附加类名                                   |

### 7.3 使用示例

```tsx
import { QuestionDisplay } from '@/components/interview/QuestionDisplay'
;<QuestionDisplay
  questionId={question.question_id}
  questionText={question.question_text}
  audioUrl={question.audio_url}
  questionIndex={questionIndex}
  positionTitle="Java 后端工程师"
  currentScore={72}
/>
```

### 7.4 打字机效果设计

- **触发条件**：`audioUrl` 为空（TTS 降级，无音频可播放）
- **行为**：题目文本逐字显示（每字 50ms），50 字题目约 2.5s
- **完成后**：保持完整文本，避免重复触发
- **监听 `questionId` 变化**：题目切换时重置打字机
- **双重保险**：effect 开始时先清空 `typewriterText`，避免新旧内容叠加
- **光标效果**：打字过程中显示闪烁竖线光标

---

## 8. VoiceInput 组件

语音输入可视化组件，导出 4 个子组件，均为纯展示组件。

### 8.1 子组件一览

| 子组件                  | 职责                                              |
| ----------------------- | ------------------------------------------------- |
| `VoiceWaveform`         | 32 条音频条波形可视化（requestAnimationFrame 驱动）|
| `VolumeMeter`           | 音量计（百分比 + 三色渐变：绿→黄→红）             |
| `VoiceInputVisualizer`  | 状态可视化面板（波形 + 状态文本 + 音量计）        |
| `VoiceInputButton`      | 麦克风开关按钮（四态：默认/活跃/加载/错误）       |

### 8.2 VoiceInputVisualizer Props

| Prop            | 类型      | 必填 | 说明                                         |
| --------------- | --------- | ---- | -------------------------------------------- |
| `volume`        | `number`  | 是   | 音量值（0-1）                                |
| `isListening`   | `boolean` | 是   | 是否监听中                                   |
| `isRecording`   | `boolean` | 是   | 是否录音中                                   |
| `isRecognizing` | `boolean` | 是   | 是否 ASR 识别中                              |
| `error`         | `string \| null` | 否 | 错误信息（优先级最高，覆盖其他状态显示）   |

### 8.3 VoiceInputButton Props

| Prop       | 类型      | 必填 | 说明                         |
| ---------- | --------- | ---- | ---------------------------- |
| `isActive` | `boolean` | 是   | 麦克风是否开启               |
| `isLoading`| `boolean` | 是   | 是否识别中                   |
| `onClick`  | `() => void` | 是 | 点击回调                  |
| `disabled` | `boolean` | 否   | 是否禁用                     |
| `error`    | `string \| null` | 否 | 错误信息（显示红色样式）|

### 8.4 使用示例

```tsx
import { VoiceInputButton, VoiceInputVisualizer } from '@/components/interview/VoiceInput'
;<VoiceInputButton
  isActive={isListening}
  isLoading={isRecognizing}
  onClick={toggleMic}
  error={micError}
/>
;<VoiceInputVisualizer
  volume={audioVolume}
  isListening={isListening}
  isRecording={isRecording}
  isRecognizing={isRecognizing}
  error={micError}
/>
```

### 8.5 状态显示逻辑

| 优先级 | 状态          | 文案                 | 颜色         | 图标          |
| ------ | ------------- | -------------------- | ------------ | ------------- |
| 1      | error         | 错误信息             | destructive  | AlertCircle   |
| 2      | isRecognizing | 识别中...            | amber-500    | Loader2(spin) |
| 3      | isRecording   | 正在录音，说完自动识别 | green-500  | Mic(pulse)    |
| 4      | isListening   | 监听中，等待语音输入 | primary      | Mic           |
| 5      | 默认          | 点击开启语音输入     | muted        | Mic           |

---

## 9. VoiceInputController 组件

### 9.1 职责

封装麦克风采集、VAD 语音活动检测、音频录制、ASR 识别完整流程，提供麦克风开关 UI 控制条。管理 ASR 加载状态与失败计数，通过回调将识别文本和打断事件传递给父组件。

### 9.2 Props API

| Prop              | 类型                  | 必填 | 说明                                     |
| ----------------- | --------------------- | ---- | ---------------------------------------- |
| `avatarStatus`    | `DigitalHumanStatus`  | 是   | 数字人当前状态，用于判断是否可全双工打断 |
| `disabled`        | `boolean`             | 否   | 是否禁用（提交中/结束态），默认 false    |
| `onTranscribed`   | `(text: string) => void` | 是 | ASR 识别成功回调，回填文本            |
| `onUserInterrupt` | `() => void`          | 否   | 全双工打断回调                           |
| `className`       | `string`              | 否   | 附加类名                                 |

### 9.3 使用示例

```tsx
import { VoiceInputController } from '@/components/interview/VoiceInputController'
;<VoiceInputController
  avatarStatus={avatarStatus}
  onTranscribed={(text) => setAnswer((prev) => prev + text)}
  onUserInterrupt={() => {
    setAvatarStatus('listening')
    stopTts()
  }}
/>
```

### 9.4 ASR 失败提示策略（Req-4）

| 失败场景                         | 提示文案                             | 持续时间 |
| -------------------------------- | ------------------------------------ | -------- |
| 低置信度（confidence < 0.5）/ 空文本 | 未识别到有效语音，请尝试文字输入     | 4s       |
| 连续 3 次低置信度                 | 语音识别多次失败，建议关闭麦克风使用文字输入 | 6s |
| 识别超时（status=0 + TIMEOUT）   | 识别超时，请使用文字输入             | 默认     |
| 服务不可用（5xx / status=0）     | 语音识别服务暂时不可用，请使用文字输入 | 默认   |
| 其他错误                          | 语音识别失败，请使用文字输入         | 默认     |
| 401 未授权                       | 由全局拦截器处理（跳转登录），不重复提示 | -     |

### 9.5 依赖 Hooks

| Hook                 | 职责                                   |
| -------------------- | -------------------------------------- |
| `useMicrophone`      | `getUserMedia` 封装，麦克风流管理      |
| `useAudioRecorder`   | `MediaRecorder` 封装，音频片段录制     |
| `useVad`             | VAD 语音活动检测，双阈值 + 持续时间判定|

---

## 10. RealtimeVoiceInput 组件

### 10.1 职责

基于浏览器原生 Web Speech API 的实时语音识别组件。支持连续识别、中间结果展示、音量可视化、全双工打断。适用于 Chrome / Edge 浏览器。

### 10.2 Props API

| Prop                  | 类型                  | 必填 | 说明                                         |
| --------------------- | --------------------- | ---- | -------------------------------------------- |
| `onTranscriptChange`  | `(text: string) => void` | 是 | 识别文本变化回调（最终 + 中间结果合并）   |
| `disabled`            | `boolean`             | 否   | 是否禁用，默认 false                         |
| `avatarStatus`        | `DigitalHumanStatus`  | 否   | 数字人状态，用于全双工打断，默认 'idle'      |
| `onUserInterrupt`     | `() => void`          | 否   | 全双工打断回调                               |
| `resetKey`            | `string \| number`    | 否   | 重置标识，变化时清空所有识别状态（切换题目用）|
| `className`           | `string`              | 否   | 附加类名                                     |

### 10.3 使用示例

```tsx
import { RealtimeVoiceInput } from '@/components/interview/RealtimeVoiceInput'
;<RealtimeVoiceInput
  onTranscriptChange={setAnswer}
  avatarStatus={avatarStatus}
  onUserInterrupt={() => setAvatarStatus('listening')}
  resetKey={question.question_id}
/>
```

### 10.4 VAD 打断阈值

| 参数                      | 值     | 说明                                       |
| ------------------------- | ------ | ------------------------------------------ |
| `VAD_START_THRESHOLD`     | 0.02   | 音量阈值，超过此值视为用户开始说话         |
| `VAD_START_DURATION_MS`   | 150ms  | 持续超过此时长才触发打断（避免误触发）      |

### 10.5 状态机

```text
idle → listening（用户点击麦克风）→ recognizing（检测到语音）
  ↑                                    |
  └────────────────────────────────────┘ 识别结束/手动停止
```

### 10.6 与 VoiceInputController 的区别

| 维度       | VoiceInputController           | RealtimeVoiceInput              |
| ---------- | ------------------------------ | ------------------------------- |
| ASR 方式   | 后端 ASR（上传 Blob → API）    | 前端 Web Speech API（浏览器原生）|
| 延迟       | 较高（需上传 + 网络往返）      | 低（本地实时识别）              |
| 依赖       | useMicrophone + useVad + ASR API | 仅需浏览器 SpeechRecognition  |
| 浏览器支持 | 所有现代浏览器                 | Chrome / Edge                  |

---

## 11. Waveform 组件

### 11.1 职责

基于 Canvas + `requestAnimationFrame` 实现的波形动画组件，支持四种波形形态。用于 StatusFooter 底部信息栏的视觉反馈。

### 11.2 Props API

| Prop       | 类型                                       | 必填 | 说明                       |
| ---------- | ------------------------------------------ | ---- | -------------------------- |
| `type`     | `'idle' \| 'recording' \| 'playing' \| 'silent'` | 是 | 波形类型                |
| `width`    | `number \| string`                        | 否   | 宽度，默认 '100%'          |
| `height`   | `number`                                   | 否   | 高度，默认 40px            |
| `className`| `string`                                   | 否   | 附加类名                   |

### 11.3 波形类型

| 类型        | 颜色     | 视觉效果                           | 使用场景                  |
| ----------- | -------- | ---------------------------------- | ------------------------- |
| `idle`      | #22D3EE  | 低幅度平缓正弦波（青色，呼吸感）   | 待机/思考态               |
| `recording` | #34D399  | 高幅度随机柱状图（绿色，模拟收音） | 麦克风录音中               |
| `playing`   | #F472B6  | 中等幅度规律波动（粉色，频谱柱状） | 数字人播报中               |
| `silent`    | -        | 清空 canvas，不绘制                | 面试已结束                |

### 11.4 使用示例

```tsx
import { Waveform } from '@/components/interview/Waveform'
;<Waveform type="recording" height={28} className="w-24" />
```

### 11.5 性能保障

- **RAF 清理**：组件卸载时 `cancelAnimationFrame`，避免内存泄漏
- **ResizeObserver**：监听父容器尺寸变化，canvas 宽度自适应
- **DPR 高清**：使用 `setTransform` 替代 `scale`，避免缩放累积
- **尺寸保护**：最小 2px，最大宽度 1024px，最大高度 256px
- **三层发光**：外层模糊光晕 + 中层发光 + 核心亮线，营造霓虹效果

---

## 12. StatusIndicator 组件

### 12.1 职责

5 态状态指示器，三重标识（颜色 + 文字 + 图标），遵循 WCAG 2.1 AA 标准。用于面试舱面板头像状态显示。

### 12.2 Props API

| Prop       | 类型                                            | 必填 | 说明             |
| ---------- | ----------------------------------------------- | ---- | ---------------- |
| `state`    | `PanelAvatarState`                              | 是   | 当前状态         |
| `size`     | `'sm' \| 'md' \| 'lg'`                         | 否   | 尺寸，默认 'md'  |
| `showText` | `boolean`                                       | 否   | 是否显示文字，默认 true |
| `className`| `string`                                        | 否   | 附加类名         |

### 12.3 状态映射表

| 状态        | 色值     | 文案      | 图标(lucide)   | 动画   |
| ----------- | -------- | --------- | --------------- | ------ |
| `idle`      | #22D3EE  | 待机中    | Circle          | 无     |
| `listening` | #34D399  | 倾听中... | Mic             | pulse  |
| `thinking`  | #FBBF24  | 思考中... | Loader2         | spin   |
| `speaking`  | #F472B6  | 播报中... | Volume2         | pulse  |
| `ended`     | #94A3B8  | 已结束    | CircleCheck     | 无     |

### 12.4 使用示例

```tsx
import { StatusIndicator, type PanelAvatarState } from '@/components/interview/StatusIndicator'
;<StatusIndicator state="listening" size="md" />
```

### 12.5 机器可读语义属性

| 属性               | 值                                            |
| ------------------ | --------------------------------------------- |
| `data-subrole`     | `status-indicator`                            |
| `data-role`        | `status-indicator`（双重标识兼容）            |
| `data-state-bind`  | `avatarState`                                 |
| `data-color-bind`  | 5 态色值 JSON 映射                            |
| `data-state`       | 当前状态值                                    |
| `role`             | `status`                                      |
| `aria-live`        | `polite`                                      |

---

## 13. StatusFooter 组件

### 13.1 职责

底部信息栏，四栏布局：轮次 | 维度/状态文本 | 速率/总分 | 波形。根据 `state` 联动内容展示，嵌入 Waveform 组件。

### 13.2 Props API

| Prop             | 类型                | 必填 | 说明                                  |
| ---------------- | ------------------- | ---- | ------------------------------------- |
| `currentRound`   | `number`            | 是   | 当前轮次                              |
| `totalRounds`    | `number`            | 否   | 总轮次，未提供时显示 "/--"            |
| `dimension`      | `string`            | 否   | 考核维度                              |
| `answerRate`     | `number`            | 否   | 答题速率（秒/题）                     |
| `state`          | `PanelAvatarState`  | 是   | 当前状态                              |
| `isMicActive`    | `boolean`           | 否   | 麦克风是否开启，控制波形显示，默认 false |
| `positionTitle`  | `string`            | 否   | 岗位名称（idle 态显示）              |
| `currentQuestion`| `string`            | 否   | 当前题目（speaking 态高亮）           |
| `finalScore`     | `number`            | 否   | 总分（ended 态显示）                  |
| `onViewReport`   | `() => void`        | 否   | 查看报告回调（ended 态显示报告按钮）  |
| `className`      | `string`            | 否   | 附加类名                              |

### 13.3 状态联动内容

| 状态        | 栏 2（状态文本）              | 栏 3（速率/总分）         | 波形类型   |
| ----------- | ----------------------------- | ------------------------- | ---------- |
| `idle`      | 岗位名称 + Layers 图标        | 答题速率 + Gauge 图标     | idle       |
| `listening` | "RECORDING"（麦克风开）/ "等待输入" | 答题速率 + Gauge 图标 | recording/idle |
| `thinking`  | "PROCESSING"                  | 答题速率 + Gauge 图标     | idle       |
| `speaking`  | "AI:" + 当前题目文本          | 答题速率 + Gauge 图标     | playing    |
| `ended`     | "面试已结束"                  | 总分 + "报告"按钮         | silent     |

### 13.4 使用示例

```tsx
import { StatusFooter } from '@/components/interview/StatusFooter'
;<StatusFooter
  currentRound={3}
  totalRounds={8}
  answerRate={45.2}
  state="speaking"
  isMicActive={false}
  currentQuestion="请描述 Spring Boot 自动装配原理"
  positionTitle="Java 后端工程师"
  finalScore={82}
  onViewReport={() => navigate('/interview/result/1')}
/>
```

---

## 14. RoleSelector 组件

### 14.1 职责

岗位切换矩阵，单选标签组。点击切换岗位高亮，暗蓝调风格。纯 UI 组件，不调用后端 API，由父组件决定是否调用 API。

### 14.2 Props API

| Prop                | 类型                                              | 必填 | 说明                       |
| ------------------- | ------------------------------------------------- | ---- | -------------------------- |
| `currentPositionId` | `number`                                          | 否   | 当前选中岗位 ID            |
| `positions`         | `Array<{ id: number; title: string; category?: string }>` | 是 | 可选岗位列表          |
| `onPositionChange`  | `(positionId: number) => void`                    | 否   | 岗位切换回调               |
| `disabled`          | `boolean`                                         | 否   | 是否禁用（ended 状态下）   |
| `className`         | `string`                                          | 否   | 附加类名                   |

### 14.3 使用示例

```tsx
import { RoleSelector } from '@/components/interview/RoleSelector'
;<RoleSelector
  currentPositionId={1}
  positions={[
    { id: 1, title: 'Java 后端', category: '后端' },
    { id: 2, title: '前端工程师', category: '前端' },
  ]}
  onPositionChange={(id) => handlePositionChange(id)}
  disabled={avatarStatus === 'ended'}
/>
```

### 14.4 机器可读语义属性

| 属性                  | 值                            |
| --------------------- | ----------------------------- |
| `data-subrole`        | `role-selector`               |
| `data-selection-mode` | `single`                      |
| 子按钮 `data-role`    | `position-tag`                |
| 子按钮 `data-position`| kebab-case 岗位名（如 `java-后端`） |
| 子按钮 `data-active`  | `true` / `false`              |
| `role`                | `radiogroup` + `aria-label`   |

---

## 15. PressureController 组件

### 15.1 职责

压力等级三档控制器（温和面 / 普通面 / 高压面），非连续滑块设计降低 UI 复杂度。纯 UI 组件，不调用后端 API。

### 15.2 Props API

| Prop            | 类型                                | 必填 | 说明             |
| --------------- | ----------------------------------- | ---- | ---------------- |
| `currentLevel`  | `PressureLevel`（`'low' \| 'mid' \| 'high'`） | 是 | 当前压力等级 |
| `onLevelChange` | `(level: PressureLevel) => void`    | 否   | 等级切换回调     |
| `disabled`      | `boolean`                           | 否   | 是否禁用         |
| `className`     | `string`                            | 否   | 附加类名         |

### 15.3 等级配置

| 等级值  | 标签   | 颜色     | 描述     |
| ------- | ------ | -------- | -------- |
| `low`   | 温和面 | #34D399  | 友好引导 |
| `mid`   | 普通面 | #FBBF24  | 标准面试 |
| `high`  | 高压面 | #F87171  | 犀利追问 |

### 15.4 使用示例

```tsx
import { PressureController, type PressureLevel } from '@/components/interview/PressureController'
const [pressureLevel, setPressureLevel] = useState<PressureLevel>('mid')
;<PressureController
  currentLevel={pressureLevel}
  onLevelChange={setPressureLevel}
/>
```

---

## 16. EndInterviewDialog 组件

### 16.1 职责

结束面试确认弹窗，提供三个选项：继续答题、稍后继续（保留进度）、确认结束（生成评分）。

### 16.2 Props API

| Prop            | 类型                     | 必填 | 说明                                   |
| --------------- | ------------------------ | ---- | -------------------------------------- |
| `open`          | `boolean`                | 是   | 弹窗是否打开                           |
| `onOpenChange`  | `(open: boolean) => void`| 是   | 弹窗打开状态变化回调                   |
| `onConfirmEnd`  | `() => void`             | 是   | 确认结束回调（触发评分生成）           |
| `onExitLater`   | `() => void`             | 是   | 稍后继续回调（导航至面试列表）         |
| `isSubmitting`  | `boolean`                | 否   | 是否提交中（禁用"稍后继续"按钮）       |

### 16.3 交互行为

| 选项       | 行为                                             |
| ---------- | ------------------------------------------------ |
| 继续答题   | 关闭弹窗（AlertDialogCancel 默认行为）           |
| 稍后继续   | 触发 `onExitLater`，会话保持"进行中"             |
| 确认结束   | 触发 `onConfirmEnd`，生成最终评分               |

### 16.4 使用示例

```tsx
import { EndInterviewDialog } from '@/components/interview/EndInterviewDialog'
;<EndInterviewDialog
  open={endOpen}
  onOpenChange={setEndOpen}
  onConfirmEnd={handleConfirmEnd}
  onExitLater={handleExitLater}
  isSubmitting={isSubmitting}
/>
```

---

## 17. CandidateQuestionDialog 组件

### 17.1 职责

候选人反问弹窗，输入问题 → 提交 → 展示 AI 回答 + 问题质量评分 + 问题分类。关闭时清空输入和回答。

### 17.2 Props API

| Prop            | 类型                     | 必填 | 说明                                   |
| --------------- | ------------------------ | ---- | -------------------------------------- |
| `open`          | `boolean`                | 是   | 弹窗是否打开                           |
| `onOpenChange`  | `(open: boolean) => void`| 是   | 弹窗打开状态变化回调                   |
| `sessionId`     | `number`                 | 是   | 会话 ID（用于反问环节 API 调用）       |
| `disabled`      | `boolean`                | 否   | 是否禁用提交，默认 false               |

### 17.3 关联 API

| 端点                             | 方法 | 说明                         |
| -------------------------------- | ---- | ---------------------------- |
| `POST /api/interview/{id}/question` | POST | 候选人反问，返回 AI 回答    |

### 17.4 使用示例

```tsx
import { CandidateQuestionDialog } from '@/components/interview/CandidateQuestionDialog'
;<CandidateQuestionDialog
  open={questionOpen}
  onOpenChange={setQuestionOpen}
  sessionId={sessionId}
/>
```

### 17.5 回答展示

提交后展示 Card 卡片，包含：
- AI 回答文本（支持换行 `whitespace-pre-wrap`）
- 问题分类 Badge（`question_category`）
- 问题质量评分 Badge（`question_score`）

---

## 18. 契约对齐

所有组件严格遵循 `docs/openapi.yaml` 契约，关键映射：

| 后端字段                                   | 前端类型                     | 说明                                                          |
| ------------------------------------------ | ---------------------------- | ------------------------------------------------------------- |
| `avatar_state: '说话'\|'思考'\|'静止'`     | `DigitalHumanStatus`         | 经 `AVATAR_STATE_MAP` 映射为 `'speaking'\|'thinking'\|'idle'` |
| `QuestionWithAudio.audio_url`              | `DigitalHumanProps.audioUrl` | 空字符串表示 TTS 降级                                         |
| `NextQuestionResponse.is_finished`         | 自动结束触发器               | `true` 时自动调用 `endSession`                                |
| `EndSessionResponse.dimension_scores`      | 可选维度评分                 | 缺失时仅展示总分                                              |
| `SessionDetail.status: '进行中'\|'已结束'` | 状态机分支                   | 已结束直接展示结果                                            |
| `POST /api/interview/{id}/question`       | `CandidateAnswerResponse`    | 候选人反问，返回 AI 回答 + 评分 + 分类                        |
| `POST /api/interview/asr`                 | `transcribeAudio()`          | 后端 ASR 语音识别（VoiceInputController 调用）                |

---

## 19. 配置参数（digital-human-config.ts）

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
