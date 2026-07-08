import { useState } from 'react'
import { Button } from '../ui/button'
import { Badge } from '../ui/badge'
import { updateSkillProgress } from '../../services/pathwayService'
import type { PathwayNode, SkillTreeNode } from '../../types/pathway'

interface PathwayDetailProps {
  node?: PathwayNode | null
  skill?: SkillTreeNode | null
  positionId: number
  onProgressUpdate?: () => void
}

export default function PathwayDetail({
  node,
  skill,
  positionId,
  onProgressUpdate,
}: PathwayDetailProps) {
  const [updating, setUpdating] = useState(false)

  if (!node && !skill) {
    return (
      <div className="h-full flex flex-col items-center justify-center text-muted-foreground p-8">
        <div className="text-5xl mb-4">📋</div>
        <p className="text-lg font-medium text-foreground">点击节点查看详情</p>
        <p className="text-sm mt-2 text-center">
          在左侧路径图或技能树中点击任意节点
          <br />
          查看详细信息和学习资源
        </p>
      </div>
    )
  }

  const handleUpdateSkillStatus = async (status: 'not_started' | 'learning' | 'mastered') => {
    if (!skill) return
    setUpdating(true)
    try {
      const progress = status === 'mastered' ? 100 : status === 'learning' ? 50 : 0
      await updateSkillProgress(positionId, {
        skill_id: skill.id,
        status,
        progress,
      })
      onProgressUpdate?.()
    } catch (err) {
      console.error('更新技能进度失败:', err)
    } finally {
      setUpdating(false)
    }
  }

  // 渲染路径节点详情
  if (node) {
    return (
      <div className="h-full flex flex-col">
        {/* 头部 */}
        <div className="p-5 border-b border-border bg-muted/30">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h3 className="text-lg font-semibold text-foreground">{node.title}</h3>
              <p className="text-sm text-muted-foreground mt-1">
                阶段 {node.phase_index + 1} · 第 {node.order} 个节点
              </p>
            </div>
            {node.is_completed && <Badge className="bg-emerald-500">已完成</Badge>}
            {node.is_current && <Badge className="bg-blue-500">进行中</Badge>}
            {node.personalization_tag === 'priority' && !node.is_completed && (
              <Badge className="bg-amber-500">优先学习</Badge>
            )}
          </div>
        </div>

        {/* 内容区 - 可滚动 */}
        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {/* 描述 */}
          <div>
            <h4 className="text-sm font-semibold text-foreground mb-2">📝 节点描述</h4>
            <p className="text-sm text-muted-foreground leading-relaxed">
              {node.description || '暂无描述'}
            </p>
          </div>

          {/* 核心任务 */}
          {node.core_tasks && node.core_tasks.length > 0 && (
            <div>
              <h4 className="text-sm font-semibold text-foreground mb-2">🎯 核心任务</h4>
              <ul className="space-y-2">
                {node.core_tasks.map((task, idx) => (
                  <li key={idx} className="text-sm text-muted-foreground flex items-start gap-2">
                    <span className="text-blue-400 mt-0.5">•</span>
                    {task}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* 里程碑 */}
          {node.milestones && node.milestones.length > 0 && (
            <div>
              <h4 className="text-sm font-semibold text-foreground mb-2">🏁 关键里程碑</h4>
              <ul className="space-y-2">
                {node.milestones.map((ms, idx) => (
                  <li key={idx} className="text-sm text-muted-foreground flex items-start gap-2">
                    <span className="text-emerald-400 mt-0.5">✓</span>
                    {ms}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* 掌握标准 */}
          {node.mastery_criteria && (
            <div>
              <h4 className="text-sm font-semibold text-foreground mb-2">📏 掌握标准</h4>
              <p className="text-sm text-muted-foreground leading-relaxed bg-muted/50 p-3 rounded-lg border border-border">
                {node.mastery_criteria}
              </p>
            </div>
          )}

          {/* 推荐资源 */}
          {node.resources && node.resources.length > 0 && (
            <div>
              <h4 className="text-sm font-semibold text-foreground mb-2">📚 推荐资源</h4>
              <div className="space-y-2">
                {node.resources.map((res, idx) => (
                  <a
                    key={idx}
                    href={res.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="block p-3 bg-card border border-border rounded-lg hover:border-primary/50 hover:bg-primary/5 transition-colors"
                  >
                    <div className="flex items-center gap-2">
                      <span className="text-xs px-2 py-0.5 bg-muted text-muted-foreground rounded">
                        {res.type}
                      </span>
                      <span className="font-medium text-foreground text-sm">{res.name}</span>
                    </div>
                    {res.description && (
                      <p className="text-xs text-muted-foreground mt-1.5">{res.description}</p>
                    )}
                  </a>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    )
  }

  // 渲染技能详情
  if (skill) {
    return (
      <div className="h-full flex flex-col">
        {/* 头部 */}
        <div className="p-5 border-b border-border bg-muted/30">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h3 className="text-lg font-semibold text-foreground">{skill.name}</h3>
              <p className="text-sm text-muted-foreground mt-1">
                第 {skill.level + 1} 层技能 ·{' '}
                {skill.status === 'mastered'
                  ? '已掌握'
                  : skill.status === 'learning'
                    ? '学习中'
                    : '未开始'}
              </p>
            </div>
            {skill.is_priority && <Badge className="bg-amber-500">AI 推荐</Badge>}
          </div>
          {/* 进度条 */}
          <div className="mt-3">
            <div className="flex justify-between text-xs text-muted-foreground mb-1">
              <span>学习进度</span>
              <span>{Math.round(skill.progress)}%</span>
            </div>
            <div className="h-2 bg-muted rounded-full overflow-hidden">
              <div
                className={`h-full transition-all duration-300 ${
                  skill.status === 'mastered'
                    ? 'bg-emerald-500'
                    : skill.status === 'learning'
                      ? 'bg-blue-500'
                      : 'bg-muted-foreground/40'
                }`}
                style={{ width: `${skill.progress}%` }}
              />
            </div>
          </div>
        </div>

        {/* 内容区 */}
        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {/* 状态更新按钮 */}
          <div>
            <h4 className="text-sm font-semibold text-foreground mb-3">🔄 更新学习状态</h4>
            <div className="flex gap-2">
              <Button
                size="sm"
                variant={skill.status === 'not_started' ? 'default' : 'outline'}
                onClick={() => handleUpdateSkillStatus('not_started')}
                disabled={updating}
              >
                未开始
              </Button>
              <Button
                size="sm"
                variant={skill.status === 'learning' ? 'default' : 'outline'}
                onClick={() => handleUpdateSkillStatus('learning')}
                disabled={updating}
              >
                学习中
              </Button>
              <Button
                size="sm"
                variant={skill.status === 'mastered' ? 'default' : 'outline'}
                onClick={() => handleUpdateSkillStatus('mastered')}
                disabled={updating}
                className={skill.status === 'mastered' ? 'bg-emerald-600 hover:bg-emerald-700' : ''}
              >
                已掌握
              </Button>
            </div>
          </div>

          {/* 描述 */}
          {skill.description && (
            <div>
              <h4 className="text-sm font-semibold text-foreground mb-2">📝 技能描述</h4>
              <p className="text-sm text-muted-foreground leading-relaxed">{skill.description}</p>
            </div>
          )}

          {/* 学习目标 */}
          {skill.learning_goal && (
            <div>
              <h4 className="text-sm font-semibold text-foreground mb-2">🎯 学习目标</h4>
              <p className="text-sm text-muted-foreground leading-relaxed bg-blue-500/10 p-3 rounded-lg border border-blue-500/30">
                {skill.learning_goal}
              </p>
            </div>
          )}

          {/* 掌握标准 */}
          {skill.mastery_criteria && (
            <div>
              <h4 className="text-sm font-semibold text-foreground mb-2">📏 掌握标准</h4>
              <p className="text-sm text-muted-foreground leading-relaxed bg-muted/50 p-3 rounded-lg border border-border">
                {skill.mastery_criteria}
              </p>
            </div>
          )}

          {/* 推荐资源 */}
          {skill.resources && skill.resources.length > 0 && (
            <div>
              <h4 className="text-sm font-semibold text-foreground mb-2">📚 推荐资源</h4>
              <div className="space-y-2">
                {skill.resources.map((res, idx) => (
                  <a
                    key={idx}
                    href={res.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="block p-3 bg-card border border-border rounded-lg hover:border-primary/50 hover:bg-primary/5 transition-colors"
                  >
                    <div className="flex items-center gap-2">
                      <span className="text-xs px-2 py-0.5 bg-muted text-muted-foreground rounded">
                        {res.type}
                      </span>
                      <span className="font-medium text-foreground text-sm">{res.name}</span>
                    </div>
                    {res.description && (
                      <p className="text-xs text-muted-foreground mt-1.5">{res.description}</p>
                    )}
                  </a>
                ))}
              </div>
            </div>
          )}

          {/* 子技能数量 */}
          {skill.children && skill.children.length > 0 && (
            <div className="pt-3 border-t border-border">
              <p className="text-xs text-muted-foreground">包含 {skill.children.length} 个子技能</p>
            </div>
          )}
        </div>
      </div>
    )
  }

  return null
}
