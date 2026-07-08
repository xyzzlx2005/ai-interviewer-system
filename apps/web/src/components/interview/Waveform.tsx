/**
 * Waveform — 波形动画组件(AI 原生界面协议 §2.6 / §5.3 真源)
 *
 * 职责:
 *  - 基于 Canvas + requestAnimationFrame 实现三种波形形态:
 *    · idle-wave:      低幅度平缓正弦波(青色 #22D3EE,呼吸感)
 *    · recording-wave: 高幅度随机柱状图(绿色 #34D399,模拟收音)
 *    · playing-wave:   中等幅度规律波动(粉色 #F472B6,模拟播报)
 *    · silent:         不绘制(清空 canvas,用于 thinking/ended 态)
 *  - 机器可读语义属性:
 *    · data-role="waveform-canvas"
 *    · data-bind-state="true"
 *    · data-wave-types="idle,recording,playing"
 *    · data-state-wave-map='{"idle":"idle-wave","listening":"recording-wave","speaking":"playing-wave"}'
 *    · data-state(当前波形类型)
 *
 * 数据来源:
 *  - type: WaveformType(由父组件根据 avatarState 映射)
 *
 * 性能保障:
 *  - 组件卸载时取消 requestAnimationFrame,避免内存泄漏
 *  - 使用 ResizeObserver 响应容器尺寸变化,canvas 宽度自适应
 *  - 使用 setTransform 替代 scale,避免 DPR 缩放累积
 *
 * 可访问性:
 *  - aria-hidden="true"(装饰性元素,不参与无障碍树)
 *
 * 契约对齐:
 *  - 状态色与 spec.md §1.1 状态语义色、index.css --status-* 变量一致
 */
import { useEffect, useRef } from 'react'

import { cn } from '@/lib/utils'

export type WaveformType = 'idle' | 'recording' | 'playing' | 'silent'

export interface WaveformProps {
  /** 波形类型 */
  type: WaveformType
  /** 宽度(默认 100%,支持数字 px 或字符串 CSS 值) */
  width?: number | string
  /** 高度(默认 40px) */
  height?: number
  /** 自定义类名 */
  className?: string
}

/** 波形颜色映射(与 spec.md §1.1 状态语义色一致) */
const WAVE_COLORS: Record<Exclude<WaveformType, 'silent'>, string> = {
  idle: '#22D3EE',
  recording: '#34D399',
  playing: '#F472B6',
}

/** 机器可读:状态到波形类型的 JSON 映射(单引号包裹 JSON 字符串) */
const STATE_WAVE_MAP_JSON =
  '{"idle":"idle-wave","listening":"recording-wave","speaking":"playing-wave"}'

/**
 * 绘制 idle 波形:低频平缓正弦波(青色霓虹发光,缓慢移动)。
 * 呼吸感:amplitude 随时间轻微起伏 + 渐变发光效果。
 */
function drawIdleWave(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  phase: number,
  color: string,
): void {
  const amplitude = height * 0.15 + Math.sin(phase * 0.5) * height * 0.03
  const frequency = 2.5

  // 外层发光(模糊大,强度低)
  ctx.beginPath()
  ctx.strokeStyle = color
  ctx.lineWidth = 4
  ctx.shadowColor = color
  ctx.shadowBlur = 12
  ctx.globalAlpha = 0.4
  for (let x = 0; x <= width; x += 1) {
    const y = height / 2 + Math.sin((x / width) * Math.PI * 2 * frequency + phase) * amplitude
    if (x === 0) ctx.moveTo(x, y)
    else ctx.lineTo(x, y)
  }
  ctx.stroke()

  // 中层发光
  ctx.beginPath()
  ctx.lineWidth = 2
  ctx.shadowBlur = 8
  ctx.globalAlpha = 0.7
  for (let x = 0; x <= width; x += 1) {
    const y = height / 2 + Math.sin((x / width) * Math.PI * 2 * frequency + phase) * amplitude
    if (x === 0) ctx.moveTo(x, y)
    else ctx.lineTo(x, y)
  }
  ctx.stroke()

  // 核心亮线
  ctx.beginPath()
  ctx.lineWidth = 1.5
  ctx.shadowBlur = 4
  ctx.globalAlpha = 1
  ctx.strokeStyle = '#ffffff'
  for (let x = 0; x <= width; x += 1) {
    const y = height / 2 + Math.sin((x / width) * Math.PI * 2 * frequency + phase) * amplitude
    if (x === 0) ctx.moveTo(x, y)
    else ctx.lineTo(x, y)
  }
  ctx.stroke()

  ctx.globalAlpha = 1
  ctx.shadowBlur = 0
}

