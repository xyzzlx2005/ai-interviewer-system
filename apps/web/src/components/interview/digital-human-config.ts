/**
 * 数字人面试官动画配置（设计规范 §4.5 状态机矩阵 / §5.3 / §5.4 真源）
 *
 * 职责：集中定义数字人 5 态状态机视觉参数与音频频谱分析参数，供 DigitalHuman 组件、
 * InterviewPage 状态机控制器与 useAudioAnalyser Hook 消费。参数化便于二期调优，
 * 避免魔法数字散落。
 *
 * 契约对齐：avatar_state 枚举（说话/思考/静止）由后端下发，前端通过
 * AVATAR_STATE_MAP 映射为组件内部 DigitalHumanStatus。listening/ended 在后端
 * 未下发时由前端状态机推断（如音频播放结束 → thinking、面试结束 → ended）。
 *
 * 5 态状态机（与 spec.md §4.5 / ai-native-ui-protocol.md §3.2 一致）：
 * | 状态       | 色值     | 头像动效                     |
 * |-----------|----------|------------------------------|
 * | idle      | #22D3EE  | 静止 + 呼吸灯（opacity 缓慢交替）|
 * | listening | #34D399  | 头部前倾 rotateX(5deg)        |
 * | thinking  | #FBBF24  | 加载旋转 ±2° + opacity 0.85   |
 * | speaking  | #F472B6  | 唇部缩放 scaleY(rms) RMS 驱动  |
 * | ended     | #94A3B8  | 静止 + 灰度 grayscale(100%)   |
 */

/** 数字人组件内部状态（5 态完整状态机，与后端中文枚举解耦，便于动画逻辑表达） */
export type DigitalHumanStatus = 'idle' | 'listening' | 'thinking' | 'speaking' | 'ended'

/**
 * 后端 avatar_state（中文枚举）→ 前端组件状态映射（设计规范 §5.2）
 *
 * 当前后端契约仅下发「说话/思考/静止」3 态；「倾听/结束」为前端预留映射，
 * 待后端扩展后可直接消费，无需改动调用方。
 */
export const AVATAR_STATE_MAP: Record<string, DigitalHumanStatus> = {
  说话: 'speaking',
  思考: 'thinking',
  静止: 'idle',
  // 预留扩展：后端未下发时由前端状态机推断
  倾听: 'listening',
  结束: 'ended',
}

/**
 * 5 态状态语义色（与 spec.md §1.1、StatusIndicator COLOR_BIND_JSON 一致）。
 * 用于机器可读的 data-state-colors 属性与状态指示器颜色绑定。
 */
export const STATUS_COLORS: Record<DigitalHumanStatus, string> = {
  idle: '#22D3EE',
  listening: '#34D399',
  thinking: '#FBBF24',
  speaking: '#F472B6',
  ended: '#94A3B8',
}

/**
 * 5 态动效参数（设计规范 §4.5 状态机矩阵 + ai-native-ui-protocol.md §3.2）。
 * 集中管理状态切换过渡、呼吸灯、前倾、灰度等参数，便于二期调优。
 */
export const AVATAR_EFFECT_CONFIG = {
  /** 状态切换全局过渡时长（spec.md §三：200ms，状态-UI 联动矩阵） */
  transitionDurationMs: 200,
  /** 状态切换缓动函数（ease-out-quart，impeccable 设计原则：动效传达状态） */
  transitionTiming: 'cubic-bezier(0.25, 1, 0.5, 1)',
  /** idle 态呼吸灯周期（spec.md §4.5：2s ease-in-out infinite alternate） */
  idleBreathDurationMs: 2000,
  /** idle 态呼吸灯最小透明度（spec.md §4.5：opacity 0.8↔1.0） */
  idleBreathOpacityMin: 0.8,
  /** idle 态呼吸灯最大透明度 */
  idleBreathOpacityMax: 1.0,
  /** listening 态头部前倾角度（spec.md §4.5：rotateX(5deg)） */
  listeningTiltDeg: 5,
  /** ended 态灰度滤镜（spec.md §4.5：grayscale(100%)） */
  endedGrayscale: '100%',
  /** ended 态透明度（spec.md §4.5：opacity 0.6） */
  endedOpacity: 0.6,
} as const

/** 数字人面试官静态头像（统一形象，通过 CSS 动效表达状态） */
export const AVATAR_SOURCES: Record<DigitalHumanStatus, string> = {
  idle: '/avatar/interviewer.svg',
  listening: '/avatar/interviewer.svg',
  thinking: '/avatar/interviewer.svg',
  speaking: '/avatar/interviewer.svg',
  ended: '/avatar/interviewer.svg',
}

