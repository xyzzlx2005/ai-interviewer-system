/**
 * 模拟面试页（/interview/:id）— 面试流程 controller（设计规范 §4.5 状态机矩阵真源）
 *
 * 职责：
 *  - 加载会话信息（getSession：position_title + status）
 *  - 首题来源：优先路由 state（岗位页 createSession 携带 currentQuestion），
 *    因契约 SessionDetail 不含 current_question，刷新进行中会话无法恢复（→ interrupted）
 *  - 5 态状态机：loading → interviewing（idle/speaking/thinking/listening）→ ended → result
 *  - 状态推断：优先使用后端 question.avatar_state 字段（AVATAR_STATE_MAP 映射），
 *    降级使用 audio_url 推断（TTS 降级时 audio_url 空 → thinking）
 *  - 提交回答（nextQuestion）：展示得分 + 下一题；is_finished 自动 endSession
 *  - 手动结束（AlertDialog 确认 → endSession）：ended 态视觉反馈后跳转结果页
 *  - 全双工打断预留：handleUserInterrupt（当前无麦克风采集，listening 态预留）
 *  - 降级：TTS 降级（audio_url 空）→ 数字人 thinking 态，题目文本正常展示（用户透明）
 *
 * 保留功能（来自原组件）：
 *  - 首题懒初始化（仅读路由 state 一次，useRef + useState 避免 effect 反复触发）
 *  - 已结束会话直接展示结果（final_score 非 null）
 *  - final_score === null → error（避免误导性 0 分）
 *  - 刷新进行中会话 → interrupted（契约无法恢复当前题目）
 *  - is_finished 自动 endSession
 *  - mountedRef 防卸载后 setState
 *  - TTS 降级用户透明
 *  - 所有 API 调用一致（createSession/getSession/nextQuestion/endSession）
 *
 * 性能规则（vercel-react-best-practices）：
 *  - rerender-derived-state-no-effect：状态推断在渲染期间派生（inferAvatarStatus）
 *  - rerender-functional-setstate：函数式 setState 保持稳定回调
 *  - rerender-dependencies：effects 使用原始类型依赖（id/retry）
 *  - rendering-conditional-render：三元运算符而非 &&
 *
 * 契约对齐：
 *  - GET /api/interview/sessions/{id} → SessionDetail
 *  - POST /api/interview/next_question { session_id, question_id, answer } → NextQuestionResponse
 *  - POST /api/interview/sessions/{id}/end → EndSessionResponse
 *  - audio_url 直接消费 QuestionWithAudio.audio_url（后端已生成，不重复调 generateTTS）
 */
import { useEffect, useRef, useState } from 'react'
import { useLocation, useNavigate, useParams } from 'react-router-dom'
import { toast } from 'sonner'
import { AlertCircleIcon, ArrowLeftIcon, RefreshCwIcon } from 'lucide-react'

import { InterviewResult } from '@/components/interview/InterviewResult'
import { InterviewRoom } from '@/components/interview/InterviewRoom'
import { AVATAR_EFFECT_CONFIG, AVATAR_STATE_MAP } from '@/components/interview/digital-human-config'
import type { DigitalHumanStatus } from '@/components/interview/digital-human-config'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { endSession, getSession, nextQuestion } from '@/services/interviewService'
import type { EndSessionResponse, QuestionWithAudio, SessionDetail } from '@/types/interview'

/** 页面状态机 */
type PageState = 'loading' | 'interviewing' | 'result' | 'error' | 'interrupted'

/**
 * 根据题目推断数字人状态（设计规范 §4.5 状态机矩阵）。
 *
 * 推断优先级：
 *  1. 优先使用后端 avatar_state 字段（AVATAR_STATE_MAP 映射，契约对齐）
 *  2. 降级：根据 audio_url 推断（TTS 降级时 audio_url 空 → thinking）
 *
 * 性能规则：纯函数，在渲染期间派生状态，无需 useEffect（rerender-derived-state-no-effect）。
 */
