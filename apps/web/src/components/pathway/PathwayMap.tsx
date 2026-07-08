import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  ZoomInIcon,
  ZoomOutIcon,
  Maximize2Icon,
  SparklesIcon,
  CheckCircle2Icon,
  TargetIcon,
  StarIcon,
} from 'lucide-react'
import type { PathwayNode, PathwayPhase } from '../../types/pathway'
import { cn } from '@/lib/utils'

interface PathwayMapProps {
  phases: PathwayPhase[]
  nodes: PathwayNode[]
  onNodeClick?: (node: PathwayNode) => void
  selectedNodeId?: string
}

const PHASE_WIDTH = 300
const NODE_HEIGHT = 90
const NODE_SPACING = 32
const PHASE_SPACING = 80
const PADDING_TOP = 80
const PADDING_LEFT = 50

const MIN_SCALE = 0.4
const MAX_SCALE = 2.5
const SCALE_STEP = 1.15

export default function PathwayMap({
  phases,
  nodes,
  onNodeClick,
  selectedNodeId,
}: PathwayMapProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const svgRef = useRef<SVGSVGElement>(null)
  const [scale, setScale] = useState(1)
  const [viewBox, setViewBox] = useState({ x: 0, y: 0, width: 800, height: 600 })
  const [baseViewBox, setBaseViewBox] = useState({ x: 0, y: 0, width: 800, height: 600 })
  const [isDragging, setIsDragging] = useState(false)
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 })
  const [viewStart, setViewStart] = useState({ x: 0, y: 0 })
  const [hoveredNodeId, setHoveredNodeId] = useState<string | null>(null)

  const nodesByPhase = useMemo(() => {
    const grouped: Record<number, PathwayNode[]> = {}
    phases.forEach((_, idx) => {
      grouped[idx] = []
    })
    nodes.forEach((node) => {
      if (!grouped[node.phase_index]) {
        grouped[node.phase_index] = []
      }
      grouped[node.phase_index].push(node)
    })
    Object.keys(grouped).forEach((key) => {
      grouped[Number(key)].sort((a, b) => a.order - b.order)
    })
    return grouped
  }, [phases, nodes])

  const phaseStats = useMemo(() => {
    const stats: { completed: number; total: number; progress: number }[] = []
    phases.forEach((_, idx) => {
      const phaseNodes = nodesByPhase[idx] || []
      const completed = phaseNodes.filter((n) => n.is_completed).length
      const total = phaseNodes.length
      stats.push({
        completed,
        total,
        progress: total > 0 ? (completed / total) * 100 : 0,
      })
    })
    return stats
  }, [phases, nodesByPhase])

  const nodePositions = useMemo(() => {
    const positions: Record<string, { x: number; y: number }> = {}
    phases.forEach((_, phaseIdx) => {
      const phaseNodes = nodesByPhase[phaseIdx] || []
      const x = PADDING_LEFT + phaseIdx * (PHASE_WIDTH + PHASE_SPACING) + PHASE_WIDTH / 2
      phaseNodes.forEach((node, nodeIdx) => {
        const y = PADDING_TOP + nodeIdx * (NODE_HEIGHT + NODE_SPACING) + NODE_HEIGHT / 2
        positions[node.id] = { x, y }
      })
    })
    return positions
  }, [phases, nodesByPhase])

  const svgSize = useMemo(() => {
    const maxNodesPerPhase = Math.max(...Object.values(nodesByPhase).map((n) => n.length), 1)
    const width =
      PADDING_LEFT * 2 + phases.length * PHASE_WIDTH + (phases.length - 1) * PHASE_SPACING
    const height =
      PADDING_TOP * 2 + maxNodesPerPhase * NODE_HEIGHT + (maxNodesPerPhase - 1) * NODE_SPACING
    return { width: Math.max(width, 600), height: Math.max(height, 500) }
  }, [phases, nodesByPhase])

  useEffect(() => {
    const initial = { x: 0, y: 0, width: svgSize.width, height: svgSize.height }
    setViewBox(initial)
    setBaseViewBox(initial)
  }, [svgSize])

  const applyScale = useCallback(
    (newScale: number, centerX?: number, centerY?: number) => {
      const clampedScale = Math.max(MIN_SCALE, Math.min(MAX_SCALE, newScale))
      if (clampedScale === scale) return

      const svgElement = svgRef.current
      let cx = viewBox.x + viewBox.width / 2
      let cy = viewBox.y + viewBox.height / 2

      if (centerX !== undefined && centerY !== undefined && svgElement) {
        const rect = svgElement.getBoundingClientRect()
        const ratioX = viewBox.width / rect.width
        const ratioY = viewBox.height / rect.height
        cx = viewBox.x + (centerX - rect.left) * ratioX
        cy = viewBox.y + (centerY - rect.top) * ratioY
      }

      const newWidth = baseViewBox.width / clampedScale
      const newHeight = baseViewBox.height / clampedScale
      const newX = cx - newWidth / 2
      const newY = cy - newHeight / 2

      setScale(clampedScale)
      setViewBox({ x: newX, y: newY, width: newWidth, height: newHeight })
    },
    [scale, viewBox, baseViewBox],
  )

  const handleWheel = (e: React.WheelEvent) => {
    e.preventDefault()
    const delta = e.deltaY > 0 ? 1 / SCALE_STEP : SCALE_STEP
    applyScale(scale * delta, e.clientX, e.clientY)
  }

  const handleMouseDown = (e: React.MouseEvent) => {
    if (e.button === 0) {
      setIsDragging(true)
      setDragStart({ x: e.clientX, y: e.clientY })
      setViewStart({ x: viewBox.x, y: viewBox.y })
    }
  }

  const handleMouseMove = (e: React.MouseEvent) => {
    if (isDragging) {
      const svgElement = svgRef.current
      if (!svgElement) return
      const rect = svgElement.getBoundingClientRect()
      const ratioX = viewBox.width / rect.width
      const ratioY = viewBox.height / rect.height
      const dx = (e.clientX - dragStart.x) * ratioX
      const dy = (e.clientY - dragStart.y) * ratioY
      setViewBox((prev) => ({
        ...prev,
        x: viewStart.x - dx,
        y: viewStart.y - dy,
      }))
    }
  }

  const handleMouseUp = () => {
    setIsDragging(false)
  }

  const resetView = () => {
    setScale(1)
    setViewBox({ ...baseViewBox })
  }

  const getNodeStyle = (node: PathwayNode) => {
    if (node.is_completed) return { color: '#10B981', glow: 'rgba(16, 185, 129, 0.4)' }
    if (node.is_current) return { color: '#06B6D4', glow: 'rgba(6, 182, 212, 0.4)' }
    if (node.personalization_tag === 'priority')
      return { color: '#F59E0B', glow: 'rgba(245, 158, 11, 0.4)' }
    return { color: '#64748B', glow: 'rgba(100, 116, 139, 0.2)' }
  }

  const connectionPaths = useMemo(() => {
    const paths: {
      d: string
      isCompleted: boolean
      isCurrent: boolean
      fromId: string
      toId: string
    }[] = []

    phases.forEach((_, phaseIdx) => {
      const currentPhaseNodes = nodesByPhase[phaseIdx] || []
      const nextPhaseNodes = nodesByPhase[phaseIdx + 1] || []

      for (let i = 0; i < currentPhaseNodes.length - 1; i++) {
        const from = nodePositions[currentPhaseNodes[i].id]
        const to = nodePositions[currentPhaseNodes[i + 1].id]
        if (from && to) {
          const isCompleted =
            currentPhaseNodes[i].is_completed && currentPhaseNodes[i + 1].is_completed
          const isCurrent = currentPhaseNodes[i].is_current || currentPhaseNodes[i + 1].is_current
          paths.push({
            d: `M ${from.x} ${from.y + NODE_HEIGHT / 2} L ${to.x} ${to.y - NODE_HEIGHT / 2}`,
            isCompleted,
            isCurrent,
            fromId: currentPhaseNodes[i].id,
            toId: currentPhaseNodes[i + 1].id,
          })
        }
      }

      if (currentPhaseNodes.length > 0 && nextPhaseNodes.length > 0) {
        const fromNode = currentPhaseNodes[currentPhaseNodes.length - 1]
        const toNode = nextPhaseNodes[0]
        const from = nodePositions[fromNode.id]
        const to = nodePositions[toNode.id]
        if (from && to) {
          const midX = (from.x + to.x) / 2
          const isCompleted = fromNode.is_completed
          const isCurrent = fromNode.is_current || toNode.is_current
          paths.push({
            d: `M ${from.x + PHASE_WIDTH / 2 - 20} ${from.y}
                C ${midX} ${from.y}, ${midX} ${to.y}, ${to.x - PHASE_WIDTH / 2 + 20} ${to.y}`,
            isCompleted,
            isCurrent,
            fromId: fromNode.id,
            toId: toNode.id,
          })
        }
      }
    })

    return paths
  }, [phases, nodesByPhase, nodePositions])

  return (
    <div
      ref={containerRef}
      className="relative w-full h-full overflow-hidden rounded-2xl bg-gradient-to-br from-slate-900/50 via-slate-800/30 to-slate-900/50 border border-slate-700/50"
    >
      <div className="absolute inset-0 opacity-30 pointer-events-none">
        <div
          className="absolute inset-0"
          style={{
            backgroundImage: `
              linear-gradient(rgba(56, 189, 248, 0.03) 1px, transparent 1px),
              linear-gradient(90deg, rgba(56, 189, 248, 0.03) 1px, transparent 1px)
            `,
            backgroundSize: '40px 40px',
          }}
        />
      </div>

      <div className="absolute top-3 left-3 w-5 h-5 border-l-2 border-t-2 border-cyan-500/40 z-10 pointer-events-none" />
      <div className="absolute top-3 right-3 w-5 h-5 border-r-2 border-t-2 border-cyan-500/40 z-10 pointer-events-none" />
      <div className="absolute bottom-3 left-3 w-5 h-5 border-l-2 border-b-2 border-cyan-500/40 z-10 pointer-events-none" />
      <div className="absolute bottom-3 right-3 w-5 h-5 border-r-2 border-b-2 border-cyan-500/40 z-10 pointer-events-none" />

      <div className="absolute top-4 right-4 z-10 flex items-center gap-1 p-1 rounded-xl bg-slate-900/80 backdrop-blur-md border border-slate-700/60 shadow-xl">
        <button
          type="button"
          onClick={() => applyScale(scale * SCALE_STEP)}
          disabled={scale >= MAX_SCALE}
          className="flex size-8 items-center justify-center rounded-lg text-slate-400 hover:text-cyan-400 hover:bg-cyan-500/10 disabled:opacity-40 disabled:cursor-not-allowed transition-all duration-200"
          title="放大"
          aria-label="放大"
        >
          <ZoomInIcon className="size-4" />
        </button>
        <button
          type="button"
          onClick={() => applyScale(scale / SCALE_STEP)}
          disabled={scale <= MIN_SCALE}
          className="flex size-8 items-center justify-center rounded-lg text-slate-400 hover:text-cyan-400 hover:bg-cyan-500/10 disabled:opacity-40 disabled:cursor-not-allowed transition-all duration-200"
          title="缩小"
          aria-label="缩小"
        >
          <ZoomOutIcon className="size-4" />
        </button>
        <div className="w-px bg-slate-700/60 my-1.5" />
        <button
          type="button"
          onClick={resetView}
          className="flex size-8 items-center justify-center rounded-lg text-slate-400 hover:text-cyan-400 hover:bg-cyan-500/10 transition-all duration-200"
          title="重置视图"
          aria-label="重置视图"
        >
          <Maximize2Icon className="size-4" />
        </button>
      </div>

      <div className="absolute top-4 left-4 z-10 px-3.5 py-2 rounded-xl bg-slate-900/80 backdrop-blur-md border border-slate-700/60 shadow-xl">
        <div className="flex items-center gap-2.5">
          <div className="relative">
            <div className="w-2 h-2 rounded-full bg-cyan-400 animate-pulse" />
            <div className="absolute inset-0 w-2 h-2 rounded-full bg-cyan-400/50 animate-ping" />
          </div>
          <span className="text-xs font-mono text-cyan-400 font-semibold tracking-wide">
            {Math.round(scale * 100)}%
          </span>
        </div>
      </div>

      <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-10 flex items-center gap-4 px-4 py-2 rounded-full bg-slate-900/80 backdrop-blur-md border border-slate-700/60 shadow-xl">
        <div className="flex items-center gap-1.5">
          <div className="w-2 h-2 rounded-full bg-emerald-500" />
          <span className="text-xs text-slate-400 font-mono">已完成</span>
        </div>
        <div className="flex items-center gap-1.5">
          <div className="w-2 h-2 rounded-full bg-cyan-400 animate-pulse" />
          <span className="text-xs text-slate-400 font-mono">进行中</span>
        </div>
        <div className="flex items-center gap-1.5">
          <div className="w-2 h-2 rounded-full bg-amber-500" />
          <span className="text-xs text-slate-400 font-mono">重点</span>
        </div>
        <div className="w-px h-3 bg-slate-600" />
        <span className="text-xs text-slate-500 font-mono">拖拽 · 缩放</span>
      </div>

      <svg
        ref={svgRef}
        className={cn(
          'w-full h-full transition-colors duration-200',
          isDragging ? 'cursor-grabbing' : 'cursor-grab',
        )}
        viewBox={`${viewBox.x} ${viewBox.y} ${viewBox.width} ${viewBox.height}`}
        onWheel={handleWheel}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseUp}
      >
        <defs>
          <filter id="node-glow" x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur stdDeviation="6" result="coloredBlur" />
            <feMerge>
              <feMergeNode in="coloredBlur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>

          <filter id="soft-glow" x="-100%" y="-100%" width="300%" height="300%">
            <feGaussianBlur stdDeviation="12" result="coloredBlur" />
            <feMerge>
              <feMergeNode in="coloredBlur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>

          <linearGradient id="phase-bg" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="rgba(30, 41, 59, 0.85)" />
            <stop offset="100%" stopColor="rgba(15, 23, 42, 0.75)" />
          </linearGradient>

          <linearGradient id="phase-header" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="rgba(56, 189, 248, 0.1)" />
            <stop offset="50%" stopColor="rgba(56, 189, 248, 0.2)" />
            <stop offset="100%" stopColor="rgba(56, 189, 248, 0.1)" />
          </linearGradient>

          <linearGradient id="node-bg" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="rgba(30, 41, 59, 0.95)" />
            <stop offset="100%" stopColor="rgba(15, 23, 42, 0.9)" />
          </linearGradient>

          <linearGradient id="node-completed-bg" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="rgba(16, 185, 129, 0.12)" />
            <stop offset="100%" stopColor="rgba(16, 185, 129, 0.04)" />
          </linearGradient>

          <linearGradient id="node-current-bg" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="rgba(6, 182, 212, 0.15)" />
            <stop offset="100%" stopColor="rgba(6, 182, 212, 0.06)" />
          </linearGradient>

          <linearGradient id="progress-gradient" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#10B981" />
            <stop offset="100%" stopColor="#34D399" />
          </linearGradient>

          <linearGradient id="connection-glow" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#10B981" stopOpacity="0" />
            <stop offset="50%" stopColor="#10B981" stopOpacity="1" />
            <stop offset="100%" stopColor="#10B981" stopOpacity="0" />
          </linearGradient>
        </defs>

        {connectionPaths.map((path, idx) => {
          const isHighlighted =
            hoveredNodeId && (path.fromId === hoveredNodeId || path.toId === hoveredNodeId)
          return (
            <g key={`conn-${idx}`}>
              <path
                d={path.d}
                fill="none"
                stroke={path.isCompleted ? '#10B981' : path.isCurrent ? '#06B6D4' : '#334155'}
                strokeWidth={isHighlighted ? 4 : path.isCompleted ? 3 : 2}
                strokeDasharray={path.isCompleted ? 'none' : '10,6'}
                strokeLinecap="round"
                opacity={isHighlighted ? 0.8 : path.isCompleted ? 0.5 : 0.4}
                className="transition-all duration-300"
              />
              <path
                d={path.d}
                fill="none"
                stroke={path.isCompleted ? '#10B981' : path.isCurrent ? '#06B6D4' : '#475569'}
                strokeWidth={isHighlighted ? 2 : path.isCompleted ? 1.5 : 1}
                strokeDasharray={path.isCompleted ? 'none' : '10,6'}
                strokeLinecap="round"
                className="transition-all duration-300"
              />
            </g>
          )
        })}

        {phases.map((phase, idx) => {
          const phaseNodes = nodesByPhase[idx] || []
          const stats = phaseStats[idx]
          const phaseHeight =
            phaseNodes.length * NODE_HEIGHT + (phaseNodes.length - 1) * NODE_SPACING
          const x = PADDING_LEFT + idx * (PHASE_WIDTH + PHASE_SPACING)
          const y = PADDING_TOP - 40
          const w = PHASE_WIDTH
          const h = phaseHeight + 70

          return (
            <g key={`phase-${idx}`}>
              <rect
                x={x}
                y={y}
                width={w}
                height={h}
                rx="20"
                fill="url(#phase-bg)"
                stroke="rgba(71, 85, 105, 0.5)"
                strokeWidth="1"
              />

              <rect x={x + 1} y={y} width={w - 2} height="40" rx="20" fill="url(#phase-header)" />
              <rect x={x + 1} y={y + 38} width={w - 2} height="2" fill="rgba(56, 189, 248, 0.2)" />

              <path
                d={`M ${x + 12} ${y + 12} L ${x + 12} ${y} L ${x + 32} ${y}`}
                stroke="#06B6D4"
                strokeWidth="2"
                fill="none"
                opacity="0.6"
              />
              <path
                d={`M ${x + w - 12} ${y + 12} L ${x + w - 12} ${y} L ${x + w - 32} ${y}`}
                stroke="#06B6D4"
                strokeWidth="2"
                fill="none"
                opacity="0.6"
              />

              <text
                x={x + PHASE_WIDTH / 2}
                y={y + 26}
                textAnchor="middle"
                className="fill-slate-100 font-bold"
                style={{ fontSize: '15px' }}
              >
                阶段 {idx + 1}
              </text>

              <text
                x={x + PHASE_WIDTH / 2}
                y={y + 58}
                textAnchor="middle"
                className="fill-cyan-400 font-semibold"
                style={{ fontSize: '13px' }}
              >
                {phase.name}
              </text>

              <g transform={`translate(${x + 20}, ${y + 72})`}>
                <rect
                  x="0"
                  y="0"
                  width={PHASE_WIDTH - 40}
                  height="6"
                  rx="3"
                  fill="rgba(71, 85, 105, 0.5)"
                />
                <rect
                  x="0"
                  y="0"
                  width={((PHASE_WIDTH - 40) * stats.progress) / 100}
                  height="6"
                  rx="3"
                  fill="url(#progress-gradient)"
                  className="transition-all duration-500"
                />
              </g>

              <text
                x={x + 20}
                y={y + 95}
                textAnchor="start"
                className="fill-slate-400"
                style={{ fontSize: '11px', fontFamily: 'monospace' }}
              >
                {phase.duration}
              </text>
              <text
                x={x + PHASE_WIDTH - 20}
                y={y + 95}
                textAnchor="end"
                className="fill-emerald-400 font-medium"
                style={{ fontSize: '11px', fontFamily: 'monospace' }}
              >
                {stats.completed}/{stats.total} 完成
              </text>
            </g>
          )
        })}

        {nodes.map((node) => {
          const pos = nodePositions[node.id]
          if (!pos) return null

          const isSelected = selectedNodeId === node.id
          const isHovered = hoveredNodeId === node.id
          const style = getNodeStyle(node)
          const nodeWidth = PHASE_WIDTH - 40
          const nodeLeft = -nodeWidth / 2

          const bgGradient = node.is_completed
            ? 'url(#node-completed-bg)'
            : node.is_current
              ? 'url(#node-current-bg)'
              : 'url(#node-bg)'

          return (
            <g
              key={node.id}
              transform={`translate(${pos.x}, ${pos.y})`}
              onClick={(e) => {
                e.stopPropagation()
                onNodeClick?.(node)
              }}
              onMouseEnter={() => setHoveredNodeId(node.id)}
              onMouseLeave={() => setHoveredNodeId(null)}
              style={{ cursor: 'pointer' }}
              className="transition-transform duration-200"
            >
              {(isSelected || isHovered) && (
                <rect
                  x={nodeLeft - 4}
                  y={-NODE_HEIGHT / 2 - 4}
                  width={nodeWidth + 8}
                  height={NODE_HEIGHT + 8}
                  rx="14"
                  fill="none"
                  stroke={style.color}
                  strokeWidth="2"
                  opacity="0.5"
                  filter="url(#node-glow)"
                  className="transition-all duration-300"
                />
              )}

              <rect
                x={nodeLeft}
                y={-NODE_HEIGHT / 2}
                width={nodeWidth}
                height={NODE_HEIGHT}
                rx="12"
                fill={bgGradient}
                stroke={
                  isSelected || isHovered
                    ? style.color
                    : node.is_completed
                      ? style.color + '50'
                      : 'rgba(71, 85, 105, 0.6)'
                }
                strokeWidth={isSelected || isHovered ? 2 : 1}
                className="transition-all duration-200"
              />

              <rect
                x={nodeLeft}
                y={-NODE_HEIGHT / 2}
                width="5"
                height={NODE_HEIGHT}
                rx="2.5"
                fill={style.color}
                opacity="0.9"
              />

              <g transform={`translate(${nodeLeft + 16}, -18)`}>
                {node.is_completed && (
                  <div className="flex items-center gap-1">
                    <circle cx="8" cy="8" r="8" fill={style.color} opacity="0.2" />
                    <CheckCircle2Icon style={{ color: style.color }} className="size-4" />
                  </div>
                )}
                {node.is_current && (
                  <g>
                    <circle r="10" fill={style.color} opacity="0.2" className="animate-pulse" />
                    <TargetIcon style={{ color: style.color }} className="size-5" />
                  </g>
                )}
                {node.personalization_tag === 'priority' && !node.is_completed && (
                  <g>
                    <StarIcon style={{ color: style.color }} className="size-5 fill-current" />
                  </g>
                )}
                {!node.is_completed &&
                  !node.is_current &&
                  node.personalization_tag !== 'priority' && (
                    <circle r="6" fill={style.color} opacity="0.6" />
                  )}
              </g>

              <text
                x={nodeLeft + 40}
                y={-14}
                textAnchor="start"
                className={cn(
                  'font-semibold transition-colors duration-200',
                  node.is_completed
                    ? 'fill-emerald-300'
                    : node.is_current
                      ? 'fill-cyan-300'
                      : 'fill-slate-100',
                )}
                style={{ fontSize: '13px' }}
              >
                {node.title.length > 18 ? `${node.title.slice(0, 18)}...` : node.title}
              </text>

              <text
                x={nodeLeft + 16}
                y={10}
                textAnchor="start"
                className="fill-slate-400"
                style={{ fontSize: '11px' }}
              >
                {node.description.length > 30
                  ? `${node.description.slice(0, 30)}...`
                  : node.description}
              </text>

              <g transform={`translate(${nodeLeft + 16}, 24)`}>
                {node.is_completed && (
                  <g transform="translate(0, 0)">
                    <rect
                      x="0"
                      y="0"
                      width="48"
                      height="18"
                      rx="9"
                      fill="rgba(16, 185, 129, 0.15)"
                      stroke="rgba(16, 185, 129, 0.4)"
                      strokeWidth="1"
                    />
                    <text
                      x="24"
                      y="12"
                      textAnchor="middle"
                      className="fill-emerald-400"
                      style={{ fontSize: '10px', fontWeight: '600' }}
                    >
                      已掌握
                    </text>
                  </g>
                )}
                {node.is_current && (
                  <g transform="translate(0, 0)">
                    <rect
                      x="0"
                      y="0"
                      width="48"
                      height="18"
                      rx="9"
                      fill="rgba(6, 182, 212, 0.15)"
                      stroke="rgba(6, 182, 212, 0.4)"
                      strokeWidth="1"
                    />
                    <text
                      x="24"
                      y="12"
                      textAnchor="middle"
                      className="fill-cyan-400"
                      style={{ fontSize: '10px', fontWeight: '600' }}
                    >
                      进行中
                    </text>
                  </g>
                )}
                {node.personalization_tag === 'priority' && !node.is_completed && (
                  <g transform="translate(0, 0)">
                    <rect
                      x="0"
                      y="0"
                      width="48"
                      height="18"
                      rx="9"
                      fill="rgba(245, 158, 11, 0.15)"
                      stroke="rgba(245, 158, 11, 0.4)"
                      strokeWidth="1"
                    />
                    <text
                      x="24"
                      y="12"
                      textAnchor="middle"
                      className="fill-amber-400"
                      style={{ fontSize: '10px', fontWeight: '600' }}
                    >
                      重点
                    </text>
                  </g>
                )}
              </g>

              {node.is_current && (
                <g transform={`translate(${nodeWidth / 2 - 20}, 24)`}>
                  <SparklesIcon className="size-4 text-cyan-400 animate-pulse" />
                </g>
              )}
            </g>
          )
        })}
      </svg>
    </div>
  )
}
