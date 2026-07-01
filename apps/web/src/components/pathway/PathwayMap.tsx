import { useEffect, useMemo, useRef, useState } from 'react'
import type { PathwayNode, PathwayPhase } from '../../types/pathway'

interface PathwayMapProps {
  phases: PathwayPhase[]
  nodes: PathwayNode[]
  onNodeClick?: (node: PathwayNode) => void
  selectedNodeId?: string
}

// SVG 布局常量
const PHASE_WIDTH = 280
const NODE_HEIGHT = 80
const NODE_SPACING = 40
const PHASE_SPACING = 60
const PADDING_TOP = 60
const PADDING_LEFT = 40

export default function PathwayMap({
  phases,
  nodes,
  onNodeClick,
  selectedNodeId,
}: PathwayMapProps) {
  const svgRef = useRef<SVGSVGElement>(null)
  const [scale, setScale] = useState(1)
  const [viewBox, setViewBox] = useState({ x: 0, y: 0, width: 800, height: 600 })
  const [isDragging, setIsDragging] = useState(false)
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 })
  const [viewStart, setViewStart] = useState({ x: 0, y: 0 })

  // 按阶段分组节点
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
    // 按 order 排序
    Object.keys(grouped).forEach((key) => {
      grouped[Number(key)].sort((a, b) => a.order - b.order)
    })
    return grouped
  }, [phases, nodes])

  // 计算每个节点的位置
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

  // 计算 SVG 总尺寸
  const svgSize = useMemo(() => {
    const maxNodesPerPhase = Math.max(...Object.values(nodesByPhase).map((n) => n.length), 1)
    const width =
      PADDING_LEFT * 2 + phases.length * PHASE_WIDTH + (phases.length - 1) * PHASE_SPACING
    const height =
      PADDING_TOP * 2 + maxNodesPerPhase * NODE_HEIGHT + (maxNodesPerPhase - 1) * NODE_SPACING
    return { width: Math.max(width, 600), height: Math.max(height, 400) }
  }, [phases, nodesByPhase])

  // 初始化 viewBox
  useEffect(() => {
    setViewBox({ x: 0, y: 0, width: svgSize.width, height: svgSize.height })
  }, [svgSize])

  // 处理缩放
  const handleWheel = (e: React.WheelEvent) => {
    e.preventDefault()
    const delta = e.deltaY > 0 ? 0.9 : 1.1
    const newScale = Math.max(0.5, Math.min(2, scale * delta))
    setScale(newScale)
  }

  // 处理拖拽平移
  const handleMouseDown = (e: React.MouseEvent) => {
    if (e.button === 0) {
      setIsDragging(true)
      setDragStart({ x: e.clientX, y: e.clientY })
      setViewStart({ x: viewBox.x, y: viewBox.y })
    }
  }

  const handleMouseMove = (e: React.MouseEvent) => {
    if (isDragging) {
      const dx = (e.clientX - dragStart.x) * scale
      const dy = (e.clientY - dragStart.y) * scale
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

  // 获取节点颜色
  const getNodeColor = (node: PathwayNode) => {
    if (node.is_completed) return '#10b981' // 绿色 - 已完成
    if (node.is_current) return '#3b82f6' // 蓝色 - 当前
    if (node.personalization_tag === 'priority') return '#f59e0b' // 橙色 - 优先
    return '#94a3b8' // 灰色 - 未开始
  }

  // 生成连接路径
  const connectionPaths = useMemo(() => {
    const paths: { d: string; isCompleted: boolean }[] = []

    phases.forEach((_, phaseIdx) => {
      const currentPhaseNodes = nodesByPhase[phaseIdx] || []
      const nextPhaseNodes = nodesByPhase[phaseIdx + 1] || []

      // 同一阶段内节点的垂直连接
      for (let i = 0; i < currentPhaseNodes.length - 1; i++) {
        const from = nodePositions[currentPhaseNodes[i].id]
        const to = nodePositions[currentPhaseNodes[i + 1].id]
        if (from && to) {
          const isCompleted =
            currentPhaseNodes[i].is_completed && currentPhaseNodes[i + 1].is_completed
          paths.push({
            d: `M ${from.x} ${from.y + NODE_HEIGHT / 2} L ${to.x} ${to.y - NODE_HEIGHT / 2}`,
            isCompleted,
          })
        }
      }

      // 跨阶段连接（每个阶段最后一个节点连接到下一阶段第一个节点）
      if (currentPhaseNodes.length > 0 && nextPhaseNodes.length > 0) {
        const fromNode = currentPhaseNodes[currentPhaseNodes.length - 1]
        const toNode = nextPhaseNodes[0]
        const from = nodePositions[fromNode.id]
        const to = nodePositions[toNode.id]
        if (from && to) {
          const midX = (from.x + to.x) / 2
          const isCompleted = fromNode.is_completed
          paths.push({
            d: `M ${from.x + PHASE_WIDTH / 2} ${from.y}
                C ${midX} ${from.y}, ${midX} ${to.y}, ${to.x - PHASE_WIDTH / 2} ${to.y}`,
            isCompleted,
          })
        }
      }
    })

    return paths
  }, [phases, nodesByPhase, nodePositions])

  return (
    <div className="relative w-full h-full overflow-hidden bg-slate-50 rounded-lg border border-slate-200">
      {/* 控制栏 */}
      <div className="absolute top-3 right-3 z-10 flex gap-2">
        <button
          type="button"
          onClick={() => setScale((s) => Math.min(2, s * 1.2))}
          className="px-3 py-1.5 bg-white border border-slate-300 rounded-md text-sm font-medium text-slate-700 hover:bg-slate-50 shadow-sm"
        >
          +
        </button>
        <button
          type="button"
          onClick={() => setScale((s) => Math.max(0.5, s / 1.2))}
          className="px-3 py-1.5 bg-white border border-slate-300 rounded-md text-sm font-medium text-slate-700 hover:bg-slate-50 shadow-sm"
        >
          -
        </button>
        <button
          type="button"
          onClick={() => {
            setScale(1)
            setViewBox({ x: 0, y: 0, width: svgSize.width, height: svgSize.height })
          }}
          className="px-3 py-1.5 bg-white border border-slate-300 rounded-md text-sm font-medium text-slate-700 hover:bg-slate-50 shadow-sm"
        >
          重置
        </button>
      </div>

      {/* 缩放提示 */}
      <div className="absolute top-3 left-3 z-10 px-3 py-1.5 bg-white/90 border border-slate-200 rounded-md text-xs text-slate-600 shadow-sm">
        缩放: {Math.round(scale * 100)}% | 拖拽平移 | 滚轮缩放
      </div>

      {/* SVG 画布 */}
      <svg
        ref={svgRef}
        className={`w-full h-full ${isDragging ? 'cursor-grabbing' : 'cursor-grab'}`}
        viewBox={`${viewBox.x} ${viewBox.y} ${viewBox.width} ${viewBox.height}`}
        onWheel={handleWheel}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseUp}
      >
        <defs>
          {/* 节点阴影 */}
          <filter id="node-shadow" x="-20%" y="-20%" width="140%" height="140%">
            <feDropShadow dx="0" dy="2" stdDeviation="3" floodOpacity="0.15" />
          </filter>

          {/* 阶段渐变背景 */}
          <linearGradient id="phase-gradient" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#f8fafc" />
            <stop offset="100%" stopColor="#f1f5f9" />
          </linearGradient>
        </defs>

        {/* 连接线 */}
        {connectionPaths.map((path, idx) => (
          <path
            key={`conn-${idx}`}
            d={path.d}
            fill="none"
            stroke={path.isCompleted ? '#10b981' : '#cbd5e1'}
            strokeWidth="3"
            strokeDasharray={path.isCompleted ? 'none' : '6,4'}
            strokeLinecap="round"
          />
        ))}

        {/* 阶段背景和标题 */}
        {phases.map((phase, idx) => {
          const phaseNodes = nodesByPhase[idx] || []
          const phaseHeight =
            phaseNodes.length * NODE_HEIGHT + (phaseNodes.length - 1) * NODE_SPACING
          const x = PADDING_LEFT + idx * (PHASE_WIDTH + PHASE_SPACING)
          const y = PADDING_TOP - 20

          return (
            <g key={`phase-${idx}`}>
              {/* 阶段背景矩形 */}
              <rect
                x={x}
                y={y}
                width={PHASE_WIDTH}
                height={phaseHeight + 50}
                rx="12"
                fill="url(#phase-gradient)"
                stroke="#e2e8f0"
                strokeWidth="1"
              />
              {/* 阶段标题 */}
              <text
                x={x + PHASE_WIDTH / 2}
                y={y + 24}
                textAnchor="middle"
                className="fill-slate-700 font-semibold text-base"
              >
                阶段 {idx + 1}: {phase.name}
              </text>
              <text
                x={x + PHASE_WIDTH / 2}
                y={y + 42}
                textAnchor="middle"
                className="fill-slate-500 text-xs"
              >
                {phase.duration}
              </text>
            </g>
          )
        })}

        {/* 路径节点 */}
        {nodes.map((node) => {
          const pos = nodePositions[node.id]
          if (!pos) return null

          const isSelected = selectedNodeId === node.id
          const color = getNodeColor(node)

          return (
            <g
              key={node.id}
              transform={`translate(${pos.x}, ${pos.y})`}
              onClick={(e) => {
                e.stopPropagation()
                onNodeClick?.(node)
              }}
              style={{ cursor: 'pointer' }}
            >
              {/* 节点主体 */}
              <rect
                x={-PHASE_WIDTH / 2 + 20}
                y={-NODE_HEIGHT / 2}
                width={PHASE_WIDTH - 40}
                height={NODE_HEIGHT}
                rx="10"
                fill="white"
                stroke={isSelected ? '#3b82f6' : color}
                strokeWidth={isSelected ? 3 : 2}
                filter="url(#node-shadow)"
              />

              {/* 左侧状态条 */}
              <rect
                x={-PHASE_WIDTH / 2 + 20}
                y={-NODE_HEIGHT / 2}
                width="6"
                height={NODE_HEIGHT}
                rx="3"
                fill={color}
              />

              {/* 节点标题 */}
              <text
                x={-PHASE_WIDTH / 2 + 40}
                y={-8}
                textAnchor="start"
                className="fill-slate-800 font-semibold text-sm"
              >
                {node.title}
              </text>

              {/* 节点描述 */}
              <text
                x={-PHASE_WIDTH / 2 + 40}
                y={16}
                textAnchor="start"
                className="fill-slate-500 text-xs"
              >
                {node.description.length > 25
                  ? `${node.description.slice(0, 25)}...`
                  : node.description}
              </text>

              {/* 状态图标 */}
              {node.is_completed && (
                <text
                  x={PHASE_WIDTH / 2 - 35}
                  y={5}
                  textAnchor="end"
                  className="fill-emerald-500 text-lg"
                >
                  ✓
                </text>
              )}
              {node.is_current && (
                <circle
                  cx={PHASE_WIDTH / 2 - 35}
                  cy={0}
                  r="6"
                  fill="#3b82f6"
                  className="animate-pulse"
                />
              )}
              {node.personalization_tag === 'priority' && !node.is_completed && (
                <text
                  x={PHASE_WIDTH / 2 - 35}
                  y={5}
                  textAnchor="end"
                  className="fill-amber-500 text-sm"
                >
                  ★
                </text>
              )}
            </g>
          )
        })}
      </svg>
    </div>
  )
}