function inferAvatarStatus(question: QuestionWithAudio): DigitalHumanStatus {
  // 优先使用后端 avatar_state 字段（契约对齐）
  const mapped = AVATAR_STATE_MAP[question.avatar_state]
  if (mapped) return mapped
  // 降级：根据 audio_url 推断（TTS 降级 → thinking，用户透明）
  return question.audio_url ? 'speaking' : 'thinking'
}

/** 类型守卫：判断路由 state 中的题目对象是否符合 QuestionWithAudio 契约 */
function isQuestionWithAudio(value: unknown): value is QuestionWithAudio {
  if (typeof value !== 'object' || value === null) return false
  const v = value as Record<string, unknown>
  return (
    typeof v.question_id === 'number' &&
    typeof v.question_text === 'string' &&
    typeof v.audio_url === 'string'
  )
}

/** 从路由 state 读取首题（兼容驼峰/蛇形键名） */
function readInitialQuestion(state: unknown): QuestionWithAudio | null {
  if (typeof state !== 'object' || state === null) return null
  const s = state as Record<string, unknown>
  const candidate = s.currentQuestion ?? s.current_question
  return isQuestionWithAudio(candidate) ? candidate : null
}

/** ended 态视觉反馈时长（4 × 状态切换过渡，让用户感知灰度效果后跳转） */
const ENDED_FEEDBACK_DURATION_MS = AVATAR_EFFECT_CONFIG.transitionDurationMs * 4

