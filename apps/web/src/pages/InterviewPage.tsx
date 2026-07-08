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
 *  - 全双工打断：handleUserInterrupt（speaking 态用户说话 → listening，停止 TTS）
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
import { useCallback, useEffect, useRef, useState } from 'react'
import { useLocation, useNavigate, useParams } from 'react-router-dom'
import { toast } from 'sonner'
import { AlertCircleIcon, ArrowLeftIcon, RefreshCwIcon } from 'lucide-react'

import { InterviewResult } from '@/components/interview/InterviewResult'
import { InterviewRoom } from '@/components/interview/InterviewRoom'
import { AVATAR_STATE_MAP } from '@/components/interview/digital-human-config'
import type { DigitalHumanStatus } from '@/components/interview/digital-human-config'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Skeleton } from '@/components/ui/skeleton'
import { ApiError, OfflineError } from '@/services/api'
import { endSession, getSession, nextQuestion } from '@/services/interviewService'
import type { EndSessionResponse, QuestionWithAudio, SessionDetail } from '@/types/interview'

/** 页面状态机 */
type PageState = 'loading' | 'interviewing' | 'result' | 'error' | 'interrupted'

/**
 * 错误页语义类型（驱动错误文案与 data-error-type 属性）。
 * - generic：通用错误（默认文案"加载面试会话失败"）
 * - service-unavailable：服务不可用 HTTP 503（文案"面试官暂时不在，请稍后重试"）
 */
type ErrorType = 'generic' | 'service-unavailable'

/**
 * 根据题目推断数字人状态（设计规范 §4.5 状态机矩阵）。
 *
 * 推断优先级：
 *  1. 优先使用后端 avatar_state 字段（AVATAR_STATE_MAP 映射，契约对齐）
 *  2. 降级：根据 audio_url 推断
 *     - audio_url 非空 → speaking（正常 TTS 播放）
 *     - audio_url 为空 → speaking（Opt-3 TTS 降级，先 speaking 2s 配合打字机效果，再切 thinking）
 *
 * Opt-3 变更：TTS 降级时不再直接切 thinking，而是先 speaking 2 秒（配合打字机效果），
 * 由 scheduleTtsDegradedTransition 在 2 秒后切 thinking。
 *
 * 性能规则：纯函数，在渲染期间派生状态，无需 useEffect（rerender-derived-state-no-effect）。
 */
