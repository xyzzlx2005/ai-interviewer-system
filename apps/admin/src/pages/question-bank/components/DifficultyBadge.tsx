import { Badge } from '@/components/ui/badge'
import { Difficulty, DifficultyLabel } from '@/types/questionBank'

interface DifficultyBadgeProps {
  difficulty: Difficulty
}

export function DifficultyBadge({ difficulty }: DifficultyBadgeProps) {
  const variantMap: Record<Difficulty, 'success' | 'warning' | 'destructive'> = {
    [Difficulty.EASY]: 'success',
    [Difficulty.MEDIUM]: 'warning',
    [Difficulty.HARD]: 'destructive',
  }

  return (
    <Badge variant={variantMap[difficulty]}>{DifficultyLabel[difficulty]}</Badge>
  )
}
