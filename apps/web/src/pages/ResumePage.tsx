import { FileText, Info } from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { toast } from 'sonner'

import { ResumeForm } from '@/components/resume/ResumeForm'
import { Card, CardContent } from '@/components/ui/card'
import { ErrorState } from '@/components/ui/error-state'
import { Field, FieldGroup } from '@/components/ui/field'
import { Skeleton } from '@/components/ui/skeleton'
import { formatDateTime } from '@/lib/format'
import { ApiError } from '@/services/api'
import { getResume, updateResume } from '@/services/resumeService'
import type { ResumeResponse, ResumeUpdateRequest } from '@/types/resume'

/**
 * 简历录入页（/resume）
 *
 * 职责：
 *  - 加载已有简历（GET /api/resume）：200 回显、404 新建态、500 错误态
 *  - 保存简历（PUT /api/resume）：成功 toast、失败 toast.error
 *  - 加载中显示骨架屏，错误态显示重试按钮
 *
 * 视觉优化：页面标题区域增加品牌图标装饰，提示横幅优化视觉层次，
 * 卡片增加微妙顶部渐变装饰。
 */
type PageStatus = 'loading' | 'error' | 'notFound' | 'loaded'

export function ResumePage() {
  const [status, setStatus] = useState<PageStatus>('loading')
  const [resume, setResume] = useState<ResumeResponse | null>(null)
  const [loadError, setLoadError] = useState('')

  const loadResume = useCallback(async () => {
    setStatus('loading')
    setLoadError('')
    try {
      const data = await getResume()
      setResume(data)
      setStatus('loaded')
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.code === 'NOT_FOUND_002') {
          // 用户未录入简历：进入新建态
          setStatus('notFound')
          return
        }
        if (err.isUnauthorized) {
          // 全局已处理 401 跳转登录，此处不重复提示
          return
        }
        setLoadError(err.message)
      } else {
        setLoadError('加载简历失败，请稍后重试')
      }
      setStatus('error')
    }
  }, [])

  // 首次加载
  useEffect(() => {
    void loadResume()
  }, [loadResume])

  const handleSave = useCallback(async (payload: ResumeUpdateRequest) => {
    try {
      const data = await updateResume(payload)
      setResume(data)
      setStatus('loaded')
      toast.success('简历保存成功')
    } catch (err) {
      const message = err instanceof ApiError ? err.message : '保存失败，请稍后重试'
      toast.error(message, { duration: 5000 })
    }
  }, [])

  // 页面状态语义映射：loading / error / create(新建态) / success
  const pageState: 'loading' | 'error' | 'create' | 'success' =
    status === 'notFound' ? 'create' : status === 'loaded' ? 'success' : status

  return (
    <div
      className="mx-auto w-full max-w-3xl animate-fade-in"
      data-page="resume"
      data-role="form-page"
      data-state={pageState}
    >
      {/* 页面标题区域 */}
      <div
        className="relative mb-6 flex items-center gap-4 overflow-hidden rounded-xl border border-border/60 bg-card p-5 shadow-sm"
        data-zone="page-header"
        data-purpose="resume-title"
      >
        <div
          className="pointer-events-none absolute -top-8 -right-8 size-32 rounded-full bg-brand-gradient opacity-[0.06] blur-2xl"
          aria-hidden="true"
        />
        <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-brand-gradient shadow-md shadow-accent/20">
          <FileText className="size-5 text-white" aria-hidden="true" />
        </div>
        <div className="flex flex-col gap-1">
          <h1 className="text-xl font-semibold tracking-tight" data-role="page-title">
            我的简历
          </h1>
          <p className="text-sm text-muted-foreground">手动录入简历信息，用于面试个性化出题</p>
        </div>
      </div>

      <Card
        className="overflow-hidden"
        data-zone="resume-form"
        data-role="content-area"
        data-state={pageState}
      >
        {/* 顶部装饰条 */}
        <div className="h-1 w-full bg-brand-gradient" aria-hidden="true" />

        <CardContent className="pt-6">
          {status === 'loading' && <ResumeSkeleton />}

          {status === 'error' && (
            <ErrorState description={loadError || '加载失败'} onRetry={loadResume} />
          )}

          {(status === 'loaded' || status === 'notFound') && (
            <div className="flex flex-col gap-5">
              {status === 'notFound' && <InfoBanner />}
              {status === 'loaded' && resume && (
                <div
                  className="flex items-center gap-2 rounded-lg bg-muted/40 px-3 py-2 text-xs text-muted-foreground"
                  data-role="last-saved"
                >
                  <span className="inline-block size-1.5 rounded-full bg-success" />
                  最后保存于 {formatDateTime(resume.updated_at)}
                </div>
              )}
              <ResumeForm
                defaultValues={
                  resume
                    ? {
                        education: resume.education,
                        project_exp: resume.project_exp,
                        skills: resume.skills,
                        awards: resume.awards ?? '',
                      }
                    : undefined
                }
                onSubmit={handleSave}
              />
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}

/** 简历加载骨架屏（4 个 Textarea 占位） */
function ResumeSkeleton() {
  return (
    <FieldGroup className="gap-6">
      {Array.from({ length: 4 }).map((_, i) => (
        <Field key={i}>
          <Skeleton className="h-5 w-28" />
          <Skeleton className="h-32 w-full rounded-lg" />
          <div className="flex justify-between">
            <Skeleton className="h-3 w-40" />
            <Skeleton className="h-3 w-20" />
          </div>
        </Field>
      ))}
      <div className="flex justify-end">
        <Skeleton className="h-8 w-24 rounded-lg" />
      </div>
    </FieldGroup>
  )
}

/** 新建态提示横幅 */
function InfoBanner() {
  return (
    <div
      className="flex items-center gap-3 rounded-xl border border-accent/20 bg-gradient-to-r from-accent/8 to-accent/3 p-4"
      role="status"
    >
      <div className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-accent/15">
        <Info className="size-4 text-accent" aria-hidden="true" />
      </div>
      <p className="text-sm text-muted-foreground">尚未录入简历，请完善信息以获得更好的面试体验</p>
    </div>
  )
}
