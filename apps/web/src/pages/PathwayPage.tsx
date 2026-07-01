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
    <div className="min-h-screen bg-slate-50">
      {/* 顶部横幅 */}
      <div className="bg-gradient-to-r from-blue-600 to-indigo-600 text-white">
        <div className="max-w-7xl mx-auto px-6 py-8">
          <h1 className="text-3xl font-bold mb-2">职业发展路径图</h1>
          <p className="text-blue-100 text-lg">规划你的职业成长路线，系统化提升专业技能</p>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-6 py-6">
        {/* 路径选择卡片 */}
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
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
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
            {pathways.map((pw) => (
              <Card
                key={pw.pathway_id}
                className={`cursor-pointer transition-all hover:shadow-md ${
                  selectedPathway?.pathway_id === pw.pathway_id
                    ? 'ring-2 ring-blue-500 border-blue-500'
                    : ''
                }`}
                onClick={() => setSelectedPathway(pw)}
              >
                <CardHeader className="pb-2">
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-lg">{pw.position_title}</CardTitle>
                    <Badge variant="outline">{pw.difficulty}</Badge>
                  </div>
                </CardHeader>
                <CardContent>
                  <p className="text-sm text-slate-600 mb-3 line-clamp-2">{pw.description}</p>
                  <div className="flex items-center gap-4 text-xs text-slate-500">
                    <span>📋 {pw.total_phases} 阶段</span>
                    <span>🎯 {pw.total_nodes} 节点</span>
                    <span>📚 {pw.total_skills} 技能</span>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}

        {/* 进度概览 */}
        {selectedPathway && skillSummary && pathwayProgress && (
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
            <Card>
              <CardContent className="pt-6">
                <p className="text-sm text-slate-500 mb-1">路径进度</p>
                <p className="text-2xl font-bold text-slate-800">
                  {Math.round(pathwayProgress.node_completion_rate)}%
                </p>
                <div className="mt-2 h-2 bg-slate-200 rounded-full">
                  <div
                    className="h-full bg-blue-500 rounded-full"
                    style={{ width: `${pathwayProgress.node_completion_rate}%` }}
                  />
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="pt-6">
                <p className="text-sm text-slate-500 mb-1">技能掌握</p>
                <p className="text-2xl font-bold text-slate-800">
                  {skillSummary.mastered}/{skillSummary.total_skills}
                </p>
                <div className="mt-2 h-2 bg-slate-200 rounded-full">
                  <div
                    className="h-full bg-emerald-500 rounded-full"
                    style={{ width: `${skillSummary.overall_progress}%` }}
                  />
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="pt-6">
                <p className="text-sm text-slate-500 mb-1">学习中</p>
                <p className="text-2xl font-bold text-blue-600">{skillSummary.learning}</p>
                <p className="text-xs text-slate-500 mt-2">个技能正在学习</p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="pt-6">
                <p className="text-sm text-slate-500 mb-1">当前阶段</p>
                <p className="text-2xl font-bold text-slate-800">
                  阶段 {pathwayProgress.current_phase + 1}
                </p>
                <p className="text-xs text-slate-500 mt-2">
                  共 {pathwayProgress.total_nodes} 个节点
                </p>
              </CardContent>
            </Card>
          </div>
        )}

        {/* AI 个性化按钮 */}
        {selectedPathway && (
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-3">
              <h2 className="text-xl font-semibold text-slate-800">
                {selectedPathway.position_title} 发展路径
              </h2>
              {isDegraded && (
                <Badge variant="outline" className="bg-amber-50 text-amber-700 border-amber-200">
                  ⚠️ 基础模式
                </Badge>
              )}
            </div>
            <Button
              onClick={handleGenerateAdvice}
              disabled={aiGenerating}
              className="bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700"
            >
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
            <div className="lg:col-span-2 space-y-4">
              <Tabs value={activeTab} onValueChange={setActiveTab}>
                <TabsList className="mb-4">
                  <TabsTrigger value="pathway">🗺️ 职业路径图</TabsTrigger>
                  <TabsTrigger value="skills">🌳 技能路线图</TabsTrigger>
                </TabsList>

                <TabsContent value="pathway">
                  <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
                    {detailLoading ? (
                      <div className="h-[500px] flex items-center justify-center">
                        <div className="text-center">
                          <div className="animate-spin w-8 h-8 border-4 border-blue-500 border-t-transparent rounded-full mx-auto mb-3" />
                          <p className="text-slate-500">加载路径图...</p>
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
                  <div className="bg-white rounded-xl border border-slate-200 p-4">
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
            <div className="lg:col-span-1">
              <div className="bg-white rounded-xl border border-slate-200 h-[580px] overflow-hidden">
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
          <div className="mt-6 p-4 bg-amber-50 border border-amber-200 rounded-lg">
            <div className="flex items-start gap-3">
              <span className="text-2xl">⚠️</span>
              <div>
                <p className="font-medium text-amber-800">AI 个性化分析暂不可用</p>
                <p className="text-sm text-amber-700 mt-1">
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
