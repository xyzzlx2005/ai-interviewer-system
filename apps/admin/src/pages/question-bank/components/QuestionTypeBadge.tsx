import { Badge } from '@/components/ui/badge'
import {
  QuestionType,
  QuestionTypeLabel,
} from '@/types/questionBank'

interface QuestionTypeBadgeProps {
  type: QuestionType
}

export function QuestionTypeBadge({ type }: QuestionTypeBadgeProps) {
  const variantMap: Record<QuestionType, 'default' | 'secondary' | 'outline' | 'success' | 'warning' | 'destructive'> = {
    [QuestionType.SINGLE_CHOICE]: 'default',
    [QuestionType.MULTIPLE_CHOICE]: 'success',
    [QuestionType.TRUE_FALSE]: 'secondary',
    [QuestionType.SHORT_ANSWER]: 'warning',
    [QuestionType.ESSAY]: 'outline',
    [QuestionType.CODING]: 'destructive',
  }

  return <Badge variant={variantMap[type]}>{QuestionTypeLabel[type]}</Badge>
}
