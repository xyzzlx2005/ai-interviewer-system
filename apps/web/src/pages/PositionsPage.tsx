/**
 * 岗位选择页（/positions）— Task 10.9
 *
 * 职责：
 *  - 进入页面调用 GET /api/positions 加载岗位列表
 *  - 分类筛选调用 GET /api/positions?category={category}（「全部」不传 category）
 *  - 点击「开始面试」调用 POST /api/interview/sessions 创建会话
 *  - 创建成功跳转 /interview/{session_id}，并通过路由 state 携带第一题数据
 *  - 错误经 ApiError 归一化后以 Toast 提示（401 由全局监听器自动跳登录）
 *
 * 契约对齐（openapi.yaml）：
 *  - GET  /api/positions            → PositionItem[]
 *  - POST /api/interview/sessions   → SessionResponse（含 session_id 与 current_question）
 *
 * 视觉优化：页面标题区域增加品牌渐变装饰条，整体布局增加层次感。
 */
import { useCallback, useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { toast } from 'sonner'
import { Briefcase } from 'lucide-react'

import {
  PressureController,
  type PressureLevel as UiPressureLevel,
} from '@/components/interview/PressureController'
import { PositionList } from '@/components/positions/PositionList'
import { uiToApiPressureLevel } from '@/lib/pressure-level'
import { ApiError } from '@/services/api'
import { createSession } from '@/services/interviewService'
import { getPositions } from '@/services/positionService'
import type { PositionCategory, PositionItem } from '@/types/position'

export function PositionsPage() {
  const navigate = useNavigate()
  const [positions, setPositions] = useState<PositionItem[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [category, setCategory] = useState<PositionCategory>('全部')
  const [creatingId, setCreatingId] = useState<number | null>(null)
  const [pressureLevel, setPressureLevel] = useState<UiPressureLevel>('mid')

  /** 加载岗位列表；「全部」不传 category，其余按分类筛选 */
  const loadPositions = useCallback(async (cat: PositionCategory) => {
    setLoading(true)
    setError(null)
    try {
      const params = cat === '全部' ? undefined : { category: cat }
      const data = await getPositions(params)
      setPositions(data)
    } catch (err) {
      setError(err instanceof ApiError ? err.message : '加载岗位失败，请稍后重试')
    } finally {
      setLoading(false)
    }
  }, [])

  // 分类变化时重新加载
  useEffect(() => {
    void loadPositions(category)
  }, [category, loadPositions])

  /** 创建面试会话并跳转，携带第一题供面试页消费 */
  const handleStart = useCallback(
    async (position: PositionItem) => {
      setCreatingId(position.id)
      const toastId = toast.loading('正在创建面试会话...')
      try {
        const res = await createSession({
          position_id: position.id,
          pressure_level: uiToApiPressureLevel(pressureLevel),
        })
        toast.success('面试会话已创建', { id: toastId })
        navigate(`/interview/${res.session_id}`, {
          state: {
            current_question: res.current_question,
            greeting_audio_url: res.greeting_audio_url,
            greeting_text: res.greeting_text,
          },
        })
      } catch (err) {
        const message = err instanceof ApiError ? err.message : '创建面试失败，请稍后重试'
        toast.error(message, { id: toastId, duration: 5000 })
      } finally {
        setCreatingId(null)
      }
    },
    [navigate, pressureLevel],
  )

  // 页面整体状态语义：loading / error / success
  const pageState = error ? 'error' : loading ? 'loading' : 'success'

  return (
    <div
      className="flex flex-col gap-6 animate-fade-in"
      data-page="positions"
      data-role="list-page"
      data-state={pageState}
    >
      {/* 页面标题区域 */}
      <div
        className="relative overflow-hidden rounded-xl border border-border/60 bg-card p-6 shadow-sm"
        data-zone="page-header"
        data-purpose="positions-title"
      >
        {/* 装饰性渐变 */}
        <div
          className="pointer-events-none absolute -top-8 -right-8 size-40 rounded-full bg-brand-gradient opacity-[0.08] blur-2xl"
          aria-hidden="true"
        />
        <div className="relative z-10 flex flex-col gap-5">
          <div className="flex items-start gap-4">
            <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-brand-gradient shadow-md shadow-accent/20">
              <Briefcase className="size-5 text-white" aria-hidden="true" />
            </div>
            <div className="flex flex-col gap-1">
              <h1 className="text-2xl font-semibold tracking-tight" data-role="page-title">
                岗位选择
              </h1>
              <p className="text-sm text-muted-foreground">选择目标岗位，开启模拟面试训练</p>
            </div>
          </div>

          {/* 压力等级选择 */}
          <div className="max-w-md">
            <PressureController currentLevel={pressureLevel} onLevelChange={setPressureLevel} />
          </div>
        </div>
      </div>

      <PositionList
        positions={positions}
        loading={loading}
        error={error}
        category={category}
        onCategoryChange={setCategory}
        onStart={handleStart}
        creatingId={creatingId}
        onRetry={() => void loadPositions(category)}
      />
    </div>
  )
}