/**
 * 绘制 recording 波形:高幅度随机柱状图(绿色霓虹发光,快速跳动)。
 * 使用多频正弦叠加生成伪随机但平滑的高度,模拟真实收音电平 + 渐变发光。
 */
function drawRecordingWave(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  phase: number,
  color: string,
): void {
  const barCount = 32
  const barWidth = width / barCount
  const barGap = 2

  // 外层发光层
  ctx.fillStyle = color
  ctx.shadowColor = color
  ctx.shadowBlur = 10
  ctx.globalAlpha = 0.3
  for (let i = 0; i < barCount; i++) {
    const seed = i * 0.3 + phase
    const noise = (Math.sin(seed) + Math.sin(seed * 2.7) + Math.sin(seed * 5.3)) / 3
    const amplitude = height * 0.4 * (0.4 + Math.abs(noise) * 0.6)
    const barH = Math.max(3, amplitude)
    const x = i * barWidth + barGap / 2
    const y = (height - barH) / 2
    ctx.fillRect(x - 1, y - 1, Math.max(1, barWidth - barGap) + 2, barH + 2)
  }

  // 中层发光
  ctx.shadowBlur = 6
  ctx.globalAlpha = 0.6
  for (let i = 0; i < barCount; i++) {
    const seed = i * 0.3 + phase
    const noise = (Math.sin(seed) + Math.sin(seed * 2.7) + Math.sin(seed * 5.3)) / 3
    const amplitude = height * 0.4 * (0.4 + Math.abs(noise) * 0.6)
    const barH = Math.max(2, amplitude)
    const x = i * barWidth + barGap / 2
    const y = (height - barH) / 2
    ctx.fillRect(x, y, Math.max(1, barWidth - barGap), barH)
  }

  // 核心高亮层(白色渐变顶部)
  ctx.shadowBlur = 2
  ctx.globalAlpha = 1
  const gradient = ctx.createLinearGradient(0, 0, 0, height)
  gradient.addColorStop(0, '#ffffff')
  gradient.addColorStop(0.3, color)
  gradient.addColorStop(1, color)
  ctx.fillStyle = gradient
  for (let i = 0; i < barCount; i++) {
    const seed = i * 0.3 + phase
    const noise = (Math.sin(seed) + Math.sin(seed * 2.7) + Math.sin(seed * 5.3)) / 3
    const amplitude = height * 0.4 * (0.4 + Math.abs(noise) * 0.6)
    const barH = Math.max(2, amplitude)
    const x = i * barWidth + barGap / 2
    const y = (height - barH) / 2
    ctx.fillRect(x, y, Math.max(1, barWidth - barGap), barH)
  }

  ctx.globalAlpha = 1
  ctx.shadowBlur = 0
}

/**
 * 绘制 playing 波形:中等幅度规律波动(粉色霓虹发光,频谱柱状图)。
 * 中间高两边低的频谱形状 + 正弦调制 + 渐变发光效果。
 */
function drawPlayingWave(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  phase: number,
  color: string,
): void {
  const barCount = 40
  const barWidth = width / barCount
  const barGap = 1.5

  // 外层发光层
  ctx.fillStyle = color
  ctx.shadowColor = color
  ctx.shadowBlur = 12
  ctx.globalAlpha = 0.25
  for (let i = 0; i < barCount; i++) {
    const centerWeight = 1 - Math.abs((i / barCount - 0.5) * 2)
    const wave = Math.sin(i * 0.5 + phase * 2) * 0.5 + 0.5
    const amplitude = height * 0.35 * centerWeight * (0.5 + wave * 0.5)
    const barH = Math.max(3, amplitude)
    const x = i * barWidth + barGap / 2
    const y = (height - barH) / 2
    ctx.fillRect(x - 1, y - 1, Math.max(1, barWidth - barGap) + 2, barH + 2)
  }

  // 中层发光
  ctx.shadowBlur = 6
  ctx.globalAlpha = 0.5
  for (let i = 0; i < barCount; i++) {
    const centerWeight = 1 - Math.abs((i / barCount - 0.5) * 2)
    const wave = Math.sin(i * 0.5 + phase * 2) * 0.5 + 0.5
    const amplitude = height * 0.35 * centerWeight * (0.5 + wave * 0.5)
    const barH = Math.max(2, amplitude)
    const x = i * barWidth + barGap / 2
    const y = (height - barH) / 2
    ctx.fillRect(x, y, Math.max(1, barWidth - barGap), barH)
  }

  // 核心高亮层(渐变)
  ctx.shadowBlur = 2
  ctx.globalAlpha = 1
  const gradient = ctx.createLinearGradient(0, 0, 0, height)
  gradient.addColorStop(0, '#ffffff')
  gradient.addColorStop(0.25, color)
  gradient.addColorStop(1, color)
  ctx.fillStyle = gradient
  for (let i = 0; i < barCount; i++) {
    const centerWeight = 1 - Math.abs((i / barCount - 0.5) * 2)
    const wave = Math.sin(i * 0.5 + phase * 2) * 0.5 + 0.5
    const amplitude = height * 0.35 * centerWeight * (0.5 + wave * 0.5)
    const barH = Math.max(2, amplitude)
    const x = i * barWidth + barGap / 2
    const y = (height - barH) / 2
    ctx.fillRect(x, y, Math.max(1, barWidth - barGap), barH)
  }

  ctx.globalAlpha = 1
  ctx.shadowBlur = 0
}

