import { Plus, Trash2, GripVertical } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  QuestionType,
  type QuestionOption,
} from '@/types/questionBank'

interface OptionsEditorProps {
  type: QuestionType
  options: QuestionOption[]
  onChange: (options: QuestionOption[]) => void
}

const DEFAULT_CHOICE_OPTIONS: QuestionOption[] = [
  { label: 'A', content: '', is_correct: false },
  { label: 'B', content: '', is_correct: false },
  { label: 'C', content: '', is_correct: false },
  { label: 'D', content: '', is_correct: false },
]

const DEFAULT_TRUE_FALSE_OPTIONS: QuestionOption[] = [
  { label: '正确', content: '正确', is_correct: true },
  { label: '错误', content: '错误', is_correct: false },
]

export function OptionsEditor({ type, options, onChange }: OptionsEditorProps) {
  // 判断/简答/论述/编程 不需要选项编辑器
  if (
    type === QuestionType.SHORT_ANSWER ||
    type === QuestionType.ESSAY ||
    type === QuestionType.CODING
  ) {
    return null
  }

  // 判断题
  if (type === QuestionType.TRUE_FALSE) {
    const currentOptions = options.length === 2 ? options : DEFAULT_TRUE_FALSE_OPTIONS
    return (
      <div className="space-y-3">
        <Label className="text-base font-medium">选项设置</Label>
        <div className="space-y-2">
          {currentOptions.map((opt, index) => (
            <div
              key={opt.label}
              className="flex items-center gap-3 p-3 rounded-lg border bg-muted/30"
            >
              <GripVertical className="w-4 h-4 text-muted-foreground cursor-move" />
              <input
                type="radio"
                name="true_false_answer"
                checked={opt.is_correct}
                onChange={() => {
                  const newOptions = currentOptions.map((o, i) => ({
                    ...o,
                    is_correct: i === index,
                  }))
                  onChange(newOptions)
                }}
                className="w-4 h-4 accent-primary"
              />
              <span className="font-medium w-16">{opt.label}</span>
            </div>
          ))}
        </div>
        <p className="text-sm text-muted-foreground">
          请选择正确答案（单选）
        </p>
      </div>
    )
  }

  // 单选/多选题
  const currentOptions = options.length >= 2 ? options : DEFAULT_CHOICE_OPTIONS
  const isMultiple = type === QuestionType.MULTIPLE_CHOICE

  function handleContentChange(index: number, content: string) {
    const newOptions = [...currentOptions]
    newOptions[index] = { ...newOptions[index], content }
    onChange(newOptions)
  }

  function handleCorrectToggle(index: number) {
    if (isMultiple) {
      // 多选：切换当前选项的正确状态
      const newOptions = [...currentOptions]
      newOptions[index] = {
        ...newOptions[index],
        is_correct: !newOptions[index].is_correct,
      }
      onChange(newOptions)
    } else {
      // 单选：只有一个正确答案
      const newOptions = currentOptions.map((o, i) => ({
        ...o,
        is_correct: i === index,
      }))
      onChange(newOptions)
    }
  }

  function addOption() {
    const labels = 'ABCDEFGHIJ'
    const nextLabel = labels[currentOptions.length] || `选项${currentOptions.length + 1}`
    const newOptions = [
      ...currentOptions,
      { label: nextLabel, content: '', is_correct: false },
    ]
    onChange(newOptions)
  }

  function removeOption(index: number) {
    if (currentOptions.length <= 2) {
      return
    }
    const newOptions = currentOptions.filter((_, i) => i !== index)
    // 重新分配 label
    const labels = 'ABCDEFGHIJ'
    const relabeled = newOptions.map((o, i) => ({
      ...o,
      label: labels[i] || `选项${i + 1}`,
    }))
    onChange(relabeled)
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <Label className="text-base font-medium">选项设置</Label>
        <Button variant="outline" size="sm" onClick={addOption}>
          <Plus className="w-4 h-4" />
          添加选项
        </Button>
      </div>

      <div className="space-y-2">
        {currentOptions.map((opt, index) => (
          <div
            key={opt.label}
            className="flex items-center gap-3 p-3 rounded-lg border bg-muted/30"
          >
            <GripVertical className="w-4 h-4 text-muted-foreground cursor-move flex-shrink-0" />
            <input
              type={isMultiple ? 'checkbox' : 'radio'}
              name={`option_answer_${isMultiple ? 'multi' : 'single'}`}
              checked={opt.is_correct}
              onChange={() => handleCorrectToggle(index)}
              className="w-4 h-4 accent-primary flex-shrink-0"
            />
            <span className="font-medium w-8 flex-shrink-0">{opt.label}</span>
            <Input
              value={opt.content}
              onChange={(e) => handleContentChange(index, e.target.value)}
              placeholder={`请输入选项 ${opt.label} 的内容`}
              className="flex-1"
            />
            <Button
              variant="ghost"
              size="icon"
              onClick={() => removeOption(index)}
              disabled={currentOptions.length <= 2}
              className="flex-shrink-0"
            >
              <Trash2 className="w-4 h-4 text-destructive" />
            </Button>
          </div>
        ))}
      </div>

      <p className="text-sm text-muted-foreground">
        {isMultiple ? '请选择所有正确答案（可多选）' : '请选择正确答案（单选）'}
      </p>
    </div>
  )
}
