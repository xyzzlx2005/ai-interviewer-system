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
import { ArrowLeftIcon, Loader2Icon, SendIcon } from 'lucide-react'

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
import { Field, FieldGroup, FieldLabel } from '@/components/ui/field'
import { Textarea } from '@/components/ui/textarea'
import { cn } from '@/lib/utils'
import type { QuestionWithAudio } from '@/types/interview'

export interface InterviewRoomProps {
  /** 当前题目(含 TTS 音频 URL 与 avatar_state 透传给数字人) */
  question: QuestionWithAudio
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
  /** 数字人音频播放完毕回调 */
  onSpeakingEnd: () => void
  /** 数字人音频加载/播放失败回调 */
  onError: () => void
  className?: string
}

/**
 * 将 DigitalHumanStatus(3 态)映射为 PanelAvatarState(5 态)。
 * - ended 态由内部 ended 标志驱动(确认结束面试后置 true)
 * - idle/speaking/thinking 直接映射
 * - listening 态当前契约未使用(语音输入为 P2),保留枚举占位
 *
 * 状态映射表(与 spec.md §1.1 状态语义色一致):
 * | avatarStatus | ended   | PanelAvatarState |
 * |--------------|---------|------------------|
 * | idle         | false   | idle             |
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
    case 'idle':
    default:
      return 'idle'
  }
}

export function InterviewRoom({
  question,
  questionIndex,
  positionTitle,
  currentScore,
  avatarStatus,
  isSubmitting,
  onSubmit,
  onEnd,
  onSpeakingEnd,
  onError,
  className,
}: InterviewRoomProps) {
  const [answer, setAnswer] = useState('')
  const [endOpen, setEndOpen] = useState(false)
  const [ended, setEnded] = useState(false)
  const [pressureLevel, setPressureLevel] = useState<PressureLevel>('mid')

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

  function handleConfirmEnd() {
    setEndOpen(false)
    setEnded(true)
    onEnd()
  }

  function handleBack() {
    // 返回按钮:面试中返回视为离开面试舱,触发确认对话框(与结束面试共用确认流程)
    setEndOpen(true)
  }

  return (
    <div
      data-page="interview-room"
      data-layout="split-vertical"
      data-ratio="37.5:62.5"
      data-state-machine="avatarState"
      data-current-state={panelState}
      data-breakpoints='{"desktop":">=1024px","tablet":"768-1023px","mobile":"<768px"}'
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
              <span className="ml-auto text-sm text-muted-foreground">
                当前得分:
                <span className="ml-1 bg-brand-gradient bg-clip-text font-semibold text-transparent">
                  {currentScore}
                </span>
              </span>
            </div>
            <h2
              data-role="question-title"
              className="whitespace-pre-wrap text-base leading-relaxed font-medium text-foreground"
            >
              {question.question_text}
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
        positionTitle={positionTitle}
        currentQuestion={question.question_text}
        finalScore={currentScore}
      />

      {/* ====================================================================
       * 结束面试确认对话框(破坏性确认,保留原功能)
       * ==================================================================== */}
      <AlertDialog open={endOpen} onOpenChange={setEndOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>结束面试?</AlertDialogTitle>
            <AlertDialogDescription>
              结束后将生成最终评分,无法继续回答当前题目。
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>取消</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              className="font-medium"
              onClick={handleConfirmEnd}
            >
              确认结束
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
