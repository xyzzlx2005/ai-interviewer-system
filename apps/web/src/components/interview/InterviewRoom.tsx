/**
 * InterviewRoom — 面试舱三层分区布局组件
 *
 * 真源:
 *  - 设计规范 §3 面试舱三层分区布局
 *  - AI 原生界面协议 §2.3 Grid 拓扑定义 / §2.4 Component Hierarchy
 *  - PRODUCT.md 状态机即界面 / 机器可读优先
 *
 * 职责:
 *  - 三层分区:顶部控制栏 + 左右主体(37.5:62.5)+ 底部信息栏
 *  - 左侧主视觉区:DigitalHuman(9:16 半身数字人)+ StatusIndicator(状态指示器)
 *  - 右侧控制面板:RoleSelector + PressureController + 题目展示 + 回答输入
 *  - 底部信息栏:StatusFooter(轮次/维度/速率/波形)
 *  - 状态机驱动 UI 联动:speaking/thinking 态右侧灰度 -30%,ended 态右侧禁用
 *  - 机器可读语义属性:data-layout/data-ratio/data-zone/data-role/data-state 等
 *
 * 保留功能(来自原组件):
 *  - 题目切换时清空回答框(useEffect [question.question_id])
 *  - 提交空回答 toast 拦截
 *  - AlertDialog 破坏性确认(结束面试)
 *  - isSubmitting 禁用输入与按钮
 *  - 桌面端 sticky 数字人
 *  - 题号 Badge + positionTitle + currentScore
 *  - 所有 props 接口和回调
 *
 * 响应式策略(Desktop-First):
 *  - desktop (>=1024px): 三层分区完整展示,37.5:62.5 比例
 *  - tablet (768-1023px): 上下堆叠,数字人在上,控制面板在下
 *  - mobile (<768px): 简化单栏,隐藏压力滑块(spec.md §七)
 */
import { useEffect, useRef, useState } from 'react'
import { toast } from 'sonner'
import {
  ArrowLeftIcon,
  Loader2Icon,
  MessageCircleQuestionIcon,
  MicIcon,
  SendIcon,
} from 'lucide-react'

import { DigitalHuman } from '@/components/interview/DigitalHuman'
import type { DigitalHumanStatus } from '@/components/interview/digital-human-config'
import { PressureController, type PressureLevel } from '@/components/interview/PressureController'
import { RoleSelector } from '@/components/interview/RoleSelector'
import { StatusFooter } from '@/components/interview/StatusFooter'
import { StatusIndicator, type PanelAvatarState } from '@/components/interview/StatusIndicator'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Field, FieldGroup, FieldLabel } from '@/components/ui/field'
import { Textarea } from '@/components/ui/textarea'
import { useAudioRecorder } from '@/hooks/use-audio-recorder'
import { useMicrophone } from '@/hooks/use-microphone'
import { useVad } from '@/hooks/use-vad'
import { TIMEOUT_ERROR_MESSAGE } from '@/lib/errorCodes'
import { cn } from '@/lib/utils'
import { ApiError } from '@/services/api'
import { candidateQuestion } from '@/services/interviewService'
import { transcribeAudio } from '@/services/asrService'
import type { CandidateAnswerResponse, QuestionWithAudio } from '@/types/interview'

export interface InterviewRoomProps {
  /** 当前题目(含 TTS 音频 URL 与 avatar_state 透传给数字人) */
  question: QuestionWithAudio
  /** 会话 ID（用于反问环节 API 调用） */
  sessionId: number
  /** 题号(从 1 开始) */
  questionIndex: number
  /** 岗位名称(可选,题目区辅助展示) */
  positionTitle?: string
  /** 当前累计得分 */
  currentScore: number
  /** 数字人状态(父组件由 avatar_state 映射 + 音频播放状态协调) */
  avatarStatus: DigitalHumanStatus
  /** 提交中(禁用输入与按钮) */
  isSubmitting: boolean
  /** 提交回答 */
  onSubmit: (answer: string) => void
  /** 结束面试(AlertDialog 确认后触发) */
  onEnd: () => void
  /**
   * 离开面试舱导航回调（spec.md Opt-2）。
   * AlertDialog "稍后继续" 按钮触发，由 InterviewPage 实现跳转 /positions。
   * 会话状态保持"进行中"，用户可在面试记录中恢复。
   */
  onExitToInterview: () => void
  /** 数字人音频播放完毕回调 */
  onSpeakingEnd: () => void
  /** 数字人音频加载/播放失败回调 */
  onError: () => void
  /**
   * 全双工打断回调（Req-3 子任务 3.2）。
   * VAD onSpeechStart 检测到用户说话且 avatarStatus === 'speaking' 时触发，
   * 由 InterviewPage 的 handleUserInterrupt 将状态切为 listening 并停止 TTS。
   */
  onUserInterrupt?: () => void
  className?: string
}

