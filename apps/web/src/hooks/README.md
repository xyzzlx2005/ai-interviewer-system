# Hooks

项目自定义 React Hook，封装可复用的有状态逻辑。

> 设计规范真源：`.trae/specs/task10-web-portal/design-system.md` §5.4 数字人音频频谱分析

---

## 1. 目录结构

```text
hooks/
└── use-audio-analyser.ts   Web Audio API 频谱分析 Hook（RMS 驱动数字人缩放动画）

components/interview/
└── digital-human-config.ts 动画参数与频谱分析配置（消费方）
```

---

## 2. useAudioAnalyser Hook

### 2.1 职责

封装 Web Audio API 频谱分析逻辑，驱动伪 2D 数字人面试官的说话态动画：

- 播放 TTS 音频（`HTMLAudioElement`）
- 同源音频：创建 `MediaElementSource` + `AnalyserNode`，计算 RMS 驱动 `scaleY` 缩放（1.0 → 1.2）
- 跨域音频：直接播放（避免 `MediaElementSource` 静音），用呼吸动画兜底
- 降级：`audioUrl` 为空不播放；autoplay 拦截等待用户激活；AudioContext 不可用降级
- 资源清理：播放结束/卸载时停止 RAF、断开 source、关闭 AudioContext

### 2.2 Web Audio 连接拓扑（同源）

```
HTMLAudioElement → MediaElementSourceNode → AnalyserNode → destination
```

### 2.3 参数与返回值

#### 入参（UseAudioAnalyserOptions）

| 字段       | 类型         | 必填 | 说明                                          |
| ---------- | ------------ | ---- | --------------------------------------------- |
| `audioUrl` | `string`     | 是   | TTS 音频 URL，空字符串表示 TTS 降级（不播放） |
| `onEnded`  | `() => void` | 否   | 音频播放完毕回调（通知父组件切 thinking）     |
| `onError`  | `() => void` | 否   | 音频加载/播放失败回调（父组件降级）           |

#### 返回值（UseAudioAnalyserResult）

| 字段              | 类型         | 说明                                              |
| ----------------- | ------------ | ------------------------------------------------- |
| `scale`           | `number`     | 当前说话态 scaleY（1.0-1.2），非播放时为 scaleMin |
| `isPlaying`       | `boolean`    | 是否正在播放                                      |
| `needsActivation` | `boolean`    | 是否需要用户点击激活（autoplay 被浏览器拦截时）   |
| `activate`        | `() => void` | 用户点击激活 AudioContext 并重试播放              |

### 2.4 使用示例

```tsx
import { useAudioAnalyser } from '@/hooks/use-audio-analyser'

function MyDigitalHuman({ audioUrl }: { audioUrl: string }) {
  const { scale, isPlaying, needsActivation, activate } = useAudioAnalyser({
    audioUrl,
    onEnded: () => console.log('播放完毕'),
    onError: () => console.log('播放失败'),
  })

  return (
    <div>
      <img
        src="/avatar/interviewer.svg"
        style={{ transform: `scaleY(${scale})`, transformOrigin: 'bottom center' }}
      />
      {needsActivation && <button onClick={activate}>点击播放提问</button>}
    </div>
  )
}
```

实际项目中被 `DigitalHuman` 组件消费，参见 [interview/README.md](../components/interview/README.md)。

### 2.5 降级策略

| 场景                          | 策略                                                                             | 用户感知                 |
| ----------------------------- | -------------------------------------------------------------------------------- | ------------------------ |
| `audioUrl` 为空（TTS 降级）   | 不播放，`scale` 保持 scaleMin，数字人静止                                        | 仅看到题目文本，无音频   |
| 跨域音频                      | 直接 `audio.play()`，不接 `MediaElementSource`（避免静音），呼吸动画兜底         | 听到声音 + 呼吸缩放      |
| `MediaElementSource` 创建失败 | 降级为直接播放 + 呼吸动画                                                        | 同上                     |
| Autoplay 被浏览器拦截         | `needsActivation=true`，显示「点击播放提问」按钮，用户点击后 `ctx.resume()` 重试 | 点击后正常播放           |
| AudioContext 不可用           | 呼吸动画兜底                                                                     | 听到声音 + 呼吸缩放      |
| 音频加载/播放失败             | 触发 `onError` 回调，父组件切 thinking 态                                        | 题目文本已展示，用户透明 |

### 2.6 RMS 计算与映射

```
fftSize = 256  →  frequencyBinCount = 128
仅取低中频段 dataArray[0..64]（覆盖人声 85Hz-3.4kHz）
RMS = sqrt(Σ(dataArray[i]²) / 64)              // 0-255
normalized = min(RMS / 128, 1)                 // 归一化到 0-1
scaleY = scaleMin + normalized * scaleRange    // 1.0 + normalized * 0.2
```

时域平滑：指数移动平均 `smoothRms = smoothRms * 0.7 + rms * 0.3`，避免抖动。

### 2.7 资源管理

- **AudioContext 单例**：跨题目复用（`ctxRef`），仅在组件卸载时 `close()` 释放
- **RAF 清理**：播放结束/切题/卸载时 `cancelAnimationFrame`
- **Source 断开**：每次切题 `source.disconnect()`，避免重复绑定报错
- **回调最新引用**：`onEndedRef` / `onErrorRef` 通过 `useRef` 保持最新，避免 effect 频繁重建

### 2.8 设计取舍

- **声音 > 频谱动画 > 纯文本**（优先级）。跨域不接 `MediaElementSource` 以免静音，宁可放弃精确频谱也要保证声音可播放。
- **AudioContext 单例复用**（跨题目），仅组件卸载时 `close()`，避免频繁创建/销毁的开销。
- **RMS 平滑用指数移动平均**，避免逐帧抖动导致的数字人「颤抖」感。
- 不引入第三方音频可视化库，100% 基于 Web Audio API 原生能力（零预算原则）。
