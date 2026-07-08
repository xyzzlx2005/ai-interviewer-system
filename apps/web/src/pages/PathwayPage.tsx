import { useCallback, useEffect, useState } from 'react'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../components/ui/tabs'
import { Button } from '../components/ui/button'
import { Badge } from '../components/ui/badge'
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card'
import { Skeleton } from '../components/ui/skeleton'
import PathwayMap from '../components/pathway/PathwayMap'
import SkillTree from '../components/pathway/SkillTree'
import PathwayDetail from '../components/pathway/PathwayDetail'
import {
  getPathwayList,
  getPathwayDetail,
  getSkillTree,
  getOverallProgress,
  triggerPersonalize,
  pollPathwayAdvice,
} from '../services/pathwayService'
import type {
  PathwayDetailResponse,
  PathwayListItem,
  PathwayNode,
  SkillTreeNode,
  SkillProgressSummary,
  PathwayProgressDetail,
} from '../types/pathway'

export default function PathwayPage() {
  // 状态
  const [pathways, setPathways] = useState<PathwayListItem[]>([])
  const [selectedPathway, setSelectedPathway] = useState<PathwayListItem | null>(null)
  const [pathwayDetail, setPathwayDetail] = useState<PathwayDetailResponse | null>(null)
  const [skillTree, setSkillTree] = useState<SkillTreeNode[]>([])
  const [skillSummary, setSkillSummary] = useState<SkillProgressSummary | null>(null)
  const [pathwayProgress, setPathwayProgress] = useState<PathwayProgressDetail | null>(null)
  const [loading, setLoading] = useState(false)
  const [detailLoading, setDetailLoading] = useState(false)
  const [selectedNode, setSelectedNode] = useState<PathwayNode | null>(null)
  const [selectedSkill, setSelectedSkill] = useState<SkillTreeNode | null>(null)
  const [activeTab, setActiveTab] = useState('pathway')
  const [aiGenerating, setAiGenerating] = useState(false)
  const [isDegraded, setIsDegraded] = useState(false)

  // 加载路径列表
  const loadPathwayList = useCallback(async () => {
    setLoading(true)
    try {
      const list = await getPathwayList()
      setPathways(list)
      // 默认选中第一个
      if (list.length > 0 && !selectedPathway) {
        setSelectedPathway(list[0])
      }
    } catch (err) {
      console.error('加载路径列表失败:', err)
    } finally {
      setLoading(false)
    }
  }, [selectedPathway])

  // 加载路径详情
  const loadPathwayDetail = useCallback(async (positionId: number) => {
    setDetailLoading(true)
    try {
      const [detail, skillData, progressData] = await Promise.all([
        getPathwayDetail(positionId),
        getSkillTree(positionId),
        getOverallProgress(positionId),
      ])
      setPathwayDetail(detail)
      setSkillTree(skillData.skill_tree)
      setSkillSummary(skillData.summary)
      setPathwayProgress(progressData.pathway_progress)
      setIsDegraded(detail.is_degraded)
    } catch (err) {
      console.error('加载路径详情失败:', err)
    } finally {
      setDetailLoading(false)
    }
  }, [])

  // 初始加载
  useEffect(() => {
    loadPathwayList()
  }, [loadPathwayList])

  // 切换路径时加载详情
  useEffect(() => {
    if (selectedPathway) {
      loadPathwayDetail(selectedPathway.position_id)
      setSelectedNode(null)
      setSelectedSkill(null)
    }
  }, [selectedPathway, loadPathwayDetail])

  // 刷新数据
  const refreshData = useCallback(() => {
    if (selectedPathway) {
      loadPathwayDetail(selectedPathway.position_id)
    }
  }, [selectedPathway, loadPathwayDetail])

  // 生成 AI 个性化建议
  const handleGenerateAdvice = async () => {
    if (!selectedPathway || aiGenerating) return

    setAiGenerating(true)
    try {
      await triggerPersonalize(selectedPathway.position_id, {
        daily_study_time: '1-2h',
        learning_style: 'reading',
        target_level: 'senior',
      })

      // 轮询等待结果
      const result = await pollPathwayAdvice(selectedPathway.position_id)
      if (result) {
        setIsDegraded(result.is_degraded)
      }
      // 刷新详情获取最新状态
      await loadPathwayDetail(selectedPathway.position_id)
    } catch (err) {
      console.error('生成个性化建议失败:', err)
    } finally {
      setAiGenerating(false)
    }
  }

  // 节点点击
  const handleNodeClick = (node: PathwayNode) => {
    setSelectedNode(node)
    setSelectedSkill(null)
  }

  // 技能点击
  const handleSkillClick = (skill: SkillTreeNode) => {
    setSelectedSkill(skill)
    setSelectedNode(null)
  }

  return (
    <div className="min-h-screen bg-background">
      {/* 顶部科技感Hero区域 */}
      <div className="relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-primary/10 via-transparent to-secondary/10" />
        <div className="absolute top-0 left-1/4 w-96 h-96 bg-primary/5 rounded-full blur-3xl" />
        <div className="absolute bottom-0 right-1/4 w-80 h-80 bg-secondary/5 rounded-full blur-3xl" />

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
          <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-6">
            <div>
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/10 border border-primary/30 mb-4">
                <div className="w-2 h-2 rounded-full bg-primary animate-pulse" />
                <span className="text-xs font-medium text-primary font-mono uppercase tracking-wider">
                  Career Pathway System
                </span>
              </div>
              <h1 className="text-3xl sm:text-4xl font-bold mb-3">
                <span className="text-brand-gradient">职业发展路径图</span>
              </h1>
              <p className="text-muted-foreground text-lg max-w-xl">
                规划你的职业成长路线，系统化提升专业技能
              </p>
            </div>

            {/* HUD风格装饰统计 */}
            <div className="flex gap-4">
              <div className="text-center p-4 rounded-xl bg-card/50 backdrop-blur-sm border border-border/50">
                <p className="text-2xl sm:text-3xl font-bold text-primary font-mono">
                  {pathways.length}
                </p>
                <p className="text-xs text-muted-foreground mt-1">发展路径</p>
              </div>
              <div className="text-center p-4 rounded-xl bg-card/50 backdrop-blur-sm border border-border/50">
                <p className="text-2xl sm:text-3xl font-bold text-secondary font-mono">
                  {pathwayProgress ? Math.round(pathwayProgress.node_completion_rate) : 0}%
                </p>
                <p className="text-xs text-muted-foreground mt-1">整体进度</p>
              </div>
            </div>
          </div>
        </div>

        {/* 底部装饰线 */}
        <div className="absolute bottom-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-primary/50 to-transparent" />
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* 路径选择卡片 */}
        <div className="mb-8">
          <div className="flex items-center gap-2 mb-4">
            <div className="w-1 h-5 bg-primary rounded-full" />
            <h2 className="text-lg font-semibold text-foreground">选择发展路径</h2>
          </div>

          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {[1, 2, 3].map((i) => (
                <Card key={i}>
                  <CardHeader>
                    <Skeleton className="h-5 w-32" />
                  </CardHeader>
                  <CardContent>
                    <Skeleton className="h-4 w-full mb-2" />
                    <Skeleton className="h-4 w-3/4" />
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {pathways.map((pw) => (
                <Card
                  key={pw.pathway_id}
                  className={`cursor-pointer transition-all duration-300 hover:shadow-lg hover:border-primary/50 card-hover-glow ${
                    selectedPathway?.pathway_id === pw.pathway_id
                      ? 'border-primary ring-2 ring-primary/30 shadow-lg shadow-primary/10'
                      : ''
                  }`}
                  onClick={() => setSelectedPathway(pw)}
                >
                  <CardHeader className="pb-2">
                    <div className="flex items-center justify-between">
                      <CardTitle className="text-base">{pw.position_title}</CardTitle>
                      <Badge variant="outline" className="font-mono text-xs">
                        {pw.difficulty}
                      </Badge>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <p className="text-sm text-muted-foreground mb-3 line-clamp-2">
                      {pw.description}
                    </p>
                    <div className="flex items-center gap-4 text-xs text-muted-foreground font-mono">
                      <span>{pw.total_phases} 阶段</span>
                      <span>·</span>
                      <span>{pw.total_nodes} 节点</span>
                      <span>·</span>
                      <span>{pw.total_skills} 技能</span>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </div>

        {/* 进度概览 - HUD风格数据卡片 */}
        {selectedPathway && skillSummary && pathwayProgress && (
          <div className="mb-8">
            <div className="flex items-center gap-2 mb-4">
              <div className="w-1 h-5 bg-secondary rounded-full" />
              <h2 className="text-lg font-semibold text-foreground">学习进度</h2>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <Card className="card-hover-glow">
                <CardContent className="pt-6">
                  <p className="text-xs text-muted-foreground mb-1 font-mono uppercase tracking-wider">
                    路径进度
                  </p>
                  <p className="text-3xl font-bold text-primary font-mono mb-2">
                    {Math.round(pathwayProgress.node_completion_rate)}%
                  </p>
                  <div className="h-1.5 bg-muted rounded-full overflow-hidden">
                    <div
                      className="h-full bg-primary rounded-full transition-all duration-500"
                      style={{ width: `${pathwayProgress.node_completion_rate}%` }}
                    />
                  </div>
                </CardContent>
              </Card>
              <Card className="card-hover-glow">
                <CardContent className="pt-6">
                  <p className="text-xs text-muted-foreground mb-1 font-mono uppercase tracking-wider">
                    技能掌握
                  </p>
                  <p className="text-3xl font-bold text-success font-mono mb-2">
                    {skillSummary.mastered}
                    <span className="text-base text-muted-foreground font-normal">
                      /{skillSummary.total_skills}
                    </span>
                  </p>
                  <div className="h-1.5 bg-muted rounded-full overflow-hidden">
                    <div
                      className="h-full bg-success rounded-full transition-all duration-500"
                      style={{ width: `${skillSummary.overall_progress}%` }}
                    />
                  </div>
                </CardContent>
              </Card>
              <Card className="card-hover-glow">
                <CardContent className="pt-6">
                  <p className="text-xs text-muted-foreground mb-1 font-mono uppercase tracking-wider">
                    学习中
                  </p>
                  <p className="text-3xl font-bold text-accent font-mono mb-2">
                    {skillSummary.learning}
                  </p>
                  <p className="text-xs text-muted-foreground">个技能正在学习</p>
                </CardContent>
              </Card>
              <Card className="card-hover-glow">
                <CardContent className="pt-6">
                  <p className="text-xs text-muted-foreground mb-1 font-mono uppercase tracking-wider">
                    当前阶段
                  </p>
                  <p className="text-3xl font-bold text-foreground font-mono mb-2">
                    PHASE {pathwayProgress.current_phase + 1}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    共 {pathwayProgress.total_nodes} 个节点
                  </p>
                </CardContent>
              </Card>
            </div>
          </div>
        )}

        {/* AI 个性化按钮区域 */}
        {selectedPathway && (
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-3">
              <h2 className="text-xl font-semibold text-foreground">
                {selectedPathway.position_title} 发展路径
              </h2>
              {isDegraded && (
                <Badge variant="outline" className="bg-warning/10 text-warning border-warning/30">
                  基础模式
                </Badge>
              )}
            </div>
            <Button onClick={handleGenerateAdvice} disabled={aiGenerating}>
              {aiGenerating ? (
                <>
                  <span className="animate-spin mr-2">⏳</span>
                  生成中...
                </>
              ) : (
                <>✨ AI 个性化建议</>
              )}
            </Button>
          </div>
        )}

        {/* 主体内容 */}
        {selectedPathway && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* 左侧：路径图/技能树 */}
            <div className="lg:col-span-2">
              <Tabs value={activeTab} onValueChange={setActiveTab}>
                <TabsList className="mb-4">
                  <TabsTrigger value="pathway">职业路径图</TabsTrigger>
                  <TabsTrigger value="skills">技能路线图</TabsTrigger>
                </TabsList>

                <TabsContent value="pathway">
                  <div className="rounded-xl border border-border overflow-hidden">
                    {detailLoading ? (
                      <div className="h-[500px] flex items-center justify-center">
                        <div className="text-center">
                          <div className="animate-spin w-8 h-8 border-4 border-primary border-t-transparent rounded-full mx-auto mb-3" />
                          <p className="text-muted-foreground">加载路径图...</p>
                        </div>
                      </div>
                    ) : pathwayDetail ? (
                      <div className="h-[500px]">
                        <PathwayMap
                          phases={pathwayDetail.phases}
                          nodes={pathwayDetail.nodes}
                          onNodeClick={handleNodeClick}
                          selectedNodeId={selectedNode?.id}
                        />
                      </div>
                    ) : null}
                  </div>
                </TabsContent>

                <TabsContent value="skills">
                  <div className="rounded-xl border border-border p-4">
                    {detailLoading ? (
                      <div className="space-y-3">
                        {[1, 2, 3].map((i) => (
                          <Skeleton key={i} className="h-16 w-full" />
                        ))}
                      </div>
                    ) : (
                      <div className="max-h-[500px] overflow-y-auto">
                        <SkillTree
                          skills={skillTree}
                          onSkillClick={handleSkillClick}
                          selectedSkillId={selectedSkill?.id}
                        />
                      </div>
                    )}
                  </div>
                </TabsContent>
              </Tabs>
            </div>

            {/* 右侧：详情面板 */}
            <div>
              <div className="rounded-xl border border-border h-[580px] overflow-hidden">
                <PathwayDetail
                  node={selectedNode}
                  skill={selectedSkill}
                  positionId={selectedPathway.position_id}
                  onProgressUpdate={refreshData}
                />
              </div>
            </div>
          </div>
        )}

        {/* 降级提示 */}
        {isDegraded && (
          <div className="mt-8 p-4 rounded-xl bg-warning/10 border border-warning/30">
            <div className="flex items-start gap-3">
              <div className="w-8 h-8 rounded-full bg-warning/20 flex items-center justify-center flex-shrink-0">
                <span className="text-warning">⚠</span>
              </div>
              <div>
                <p className="font-medium text-warning">AI 个性化分析暂不可用</p>
                <p className="text-sm text-muted-foreground mt-1">
                  当前展示的是标准路径模板。AI 服务恢复后可获取个性化学习建议。
                </p>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