/**
 * 将 DigitalHumanStatus(5 态)映射为 PanelAvatarState(5 态)。
 * - ended 态由内部 ended 标志驱动(确认结束面试后置 true)
 * - idle/listening/speaking/thinking 直接映射
 *
 * 状态映射表(与 spec.md §1.1 状态语义色一致):
 * | avatarStatus | ended   | PanelAvatarState |
 * |--------------|---------|------------------|
 * | idle         | false   | idle             |
 * | listening    | false   | listening        |
 * | speaking     | false   | speaking         |
 * | thinking     | false   | thinking         |
 * | *            | true    | ended            |
 */
function mapToPanelState(status: DigitalHumanStatus, ended: boolean): PanelAvatarState {
  if (ended) return 'ended'
  switch (status) {
    case 'speaking':
      return 'speaking'
    case 'thinking':
      return 'thinking'
    case 'listening':
      return 'listening'
    case 'idle':
    default:
      return 'idle'
  }
}

/**
 * ASR 失败提示文案归类（Req-2 子任务 2.4 loading 态与错误处理）。
 *
 * 归类规则（与 api.ts normalizeError 产出的 ApiError 字段对齐）：
 *  - status=0 且 message=TIMEOUT_ERROR_MESSAGE → 识别超时
 *  - status=0（其他）/ 5xx（500/503）→ 语音识别服务暂时不可用
 *  - 其他（4xx 等）→ 通用语音识别失败
 * 注：401 由全局拦截器处理跳转登录，调用方在 toast 前单独判定 isUnauthorized。
 */
function getAsrErrorMessage(err: ApiError): string {
  if (err.status === 0 && err.message === TIMEOUT_ERROR_MESSAGE) {
    return '识别超时，请使用文字输入'
  }
  if (err.status === 0 || err.status >= 500) {
    return '语音识别服务暂时不可用，请使用文字输入'
  }
  return '语音识别失败，请使用文字输入'
}

