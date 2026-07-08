/**
 * 得分 / 状态 → Badge variant 映射（设计规范 §3.3）
 *
 * 职责：
 *  - 将数值得分映射为语义 Badge 变体与中文文案（优秀 / 良好 / 待提升）
 *  - 将面试会话状态映射为 Badge 变体与文案（进行中 / 已结束）
 *
 * 设计取舍：阈值与文案集中在此处管理，避免在多处组件中重复硬编码，
 * 调整评分等级时只需修改一处。返回 BadgeVariant 字面量与 components/ui/badge.tsx
 * 的 badgeVariants 保持同步。
 */
import type { SessionStatus } from '@/types/interview'

/** Badge 变体字面量（与 components/ui/badge.tsx badgeVariants 对齐） */
type BadgeVariant =
  | 'default'
  | 'secondary'
  | 'destructive'
  | 'outline'
  | 'ghost'
  | 'link'
  | 'success'
  | 'warning'
  | 'info'

/** Badge 渲染元信息：变体 + 中文文案 */
export interface BadgeMeta {
  variant: BadgeVariant
  label: string
}

/**
 * 根据数值得分返回 Badge 元信息（设计规范 §3.3）。
 *
 * - ≥ 80：success  优秀
 * - 60-79：warning 良好
 * - < 60：destructive 待提升
 *
 * @param score 0-100 的得分
 */
export function getScoreBadge(score: number): BadgeMeta {
  if (score >= 80) return { variant: 'success', label: '优秀' }
  if (score >= 60) return { variant: 'warning', label: '良好' }
  return { variant: 'destructive', label: '待提升' }
}

/**
 * 根据会话状态返回 Badge 元信息（设计规范 §3.3）。
 *
 * - 进行中：info
 * - 已结束：secondary
 */
export function getStatusBadge(status: SessionStatus): BadgeMeta {
  if (status === '进行中') return { variant: 'info', label: '进行中' }
  return { variant: 'secondary', label: '已结束' }
}
