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
import { useEffect, useState } from 'react'
import { toast } from 'sonner'
import { ArrowLeftIcon, Loader2Icon, MessageCircleQuestionIcon, SendIcon } from 'lucide-react'

import { DigitalHuman } from '@/components/interview/DigitalHuman'
import type { DigitalHumanStatus } from '@/components/interview/digital-human-config'
import { PressureController, type PressureLevel } from '@/components/interview/PressureController'
import { QuestionDisplay } from '@/components/interview/QuestionDisplay'
import { RealtimeVoiceInput } from '@/components/interview/RealtimeVoiceInput'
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
import { cn } from '@/lib/utils'
import { candidateQuestion } from '@/services/interviewService'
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
 * - idle/listening/speaking/thinking/ended 直接映射
 *
 * 状态映射表(与 spec.md §1.1 状态语义色一致):
 * | avatarStatus | PanelAvatarState |
 * |--------------|------------------|
 * | idle         | idle             |
 * | listening    | listening        |
 * | speaking     | speaking         |
 * | thinking     | thinking         |
 * | ended        | ended            |
 */
function mapToPanelState(status: DigitalHumanStatus): PanelAvatarState {
  switch (status) {
    case 'speaking':
      return 'speaking'
    case 'thinking':
      return 'thinking'
    case 'listening':
      return 'listening'
    case 'ended':
      return 'ended'
    case 'idle':
    default:
      return 'idle'
  }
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
  const [pressureLevel, setPressureLevel] = useState<PressureLevel>('mid')

  const [candidateQuestionOpen, setCandidateQuestionOpen] = useState(false)
  const [candidateQuestionText, setCandidateQuestionText] = useState('')
  const [candidateAnswer, setCandidateAnswer] = useState<CandidateAnswerResponse | null>(null)
  const [isCandidateQuestionLoading, setIsCandidateQuestionLoading] = useState(false)

  // 题目切换时清空回答框（question_id + question_text 组合标识，兼容追问场景）
  useEffect(() => {
    setAnswer('')
  }, [question.question_id, question.question_text])

  const panelState = mapToPanelState(avatarStatus)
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
   * 实时语音识别结果回调
   * 将识别到的文本直接设置到回答框
   */
  function handleVoiceTranscript(text: string) {
    setAnswer(text)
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
       * 玻璃拟态 + 科技感边框
       * ==================================================================== */}
      <nav
        data-role="top-nav"
        data-lifecycle="session-control"
        className="sticky top-0 z-40 flex h-14 items-center gap-2 border-b px-4"
        style={{
          background:
            'linear-gradient(180deg, rgba(18, 24, 41, 0.9) 0%, rgba(26, 34, 56, 0.85) 100%)',
          backdropFilter: 'blur(12px)',
          WebkitBackdropFilter: 'blur(12px)',
          borderColor: 'rgba(42, 52, 82, 0.8)',
          boxShadow: '0 2px 20px rgba(0, 0, 0, 0.3), inset 0 1px 0 rgba(255, 255, 255, 0.04)',
        }}
      >
        <Button
          type="button"
          variant="ghost"
          size="sm"
          data-action="go-back"
          aria-label="返回上一页"
          onClick={handleBack}
          disabled={isSubmitting}
          className="gap-1.5 text-muted-foreground hover:text-foreground hover:bg-white/5"
        >
          <ArrowLeftIcon className="size-4" aria-hidden="true" />
          <span className="hidden sm:inline">返回</span>
        </Button>

        <h1
          data-role="page-title"
          className="text-base font-bold tracking-wider text-foreground"
          style={{
            fontFamily: 'var(--font-heading)',
            textShadow: '0 0 10px rgba(0, 229, 255, 0.3)',
          }}
        >
          <span className="text-primary">▮</span> 面试舱
        </h1>

        <div className="ml-auto flex items-center gap-2">
          <Button
            type="button"
            variant="outline"
            data-action="end-interview"
            data-role="secondary-cta"
            onClick={() => setEndOpen(true)}
            disabled={isSubmitting || isControlPanelDisabled}
            className="border-destructive/40 text-destructive hover:bg-destructive/10 hover:text-destructive"
            style={{
              boxShadow: '0 0 10px rgba(255, 82, 82, 0.1)',
            }}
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
         * 玻璃拟态背景 + 科技感边框
         * ---------------------------------------------------------------- */}
        <aside
          data-zone="avatar"
          data-aspect="9:16"
          data-density="low"
          data-sticky="true"
          className="relative flex flex-col items-center justify-center gap-6 border-b p-6 lg:sticky lg:top-14 lg:max-h-[calc(100vh-3.5rem)] lg:self-start lg:border-b-0 lg:border-r"
          style={{
            background:
              'linear-gradient(180deg, rgba(26, 34, 56, 0.6) 0%, rgba(18, 24, 41, 0.8) 100%)',
            backdropFilter: 'blur(8px)',
            WebkitBackdropFilter: 'blur(8px)',
            borderColor: 'rgba(42, 52, 82, 0.6)',
          }}
        >
          {/* 装饰性径向光晕(科技舱体氛围) */}
          <div
            className="pointer-events-none absolute inset-0"
            style={{
              background:
                'radial-gradient(ellipse at 50% 30%, rgba(0, 229, 255, 0.08) 0%, transparent 60%)',
            }}
            aria-hidden="true"
          />

          {/* 网格纹理背景 */}
          <div
            className="pointer-events-none absolute inset-0 opacity-20"
            style={{
              backgroundImage:
                'linear-gradient(rgba(42, 52, 82, 0.4) 1px, transparent 1px), linear-gradient(90deg, rgba(42, 52, 82, 0.4) 1px, transparent 1px)',
              backgroundSize: '32px 32px',
              maskImage: 'radial-gradient(ellipse 70% 50% at 50% 40%, black 20%, transparent 70%)',
              WebkitMaskImage:
                'radial-gradient(ellipse 70% 50% at 50% 40%, black 20%, transparent 70%)',
            }}
            aria-hidden="true"
          />

          {/* 数字人容器:科技感玻璃拟态边框 */}
          <div data-role="avatar-container" className="relative z-10 w-full max-w-xs">
            <div
              className="relative rounded-2xl p-5"
              style={{
                background:
                  'linear-gradient(145deg, rgba(26, 34, 56, 0.7) 0%, rgba(18, 24, 41, 0.5) 100%)',
                backdropFilter: 'blur(10px)',
                WebkitBackdropFilter: 'blur(10px)',
                border: '1px solid rgba(0, 229, 255, 0.2)',
                boxShadow: `
                  0 0 40px rgba(0, 229, 255, 0.1),
                  0 8px 32px rgba(0, 0, 0, 0.3),
                  inset 0 1px 0 rgba(255, 255, 255, 0.06),
                  inset 0 -1px 0 rgba(0, 0, 0, 0.2)
                `,
              }}
            >
              {/* 角落装饰 - HUD风格 */}
              <div
                className="absolute top-3 left-3 size-3 border-t-2 border-l-2"
                style={{ borderColor: 'rgba(0, 229, 255, 0.5)' }}
                aria-hidden="true"
              />
              <div
                className="absolute top-3 right-3 size-3 border-t-2 border-r-2"
                style={{ borderColor: 'rgba(0, 229, 255, 0.5)' }}
                aria-hidden="true"
              />
              <div
                className="absolute bottom-3 left-3 size-3 border-b-2 border-l-2"
                style={{ borderColor: 'rgba(0, 229, 255, 0.5)' }}
                aria-hidden="true"
              />
              <div
                className="absolute bottom-3 right-3 size-3 border-b-2 border-r-2"
                style={{ borderColor: 'rgba(0, 229, 255, 0.5)' }}
                aria-hidden="true"
              />

              {/* 装饰性光晕(数字人区域氛围) */}
              <div
                className="pointer-events-none absolute -top-8 left-1/2 size-32 -translate-x-1/2 rounded-full opacity-20 blur-2xl"
                style={{ background: 'linear-gradient(135deg, #00e5ff, #7c4dff)' }}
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

          {/* ended 态提示：正在生成评分 */}
          {panelState === 'ended' && isSubmitting && (
            <div
              data-role="ended-loading"
              className="relative z-10 flex items-center gap-2 rounded-full border border-primary/30 bg-primary/10 px-4 py-2 text-sm"
            >
              <Loader2Icon className="size-4 animate-spin text-primary" aria-hidden="true" />
              <span className="text-primary-foreground">正在生成最终评分...</span>
            </div>
          )}
        </aside>

        {/* ----------------------------------------------------------------
         * 右侧控制面板 — 交互矩阵(data-density="high")
         * 玻璃拟态背景 + 科技感边框
         * ---------------------------------------------------------------- */}
        <main
          data-zone="control-matrix"
          data-density="high"
          data-components="role-selector,pressure-controller,question-display,answer-input"
          data-state={panelState}
          className={cn(
            'relative flex flex-col gap-5 p-4 transition-all duration-200 lg:p-6',
            isControlPanelDimmed && 'grayscale-[30%]',
            isControlPanelDisabled && 'pointer-events-none opacity-60',
          )}
          style={{
            background:
              'linear-gradient(180deg, rgba(18, 24, 41, 0.4) 0%, rgba(26, 34, 56, 0.3) 100%)',
            backdropFilter: 'blur(6px)',
            WebkitBackdropFilter: 'blur(6px)',
          }}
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
          <QuestionDisplay
            questionId={question.question_id}
            questionText={question.question_text}
            audioUrl={question.audio_url}
            questionIndex={questionIndex}
            positionTitle={positionTitle}
            currentScore={currentScore}
          />

          {/* 回答输入区(AI 原生界面协议 §2.4) */}
          <div data-role="answer-input" className="flex flex-1 flex-col gap-3">
            <FieldGroup className="relative flex-1 gap-3">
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
                  placeholder="请在此输入你的回答，或使用下方语音输入功能..."
                  aria-describedby="answer-count"
                  className="resize-none bg-input/60 transition-colors focus-visible:ring-primary/30"
                />
              </Field>
            </FieldGroup>

            {/* 实时语音输入组件 */}
            <RealtimeVoiceInput
              onTranscriptChange={handleVoiceTranscript}
              disabled={isSubmitting || isControlPanelDisabled}
              avatarStatus={avatarStatus}
              onUserInterrupt={onUserInterrupt}
              resetKey={`${question.question_id}-${question.question_text.slice(0, 30)}`}
            />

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
                  <span>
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
                  </span>
                </Button>
              </div>
            </div>
          </div>
        </main>
      </div>

      {/* ====================================================================
       * 底部信息栏 — 实时状态流(AI 原生界面协议 §2.3 / §2.4)
       * 嵌入 Waveform 组件(StatusFooter 内部集成)
       * ==================================================================== */}
      <StatusFooter
        currentRound={questionIndex}
        totalRounds={8}
        state={panelState}
        isMicActive={false}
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
                <span>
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
                </span>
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