/** 数字人动画参数（设计规范 §5.3） */
export const DIGITAL_HUMAN_CONFIG = {
  /** 渲染尺寸（桌面端 px，对应 Tailwind size-64） */
  size: 256,
  /** 渲染尺寸（移动端 px，对应 Tailwind size-48） */
  sizeMobile: 192,

  /** 说话态：RMS 驱动整体 scaleY 缩放（MVP 方案，不做独立唇部分层） */
  speaking: {
    /** 静音时 scaleY */
    scaleMin: 1.0,
    /** 峰值音量时 scaleY */
    scaleMax: 1.2,
    /** scaleMax - scaleMin */
    scaleRange: 0.2,
    /** 缩放过渡（接近实时，避免卡顿） */
    transitionMs: 60,
    /** RMS 时域平滑系数（0-1，越大越平滑） */
    smoothing: 0.3,
  },

  /** 思考态：轻微摆动 + 灰度 */
  thinking: {
    /** 摆动角度 ±2° */
    swayDeg: 2,
    /** 摆动周期 */
    swayPeriodMs: 2400,
    /** 透明度 */
    opacity: 0.85,
    /** 灰度滤镜 */
    grayscale: '20%',
    /** 状态切换过渡 */
    transitionMs: 300,
  },

  /** 静止态：呼吸灯效果（spec.md §4.5：opacity 0.8↔1.0 缓慢交替 + 青色光晕） */
  idle: {
    scale: 1.0,
    /** 呼吸灯最小透明度 */
    breathOpacityMin: 0.8,
    /** 呼吸灯最大透明度 */
    breathOpacityMax: 1.0,
    /** 呼吸灯周期（ms） */
    breathPeriodMs: 2000,
    opacity: 1.0,
    /** 眨眼间隔 */
    blinkIntervalMs: 4000,
    blinkDurationMs: 150,
  },

  /** 倾听态：头部前倾（spec.md §4.5：transform: rotateX(5deg)） */
  listening: {
    /** 前倾角度（deg） */
    tiltDeg: 5,
    /** 状态切换过渡（ms） */
    transitionMs: 200,
    /** 倾听态眨眼间隔稍短（更生动） */
    blinkIntervalMs: 3000,
  },

  /** 结束态：灰度效果（spec.md §4.5：filter: grayscale(100%) + opacity 0.6） */
  ended: {
    grayscale: '100%',
    opacity: 0.6,
  },

  /** 状态切换全局过渡（表情 SVG 交叉淡入淡出） */
  stateTransitionMs: 300,

  /** 眨眼动画配置（Opt-5） */
  blink: {
    /** 闭眼持续时间（ms） */
    closeDurationMs: 120,
    /** 随机偏移（±ms，避免机械感） */
    randomOffsetMs: 1500,
  },
} as const

/** 音频频谱分析参数（设计规范 §5.4） */
export const AUDIO_ANALYSER_CONFIG = {
  /** FFT 大小（spec.md 规定 256） */
  fftSize: 256,
  /** 频率分箱数 = fftSize / 2 */
  frequencyBinCount: 128,
  /** 频谱平滑 */
  smoothingTimeConstant: 0.6,
  /** RMS 时域平滑系数 */
  rmsSmoothing: 0.3,
  /**
   * RMS 计算频段范围：仅取低中频段（人声主要分布 85Hz-3.4kHz）。
   * 对 dataArray[0..64]（约覆盖 0-5.4kHz @ 44.1kHz 采样率）求平方和均值的开方。
   */
  rmsRangeStart: 0,
  rmsRangeEnd: 64,
  /** RMS 归一化经验中值（用于映射到 0-1） */
  rmsNormalizeFactor: 128,
  /** requestAnimationFrame 自然帧率 */
  targetFps: 60,
} as const

/**
 * 将 RMS（0-255）映射为说话态 scaleY（scaleMin - scaleMax）。
 * 设计规范 §5.4 rmsToScale 公式。
 */
export function rmsToScale(rms: number): number {
  const normalized = Math.min(rms / AUDIO_ANALYSER_CONFIG.rmsNormalizeFactor, 1)
  const { scaleMin, scaleRange } = DIGITAL_HUMAN_CONFIG.speaking
  return scaleMin + normalized * scaleRange
}

/**
 * 对频谱分箱数据计算 RMS（仅取人声低中频段）。
 * 设计规范 §5.4 computeRMS 公式。
 */
export function computeRMS(
  dataArray: Uint8Array,
  config: { rmsRangeStart: number; rmsRangeEnd: number } = AUDIO_ANALYSER_CONFIG,
): number {
  let sum = 0
  const start = config.rmsRangeStart
  const end = Math.min(config.rmsRangeEnd, dataArray.length)
  for (let i = start; i < end; i++) {
    sum += dataArray[i] * dataArray[i]
  }
  return Math.sqrt(sum / Math.max(end - start, 1)) // 0-255
}