export function InterviewPage() {
  const { id } = useParams<{ id: string }>()
  const location = useLocation()
  const navigate = useNavigate()

  // 首题懒初始化（仅首次渲染读取路由 state，避免 effect 反复触发）
  const [initialQuestion] = useState<QuestionWithAudio | null>(() =>
    readInitialQuestion(location.state),
  )

  const [pageState, setPageState] = useState<PageState>('loading')
  const [session, setSession] = useState<SessionDetail | null>(null)
  const [currentQuestion, setCurrentQuestion] = useState<QuestionWithAudio | null>(null)
  const [questionIndex, setQuestionIndex] = useState(1)
  const [currentScore, setCurrentScore] = useState(0)
  const [avatarStatus, setAvatarStatus] = useState<DigitalHumanStatus>('idle')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [endResult, setEndResult] = useState<EndSessionResponse | null>(null)
  const [errorMsg, setErrorMsg] = useState('')
  const [retry, setRetry] = useState(0)

  const mountedRef = useRef(true)
  // ended 态延迟跳转的 timeout 引用（卸载时清除，避免内存泄漏）
  const endTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => {
    mountedRef.current = true
    return () => {
      mountedRef.current = false
      // 清理 ended 态延迟跳转 timeout（防止卸载后 setState）
      if (endTimeoutRef.current) {
        clearTimeout(endTimeoutRef.current)
        endTimeoutRef.current = null
      }
    }
  }, [])

  // 加载会话信息（依赖原始类型 id/retry，rerender-dependencies）
  useEffect(() => {
    if (!id) return
    let cancelled = false
    setPageState('loading')
    async function load() {
      try {
        const detail = await getSession(Number(id))
        if (cancelled) return
        setSession(detail)

        if (detail.status === '已结束') {
          if (detail.final_score !== null) {
            // 已结束会话：直接展示结果（dimension_scores 契约未提供，缺失）
            setEndResult({
              session_id: detail.id,
              final_score: detail.final_score,
              feedback: detail.feedback ?? '',
            })
            setPageState('result')
          } else {
            // 评分未生成：显示错误态而非误导性的 0 分
            setErrorMsg('面试评分尚未生成，请稍后在面试记录中查看')
            setPageState('error')
          }
        } else if (initialQuestion) {
          // 进行中 + 首题 → 开始面试（优先使用 avatar_state 推断状态）
          setCurrentQuestion(initialQuestion)
          setQuestionIndex(1)
          setCurrentScore(0)
          setAvatarStatus(inferAvatarStatus(initialQuestion))
          setPageState('interviewing')
        } else {
          // 进行中但无首题（刷新场景，契约无法恢复当前题目）→ 提示中断
          setPageState('interrupted')
        }
      } catch (err) {
        if (cancelled) return
        setErrorMsg(err instanceof Error ? err.message : '加载面试会话失败')
        setPageState('error')
      }
    }
    void load()
    return () => {
      cancelled = true
    }
  }, [id, initialQuestion, retry])

  /** 提交回答 → 下一题或自动结束 */
  async function handleSubmit(answer: string) {
    if (!currentQuestion || !id) return
    setIsSubmitting(true)
    setAvatarStatus('thinking')
    try {
      const res = await nextQuestion({
        session_id: Number(id),
        question_id: currentQuestion.question_id,
        answer,
      })
      if (!mountedRef.current) return
      setCurrentScore(res.current_score)
      if (res.is_finished) {
        // 题目用完 → 自动结束面试
        toast.info('题目已完成，正在生成最终评分...')
        await handleEnd()
        return
      }
      // 下一题：优先使用 avatar_state 推断状态，降级使用 audio_url
      setCurrentQuestion(res.next_question)
      setQuestionIndex((i) => i + 1)
      setAvatarStatus(inferAvatarStatus(res.next_question))
      toast.info(`当前得分 ${res.current_score}`)
    } catch (err) {
      if (!mountedRef.current) return
      toast.error(err instanceof Error ? err.message : '提交失败，请重试')
      setAvatarStatus('thinking')
    } finally {
      if (mountedRef.current) setIsSubmitting(false)
    }
  }

  /** 结束面试 → 生成评分 → ended 态视觉反馈 → 跳转结果页 */
  async function handleEnd() {
    if (!id) return
    setIsSubmitting(true)
    setAvatarStatus('thinking')
    try {
      const res = await endSession(Number(id))
      if (!mountedRef.current) return
      setEndResult(res)
      // 设置 ended 态，让用户看到灰度视觉反馈（spec.md §4.5 状态机矩阵）
      setAvatarStatus('ended')
      toast.success('面试已结束，查看你的评分')
      // 延迟跳转结果页，让用户感知 ended 态视觉反馈后跳转
      endTimeoutRef.current = setTimeout(() => {
        if (!mountedRef.current) return
        setPageState('result')
      }, ENDED_FEEDBACK_DURATION_MS)
    } catch (err) {
      if (!mountedRef.current) return
      toast.error(err instanceof Error ? err.message : '结束面试失败，请重试')
      setAvatarStatus('thinking')
    } finally {
      if (mountedRef.current) setIsSubmitting(false)
    }
  }

  /** 数字人音频播放完毕 → 转思考态等待回答 */
  function handleSpeakingEnd() {
    setAvatarStatus('thinking')
  }

  /** 音频加载/播放失败 → 降级为思考态（题目文本已展示，用户透明，不 toast） */
  function handleAudioError() {
    setAvatarStatus('thinking')
  }

  /**
   * 全双工打断预留（数字人参考.md §一 全双工打断机制）。
   *
   * 当前无麦克风采集，listening 态为预留扩展点。未来接入语音输入时，取消下方
   * 伪代码注释并实现 handleUserInterrupt，通过 setAvatarStatus('listening') 触发：
   *  - 停止 TTS 播放（DigitalHuman 内部管理 audioRef，通过状态切换间接停止）
   *  - avatarStatus → 'listening'（头部前倾动效，底部栏自动更新为"倾听中..."）
   *  - 题目文本保持显示（InterviewRoom 不清空 question）
   *
   * 预留伪代码（未来接入麦克风采集时启用）：
   * ```ts
   * const handleUserInterrupt = useCallback(() => {
   *   if (!mountedRef.current) return
   *   setAvatarStatus((prev) => (prev === 'speaking' ? 'listening' : prev))
   * }, [])
   * ```
   *
   * 性能规则：useCallback 保持稳定回调（rerender-functional-setstate）。
   * 状态机已支持 'listening' 态（DigitalHumanStatus 5 态），无需额外改动。
   */
  // handleUserInterrupt 预留（见上方伪代码），当前无调用方故不激活，避免未使用变量

  const reload = () => setRetry((n) => n + 1)

  // 无效会话 ID
  if (!id) {
    return (
      <Card data-page="interview" data-role="interview-page" data-state="not-found">
        <CardContent className="flex flex-col items-center gap-4 py-12">
          <AlertCircleIcon className="size-10 text-destructive" />
          <p className="text-sm text-muted-foreground">会话 ID 无效</p>
          <Button variant="outline" onClick={() => navigate('/positions')}>
            返回岗位选择
          </Button>
        </CardContent>
      </Card>
    )
  }

  // 加载中骨架屏
  if (pageState === 'loading') {
    return (
      <div
        data-page="interview"
        data-role="interview-page"
        data-state={pageState}
        className="grid grid-cols-1 gap-6 lg:grid-cols-2 lg:gap-8"
      >
        <div className="flex flex-col items-center gap-4">
          <Skeleton className="size-48 rounded-2xl lg:size-64" />
          <Skeleton className="h-4 w-24" />
        </div>
        <Card>
          <CardHeader>
            <Skeleton className="h-5 w-32" />
            <Skeleton className="mt-2 h-16 w-full" />
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-32 w-full" />
            <div className="flex justify-end gap-2">
              <Skeleton className="h-8 w-24" />
              <Skeleton className="h-8 w-24" />
            </div>
          </CardContent>
        </Card>
      </div>
    )
  }

  // 错误状态
  if (pageState === 'error') {
    return (
      <Card data-page="interview" data-role="interview-page" data-state={pageState}>
        <CardContent className="flex flex-col items-center gap-4 py-12">
          <AlertCircleIcon className="size-10 text-destructive" />
          <div className="flex flex-col items-center gap-1">
            <p className="font-medium text-foreground">加载面试会话失败</p>
            <p className="text-sm text-muted-foreground">{errorMsg}</p>
          </div>
          <Button variant="outline" onClick={reload} className="gap-1.5">
            <RefreshCwIcon className="size-4" />
            重试
          </Button>
        </CardContent>
      </Card>
    )
  }

  // 中断状态（刷新进行中会话，契约无法恢复当前题目）
  if (pageState === 'interrupted') {
    return (
      <Card data-page="interview" data-role="interview-page" data-state={pageState}>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <AlertCircleIcon className="size-5 text-warning" />
            面试会话已中断
          </CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <p className="text-sm text-muted-foreground">
            当前面试会话仍在进行中，但由于页面刷新无法恢复当前题目。 请重新开始一场新的面试。
          </p>
          <div className="flex gap-2">
            <Button variant="outline" onClick={() => navigate('/positions')} className="gap-1.5">
              <ArrowLeftIcon className="size-4" />
              返回岗位选择
            </Button>
          </div>
        </CardContent>
      </Card>
    )
  }

  // 结果视图
  if (pageState === 'result' && endResult) {
    return (
      <InterviewResult
        result={endResult}
        positionTitle={session?.position_title}
        onReplay={() => navigate(`/history/${id}`)}
        onRetry={() => navigate('/positions')}
      />
    )
  }

  // 面试进行中（含 ended 态延迟跳转期间，pageState 仍为 interviewing）
  if (pageState === 'interviewing' && currentQuestion) {
    return (
      <InterviewRoom
        question={currentQuestion}
        questionIndex={questionIndex}
        positionTitle={session?.position_title}
        currentScore={currentScore}
        avatarStatus={avatarStatus}
        isSubmitting={isSubmitting}
        onSubmit={handleSubmit}
        onEnd={handleEnd}
        onSpeakingEnd={handleSpeakingEnd}
        onError={handleAudioError}
      />
    )
  }

  return null
}
