import { AlertTriangle, Check, ChevronDown, ChevronRight, Edit3, Sparkles } from 'lucide-react'
import { useCallback, useMemo, useState } from 'react'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Field, FieldGroup, FieldLabel } from '@/components/ui/field'
import { Textarea } from '@/components/ui/textarea'
import type { ExtractedData, ParseResumeResponse } from '@/types/resume'

export interface ParseResultReviewProps {
  result: ParseResumeResponse
  onApply: (data: ExtractedData) => void
  onClose?: () => void
}

interface EditableFields {
  education: string
  skills: string
  project_exp: string
}

function getConfidenceLevel(score: number): 'high' | 'medium' | 'low' {
  if (score >= 0.8) return 'high'
  if (score >= 0.5) return 'medium'
  return 'low'
}

function getConfidenceLabel(level: 'high' | 'medium' | 'low'): string {
  switch (level) {
    case 'high':
      return '高'
    case 'medium':
      return '中'
    case 'low':
      return '低'
  }
}

function getConfidenceBadgeVariant(
  level: 'high' | 'medium' | 'low',
): 'success' | 'warning' | 'destructive' {
  switch (level) {
    case 'high':
      return 'success'
    case 'medium':
      return 'warning'
    case 'low':
      return 'destructive'
  }
}

