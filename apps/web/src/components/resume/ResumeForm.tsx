import { zodResolver } from '@hookform/resolvers/zod'
import { Loader2 } from 'lucide-react'
import { useForm } from 'react-hook-form'
import { z } from 'zod'

import { Button } from '@/components/ui/button'
import { Field, FieldGroup, FieldLabel } from '@/components/ui/field'
import { Textarea } from '@/components/ui/textarea'
import { cn } from '@/lib/utils'
import type { ResumeUpdateRequest } from '@/types/resume'

/**
 * 简历录入表单
 *
 * 职责：
 *  - 渲染 4 个多行文本框（教育背景 / 项目经历 / 技能特长 / 获奖情况）
 *  - 教育背景、项目经历、技能特长为必填，获奖情况可选
 *  - 实时显示字数提示（当前字数 / 建议字数），超限时标红
 *  - 保存按钮内置加载态（isSubmitting 期间禁用 + Loader2）
 *
 * 契约对齐：字段名与 openapi.yaml ResumeUpdateRequest 一一对应
 *  - education      教育背景
 *  - project_exp    项目经历
 *  - skills         技能特长
 *  - awards         获奖情况（可选）
 *
 * 设计取舍：表单内部自管校验与提交状态，父组件仅提供初始数据与
 * 保存回调（onSubmit），保持职责单一、可复用。
 */
const resumeSchema = z.object({
  education: z.string().min(1, '教育背景为必填项，请完善信息'),
  project_exp: z.string().min(1, '项目经历为必填项，请完善信息'),
  skills: z.string().min(1, '技能特长为必填项，请完善信息'),
  awards: z.string(),
})

type ResumeFormValues = z.infer<typeof resumeSchema>

export interface ResumeFormProps {
  /** 表单初始值（编辑态回显已有简历；新建态不传） */
  defaultValues?: Partial<ResumeFormValues>
  /** 保存回调，抛错则由父组件处理错误提示 */
  onSubmit: (data: ResumeUpdateRequest) => Promise<void>
}

/** 各字段建议字数范围（设计规范 §4.3.3） */
const FIELD_HINTS = {
  education: { min: 100, max: 500, label: '教育背景' },
  project_exp: { min: 200, max: 1000, label: '项目经历' },
  skills: { min: 50, max: 300, label: '技能特长' },
  awards: { min: 0, max: 300, label: '获奖情况' },
} as const