export function Waveform({ type, width = '100%', height = 40, className }: WaveformProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const animationRef = useRef<number | null>(null)
  const phaseRef = useRef(0)
  const wrapperRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return

    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const wrapper = wrapperRef.current ?? canvas.parentElement

    /**
     * 设置 canvas 实际像素尺寸(考虑 devicePixelRatio,保证高清渲染)。
     * 使用 setTransform 替代 scale,避免多次调用导致缩放累积。
     * 增加最小/最大尺寸保护,避免初始布局时尺寸为 0 或异常大。
     */
    const setupCanvas = () => {
      const dpr = window.devicePixelRatio || 1
      const rect = canvas.getBoundingClientRect()
      // 优先使用 CSS 计算尺寸，fallback 到父容器宽度，确保初始渲染有合理尺寸
      let cssWidth = rect.width
      let cssHeight = rect.height
      if ((cssWidth < 2 || cssHeight < 2) && wrapper) {
        const wrapperRect = wrapper.getBoundingClientRect()
        cssWidth = wrapperRect.width || 100
        cssHeight = wrapperRect.height || 32
      }
      // 安全限制:最小 2px，最大宽度 1024px CSS 像素，最大高度 256px
      const safeWidth = Math.min(Math.max(2, cssWidth), 1024)
      const safeHeight = Math.min(Math.max(2, cssHeight), 256)
      canvas.width = Math.floor(safeWidth * dpr)
      canvas.height = Math.floor(safeHeight * dpr)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    }

    // 首次初始化 + 下一帧再确认（确保布局完成后尺寸正确）
    setupCanvas()
    const initTimer = requestAnimationFrame(() => {
      setupCanvas()
    })

    // 监听父容器尺寸变化,自适应重绘（父容器尺寸变化比 canvas 自身更可靠）
    const resizeObserver = new ResizeObserver(() => {
      setupCanvas()
    })
    if (wrapper) {
      resizeObserver.observe(wrapper)
    } else {
      resizeObserver.observe(canvas)
    }

    // silent 态:清空 canvas,不启动动画循环
    if (type === 'silent') {
      const dpr = window.devicePixelRatio || 1
      ctx.clearRect(0, 0, canvas.width / dpr, canvas.height / dpr)
      return () => {
        cancelAnimationFrame(initTimer)
        resizeObserver.disconnect()
      }
    }

    const color = WAVE_COLORS[type]
    const dpr = window.devicePixelRatio || 1

    const render = () => {
      const w = canvas.width / dpr
      const h = canvas.height / dpr
      if (w < 2 || h < 2) {
        animationRef.current = requestAnimationFrame(render)
        return
      }
      ctx.clearRect(0, 0, w, h)
      ctx.shadowBlur = 0

      phaseRef.current += 0.04

      if (type === 'idle') {
        drawIdleWave(ctx, w, h, phaseRef.current, color)
      } else if (type === 'recording') {
        drawRecordingWave(ctx, w, h, phaseRef.current, color)
      } else if (type === 'playing') {
        drawPlayingWave(ctx, w, h, phaseRef.current, color)
      }

      animationRef.current = requestAnimationFrame(render)
    }

    render()

    return () => {
      cancelAnimationFrame(initTimer)
      if (animationRef.current !== null) {
        cancelAnimationFrame(animationRef.current)
        animationRef.current = null
      }
      resizeObserver.disconnect()
    }
  }, [type])

  return (
    <div ref={wrapperRef} className={cn('relative', className)} style={{ width, height }}>
      <canvas
        ref={canvasRef}
        data-role="waveform-canvas"
        data-bind-state="true"
        data-wave-types="idle,recording,playing"
        data-state-wave-map={STATE_WAVE_MAP_JSON}
        data-state={type}
        aria-hidden="true"
        className="block size-full"
      />
    </div>
  )
}