export function ParseResultReview({ result, onApply, onClose }: ParseResultReviewProps) {
  const [isEditing, setIsEditing] = useState(false)
  const [showDetails, setShowDetails] = useState(true)
  const [editableFields, setEditableFields] = useState<EditableFields>({
    education: result.extracted_data.education ?? '',
    skills: result.extracted_data.skills ?? '',
    project_exp: result.extracted_data.project_exp ?? '',
  })

  const hasWarnings = result.warnings.length > 0

  const handleFieldChange = useCallback((field: keyof EditableFields, value: string) => {
    setEditableFields((prev) => ({
      ...prev,
      [field]: value,
    }))
  }, [])

  const handleApply = useCallback(() => {
    const data: ExtractedData = {
      ...result.extracted_data,
      education: editableFields.education || null,
      skills: editableFields.skills || null,
      project_exp: editableFields.project_exp || null,
    }
    onApply(data)
  }, [editableFields, onApply, result.extracted_data])

  const overallConfidence = useMemo(() => {
    const { education, skills, project_exp } = result.confidence
    return (education + skills + project_exp) / 3
  }, [result.confidence])

  const overallLevel = getConfidenceLevel(overallConfidence)

  return (
    <Card className="overflow-hidden" data-zone="parse-result-review" data-role="content-area">
      <div
        className="h-1 w-full bg-gradient-to-r from-violet-500 to-indigo-500"
        aria-hidden="true"
      />

      <CardContent className="pt-5">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-violet-500 to-indigo-500 shadow-md shadow-indigo-500/20">
              <Sparkles className="size-5 text-white" />
            </div>
            <div className="flex flex-col gap-0.5">
              <div className="flex items-center gap-2">
                <span className="font-medium text-foreground">AI 简历解析结果</span>
                <Badge variant={getConfidenceBadgeVariant(overallLevel)} className="text-[10px]">
                  置信度 {getConfidenceLabel(overallLevel)} ({(overallConfidence * 100).toFixed(0)}
                  %)
                </Badge>
              </div>
              <span className="text-xs text-muted-foreground">
                {result.file_name} · {result.raw_text_length} 字符
              </span>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setIsEditing(!isEditing)}
              data-role="toggle-edit-button"
            >
              <Edit3 className="size-4" aria-hidden="true" />
              {isEditing ? '完成编辑' : '编辑内容'}
            </Button>
          </div>
        </div>

        {hasWarnings && (
          <div
            className="mt-4 flex gap-3 rounded-xl border border-warning/20 bg-warning/5 p-4"
            role="alert"
          >
            <div className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-warning/15">
              <AlertTriangle className="size-4 text-warning" aria-hidden="true" />
            </div>
            <div className="flex flex-col gap-1">
              <p className="text-sm font-medium text-foreground">解析提示</p>
              <ul className="list-disc space-y-1 pl-4 text-xs text-muted-foreground">
                {result.warnings.map((warning, idx) => (
                  <li key={idx}>{warning}</li>
                ))}
              </ul>
            </div>
          </div>
        )}

        <button
          type="button"
          className="mt-4 flex w-full items-center gap-3 text-left"
          onClick={() => setShowDetails(!showDetails)}
          aria-expanded={showDetails}
          data-role="toggle-details"
        >
          <span className="text-sm font-medium text-foreground">提取内容详情</span>
          {showDetails ? (
            <ChevronDown className="size-4 text-muted-foreground" />
          ) : (
            <ChevronRight className="size-4 text-muted-foreground" />
          )}
        </button>

        {showDetails && (
          <FieldGroup className="mt-3 gap-4">
            <Field>
              <div className="flex items-center justify-between">
                <FieldLabel>教育背景</FieldLabel>
                <Badge
                  variant={getConfidenceBadgeVariant(
                    getConfidenceLevel(result.confidence.education),
                  )}
                  className="text-[10px]"
                >
                  {(result.confidence.education * 100).toFixed(0)}%
                </Badge>
              </div>
              {isEditing ? (
                <Textarea
                  value={editableFields.education}
                  onChange={(e) => handleFieldChange('education', e.target.value)}
                  rows={4}
                  data-role="education-textarea"
                />
              ) : (
                <p className="whitespace-pre-wrap rounded-lg border bg-muted/30 p-3 text-sm leading-relaxed text-foreground">
                  {result.extracted_data.education || '未提取到相关内容'}
                </p>
              )}
            </Field>

            <Field>
              <div className="flex items-center justify-between">
                <FieldLabel>技能特长</FieldLabel>
                <Badge
                  variant={getConfidenceBadgeVariant(getConfidenceLevel(result.confidence.skills))}
                  className="text-[10px]"
                >
                  {(result.confidence.skills * 100).toFixed(0)}%
                </Badge>
              </div>
              {isEditing ? (
                <Textarea
                  value={editableFields.skills}
                  onChange={(e) => handleFieldChange('skills', e.target.value)}
                  rows={3}
                  data-role="skills-textarea"
                />
              ) : (
                <p className="whitespace-pre-wrap rounded-lg border bg-muted/30 p-3 text-sm leading-relaxed text-foreground">
                  {result.extracted_data.skills || '未提取到相关内容'}
                </p>
              )}
            </Field>

            <Field>
              <div className="flex items-center justify-between">
                <FieldLabel>项目经历</FieldLabel>
                <Badge
                  variant={getConfidenceBadgeVariant(
                    getConfidenceLevel(result.confidence.project_exp),
                  )}
                  className="text-[10px]"
                >
                  {(result.confidence.project_exp * 100).toFixed(0)}%
                </Badge>
              </div>
              {isEditing ? (
                <Textarea
                  value={editableFields.project_exp}
                  onChange={(e) => handleFieldChange('project_exp', e.target.value)}
                  rows={6}
                  data-role="project-exp-textarea"
                />
              ) : (
                <p className="whitespace-pre-wrap rounded-lg border bg-muted/30 p-3 text-sm leading-relaxed text-foreground">
                  {result.extracted_data.project_exp || '未提取到相关内容'}
                </p>
              )}
            </Field>
          </FieldGroup>
        )}

        <div className="mt-5 flex items-center justify-between gap-3 border-t pt-4">
          <p className="text-xs text-muted-foreground">
            确认内容无误后，点击「应用到表单」填充简历
          </p>
          <div className="flex items-center gap-2">
            {onClose && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={onClose}
                data-role="close-button"
              >
                取消
              </Button>
            )}
            <Button
              type="button"
              size="sm"
              onClick={handleApply}
              data-role="apply-button"
              className="bg-gradient-to-r from-violet-500 to-indigo-500 hover:from-violet-600 hover:to-indigo-600"
            >
              <Check className="size-4" aria-hidden="true" />
              应用到表单
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