export function InterviewRoom({
  question,
  sessionId,
  questionIndex,
  positionTitle,
  currentScore,
  avatarStatus,
  isSubmitting,
  onSubmit,
  onEnd,
  onExitToInterview,
  onSpeakingEnd,
  onError,
  onUserInterrupt,
  className,
}: InterviewRoomProps) {
  const [answer, setAnswer] = useState('')
  const [endOpen, setEndOpen] = useState(false)
  const [ended, setEnded] = useState(false)
  const [pressureLevel, setPressureLevel] = useState<PressureLevel>('mid')

  const [candidateQuestionOpen, setCandidateQuestionOpen] = useState(false)
  const [candidateQuestionText, setCandidateQuestionText] = useState('')
  const [candidateAnswer, setCandidateAnswer] = useState<CandidateAnswerResponse | null>(null)
  const [isCandidateQuestionLoading, setIsCandidateQuestionLoading] = useState(false)

  /**
   * Opt-3 TTS 降级打字机效果（spec.md §Opt-3 Scenario 2）。
   *
   * 触发条件：question.audio_url 为空（TTS 降级，无音频可播放）。
   * 行为：题目文本逐字显示（每字 50ms），模拟数字人"说话"。
   * 完成后保持完整文本，避免重复触发。
   *
   * 设计取舍：
   *  - 每字 50ms：50 字题目约 2.5s，与 InterviewPage 的 2s speaking→thinking 定时器协调
   *  - 监听 question_id 变化：题目切换时重置打字机
   *  - audio_url 非空时直接显示完整文本（正常 TTS 路径，不打字机）
   *  - 双重保险：effect 开始时先清空 typewriterText，避免新旧内容叠加
   */
  const isTtsDegraded = !question.audio_url
  const [typewriterText, setTypewriterText] = useState(isTtsDegraded ? '' : question.question_text)
  const typewriterTimerRef = useRef<ReturnType<typeof setInterval> | null>(null)

  useEffect(() => {
    // 清理上一题的打字机定时器（幂等）
    if (typewriterTimerRef.current) {
      clearInterval(typewriterTimerRef.current)
      typewriterTimerRef.current = null
    }

    if (!isTtsDegraded) {
      // TTS 正常：直接显示完整文本
      setTypewriterText(question.question_text)
      return
    }

    // TTS 降级：先清空，再启动打字机效果（确保旧内容完全清除）
    setTypewriterText('')
    const fullText = question.question_text
    let charIndex = 0

    // 下一帧启动打字机，确保清空渲染完成后再开始追加
    const startTimer = setTimeout(() => {
      typewriterTimerRef.current = setInterval(() => {
        charIndex += 1
        setTypewriterText(fullText.slice(0, charIndex))
        if (charIndex >= fullText.length) {
          if (typewriterTimerRef.current) {
            clearInterval(typewriterTimerRef.current)
            typewriterTimerRef.current = null
          }
        }
      }, 50) // spec.md：每字 50ms
    }, 0)

    return () => {
      clearTimeout(startTimer)
      if (typewriterTimerRef.current) {
        clearInterval(typewriterTimerRef.current)
        typewriterTimerRef.current = null
      }
    }
  }, [question.question_id, question.question_text, isTtsDegraded])

  // 麦克风采集(Req-1 子任务 1.1):为后续 ASR 与全双工打断提供输入源
  // VAD 语音活动检测(Req-1 子任务 1.2):双阈值 + 持续时间判定语音起止
  const microphone = useMicrophone()
  // 音频片段录制(Req-2 子任务 2.2):VAD 检测到说话时录制,结束后产出 Blob 供 ASR 上传
  const recorder = useAudioRecorder()
  // ASR 识别中标记:驱动麦克风按钮 loading 态与禁用(Req-2 子任务 2.4)
  const [isAsrLoading, setIsAsrLoading] = useState(false)

  // Req-4: ASR 连续失败计数器
  //  - 单次失败(text 为空或 confidence < 0.5):计数 +1,提示改用文字输入
  //  - 连续 3 次失败:提示建议关闭麦克风
  //  - 成功识别 / 用户手动关闭麦克风:重置为 0
  const asrFailureCountRef = useRef(0)

  /**
   * ASR 上传与结果回填(Req-2 子任务 2.3/2.4 + Req-4 失败提示):
   *  - toast.loading 跟随识别过程,成功/失败时替换为对应 toast
   *  - 成功:识别文本追加至回答输入区(支持多次说话累加),重置失败计数
   *  - Req-4:低置信度(confidence < 0.5)或空文本视为未识别到有效语音,
   *           不回填文本,计数 +1,连续 3 次后建议关闭麦克风
   *  - 异常失败:按错误类型(超时/网络/5xx/其他)给出差异化中文提示
   *  - 401 由全局拦截器处理(跳转登录),此处仅 dismiss loading toast
   */
  async function handleAsrTranscribe(blob: Blob) {
    setIsAsrLoading(true)
    const toastId = toast.loading('识别中...')
    try {
      const result = await transcribeAudio(blob)

      // Req-4: 低置信度/空文本识别失败判断
      // - confidence < 0.5 或 text 为空 → 视为未识别到有效语音,不回填
      // - 连续 3 次失败 → 提示建议关闭麦克风改用文字输入
      if (!result.text || result.confidence < 0.5) {
        asrFailureCountRef.current += 1
        if (asrFailureCountRef.current >= 3) {
          toast.warning('语音识别多次失败，建议关闭麦克风使用文字输入', {
            id: toastId,
            duration: 6000,
          })
        } else {
          toast.warning('未识别到有效语音，请尝试文字输入', {
            id: toastId,
            duration: 4000,
          })
        }
        return // 不回填文本
      }

      // 成功:重置失败计数器
      asrFailureCountRef.current = 0
      toast.success('识别完成', { id: toastId })
      setAnswer((prev) => prev + result.text)
    } catch (err) {
      if (err instanceof ApiError && err.isUnauthorized) {
        // 401 由全局拦截器处理(跳转登录),不重复提示
        toast.dismiss(toastId)
      } else if (err instanceof ApiError) {
        toast.error(getAsrErrorMessage(err), { id: toastId })
      } else {
        toast.error('语音识别失败，请使用文字输入', { id: toastId })
      }
    } finally {
      setIsAsrLoading(false)
    }
  }

  /** VAD 语音结束回调:停止录制,有 Blob 则触发 ASR 上传 */
  async function handleSpeechEnd() {
    const blob = await recorder.stopRecording()
    if (blob) {
      await handleAsrTranscribe(blob)
    }
  }

  // 解构 start/stop 使其作为稳定依赖(useCallback),避免 effect 引用整个 vad 对象导致重跑
  // onSpeechStart/onSpeechEnd 由 useVad 内部以 ref 持有最新值(advanced-event-handler-refs),
  // 回调闭包每次渲染刷新,可安全引用 microphone.stream/recorder/handleSpeechEnd/avatarStatus/onUserInterrupt
  const { start: startVad, stop: stopVad } = useVad({
    onSpeechStart: () => {
      if (microphone.stream) {
        recorder.startRecording(microphone.stream)
      }
      // 全双工打断(Req-3 子任务 3.2):speaking 态时用户说话 → 通知 InterviewPage 切 listening + 停止 TTS
      if (avatarStatus === 'speaking' && onUserInterrupt) {
        onUserInterrupt()
      }
    },
    onSpeechEnd: () => {
      void handleSpeechEnd()
    },
  })

  // 麦克风流就绪后自动启动 VAD(stream 为 null 时不触发,停止时由 toggle 显式调用 stopVad)
  useEffect(() => {
    if (microphone.stream) {
      startVad(microphone.stream)
    }
  }, [microphone.stream, startVad])

  // 麦克风错误统一 toast 提示(权限拒绝/无设备/被占用)
  useEffect(() => {
    if (microphone.error) {
      toast.error(microphone.error)
    }
  }, [microphone.error])

  // 题目切换时清空回答框(next_question 成功后 question_id 变化触发)
  useEffect(() => {
    setAnswer('')
  }, [question.question_id])

  const panelState = mapToPanelState(avatarStatus, ended)
  // 状态联动:speaking/thinking 态右侧控制面板灰度 -30%(spec.md §三 状态-UI 联动矩阵)
  const isControlPanelDimmed = panelState === 'speaking' || panelState === 'thinking'
  // ended 态右侧控制面板禁用(spec.md §三 状态-UI 联动矩阵)
  const isControlPanelDisabled = panelState === 'ended'

  // 岗位列表:从 positionTitle 推断为单元素数组
  // (Task 8.1 为 UI 预留,后端运行时切岗未实现,契约不支持)
  const positions = positionTitle ? [{ id: 1, title: positionTitle }] : []
  const currentPositionId = positionTitle ? 1 : undefined

  function handleSubmit() {
    if (!answer.trim()) {
      toast.error('请输入回答后再提交')
      return
    }
    onSubmit(answer)
  }

  async function handleCandidateQuestionSubmit() {
    if (!candidateQuestionText.trim()) {
      toast.error('请输入你的问题')
      return
    }
    setIsCandidateQuestionLoading(true)
    const toastId = toast.loading('AI 面试官正在思考...')
    try {
      const res = await candidateQuestion({
        session_id: sessionId,
        question: candidateQuestionText,
      })
      setCandidateAnswer(res)
      toast.success('回答已生成', { id: toastId })
    } catch (err) {
      const message = err instanceof Error ? err.message : '提问失败，请重试'
      toast.error(message, { id: toastId })
    } finally {
      setIsCandidateQuestionLoading(false)
    }
  }

  function handleCandidateQuestionClose() {
    setCandidateQuestionOpen(false)
    setCandidateQuestionText('')
    setCandidateAnswer(null)
  }

  function handleConfirmEnd() {
    setEndOpen(false)
    setEnded(true)
    onEnd()
  }

  /**
   * 稍后继续：关闭对话框 + 导航至 /positions（spec.md Opt-2 Scenario "取消并返回主页面"）。
   * 会话状态保持"进行中"，用户可在面试记录中恢复；Toast 由父组件 handleExitToInterview 触发。
   */
  function handleExitToInterview() {
    setEndOpen(false)
    onExitToInterview()
  }

  function handleBack() {
    // 返回按钮:面试中返回视为离开面试舱,触发确认对话框(与结束面试共用确认流程)
    setEndOpen(true)
  }

  /**
   * 麦克风开关切换(Req-1 子任务 1.3):
   *  - 未激活 → 启动采集,VAD 由 stream 变化的 useEffect 自动启动
   *  - 已激活 → 停止采集 + 停止 VAD
   *  - 错误由 microphone.error 变化的 useEffect 统一 toast
   */
  function handleToggleMic() {
    if (microphone.isActive) {
      microphone.stop()
      stopVad()
      // 停止麦克风时同步停止录制,丢弃未完成的片段(用户主动中断,不上传)
      void recorder.stopRecording()
      asrFailureCountRef.current = 0 // Req-4: 重置失败计数器
    } else {
      void microphone.start()
    }
  }

  return (
    <div
      data-page="interview-room"
      data-layout="split-vertical"
      data-ratio="37.5:62.5"
      data-state-machine="avatarState"
      data-current-state={panelState}
      data-breakpoints='{"desktop":">=1024px","tablet":"768-1023px","mobile":"<768px"}'
      data-interrupt="supported"
      className={cn(
        'ui-grid flex min-h-screen flex-col bg-background text-foreground animate-fade-in',
        className,
      )}
    >
      {/* ====================================================================
       * 顶层控制区 — 生命周期控制(AI 原生界面协议 §2.4)
       * ==================================================================== */}
      <nav
        data-role="top-nav"
        data-lifecycle="session-control"
        className="sticky top-0 z-40 flex h-14 items-center gap-2 border-b border-border bg-card/80 px-4 backdrop-blur-sm"
      >
        <Button
          type="button"
          variant="ghost"
          size="sm"
          data-action="go-back"
          aria-label="返回上一页"
          onClick={handleBack}
          disabled={isSubmitting}
          className="gap-1.5 text-muted-foreground hover:text-foreground"
        >
          <ArrowLeftIcon className="size-4" aria-hidden="true" />
          <span className="hidden sm:inline">返回</span>
        </Button>

        <h1 data-role="page-title" className="text-base font-semibold text-foreground">
          面试舱
        </h1>

        <div className="ml-auto flex items-center gap-2">
          <Button
            type="button"
            variant="outline"
            data-action="end-interview"
            data-role="secondary-cta"
            onClick={() => setEndOpen(true)}
            disabled={isSubmitting || isControlPanelDisabled}
            className="border-destructive/30 text-destructive hover:bg-destructive/10 hover:text-destructive"
          >
            结束面试
          </Button>
        </div>
      </nav>

      {/* ====================================================================
       * 主体区 — 左右分栏 37.5:62.5(AI 原生界面协议 §2.3)
       * ==================================================================== */}
      <div className="grid flex-1 grid-cols-1 lg:grid-cols-[37.5fr_62.5fr]">
        {/* ----------------------------------------------------------------
         * 左侧主视觉区 — 9:16 半身数字人 + 状态指示器
         * data-density="low" 提示该区域组件密度低
         * ---------------------------------------------------------------- */}
        <aside
          data-zone="avatar"
          data-aspect="9:16"
          data-density="low"
          data-sticky="true"
          className="relative flex flex-col items-center justify-center gap-6 border-b border-border bg-card/50 p-6 lg:sticky lg:top-14 lg:max-h-[calc(100vh-3.5rem)] lg:self-start lg:border-b-0 lg:border-r"
        >
          {/* 装饰性径向光晕(科技舱体氛围,spec.md §二 品牌视觉规范) */}
          <div
            className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(56,189,248,0.06)_0%,transparent_70%)]"
            aria-hidden="true"
          />

          {/* 数字人容器:9:16 半身头像(桌面端 sticky 保持可见) */}
          <div data-role="avatar-container" className="relative z-10 w-full max-w-xs">
            <div className="relative overflow-hidden rounded-2xl border border-border/60 bg-gradient-to-b from-card to-background p-4 shadow-[0_0_24px_rgba(56,189,248,0.08)]">
              {/* 装饰性光晕(数字人区域氛围) */}
              <div
                className="pointer-events-none absolute -top-16 left-1/2 size-48 -translate-x-1/2 rounded-full bg-brand-gradient opacity-[0.08] blur-3xl"
                aria-hidden="true"
              />
              <div className="relative z-10">
                <DigitalHuman
                  audioUrl={question.audio_url}
                  status={avatarStatus}
                  onSpeakingEnd={onSpeakingEnd}
                  onError={onError}
                />
              </div>
            </div>
          </div>

          {/* 状态指示器:三重标识(颜色+文字+图标,WCAG 2.1 AA) */}
          <div className="relative z-10">
            <StatusIndicator state={panelState} size="lg" />
          </div>
        </aside>

        {/* ----------------------------------------------------------------
         * 右侧控制面板 — 交互矩阵(data-density="high")
         * 状态联动:speaking/thinking 灰度 -30%,ended 禁用
         * ---------------------------------------------------------------- */}
        <main
          data-zone="control-matrix"
          data-density="high"
          data-components="role-selector,pressure-controller,question-display,answer-input"
          data-state={panelState}
          className={cn(
            'flex flex-col gap-5 bg-card/30 p-4 transition-all duration-200 lg:p-6',
            isControlPanelDimmed && 'grayscale-[30%]',
            isControlPanelDisabled && 'pointer-events-none opacity-60',
          )}
        >
          {/* 岗位切换矩阵(Task 8.1,UI 预留) */}
          <section data-subrole="role-selector" className="flex flex-col gap-2">
            <h3 className="text-xs font-medium tracking-wider text-muted-foreground uppercase">
              岗位
            </h3>
            <RoleSelector
              currentPositionId={currentPositionId}
              positions={positions}
              disabled={isControlPanelDisabled}
            />
          </section>

          {/* 压力等级调节(Task 8.2,UI 预留,mobile 隐藏 spec.md §七) */}
          <section data-subrole="pressure-controller" className="hidden flex-col gap-2 sm:flex">
            <PressureController
              currentLevel={pressureLevel}
              onLevelChange={setPressureLevel}
              disabled={isControlPanelDisabled}
            />
          </section>

          {/* 当前题目展示(AI 原生界面协议 §2.2) */}
          <section
            data-role="question-display"
            data-question-id={question.question_id}
            data-round={questionIndex}
            className="flex flex-col gap-3 rounded-xl border border-border/60 bg-background/40 p-4"
          >
            <div className="flex flex-wrap items-center gap-2">
              <Badge
                variant="outline"
                className="border-primary/40 bg-primary/5 font-medium text-primary"
              >
                第 {questionIndex} 题
              </Badge>
              {positionTitle && (
                <span className="text-xs text-muted-foreground">{positionTitle}</span>
              )}
              <span className="ml-auto flex items-center gap-2">
                <span className="text-xs text-muted-foreground">当前得分</span>
                <span className="flex min-w-[3rem] items-center justify-center rounded-md bg-primary/10 px-2.5 py-1 text-base font-bold text-primary ring-1 ring-primary/20">
                  {currentScore}
                </span>
              </span>
            </div>
            <h2
              data-role="question-title"
              data-tts-degraded={isTtsDegraded ? 'true' : 'false'}
              className={cn(
                'whitespace-pre-wrap text-base leading-relaxed font-medium text-foreground',
                // TTS 降级时添加打字机光标效果（闪烁竖线）
                isTtsDegraded && typewriterText.length < question.question_text.length
                  ? "after:ml-0.5 after:inline-block after:w-0.5 after:animate-pulse after:bg-primary after:content-['']"
                  : '',
              )}
            >
              {typewriterText}
            </h2>
          </section>

          {/* 回答输入区(AI 原生界面协议 §2.4) */}
          <div data-role="answer-input" className="flex flex-1 flex-col gap-3">
            <FieldGroup className="flex-1 gap-3">
              <Field>
                <FieldLabel htmlFor="answer" className="text-sm font-medium">
                  你的回答
                </FieldLabel>
                <Textarea
                  id="answer"
                  rows={8}
                  value={answer}
                  onChange={(e) => setAnswer(e.target.value)}
                  disabled={isSubmitting || isControlPanelDisabled}
                  placeholder="请在此输入你的回答..."
                  aria-describedby="answer-count"
                  className="resize-none bg-input/60 transition-colors focus-visible:ring-primary/30"
                />
              </Field>
            </FieldGroup>

            <div className="flex items-center justify-between gap-2">
              <span id="answer-count" className="text-xs text-muted-foreground">
                {answer.length} 字
              </span>
              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  data-action="ask-question"
                  onClick={() => setCandidateQuestionOpen(true)}
                  disabled={isSubmitting || isControlPanelDisabled}
                  className="gap-1.5"
                >
                  <MessageCircleQuestionIcon className="size-4" aria-hidden="true" />
                  我要提问
                </Button>
                <Button
                  type="button"
                  data-action="submit-answer"
                  onClick={handleSubmit}
                  disabled={isSubmitting || isControlPanelDisabled}
                  className="gap-1.5 bg-brand-gradient font-medium transition-opacity hover:opacity-90"
                >
                  {isSubmitting ? (
                    <>
                      <Loader2Icon className="size-4 animate-spin" aria-hidden="true" />
                      提交中...
                    </>
                  ) : (
                    <>
                      <SendIcon className="size-4" aria-hidden="true" />
                      提交回答
                    </>
                  )}
                </Button>
              </div>
            </div>
          </div>
        </main>
      </div>

      {/* ====================================================================
       * 麦克风控制条(Req-1 子任务 1.3)— 语音输入入口
       * 位于 StatusFooter 上方,不干扰现有三层分区布局
       * 激活态天蓝色高亮(spec.md §二 品牌视觉规范)
       * ==================================================================== */}
      <div
        data-role="mic-control-bar"
        data-zone="mic-control"
        className="flex items-center justify-end gap-2 border-t border-border bg-card/60 px-4 py-1.5"
      >
        <Button
          type="button"
          variant="ghost"
          size="sm"
          data-role="microphone-toggle"
          data-state={isAsrLoading ? 'recognizing' : microphone.isActive ? 'active' : 'inactive'}
          aria-label={
            isAsrLoading ? '语音识别中' : microphone.isActive ? '关闭麦克风' : '开启麦克风'
          }
          aria-pressed={microphone.isActive}
          onClick={handleToggleMic}
          disabled={isAsrLoading}
          className={cn(
            'gap-1.5',
            microphone.isActive &&
              'border-primary bg-primary/10 text-primary hover:bg-primary/15 hover:text-primary',
          )}
        >
          {isAsrLoading ? (
            <>
              <Loader2Icon className="size-4 animate-spin" aria-hidden="true" />
              <span className="text-xs">识别中...</span>
            </>
          ) : (
            <>
              <MicIcon className="size-4" aria-hidden="true" />
              <span className="text-xs">{microphone.isActive ? '麦克风已开' : '麦克风'}</span>
            </>
          )}
        </Button>
      </div>

      {/* ====================================================================
       * 底部信息栏 — 实时状态流(AI 原生界面协议 §2.3 / §2.4)
       * 嵌入 Waveform 组件(StatusFooter 内部集成)
       * ==================================================================== */}
      <StatusFooter
        currentRound={questionIndex}
        totalRounds={8}
        state={panelState}
        positionTitle={positionTitle}
        currentQuestion={question.question_text}
        finalScore={currentScore}
      />

      {/* ====================================================================
       * 候选人反问对话框
       *  - 输入问题 → 提交 → 展示 AI 回答 + 问题质量评分 + 问题分类
       *  - 关闭时清空输入和回答
       * ==================================================================== */}
      <AlertDialog open={candidateQuestionOpen} onOpenChange={handleCandidateQuestionClose}>
        <AlertDialogContent className="sm:max-w-lg">
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2">
              <MessageCircleQuestionIcon className="size-5 text-primary" />向 AI 面试官提问
            </AlertDialogTitle>
            <AlertDialogDescription>
              关于岗位、团队、职业发展等问题都可以问，面试官会为你解答。
            </AlertDialogDescription>
          </AlertDialogHeader>

          <div className="flex flex-col gap-4 py-2">
            <Field>
              <FieldLabel htmlFor="candidate-question" className="text-sm font-medium">
                你的问题
              </FieldLabel>
              <Textarea
                id="candidate-question"
                rows={3}
                value={candidateQuestionText}
                onChange={(e) => setCandidateQuestionText(e.target.value)}
                disabled={isCandidateQuestionLoading}
                placeholder="例如：这个岗位的主要挑战是什么？"
                className="resize-none bg-input/60"
              />
            </Field>

            <div className="flex justify-end">
              <Button
                type="button"
                onClick={handleCandidateQuestionSubmit}
                disabled={isCandidateQuestionLoading || !candidateQuestionText.trim()}
                className="gap-1.5 bg-brand-gradient font-medium"
              >
                {isCandidateQuestionLoading ? (
                  <>
                    <Loader2Icon className="size-4 animate-spin" aria-hidden="true" />
                    思考中...
                  </>
                ) : (
                  <>
                    <SendIcon className="size-4" aria-hidden="true" />
                    提交问题
                  </>
                )}
              </Button>
            </div>

            {candidateAnswer && (
              <Card className="border-primary/20 bg-primary/5">
                <CardHeader className="pb-2">
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-sm font-medium">AI 面试官回答</CardTitle>
                    <div className="flex items-center gap-2">
                      <Badge variant="outline" className="text-xs">
                        {candidateAnswer.question_category}
                      </Badge>
                      <Badge variant="secondary" className="text-xs">
                        问题质量: {candidateAnswer.question_score}
                      </Badge>
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  <p className="text-sm leading-relaxed whitespace-pre-wrap text-foreground/90">
                    {candidateAnswer.answer}
                  </p>
                </CardContent>
              </Card>
            )}
          </div>

          <AlertDialogFooter>
            <AlertDialogCancel>关闭</AlertDialogCancel>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* ====================================================================
       * 结束面试确认对话框（spec.md Opt-2 三选项语义重构）
       *  - 继续答题：关闭对话框，继续当前面试（原"取消"语义）
       *  - 稍后继续：导航至 /positions，会话保持"进行中"，可在面试记录中恢复
       *  - 确认结束：触发 onEnd()，生成最终评分
       * ==================================================================== */}
      <AlertDialog open={endOpen} onOpenChange={setEndOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>接下来如何处理这场面试?</AlertDialogTitle>
            <AlertDialogDescription>
              可继续答题、稍后继续（保留当前进度）或确认结束（生成评分）。
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="flex-col gap-2 sm:flex-col sm:justify-stretch">
            <AlertDialogAction
              variant="destructive"
              className="font-medium"
              onClick={handleConfirmEnd}
            >
              确认结束
            </AlertDialogAction>
            <Button
              type="button"
              variant="outline"
              onClick={handleExitToInterview}
              disabled={isSubmitting}
              className="font-medium"
            >
              稍后继续
            </Button>
            <AlertDialogCancel className="mt-1">继续答题</AlertDialogCancel>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
