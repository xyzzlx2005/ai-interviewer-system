/**
 * RoleSelector — 岗位切换矩阵(AI 原生界面协议 §2.4 / spec.md §四 真源)
 *
 * 职责:
 *  - 单选模式岗位标签矩阵,点击切换岗位高亮
 *  - 暗蓝调风格:激活态 bg-brand-gradient,非激活态 bg-card/50
 *  - 机器可读语义属性:
 *    · data-subrole="role-selector"
 *    · data-selection-mode="single"
 *    · 子元素 button:data-role="position-tag" + data-position="<kebab-case>"
 *
 * 数据来源:
 *  - positions: PositionItem[](来自 PositionsPage 的岗位列表)
 *  - currentPositionId: 当前选中岗位 ID(受控组件)
 *
 * 契约对齐:
 *  - 纯 UI 组件,不调用后端 API(Task 8.1 为 UI 预留,后端运行时切岗未实现)
 *  - onPositionChange 回调由父组件决定是否调用 API
 *
 * 可访问性:
 *  - role="radiogroup" + aria-label
 *  - 子按钮 role="radio" + aria-checked
 *  - 键盘 Tab 导航,Enter/Space 触发选择
 *  - 焦点环 outline: 2px solid #38BDF8(通过 ring-ring 实现)
 */
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

export interface RoleSelectorProps {
  /** 当前选中岗位 ID */
  currentPositionId?: number
  /** 可选岗位列表(来自 PositionsPage 的 PositionItem[]) */
  positions: Array<{ id: number; title: string; category?: string }>
  /** 岗位切换回调 */
  onPositionChange?: (positionId: number) => void
  /** 是否禁用(ended 状态下) */
  disabled?: boolean
  className?: string
}

/**
 * 将岗位标题转为 kebab-case 作为 data-position 值。
 * 处理空格/大小写,保留中文与字母数字。
 * 例:"Java 后端" → "java-后端","Frontend Dev" → "frontend-dev"
 */
function toKebabCase(title: string): string {
  return title
    .trim()
    .toLowerCase()
    .replace(/\s+/g, '-') // 空格转连字符
    .replace(/[^\w\u4e00-\u9fa5-]/g, '') // 保留字母数字下划线中文连字符
    .replace(/-+/g, '-') // 合并多个连字符
    .replace(/^-|-$/g, '') // 去除首尾连字符
}

export function RoleSelector({
  currentPositionId,
  positions,
  onPositionChange,
  disabled = false,
  className,
}: RoleSelectorProps) {
  return (
    <div
      data-subrole="role-selector"
      data-selection-mode="single"
      role="radiogroup"
      aria-label="岗位切换矩阵"
      className={cn(
        'flex flex-wrap gap-2',
        disabled && 'pointer-events-none opacity-50',
        className,
      )}
    >
      {positions.length === 0 ? (
        <span className="text-sm text-muted-foreground">暂无可选岗位</span>
      ) : (
        positions.map((position) => {
          const isActive = position.id === currentPositionId
          const positionKey = toKebabCase(position.title) || `position-${position.id}`
          return (
            <Button
              key={position.id}
              type="button"
              role="radio"
              aria-checked={isActive}
              aria-label={`选择岗位:${position.title}`}
              disabled={disabled}
              data-role="position-tag"
              data-position={positionKey}
              data-active={isActive ? 'true' : 'false'}
              variant="ghost"
              className={cn(
                'h-auto rounded-full border px-4 py-1.5 text-sm font-medium transition-all duration-200',
                'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background',
                isActive
                  ? 'border-transparent bg-brand-gradient text-primary-foreground shadow-[0_0_12px_rgba(56,189,248,0.3)] hover:opacity-90'
                  : 'border-border bg-card/50 text-foreground hover:border-primary/40 hover:bg-card',
              )}
              onClick={() => onPositionChange?.(position.id)}
            >
              {position.title}
            </Button>
          )
        })
      )}
    </div>
  )
}
