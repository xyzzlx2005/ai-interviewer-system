/**
 * 答题页（/assessment/:type）
 *
 * 功能：
 *  - 加载题目，渲染 QuestionPlayer 组件
 *  - 支持继续未完成的测评
 *  - 自动保存进度
 *  - 提交后跳转到结果页
 */
import { useCallback, useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { ArrowLeftIcon, AlertTriangleIcon } from 'lucide-react'
import { toast } from 'sonner'
import axios from 'axios'

import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { QuestionPlayer } from '@/components/assessment/QuestionPlayer'
import { useAbortController } from '@/hooks/use-abort-controller'
import { useDebouncedFn } from '@/hooks/use-debounced-fn'
import { saveProgress, startAssessment, submitAssessment } from '@/services/assessmentService'
import type {
  AssessmentQuestion,
  AssessmentType,
  StartAssessmentResponse,
} from '@/types/assessment'

type PageState = 'loading' | 'ready' | 'submitting' | 'error'

const VALID_TYPES: AssessmentType[] = ['holland', 'mbti']

export function AssessmentPlayPage() {
  const { type } = useParams<{ type: string }>()
  const navigate = useNavigate()

  const [pageState, setPageState] = useState<PageState>('loading')
  const [errorMsg, setErrorMsg] = useState('')
  const [assessmentId, setAssessmentId] = useState<number | null>(null)
  const [questions, setQuestions] = useState<AssessmentQuestion[]>([])
  const [currentIndex, setCurrentIndex] = useState(0)
  const [answers, setAnswers] = useState<Record<string, number | string>>({})

  const { newController, abort } = useAbortController()
  const { newController: newSaveController, abort: _abortSave } = useAbortController()
  const assessmentType = VALID_TYPES.includes(type as AssessmentType)
    ? (type as AssessmentType)
    : null

  const loadAssessment = useCallback(async () => {
    if (!assessmentType) {
      setErrorMsg('无效的测评类型')
      setPageState('error')
      return
    }

    const controller = newController()
    try {
      setPageState('loading')
      const result: StartAssessmentResponse = await startAssessment(
        assessmentType,
        controller.signal,
      )

      setAssessmentId(result.assessment_id)
      setQuestions(result.questions)
      setCurrentIndex(result.current_question || 0)
      setAnswers(result.answers || {})
      setPageState('ready')
    } catch (err) {
      if (axios.isCancel(err)) {
        return
      }
      if (err instanceof DOMException && err.name === 'AbortError') {
        return
      }
      setErrorMsg(err instanceof Error ? err.message : '加载测评失败')
      setPageState('error')
    }
  }, [assessmentType, newController])

  useEffect(() => {
    void loadAssessment()
    return () => {
      abort()
    }
  }, [loadAssessment, abort])

  const saveProgressNow = useCallback(async () => {
    if (assessmentId === null) return
    const controller = newSaveController()
    try {
      await saveProgress(
        assessmentId,
        {
          current_question: currentIndex,
          answers,
        },
        controller.signal,
      )
    } catch (err) {
      if (axios.isCancel(err)) return
      if (err instanceof DOMException && err.name === 'AbortError') return
      console.warn('[assessment] 保存进度失败:', err)
    }
  }, [assessmentId, currentIndex, answers, newSaveController])

  const { debouncedFn: debouncedSave, flush: flushSave } = useDebouncedFn(saveProgressNow, 500)

  const handleAnswerChange = useCallback(
    (questionId: number, value: number | string) => {
      setAnswers((prev) => ({ ...prev, [questionId]: value }))
      debouncedSave()
    },
    [debouncedSave],
  )

  useEffect(() => {
    flushSave()
  }, [currentIndex, flushSave])

  const handleSubmit = useCallback(async () => {
    if (assessmentId === null) return

    const controller = newController()
    try {
      setPageState('submitting')
      flushSave()
      const result = await submitAssessment(assessmentId, controller.signal)

      toast.success('测评提交成功！')
      navigate(`/assessment/result/${result.assessment_id}`)
    } catch (err) {
      if (axios.isCancel(err)) {
        return
      }
      if (err instanceof DOMException && err.name === 'AbortError') {
        return
      }
      toast.error(err instanceof Error ? err.message : '提交失败')
      setPageState('ready')
    }
  }, [assessmentId, flushSave, navigate, newController])

  // 无效类型
  if (!assessmentType) {
    return (
      <div className="mx-auto max-w-2xl">
        <Card>
          <CardContent className="flex flex-col items-center gap-4 py-12">
            <AlertTriangleIcon className="size-10 text-destructive" />
            <p className="text-sm text-muted-foreground">无效的测评类型</p>
            <Button variant="outline" onClick={() => navigate('/assessment')}>
              返回测评首页
            </Button>
          </CardContent>
        </Card>
      </div>
    )
  }

  // 加载中
  if (pageState === 'loading') {
    return (
      <div className="mx-auto w-full max-w-2xl space-y-6">
        <Button
          variant="ghost"
          size="sm"
          onClick={() => navigate('/assessment')}
          className="w-fit gap-1.5"
        >
          <ArrowLeftIcon className="size-4" />
          返回
        </Button>
        <Card>
          <CardContent className="flex flex-col items-center gap-4 py-12">
            <Skeleton className="size-16 rounded-xl" />
            <Skeleton className="h-5 w-48" />
            <Skeleton className="h-4 w-32" />
          </CardContent>
        </Card>
      </div>
    )
  }

  // 错误
  if (pageState === 'error') {
    return (
      <div className="mx-auto w-full max-w-2xl space-y-6">
        <Button
          variant="ghost"
          size="sm"
          onClick={() => navigate('/assessment')}
          className="w-fit gap-1.5"
        >
          <ArrowLeftIcon className="size-4" />
          返回
        </Button>
        <Card>
          <CardContent className="flex flex-col items-center gap-4 py-12">
            <AlertTriangleIcon className="size-10 text-destructive" />
            <div className="text-center">
              <p className="font-medium text-foreground">加载测评失败</p>
              {errorMsg && <p className="mt-1 text-sm text-muted-foreground">{errorMsg}</p>}
            </div>
            <div className="flex gap-2">
              <Button variant="outline" onClick={() => navigate('/assessment')}>
                返回
              </Button>
              <Button onClick={() => void loadAssessment()}>重试</Button>
            </div>
          </CardContent>
        </Card>
      </div>
    )
  }

  // 准备就绪
  if (pageState === 'ready' || pageState === 'submitting') {
    return (
      <div className="mx-auto w-full max-w-2xl space-y-6" data-role="assessment-play-page">
        <Button
          variant="ghost"
          size="sm"
          onClick={() => navigate('/assessment')}
          className="w-fit gap-1.5"
        >
          <ArrowLeftIcon className="size-4" />
          返回
        </Button>

        <QuestionPlayer
          questions={questions}
          currentIndex={currentIndex}
          answers={answers}
          onAnswerChange={handleAnswerChange}
          onIndexChange={setCurrentIndex}
          onSave={() => void saveProgressNow()}
          onSubmit={() => void handleSubmit()}
          isSubmitting={pageState === 'submitting'}
        />
      </div>
    )
  }

  return null
}
