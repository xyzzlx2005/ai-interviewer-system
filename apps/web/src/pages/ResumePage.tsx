import {
  FileText,
  Info,
  Sparkles,
  ChevronDown,
  ChevronRight,
  FileUp,
  Wand2,
  Mic,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { toast } from 'sonner'

import { ParseResultReview } from '@/components/resume/ParseResultReview'
import { ResumeForm } from '@/components/resume/ResumeForm'
import { ResumeUploader } from '@/components/resume/ResumeUploader'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { ErrorState } from '@/components/ui/error-state'
import { Field, FieldGroup } from '@/components/ui/field'
import { Skeleton } from '@/components/ui/skeleton'
import { cn } from '@/lib/utils'
import { formatDateTime } from '@/lib/format'
import { ApiError } from '@/services/api'
import { getResume, updateResume } from '@/services/resumeService'
import type {
  ExtractedData,
  ParseResumeResponse,
  ResumeResponse,
  ResumeUpdateRequest,
} from '@/types/resume'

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

interface ResumeSuggestion {
  category: string
  priority: 'high' | 'medium' | 'low'
  title: string
  description: string
}

/**
 * 简历优化建议规则引擎（P1-5 功能，前端规则生成，零成本）
 * 基于内容长度、结构完整性、关键词丰富度等维度给出建议
 */
function generateResumeSuggestions(resume: {
  education: string
  project_exp: string
  skills: string
  awards?: string
}): ResumeSuggestion[] {
  const suggestions: ResumeSuggestion[] = []

  // 教育经历分析
  const eduLen = resume.education.trim().length
  if (eduLen === 0) {
    suggestions.push({
      category: '教育经历',
      priority: 'high',
      title: '请补充教育经历',
      description: '教育经历是面试官了解你的基础背景，请填写学校、专业、学历和在校时间。',
    })
  } else if (eduLen < 50) {
    suggestions.push({
      category: '教育经历',
      priority: 'medium',
      title: '教育经历可以更丰富',
      description: '建议补充 GPA、核心课程、学术成果等信息，让面试官更全面地了解你的学术背景。',
    })
  }

  // 项目经验分析
  const projLen = resume.project_exp.trim().length
  const hasSTAR = /负责|主导|参与|完成|优化|提升|实现|设计/g.test(resume.project_exp)
  if (projLen === 0) {
    suggestions.push({
      category: '项目经验',
      priority: 'high',
      title: '请补充项目经验',
      description:
        '项目经验是技术面试的核心考察点，请详细描述你做过的项目，包括项目背景、你的职责和技术方案。',
    })
  } else if (projLen < 200) {
    suggestions.push({
      category: '项目经验',
      priority: 'high',
      title: '项目经验描述偏短',
      description:
        '建议使用 STAR 法则（情境-任务-行动-结果）展开描述，重点突出你的技术贡献和项目成果。',
    })
  } else if (!hasSTAR) {
    suggestions.push({
      category: '项目经验',
      priority: 'medium',
      title: '建议突出个人贡献',
      description:
        '在项目描述中多使用"负责""主导""实现""优化"等动词，清晰展示你在项目中的具体角色和贡献。',
    })
  }

  // 技能分析
  const skillsLen = resume.skills.trim().length
  const skillCount = resume.skills
    .trim()
    .split(/[,，、\n；;]/)
    .filter((s) => s.trim().length > 0).length
  if (skillsLen === 0) {
    suggestions.push({
      category: '技能清单',
      priority: 'high',
      title: '请补充技能清单',
      description:
        '列出你掌握的技术栈，包括编程语言、框架、工具等，帮助面试官快速评估你的技术广度。',
    })
  } else if (skillCount < 5) {
    suggestions.push({
      category: '技能清单',
      priority: 'medium',
      title: '技能清单可以更全面',
      description:
        '建议从编程语言、框架、数据库、工具等多个维度梳理你的技能，数量建议在 8-15 项左右。',
    })
  }

  // 奖项与荣誉
  const awardsLen = (resume.awards ?? '').trim().length
  if (awardsLen === 0) {
    suggestions.push({
      category: '奖项荣誉',
      priority: 'low',
      title: '可补充奖项与荣誉',
      description:
        '如果有竞赛获奖、奖学金、认证证书等，补充上去可以增加简历亮点。没有也没关系，可以跳过。',
    })
  }

  // 整体建议
  if (projLen >= 200 && skillCount >= 5 && eduLen >= 50) {
    suggestions.unshift({
      category: '整体评估',
      priority: 'low',
      title: '简历结构完整，继续优化细节',
      description:
        '你的简历已经包含了核心要素，建议进一步量化项目成果（如"提升性能 30%""减少 bug 50%"），让成果更有说服力。',
    })
  }

  return suggestions
}

export function ResumePage() {
  const [status, setStatus] = useState<PageStatus>('loading')
  const [resume, setResume] = useState<ResumeResponse | null>(null)
  const [loadError, setLoadError] = useState('')
  const [showSuggestions, setShowSuggestions] = useState(true)
  const [showUploader, setShowUploader] = useState(false)
  const [parseResult, setParseResult] = useState<ParseResumeResponse | null>(null)
  const [formKey, setFormKey] = useState(0)
  const [pendingFormValues, setPendingFormValues] = useState<Partial<ResumeUpdateRequest> | null>(
    null,
  )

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

  const handleParseSuccess = useCallback((result: ParseResumeResponse) => {
    setParseResult(result)
    toast.success('简历解析成功，请确认后应用')
  }, [])

  const handleApplyParseResult = useCallback(
    (data: ExtractedData) => {
      const currentBase = resume
        ? {
            education: resume.education,
            project_exp: resume.project_exp,
            skills: resume.skills,
            awards: resume.awards ?? '',
          }
        : {
            education: '',
            project_exp: '',
            skills: '',
            awards: '',
          }

      const newValues: ResumeUpdateRequest = {
        education: data.education || currentBase.education,
        project_exp: data.project_exp || currentBase.project_exp,
        skills: data.skills || currentBase.skills,
        awards: currentBase.awards || undefined,
      }

      setPendingFormValues(newValues)
      setFormKey((prev) => prev + 1)
      setParseResult(null)
      setShowUploader(false)
      toast.success('已应用到表单，请检查后保存')
    },
    [resume],
  )

  const handleCloseParseReview = useCallback(() => {
    setParseResult(null)
  }, [])

  // 根据已保存的简历生成优化建议
  const suggestions = useMemo(() => {
    if (!resume) return []
    return generateResumeSuggestions({
      education: resume.education,
      project_exp: resume.project_exp,
      skills: resume.skills,
      awards: resume.awards ?? '',
    })
  }, [resume])

  const highPriorityCount = suggestions.filter((s) => s.priority === 'high').length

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
        <div className="flex flex-1 flex-col gap-1">
          <h1 className="text-xl font-semibold tracking-tight" data-role="page-title">
            我的简历
          </h1>
          <p className="text-sm text-muted-foreground">
            手动录入或上传简历文件，用于面试个性化出题
          </p>
        </div>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => setShowUploader(!showUploader)}
          data-role="toggle-uploader-button"
          disabled={status !== 'loaded' && status !== 'notFound'}
        >
          <FileUp className="size-4" aria-hidden="true" />
          {showUploader ? '收起上传' : '上传简历'}
        </Button>
      </div>

      {showUploader && (status === 'loaded' || status === 'notFound') && (
        <div className="mb-6">
          {parseResult ? (
            <ParseResultReview
              result={parseResult}
              onApply={handleApplyParseResult}
              onClose={handleCloseParseReview}
            />
          ) : (
            <ResumeUploader onParseSuccess={handleParseSuccess} />
          )}
        </div>
      )}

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
                key={formKey}
                defaultValues={
                  pendingFormValues ??
                  (resume
                    ? {
                        education: resume.education,
                        project_exp: resume.project_exp,
                        skills: resume.skills,
                        awards: resume.awards ?? '',
                      }
                    : undefined)
                }
                onSubmit={handleSave}
              />
            </div>
          )}
        </CardContent>
      </Card>

      {/* 简历优化建议面板 */}
      {status === 'loaded' && resume && suggestions.length > 0 && (
        <Card className="mt-6 overflow-hidden" data-role="resume-suggestions">
          <div
            className="h-1 w-full bg-gradient-to-r from-amber-400 to-orange-500"
            aria-hidden="true"
          />
          <CardContent className="pt-5">
            <button
              type="button"
              className="flex w-full items-center gap-3 text-left"
              onClick={() => setShowSuggestions(!showSuggestions)}
              aria-expanded={showSuggestions}
            >
              <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-amber-400 to-orange-500 shadow-md shadow-orange-500/20">
                <Sparkles className="size-5 text-white" />
              </div>
              <div className="flex flex-1 flex-col gap-0.5">
                <span className="font-medium text-foreground">AI 优化建议</span>
                <span className="text-xs text-muted-foreground">
                  共 {suggestions.length} 条建议
                  {highPriorityCount > 0 && (
                    <span className="ml-2 text-rose-500">· {highPriorityCount} 条高优先级</span>
                  )}
                </span>
              </div>
              {showSuggestions ? (
                <ChevronDown className="size-5 text-muted-foreground" />
              ) : (
                <ChevronRight className="size-5 text-muted-foreground" />
              )}
            </button>

            {showSuggestions && (
              <div className="mt-4 flex flex-col gap-3">
                {suggestions.map((s, idx) => (
                  <div
                    key={idx}
                    className={cn(
                      'flex gap-3 rounded-xl border p-4',
                      s.priority === 'high'
                        ? 'border-rose-500/20 bg-rose-500/5'
                        : s.priority === 'medium'
                          ? 'border-amber-500/20 bg-amber-500/5'
                          : 'border-emerald-500/20 bg-emerald-500/5',
                    )}
                  >
                    <div
                      className={cn(
                        'mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full text-xs font-semibold',
                        s.priority === 'high'
                          ? 'bg-rose-500/20 text-rose-600 dark:text-rose-400'
                          : s.priority === 'medium'
                            ? 'bg-amber-500/20 text-amber-600 dark:text-amber-400'
                            : 'bg-emerald-500/20 text-emerald-600 dark:text-emerald-400',
                      )}
                    >
                      {idx + 1}
                    </div>
                    <div className="flex flex-1 flex-col gap-1">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-medium text-foreground">{s.title}</span>
                        <Badge
                          variant="outline"
                          className={cn(
                            'border-transparent text-[10px]',
                            s.priority === 'high'
                              ? 'bg-rose-500/10 text-rose-600 dark:text-rose-400'
                              : s.priority === 'medium'
                                ? 'bg-amber-500/10 text-amber-600 dark:text-amber-400'
                                : 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400',
                          )}
                        >
                          {s.category}
                        </Badge>
                      </div>
                      <p className="text-sm leading-relaxed text-muted-foreground">
                        {s.description}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* 简历工具箱入口 */}
      {status === 'loaded' && resume && (
        <Card className="mt-6 overflow-hidden" data-role="resume-toolbox">
          <div
            className="h-1 w-full bg-gradient-to-r from-accent to-indigo-500"
            aria-hidden="true"
          />
          <CardContent className="pt-5">
            <h3 className="mb-4 text-sm font-medium">简历工具箱</h3>
            <div className="grid grid-cols-3 gap-3">
              <Link to="/resume/optimize" className="block">
                <div className="flex flex-col items-center gap-2 rounded-lg border p-4 transition-colors hover:border-accent/40 hover:bg-accent/5">
                  <Wand2 className="size-6 text-accent" />
                  <span className="text-sm font-medium">智能优化</span>
                  <span className="text-xs text-muted-foreground">AI 润色简历</span>
                </div>
              </Link>
              <Link to="/resume/cover-letter" className="block">
                <div className="flex flex-col items-center gap-2 rounded-lg border p-4 transition-colors hover:border-blue-500/40 hover:bg-blue-500/5">
                  <FileText className="size-6 text-blue-500" />
                  <span className="text-sm font-medium">求职信</span>
                  <span className="text-xs text-muted-foreground">一键生成</span>
                </div>
              </Link>
              <Link to="/resume/self-intro" className="block">
                <div className="flex flex-col items-center gap-2 rounded-lg border p-4 transition-colors hover:border-purple-500/40 hover:bg-purple-500/5">
                  <Mic className="size-6 text-purple-500" />
                  <span className="text-sm font-medium">自我介绍</span>
                  <span className="text-xs text-muted-foreground">面试必备</span>
                </div>
              </Link>
            </div>
          </CardContent>
        </Card>
      )}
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