export function ResumeForm({ defaultValues, onSubmit }: ResumeFormProps) {
  const {
    register,
    handleSubmit,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<ResumeFormValues>({
    resolver: zodResolver(resumeSchema),
    defaultValues: {
      education: '',
      project_exp: '',
      skills: '',
      awards: '',
      ...defaultValues,
    },
  })

  // 订阅全部字段值，用于实时字数统计（表单仅 4 字段，重渲染开销可忽略）
  const values = watch()

  async function handleValid(formValues: ResumeFormValues) {
    // 空字符串的 awards 不传，由后端按缺省处理
    const payload: ResumeUpdateRequest = {
      education: formValues.education,
      project_exp: formValues.project_exp,
      skills: formValues.skills,
      awards: formValues.awards.trim() ? formValues.awards : undefined,
    }
    await onSubmit(payload)
  }

  return (
    <form onSubmit={handleSubmit(handleValid)} noValidate data-role="resume-form">
      <FieldGroup className="gap-6">
        {/* 教育背景 */}
        <Field>
          <FieldLabel htmlFor="education">
            教育背景 <span className="text-destructive">*</span>
          </FieldLabel>
          <Textarea
            id="education"
            rows={6}
            maxLength={2000}
            placeholder={
              '请输入教育背景，例如：\n2022-2026 某大学 计算机科学与技术 本科\n主修课程：数据结构、算法、操作系统、计算机网络等'
            }
            aria-invalid={!!errors.education}
            aria-describedby={errors.education ? 'education-error' : 'education-hint'}
            disabled={isSubmitting}
            data-role="textarea-input"
            data-field="education"
            {...register('education')}
          />
          <FieldFooter
            error={errors.education?.message}
            hint="建议填写就读院校、专业、时间及核心课程"
            count={values.education?.length ?? 0}
            hintRange={FIELD_HINTS.education}
          />
        </Field>

        {/* 项目经历 */}
        <Field>
          <FieldLabel htmlFor="project_exp">
            项目经历 <span className="text-destructive">*</span>
          </FieldLabel>
          <Textarea
            id="project_exp"
            rows={8}
            maxLength={4000}
            placeholder={
              '请输入项目经历，例如：\n项目名称：在线协同文档系统\n角色：前端负责人\n技术栈：React + TypeScript + WebSocket\n成果：实现多人实时协同编辑，支持 50 人同时在线'
            }
            aria-invalid={!!errors.project_exp}
            aria-describedby={errors.project_exp ? 'project_exp-error' : 'project_exp-hint'}
            disabled={isSubmitting}
            data-role="textarea-input"
            data-field="project-exp"
            {...register('project_exp')}
          />
          <FieldFooter
            error={errors.project_exp?.message}
            hint="建议采用 STAR 法则描述：情境、任务、行动、结果"
            count={values.project_exp?.length ?? 0}
            hintRange={FIELD_HINTS.project_exp}
          />
        </Field>

        {/* 技能特长 */}
        <Field>
          <FieldLabel htmlFor="skills">
            技能特长 <span className="text-destructive">*</span>
          </FieldLabel>
          <Textarea
            id="skills"
            rows={4}
            maxLength={1000}
            placeholder={
              '请输入技能特长，例如：\n编程语言：Python、JavaScript、SQL\n框架工具：React、FastAPI、Git、Docker\n证书：软件设计师'
            }
            aria-invalid={!!errors.skills}
            aria-describedby={errors.skills ? 'skills-error' : 'skills-hint'}
            disabled={isSubmitting}
            data-role="textarea-input"
            data-field="skills"
            {...register('skills')}
          />
          <FieldFooter
            error={errors.skills?.message}
            hint="建议按编程语言、框架工具、证书等分类列出"
            count={values.skills?.length ?? 0}
            hintRange={FIELD_HINTS.skills}
          />
        </Field>

        {/* 获奖情况（可选） */}
        <Field>
          <FieldLabel htmlFor="awards">获奖情况（可选）</FieldLabel>
          <Textarea
            id="awards"
            rows={4}
            maxLength={1000}
            placeholder={
              '请输入获奖情况，例如：\n2024 年全国大学生计算机设计大赛二等奖\n2023 年校级优秀学生奖学金'
            }
            aria-invalid={!!errors.awards}
            aria-describedby={errors.awards ? 'awards-error' : 'awards-hint'}
            disabled={isSubmitting}
            data-role="textarea-input"
            data-field="awards"
            {...register('awards')}
          />
          <FieldFooter
            error={errors.awards?.message}
            hint="可填写竞赛获奖、奖学金、荣誉表彰等"
            count={values.awards?.length ?? 0}
            hintRange={FIELD_HINTS.awards}
          />
        </Field>

        <div className="flex justify-end">
          <Button
            type="submit"
            disabled={isSubmitting}
            data-role="submit-button"
            data-action="save-resume"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                保存中...
              </>
            ) : (
              '保存简历'
            )}
          </Button>
        </div>
      </FieldGroup>
    </form>
  )
}

/**
 * 字段底部：错误提示 / 辅助说明 + 字数统计
 * 错误优先于辅助说明显示；字数超建议上限时标红提示。
 */
function FieldFooter({
  error,
  hint,
  count,
  hintRange,
}: {
  error?: string
  hint: string
  count: number
  hintRange: { min: number; max: number; label: string }
}) {
  const overLimit = count > hintRange.max
  return (
    <div className="flex items-start justify-between gap-2">
      {error ? (
        <p className="text-sm text-destructive-deep" role="alert">
          {error}
        </p>
      ) : (
        <p className="text-xs text-muted-foreground">{hint}</p>
      )}
      <span
        className={cn(
          'shrink-0 text-xs tabular-nums',
          overLimit ? 'text-destructive-deep' : 'text-muted-foreground',
        )}
      >
        {count} / 建议 {hintRange.min}-{hintRange.max} 字
      </span>
    </div>
  )
}
