/**
 * QuestionPlayer 答题器组件
 *
 * 功能：
 *  - 单题展示，进度条
 *  - 上/下一题导航
 *  - 支持两种题型：likert（5级量表）和 forced（二选一迫选）
 *  - 自动保存进度（防抖3秒，或切换题目时保存）
 *  - 最后一题显示"提交测评"按钮
 */
import { useCallback, useEffect, useRef, useState } from 'react'
import { ChevronLeftIcon, ChevronRightIcon, CheckCircleIcon } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { cn } from '@/lib/utils'
import type { AssessmentQuestion } from '@/types/assessment'

interface QuestionPlayerProps {
  questions: AssessmentQuestion[]
  currentIndex: number
  answers: Record<string, number | string>
  onAnswerChange: (questionId: number, value: number | string) => void
  onIndexChange: (index: number) => void
  onSave: () => void
  onSubmit: () => void
  isSubmitting?: boolean
}

/** 防抖保存延迟（毫秒） */
const SAVE_DEBOUNCE_MS = 3000

export function QuestionPlayer({
  questions,
  currentIndex,
  answers,
  onAnswerChange,
  onIndexChange,
  onSave,
  onSubmit,
  isSubmitting = false,
}: QuestionPlayerProps) {
  const [isSaving, setIsSaving] = useState(false)
  const saveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const currentQuestion = questions[currentIndex]
  const total = questions.length
  const progress = ((currentIndex + 1) / total) * 100
  const isLast = currentIndex === total - 1
  const isFirst = currentIndex === 0
  const currentAnswer = answers[currentQuestion?.question_id]

  const debouncedSave = useCallback(() => {
    if (saveTimerRef.current) {
      clearTimeout(saveTimerRef.current)
    }
    setIsSaving(true)
    saveTimerRef.current = setTimeout(() => {
      onSave()
      setTimeout(() => setIsSaving(false), 300)
    }, SAVE_DEBOUNCE_MS)
  }, [onSave])

  useEffect(() => {
    return () => {
      if (saveTimerRef.current) {
        clearTimeout(saveTimerRef.current)
      }
    }
  }, [])

  function handleAnswer(value: number | string) {
    if (!currentQuestion) return
    onAnswerChange(currentQuestion.question_id, value)
    debouncedSave()
  }

  function handlePrev() {
    if (isFirst) return
    if (saveTimerRef.current) {
      clearTimeout(saveTimerRef.current)
      onSave()
    }
    onIndexChange(currentIndex - 1)
  }

  function handleNext() {
    if (isLast) return
    if (saveTimerRef.current) {
      clearTimeout(saveTimerRef.current)
      onSave()
    }
    onIndexChange(currentIndex + 1)
  }

  function handleSubmit() {
    if (saveTimerRef.current) {
      clearTimeout(saveTimerRef.current)
    }
    onSubmit()
  }

  if (!currentQuestion) return null

  return (
    <div className="mx-auto w-full max-w-2xl space-y-6" data-role="question-player">
      {/* 进度条 */}
      <div className="space-y-2" data-role="progress-section">
        <div className="flex items-center justify-between text-sm">
          <span className="text-muted-foreground">
            第 <span className="font-medium text-foreground">{currentIndex + 1}</span> / {total} 题
          </span>
          {isSaving && (
            <span className="text-xs text-muted-foreground animate-pulse">自动保存中...</span>
          )}
        </div>
        <div
          className="h-2 w-full overflow-hidden rounded-full bg-muted"
          role="progressbar"
          aria-valuenow={Math.round(progress)}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label="答题进度"
        >
          <div
            className="h-full rounded-full bg-gradient-to-r from-accent to-primary transition-all duration-500 ease-out"
            style={{ width: `${progress}%` }}
          />
        </div>
      </div>

      {/* 题目卡片 */}
      <Card className="overflow-hidden" data-role="question-card">
        <CardContent className="p-6 sm:p-8">
          <div className="space-y-6">
            {/* 题目文本 */}
            <div className="space-y-2">
              <div className="text-xs font-medium text-accent uppercase tracking-wider">
                {currentQuestion.question_type === 'likert' ? '量表题' : '迫选题'}
              </div>
              <h2 className="text-lg font-medium leading-relaxed text-foreground sm:text-xl">
                {currentQuestion.question_text}
              </h2>
            </div>

            {/* 选项 */}
            <div
              className={cn(
                'space-y-3',
                currentQuestion.question_type === 'likert' && 'sm:space-y-2',
              )}
              data-role="answer-options"
            >
              {currentQuestion.question_type === 'likert' ? (
                <div className="grid grid-cols-5 gap-2">
                  {currentQuestion.options.map((optionLabel, index) => {
                    const value = index + 1
                    const isSelected = currentAnswer === value
                    return (
                      <button
                        key={value}
                        type="button"
                        onClick={() => handleAnswer(value)}
                        className={cn(
                          'flex flex-col items-center gap-1.5 rounded-xl border-2 p-3 transition-all duration-200',
                          'hover:border-accent/50 hover:bg-accent/5',
                          isSelected
                            ? 'border-accent bg-accent/10 text-accent shadow-sm'
                            : 'border-border bg-card text-foreground',
                        )}
                        data-role="likert-option"
                        data-value={value}
                        aria-pressed={isSelected}
                      >
                        <span
                          className={cn(
                            'flex size-6 items-center justify-center rounded-full text-xs font-bold',
                            isSelected ? 'bg-accent text-white' : 'bg-muted text-muted-foreground',
                          )}
                        >
                          {value}
                        </span>
                        <span className="text-[10px] leading-tight text-center sm:text-xs">
                          {optionLabel}
                        </span>
                      </button>
                    )
                  })}
                </div>
              ) : (
                <div className="space-y-3">
                  {currentQuestion.options.map((optionLabel, index) => {
                    const value = String.fromCharCode(65 + index)
                    const isSelected = currentAnswer === value
                    return (
                      <button
                        key={value}
                        type="button"
                        onClick={() => handleAnswer(value)}
                        className={cn(
                          'flex w-full items-start gap-3 rounded-xl border-2 p-4 text-left transition-all duration-200',
                          'hover:border-accent/50 hover:bg-accent/5',
                          isSelected
                            ? 'border-accent bg-accent/10 shadow-sm'
                            : 'border-border bg-card',
                        )}
                        data-role="forced-option"
                        data-value={value}
                        aria-pressed={isSelected}
                      >
                        <span
                          className={cn(
                            'mt-0.5 flex size-6 flex-shrink-0 items-center justify-center rounded-full text-xs font-bold',
                            isSelected ? 'bg-accent text-white' : 'bg-muted text-muted-foreground',
                          )}
                        >
                          {value}
                        </span>
                        <span
                          className={cn(
                            'text-sm leading-relaxed',
                            isSelected ? 'text-accent-foreground' : 'text-foreground',
                          )}
                        >
                          {optionLabel}
                        </span>
                      </button>
                    )
                  })}
                </div>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* 导航按钮 */}
      <div className="flex items-center justify-between" data-role="navigation-buttons">
        <Button variant="outline" onClick={handlePrev} disabled={isFirst} className="gap-1.5">
          <ChevronLeftIcon className="size-4" />
          上一题
        </Button>

        {isLast ? (
          <Button
            onClick={handleSubmit}
            disabled={isSubmitting || currentAnswer === undefined}
            className="gap-1.5"
          >
            <CheckCircleIcon className="size-4" />
            {isSubmitting ? '提交中...' : '提交测评'}
          </Button>
        ) : (
          <Button onClick={handleNext} disabled={currentAnswer === undefined} className="gap-1.5">
            下一题
            <ChevronRightIcon className="size-4" />
          </Button>
        )}
      </div>
    </div>
  )
}
