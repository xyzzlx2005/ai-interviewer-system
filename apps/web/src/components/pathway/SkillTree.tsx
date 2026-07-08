import { useState } from 'react'
import type { SkillTreeNode } from '../../types/pathway'

interface SkillTreeProps {
  skills: SkillTreeNode[]
  onSkillClick?: (skill: SkillTreeNode) => void
  selectedSkillId?: string
}

interface SkillNodeItemProps {
  skill: SkillTreeNode
  level: number
  onSkillClick?: (skill: SkillTreeNode) => void
  selectedSkillId?: string
}

function SkillNodeItem({ skill, level, onSkillClick, selectedSkillId }: SkillNodeItemProps) {
  const [isExpanded, setIsExpanded] = useState(level < 2)
  const hasChildren = skill.children && skill.children.length > 0

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'mastered':
        return 'bg-emerald-500'
      case 'learning':
        return 'bg-blue-500'
      default:
        return 'bg-muted-foreground/40'
    }
  }

  const getStatusBg = (status: string) => {
    switch (status) {
      case 'mastered':
        return 'bg-emerald-500/10 border-emerald-500/30 hover:bg-emerald-500/20'
      case 'learning':
        return 'bg-blue-500/10 border-blue-500/30 hover:bg-blue-500/20'
      default:
        return 'bg-card border-border hover:bg-muted/50'
    }
  }

  return (
    <div>
      <div
        className={`
          flex items-center gap-3 p-3 rounded-lg border cursor-pointer transition-all
          ${getStatusBg(skill.status)}
          ${selectedSkillId === skill.id ? 'ring-2 ring-primary' : ''}
        `}
        style={{ marginLeft: `${level * 24}px` }}
        onClick={() => onSkillClick?.(skill)}
      >
        {/* 展开/折叠按钮 */}
        {hasChildren ? (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation()
              setIsExpanded(!isExpanded)
            }}
            className="w-6 h-6 flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-muted rounded"
          >
            <span
              className={`inline-block transition-transform duration-200 ${
                isExpanded ? 'rotate-90' : ''
              }`}
            >
              ▶
            </span>
          </button>
        ) : (
          <div className="w-6 h-6 flex items-center justify-center">
            <div className="w-2 h-2 rounded-full bg-muted-foreground/40" />
          </div>
        )}

        {/* 状态指示器 */}
        <div className={`w-3 h-3 rounded-full flex-shrink-0 ${getStatusColor(skill.status)}`} />

        {/* 技能名称 */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <span className="font-medium text-foreground text-sm truncate">{skill.name}</span>
            {skill.is_priority && (
              <span className="flex-shrink-0 px-1.5 py-0.5 bg-amber-500/20 text-amber-400 text-xs rounded font-medium">
                推荐
              </span>
            )}
          </div>
          {skill.description && (
            <p className="text-xs text-muted-foreground mt-0.5 truncate">{skill.description}</p>
          )}
        </div>

        {/* 进度条 */}
        <div className="w-20 flex-shrink-0">
          <div className="h-2 bg-muted rounded-full overflow-hidden">
            <div
              className={`h-full transition-all duration-300 ${getStatusColor(skill.status)}`}
              style={{ width: `${skill.progress}%` }}
            />
          </div>
          <p className="text-xs text-muted-foreground text-right mt-1">
            {Math.round(skill.progress)}%
          </p>
        </div>
      </div>

      {/* 子技能 */}
      {hasChildren && isExpanded && (
        <div className="mt-1 space-y-1">
          {skill.children.map((child) => (
            <SkillNodeItem
              key={child.id}
              skill={child}
              level={level + 1}
              onSkillClick={onSkillClick}
              selectedSkillId={selectedSkillId}
            />
          ))}
        </div>
      )}
    </div>
  )
}

export default function SkillTree({ skills, onSkillClick, selectedSkillId }: SkillTreeProps) {
  return (
    <div className="space-y-2">
      {skills.map((skill) => (
        <SkillNodeItem
          key={skill.id}
          skill={skill}
          level={0}
          onSkillClick={onSkillClick}
          selectedSkillId={selectedSkillId}
        />
      ))}
    </div>
  )
}
