/**
 * CandidateQuestionDialog — 候选人反问弹窗
 *
 * 功能:
 *  - 输入问题 → 提交 → 展示 AI 回答 + 问题质量评分 + 问题分类
 *  - 关闭时清空输入和回答
 *
 * Props:
 *  - open: 弹窗是否打开
 *  - onOpenChange: 弹窗打开状态变化回调
 *  - sessionId: 会话 ID（用于反问环节 API 调用）
 *  - disabled: 是否禁用提交（可选，默认 false）
 */
import { useState } from 'react'
import { toast } from 'sonner'
import { Loader2Icon, MessageCircleQuestionIcon, SendIcon } from 'lucide-react'

import {
  AlertDialog,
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
import { Field, FieldLabel } from '@/components/ui/field'
import { Textarea } from '@/components/ui/textarea'
import { candidateQuestion } from '@/services/interviewService'
import type { CandidateAnswerResponse } from '@/types/interview'

export interface CandidateQuestionDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  sessionId: number
  disabled?: boolean
}

export function CandidateQuestionDialog({
  open,
  onOpenChange,
  sessionId,
  disabled = false,
}: CandidateQuestionDialogProps) {
  const [candidateQuestionText, setCandidateQuestionText] = useState('')
  const [candidateAnswer, setCandidateAnswer] = useState<CandidateAnswerResponse | null>(null)
  const [isCandidateQuestionLoading, setIsCandidateQuestionLoading] = useState(false)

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

  function handleCandidateQuestionClose(open: boolean) {
    if (!open) {
      setCandidateQuestionText('')
      setCandidateAnswer(null)
    }
    onOpenChange(open)
  }

  return (
    <AlertDialog open={open} onOpenChange={handleCandidateQuestionClose}>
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
              disabled={isCandidateQuestionLoading || disabled}
              placeholder="例如：这个岗位的主要挑战是什么？"
              className="resize-none bg-input/60"
            />
          </Field>

          <div className="flex justify-end">
            <Button
              type="button"
              onClick={handleCandidateQuestionSubmit}
              disabled={isCandidateQuestionLoading || !candidateQuestionText.trim() || disabled}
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
  )
}
