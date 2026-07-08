// 职业路径类型定义（Task 16）

export interface ResourceItem {
  type: 'book' | 'course' | 'project' | 'article'
  name: string
  url: string
  description: string
}

export interface PathwayListItem {
  pathway_id: number
  position_id: number
  position_title: string
  description: string
  total_phases: number
  total_nodes: number
  total_skills: number
  difficulty: string
}

export interface PathwayListResponse {
  pathways: PathwayListItem[]
}

export interface PathwayPhase {
  index: number
  name: string
  duration: string
  description: string
  milestones: string[]
  promotion_criteria: string
}

export interface PathwayNode {
  id: string
  phase_index: number
  order: number
  title: string
  description: string
  core_tasks: string[]
  milestones: string[]
  resources: ResourceItem[]
  mastery_criteria: string
  personalization_tag: string | null
  is_completed: boolean
  is_current: boolean
}

export interface PathwayDetailResponse {
  pathway_id: number
  position_id: number
  position_title: string
  phases: PathwayPhase[]
  nodes: PathwayNode[]
  is_degraded: boolean
  ai_advice_status: 'none' | 'generating' | 'completed' | 'failed'
}

export interface SkillTreeNode {
  id: string
  name: string
  level: number
  description: string
  children: SkillTreeNode[]
  learning_goal: string
  resources: ResourceItem[]
  mastery_criteria: string
  status: 'not_started' | 'learning' | 'mastered'
  progress: number
  is_priority: boolean
}

export interface SkillProgressSummary {
  total_skills: number
  mastered: number
  learning: number
  not_started: number
  overall_progress: number
}

export interface SkillTreeResponse {
  skill_tree: SkillTreeNode[]
  summary: SkillProgressSummary
}

export interface PersonalizeRequest {
  daily_study_time?: string
  learning_style?: string
  target_level?: string
}

export interface NodeAdjustment {
  node_id: string
  tag: 'priority' | 'accelerate' | 'skip'
  reason: string
}

export interface SkillPriority {
  skill_id: string
  priority: 'high' | 'medium' | 'low'
  reason: string
}

export interface AdviceItem {
  id: number
  title: string
  content: string
  action_plan: string
}

export interface PathwayAdviceResponse {
  status: 'completed'
  is_degraded: boolean
  node_adjustments: NodeAdjustment[]
  skill_priorities: SkillPriority[]
  advice_list: AdviceItem[]
}

export interface SkillProgressRequest {
  skill_id: string
  status: 'not_started' | 'learning' | 'mastered'
  progress: number
}

export interface SkillProgressResponse {
  success: boolean
  updated_summary: SkillProgressSummary | null
}

export interface PathwayProgressDetail {
  current_phase: number
  completed_nodes: string[]
  total_nodes: number
  node_completion_rate: number
}

export interface PathwayProgressResponse {
  pathway_progress: PathwayProgressDetail
  skill_progress: SkillProgressSummary
  last_updated: string
}

export interface ReportGeneratingResponse {
  status: string
  estimated_time: number
  message: string
}