function inferAvatarStatus(question: QuestionWithAudio): DigitalHumanStatus {
  // 优先使用后端 avatar_state 字段（契约对齐）
  const mapped = AVATAR_STATE_MAP[question.avatar_state]
  if (mapped) return mapped
  // 降级：无论 audio_url 是否为空，都先 speaking（Opt-3：TTS 降级时 speaking 2s 配合打字机）
  return 'speaking'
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

/** 从路由 state 读取开场欢迎语信息 */
function readGreetingInfo(state: unknown): { audioUrl: string; text: string } | null {
  if (typeof state !== 'object' || state === null) return null
  const s = state as Record<string, unknown>
  const audioUrl = (s.greetingAudioUrl ?? s.greeting_audio_url) as string | undefined
  const text = (s.greetingText ?? s.greeting_text) as string | undefined
  if (audioUrl && typeof audioUrl === 'string' && audioUrl.length > 0) {
    return { audioUrl, text: text ?? '' }
  }
  return null
}

/** DeepSeek 降级弹窗自动关闭时长（非阻塞，3 秒后自动消失；用户也可手动关闭） */
const DEGRADED_DIALOG_AUTO_CLOSE_MS = 3000

/** thinking 态客户端超时阈值（spec.md Opt-1）。
 *
 * 取值依据：
 *  - nextQuestion 后端链路：DeepSeek 评分(~5s) + 抗压评估(~5s) + 追问生成(~5s) + TTS 合成(~3~10s)
 *    正常总耗时 18~25s，网络波动时可达 30s
 *  - axios 超时已设为 30s（interviewService.ts），前端 thinking 超时需略大于 axios 超时
 *    以覆盖后端处理 + 网络传输的完整链路
 *  - 35s = axios 30s + 5s 余量（覆盖响应体传输 + 前端状态更新）
 *
 * 超时后行为：恢复 idle 态 + Toast 警告 + 解禁提交按钮，用户可重试或结束面试。
 */
const THINKING_TIMEOUT_MS = 35000

/**
 * TTS 降级时 speaking 态持续时间（spec.md Opt-3 Scenario 2）。
 *
 * 触发条件：audio_url 为空（TTS 降级，无音频可播放）。
 * 行为：数字人显示"播报中..."状态 2 秒（配合打字机效果），然后切 thinking 态等待用户回答。
 * 取值：2 秒，让用户感知"数字人在说话"的视觉反馈，又不至于让用户等待太久。
 */
const TTS_DEGRADED_SPEAKING_MS = 2000

export function InterviewPage() {
  const { id } = useParams<{ id: string }>()
  const location = useLocation()
  const navigate = useNavigate()

  // 首题懒初始化（仅首次渲染读取路由 state，避免 effect 反复触发）
  const [initialQuestion] = useState<QuestionWithAudio | null>(() =>
    readInitialQuestion(location.state),
  )

  // 开场欢迎语信息（仅首次渲染读取路由 state）
  const [greetingInfo] = useState<{ audioUrl: string; text: string } | null>(() =>
    readGreetingInfo(location.state),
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
  /** 错误页语义类型（驱动主标题文案与 data-error-type 属性） */
  const [errorType, setErrorType] = useState<ErrorType>('generic')
  /** DeepSeek 降级弹窗开关（非阻塞，3s 自动关闭；用户也可点击关闭按钮立即关闭） */
  const [degradedDialogOpen, setDegradedDialogOpen] = useState(false)
  const [retry, setRetry] = useState(0)

  const mountedRef = useRef(true)
  // ended 态延迟跳转的 timeout 引用（卸载时清除，避免内存泄漏）
  const endTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  // thinking 态超时保护 timeout 引用（spec.md Opt-1：15s 后恢复 idle 态 + Toast 提示）
  const thinkingTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  // TTS 降级时 speaking→thinking 定时器引用（spec.md Opt-3：2s 后切 thinking 态）
  const ttsDegradedTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  // 开场欢迎语 Audio 对象引用（greeting 播放完毕后切题目音频）
  const greetingAudioRef = useRef<HTMLAudioElement | null>(null)

  useEffect(() => {
    mountedRef.current = true
    return () => {
      mountedRef.current = false
      // 清理 ended 态延迟跳转 timeout（防止卸载后 setState）
      if (endTimeoutRef.current) {
        clearTimeout(endTimeoutRef.current)
        endTimeoutRef.current = null
      }
      // 清理 thinking 态超时保护 timeout（防止卸载后 setState）
      if (thinkingTimeoutRef.current) {
        clearTimeout(thinkingTimeoutRef.current)
        thinkingTimeoutRef.current = null
      }
      // 清理 TTS 降级 speaking→thinking 定时器（防止卸载后 setState）
      if (ttsDegradedTimeoutRef.current) {
        clearTimeout(ttsDegradedTimeoutRef.current)
        ttsDegradedTimeoutRef.current = null
      }
      // 清理开场欢迎语 Audio 对象（防止卸载后继续播放）
      if (greetingAudioRef.current) {
        greetingAudioRef.current.pause()
        greetingAudioRef.current.src = ''
        greetingAudioRef.current = null
      }
    }
  }, [])

  // DeepSeek 降级弹窗 3 秒自动关闭（cleanup 清除定时器，防内存泄漏与卸载后 setState）
  useEffect(() => {
    if (!degradedDialogOpen) return
    const timer = setTimeout(() => {
      setDegradedDialogOpen(false)
    }, DEGRADED_DIALOG_AUTO_CLOSE_MS)
    return () => clearTimeout(timer)
  }, [degradedDialogOpen])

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
          // 进行中 + 首题（路由 state 传递） → 开始面试
          // 有欢迎语时：先设空 audio_url 占位（显示题目文字但不播音频），欢迎语播完后再设真实 audio_url
          // 无欢迎语时：直接设完整题目，走原有逻辑
          if (greetingInfo) {
            setCurrentQuestion({ ...initialQuestion, audio_url: '' })
          } else {
            setCurrentQuestion(initialQuestion)
          }
          setQuestionIndex(1)
          setCurrentScore(0)
          setAvatarStatus(inferAvatarStatus(initialQuestion))
          // Opt-3: TTS 降级时（audio_url 空）2 秒后切 thinking（配合打字机效果）
          // 有欢迎语时跳过（欢迎语播放期间保持 speaking，播完后再触发）
          if (!greetingInfo) {
            scheduleTtsDegradedTransition(initialQuestion)
          }
          setPageState('interviewing')
        } else if (detail.current_question) {
          // 进行中 + 后端返回当前题目（恢复面试场景） → 从上次位置继续
          const currentQ = detail.current_question
          setCurrentQuestion(currentQ)
          setQuestionIndex(detail.dialogue_logs.length + 1)
          setCurrentScore(detail.current_score)
          setAvatarStatus(inferAvatarStatus(currentQ))
          // Opt-3: TTS 降级时（audio_url 空）2 秒后切 thinking
          scheduleTtsDegradedTransition(currentQ)
          setPageState('interviewing')
          toast.info('已恢复上次面试进度')
        } else {
          // 进行中但无当前题目（异常场景）→ 提示中断
          setPageState('interrupted')
        }
      } catch (err) {
        if (cancelled) return
        // 断网离线：不进入 error 态，保持 loading 态等待网络恢复（Req-5 §5.2 Scenario 2）
        // 全局 Toast 已由 useOnlineStatus 触发，此处仅跳过 error 态切换
        if (err instanceof OfflineError) {
          return
        }
        // 503 服务不可用：显示特定文案"面试官暂时不在，请稍后重试"（Req-6 §6.2）
        // 后端 503 的 error_code 为 SERVER_002/SERVER_003/ASR_002，统一通过 HTTP 状态码识别
        if (err instanceof ApiError && err.status === 503) {
          setErrorType('service-unavailable')
          setErrorMsg('')
        } else {
          setErrorType('generic')
          setErrorMsg(err instanceof Error ? err.message : '加载面试会话失败')
        }
        setPageState('error')
      }
    }
    void load()
    return () => {
      cancelled = true
    }
  }, [id, initialQuestion, greetingInfo, retry])

  // 开场欢迎语播放（greeting 播完后切题目音频）
  // 依赖 pageState + initialQuestion + greetingInfo，仅在首次进入面试时触发
  useEffect(() => {
    if (pageState !== 'interviewing' || !initialQuestion) return
    // 无欢迎语（TTS 降级）→ 直接播放题目，走原有逻辑
    if (!greetingInfo) return

    let cancelled = false
    const audio = new Audio(greetingInfo.audioUrl)
    greetingAudioRef.current = audio

    // 欢迎语播放期间显示 speaking 态
    setAvatarStatus('speaking')

    audio.addEventListener('ended', () => {
      if (cancelled || !mountedRef.current) return
      // 欢迎语播完 → 设置题目，触发 DigitalHuman 播放题目音频
      setCurrentQuestion(initialQuestion)
      setQuestionIndex(1)
      setCurrentScore(0)
      setAvatarStatus(inferAvatarStatus(initialQuestion))
      scheduleTtsDegradedTransition(initialQuestion)
    })

    audio.addEventListener('error', () => {
      if (cancelled || !mountedRef.current) return
      // 欢迎语播放失败 → 跳过欢迎语，直接播放题目
      setCurrentQuestion(initialQuestion)
      setQuestionIndex(1)
      setCurrentScore(0)
      setAvatarStatus(inferAvatarStatus(initialQuestion))
      scheduleTtsDegradedTransition(initialQuestion)
    })

    // 尝试播放（浏览器 autoplay 策略可能拦截，DigitalHuman 有 click 解锁机制）
    audio.play().catch(() => {
      // Autoplay 被拦截 → 等待用户点击后由 DigitalHuman 的 unlockAutoplay 重试
      // 此处不处理，让 DigitalHuman 的 autoplay 解锁机制接管
    })

    return () => {
      cancelled = true
      audio.pause()
      audio.src = ''
      greetingAudioRef.current = null
    }
  }, [pageState, initialQuestion, greetingInfo])

  /** 提交回答 → 下一题或自动结束 */
  async function handleSubmit(answer: string) {
    if (!currentQuestion || !id) return
    setIsSubmitting(true)
    setAvatarStatus('thinking')
    // Opt-1: thinking 态超时保护，15s 后恢复 idle + Toast 提示，避免无限卡死
    thinkingTimeoutRef.current = setTimeout(() => {
      if (!mountedRef.current) return
      setAvatarStatus('idle')
      setIsSubmitting(false)
      toast.warning('AI 响应超时，请重试提交或结束面试')
    }, THINKING_TIMEOUT_MS)
    try {
      const res = await nextQuestion({
        session_id: Number(id),
        question_id: currentQuestion.question_id,
        answer,
      })
      // 正常返回：清除超时定时器
      if (thinkingTimeoutRef.current) {
        clearTimeout(thinkingTimeoutRef.current)
        thinkingTimeoutRef.current = null
      }
      if (!mountedRef.current) return
      // DeepSeek 超时降级：弹窗提示"AI 正在思考中，已切换至题库出题"（Req-6 §6.1）
      // 非阻塞：题目正常展示，用户可继续作答；弹窗 3s 自动关闭
      if (res.degraded) {
        setDegradedDialogOpen(true)
      }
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
      // Opt-3: TTS 降级时（audio_url 空）2 秒后切 thinking（配合打字机效果）
      scheduleTtsDegradedTransition(res.next_question)
      toast.info(`当前得分 ${res.current_score}`)
    } catch (err) {
      // 异常路径：清除超时定时器
      if (thinkingTimeoutRef.current) {
        clearTimeout(thinkingTimeoutRef.current)
        thinkingTimeoutRef.current = null
      }
      if (!mountedRef.current) return
      // 断网离线：不切 thinking 态，保持当前题目可见（Req-5 §5.2 Scenario 2）
      // 全局 Toast 已由 useOnlineStatus 触发"网络已断开"持久提示
      if (err instanceof OfflineError) {
        return
      }
      toast.error(err instanceof Error ? err.message : '提交失败，请重试')
      // 错误恢复：切回 idle 态，确保用户可立即重试提交（与 handleEnd catch 分支一致）。
      // 修复 P0 bug：原代码设为 'thinking' 会让数字人持续显示"思考中"，
      // 用户误以为系统卡死，且提交按钮视觉上仍像在处理中（虽然 isSubmitting 已恢复）。
      // 状态机约束：catch 分支应恢复到错误前的可交互态（idle），而非保持在阻塞态（thinking）。
      setAvatarStatus('idle')
    } finally {
      if (mountedRef.current) setIsSubmitting(false)
    }
  }

  /** 结束面试 → 生成评分 → 立即跳转结果页
   *
   *  降级策略：
   *  - endSession 成功 → 直接跳转结果页（正常路径）
   *  - endSession 失败/超时 → 尝试 getSession 检查后端是否已结束
   *    - 已结束且有分数 → 构造降级结果并跳转（保证用户能看到结果）
   *    - 未结束 → 恢复 idle 态，提示用户重试
   */
  async function handleEnd() {
    if (!id) return
    setIsSubmitting(true)
    setAvatarStatus('ended')
    if (thinkingTimeoutRef.current) {
      clearTimeout(thinkingTimeoutRef.current)
      thinkingTimeoutRef.current = null
    }
    try {
      const res = await endSession(Number(id))
      if (!mountedRef.current) return
      setEndResult(res)
      toast.success('面试已结束，查看你的评分')
      setPageState('result')
      return
    } catch (err) {
      if (!mountedRef.current) return
      // 断网离线：保持 ended 态，用户可在面试记录中恢复
      if (err instanceof OfflineError) {
        toast.warning('网络已断开，面试进度已保存，可在面试记录中继续')
        return
      }
      // 降级：尝试获取会话详情，看后端是否已经计算出结果
      try {
        const detail = await getSession(Number(id))
        if (detail.status === 'completed' && detail.final_score !== null) {
          // 后端已结束且有分数 → 构造降级结果并跳转
          const degradedResult = {
            session_id: detail.id,
            final_score: detail.final_score,
            feedback: detail.feedback || '面试已结束',
          }
          setEndResult(degradedResult)
          toast.info('评分已生成（AI分析稍后完成，报告生成中...')
          setPageState('result')
          return
        }
      } catch {
        // 忽略 getSession 的错误，继续走失败处理
      }
      toast.error(err instanceof Error ? err.message : '结束面试失败，请重试')
      setAvatarStatus('idle')
    } finally {
      if (mountedRef.current) setIsSubmitting(false)
    }
  }

  /** 数字人音频播放完毕 → 转倾听态等待用户回答 */
  function handleSpeakingEnd() {
    setAvatarStatus('listening')
  }

  /**
   * Opt-3 TTS 降级时 speaking→listening 调度（spec.md §Opt-3 Scenario 2）。
   *
   * 触发条件：question.audio_url 为空（TTS 降级，无音频可播放，onSpeakingEnd 不会触发）。
   * 行为：2 秒后切 listening 态，让用户感知"数字人在说话"的视觉反馈后等待回答。
   *
   * 与 handleSpeakingEnd 的协同：
   *  - audio_url 非空：TTS 播放完毕触发 onSpeakingEnd → handleSpeakingEnd 切 listening（正常路径）
   *  - audio_url 为空：onSpeakingEnd 永不触发 → 由本函数 2 秒后切 listening（降级路径）
   *
   * 幂等性：调用前先清理已有的定时器，避免重复调度。
   */
  function scheduleTtsDegradedTransition(question: QuestionWithAudio) {
    // 先清理已有定时器（幂等）
    if (ttsDegradedTimeoutRef.current) {
      clearTimeout(ttsDegradedTimeoutRef.current)
      ttsDegradedTimeoutRef.current = null
    }
    // 仅 TTS 降级时调度
    if (question.audio_url) return
    ttsDegradedTimeoutRef.current = setTimeout(() => {
      if (!mountedRef.current) return
      ttsDegradedTimeoutRef.current = null
      setAvatarStatus('listening')
    }, TTS_DEGRADED_SPEAKING_MS)
  }

  /**
   * 离开面试舱导航（spec.md Opt-2 Scenario "取消并返回主页面"）。
   *
   * 行为：
   *  1. Toast 提示"面试已暂存，可在面试记录中继续"
   *  2. 导航至 /positions（岗位选择页）
   *
   * 会话状态保持"进行中"（后端不调用 end_session），用户可在 /history 列表中恢复。
   */
  function handleExitToInterview() {
    toast.info('面试已暂存，可在面试记录中继续')
    navigate('/positions')
  }

  /** 音频加载/播放失败 → 降级为倾听态（题目文本已展示，用户透明，不 toast） */
  function handleAudioError() {
    setAvatarStatus('listening')
  }

  /**
   * 全双工打断回调（Req-3 子任务 3.1，数字人参考.md §一 全双工打断机制）。
   *
   * 触发时机：InterviewRoom 的 VAD onSpeechStart 检测到用户说话，
   * 且当前 avatarStatus === 'speaking'（数字人播报题目 TTS）时调用。
   *
   * 行为链路：
   *  1. setAvatarStatus('speaking' → 'listening')：函数式 setState，仅 speaking 态触发
   *  2. DigitalHuman useEffect 监听 status 变化 → stop() 立即停止 TTS 音频
   *  3. avatarStyle 切换为 listening 态（头部前倾 rotateX(5deg)）
   *  4. StatusFooter 自动显示"收音中..."（listening 态联动）
   *  5. 题目文本保持显示（InterviewRoom 不清空 question）
   *
   * 约束：
   *  - 仅当 prev === 'speaking' 时才切 listening，避免 idle/thinking/ended 态被误改
   *  - mountedRef 防卸载后 setState
   *
   * 性能规则：useCallback 保持稳定回调（rerender-functional-setstate），
   * 依赖空数组（仅引用稳定的 setAvatarStatus 与 mountedRef）。
   */
  const handleUserInterrupt = useCallback(() => {
    if (!mountedRef.current) return
    setAvatarStatus((prev) => (prev === 'speaking' ? 'listening' : prev))
  }, [])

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
    // 503 服务不可用：特定文案"面试官暂时不在，请稍后重试"；其他：通用"加载面试会话失败"
    const errorTitle =
      errorType === 'service-unavailable' ? '面试官暂时不在，请稍后重试' : '加载面试会话失败'
    return (
      <Card data-page="interview" data-role="interview-page" data-state={pageState}>
        <CardContent className="flex flex-col items-center gap-4 py-12">
          <AlertCircleIcon className="size-10 text-destructive" />
          <div className="flex flex-col items-center gap-1" data-error-type={errorType}>
            <p className="font-medium text-foreground">{errorTitle}</p>
            {errorMsg && <p className="text-sm text-muted-foreground">{errorMsg}</p>}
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
        dialogueLogs={session?.dialogue_logs}
        onReplay={() => navigate(`/history/${id}`)}
        onRetry={() => navigate('/positions')}
      />
    )
  }

  // 面试进行中（含 ended 态延迟跳转期间，pageState 仍为 interviewing）
  if (pageState === 'interviewing' && currentQuestion) {
    return (
      <>
        <InterviewRoom
          question={currentQuestion}
          sessionId={Number(id)}
          questionIndex={questionIndex}
          positionTitle={session?.position_title}
          currentScore={currentScore}
          avatarStatus={avatarStatus}
          isSubmitting={isSubmitting}
          onSubmit={handleSubmit}
          onEnd={handleEnd}
          onExitToInterview={handleExitToInterview}
          onSpeakingEnd={handleSpeakingEnd}
          onError={handleAudioError}
          onUserInterrupt={handleUserInterrupt}
        />
        {/*
          DeepSeek 降级弹窗（Req-6 §6.1）：
          - 触发：nextQuestion 返回 degraded=true（DeepSeek 超时，后端降级返回题库预置题）
          - 行为：非阻塞，3s 自动关闭（useEffect + setTimeout），用户也可点击关闭按钮立即关闭
          - 不影响流程：题目已通过 setCurrentQuestion 正常展示，用户可继续作答
          - data-role/data-purpose：AI 原生协议语义标记，便于自动化测试与无障碍工具识别
        */}
        <Dialog open={degradedDialogOpen} onOpenChange={setDegradedDialogOpen}>
          <DialogContent
            data-role="degraded-dialog"
            data-purpose="deepseek-fallback"
            className="sm:max-w-sm"
          >
            <DialogHeader>
              <DialogTitle>提示</DialogTitle>
              <DialogDescription>AI 正在思考中，已切换至题库出题</DialogDescription>
            </DialogHeader>
          </DialogContent>
        </Dialog>
      </>
    )
  }

  return null
}
