/**
 * QuestionDisplay — 题目展示区组件
 *
 * 职责:
 *  - 展示题目文本，支持 TTS 降级时的打字机效果
 *  - 显示题号徽章、岗位名称、当前得分
 *  - 打字机效果：每字 50ms，TTS 降级时触发
 *
 * 打字机效果设计:
 *  - 触发条件：audioUrl 为空（TTS 降级，无音频可播放）
 *  - 行为：题目文本逐字显示，模拟数字人"说话"
 *  - 完成后保持完整文本，避免重复触发
 *  - 监听 questionId 变化：题目切换时重置打字机
 *  - audioUrl 非空时直接显示完整文本（正常 TTS 路径，不打字机）
 */
import { useEffect, useRef, useState } from 'react'

import { Badge } from '@/components/ui/badge'
import { cn } from '@/lib/utils'

export interface QuestionDisplayProps {
  /** 题目 ID（用于打字机重置） */
  questionId: number | string
  /** 题目文本 */
  questionText: string
  /** TTS 音频 URL，为空表示 TTS 降级，使用打字机效果 */
  audioUrl?: string | null
  /** 题号（从 1 开始） */
  questionIndex: number
  /** 岗位名称（可选） */
  positionTitle?: string
  /** 当前累计得分 */
  currentScore: number
  className?: string
}

export function QuestionDisplay({
  questionId,
  questionText,
  audioUrl,
  questionIndex,
  positionTitle,
  currentScore,
  className,
}: QuestionDisplayProps) {
  /**
   * TTS 降级打字机效果。
   *
   * 触发条件：audioUrl 为空（TTS 降级，无音频可播放）。
   * 行为：题目文本逐字显示（每字 50ms），模拟数字人"说话"。
   * 完成后保持完整文本，避免重复触发。
   *
   * 设计取舍：
   *  - 每字 50ms：50 字题目约 2.5s
   *  - 监听 questionId 变化：题目切换时重置打字机
   *  - audioUrl 非空时直接显示完整文本（正常 TTS 路径，不打字机）
   *  - 双重保险：effect 开始时先清空 typewriterText，避免新旧内容叠加
   */
  const isTtsDegraded = !audioUrl
  const [typewriterText, setTypewriterText] = useState(isTtsDegraded ? '' : questionText)
  const typewriterTimerRef = useRef<ReturnType<typeof setInterval> | null>(null)

  useEffect(() => {
    // 清理上一题的打字机定时器（幂等）
    if (typewriterTimerRef.current) {
      clearInterval(typewriterTimerRef.current)
      typewriterTimerRef.current = null
    }

    if (!isTtsDegraded) {
      // TTS 正常：直接显示完整文本
      setTypewriterText(questionText)
      return
    }

    // TTS 降级：先清空，再启动打字机效果（确保旧内容完全清除）
    setTypewriterText('')
    const fullText = questionText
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
      }, 50)
    }, 0)

    return () => {
      clearTimeout(startTimer)
      if (typewriterTimerRef.current) {
        clearInterval(typewriterTimerRef.current)
        typewriterTimerRef.current = null
      }
    }
  }, [questionId, questionText, isTtsDegraded])

  return (
    <section
      data-role="question-display"
      data-question-id={questionId}
      data-round={questionIndex}
      className={cn(
        'flex flex-col gap-3 rounded-xl border border-border/60 bg-background/40 p-4',
        className,
      )}
    >
      <div className="flex flex-wrap items-center gap-2">
        <Badge
          variant="outline"
          className="border-primary/40 bg-primary/5 font-medium text-primary"
        >
          第 {questionIndex} 题
        </Badge>
        {positionTitle && <span className="text-xs text-muted-foreground">{positionTitle}</span>}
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
          isTtsDegraded && typewriterText.length < questionText.length
            ? "after:ml-0.5 after:inline-block after:w-0.5 after:animate-pulse after:bg-primary after:content-['']"
            : '',
        )}
      >
        {typewriterText}
      </h2>
    </section>
  )
}
