export const InterviewStatus = {
  IN_PROGRESS: 'in_progress',
  COMPLETED: 'completed',
  CANCELLED: 'cancelled',
} as const

export type InterviewStatus = typeof InterviewStatus[keyof typeof InterviewStatus]

export const ReportStatus = {
  PENDING: 'pending',
  GENERATING: 'generating',
  COMPLETED: 'completed',
  FAILED: 'failed',
} as const

export type ReportStatus = typeof ReportStatus[keyof typeof ReportStatus]

// 用户摘要信息
export interface UserSummary {
  id: number
  nickname: string
  username?: string | null
  avatar_url?: string | null
}

// 岗位信息
export interface PositionInfo {
  id: number
  name: string
  category?: string | null
}

// 面试列表项
export interface InterviewListItem {
  id: number
  user: UserSummary
  position: PositionInfo
  status: InterviewStatus
  final_score?: number | null
  question_count: number
  duration_seconds?: number | null
  report_status: ReportStatus
  started_at: string
  ended_at?: string | null
}

// 面试列表响应
export interface InterviewListResponse {
  items: InterviewListItem[]
  total: number
  page: number
  page_size: number
}

// 面试列表查询参数
export interface InterviewListParams {
  page?: number
  page_size?: number
  keyword?: string
  position_id?: number
  status?: InterviewStatus | ''
  report_status?: ReportStatus | ''
  start_date?: string
  end_date?: string
  min_score?: number
  max_score?: number
}

// 对话消息
export interface InterviewMessage {
  id: number
  role: 'interviewer' | 'candidate'
  content: string
  question_index?: number | null
  is_follow_up?: boolean
  created_at: string
}

// 面试详情
export interface InterviewDetail {
  id: number
  user: UserSummary
  position: PositionInfo
  status: InterviewStatus
  final_score?: number | null
  question_count: number
  duration_seconds?: number | null
  report_status: ReportStatus
  started_at: string
  ended_at?: string | null
  messages: InterviewMessage[]
  messages_total: number
}

// 5维度评分
export interface DimensionScores {
  professional: number
  logical: number
  communication: number
  position_match: number
  stress_resistance: number
}

// 逐题点评
export interface QuestionReview {
  question_index: number
  question: string
  answer?: string | null
  score: number
  comment: string
  highlights: string[]
  improvements: string[]
}

// 面试报告
export interface InterviewReport {
  id: number
  interview_id: number
  overall_score: number
  overall_level: string
  dimension_scores: DimensionScores
  strengths: string[]
  weaknesses: string[]
  question_reviews: QuestionReview[]
  suggestions: string[]
  generated_at: string
}

// 总览统计
export interface InterviewOverviewStats {
  total: number
  completed: number
  in_progress: number
  cancelled: number
  avg_score: number
  avg_duration_minutes: number
}

// 趋势数据点
export interface TrendDataPoint {
  date: string
  count: number
  avg_score: number
}

// 趋势统计响应
export interface TrendStatsResponse {
  items: TrendDataPoint[]
}

// 岗位分布数据项
export interface PositionDistributionItem {
  position_id: number
  position_name: string
  count: number
  avg_score: number
}

// 岗位分布响应
export interface PositionDistributionResponse {
  items: PositionDistributionItem[]
}

// 得分分布数据项
export interface ScoreDistributionItem {
  range: string
  count: number
}

// 得分分布响应
export interface ScoreDistributionResponse {
  items: ScoreDistributionItem[]
}

// 面试状态显示映射
export const interviewStatusMap: Record<InterviewStatus, { label: string; variant: 'default' | 'success' | 'warning' | 'secondary' | 'destructive' }> = {
  [InterviewStatus.IN_PROGRESS]: { label: '进行中', variant: 'warning' },
  [InterviewStatus.COMPLETED]: { label: '已完成', variant: 'success' },
  [InterviewStatus.CANCELLED]: { label: '已取消', variant: 'destructive' },
}

// 报告状态显示映射
export const reportStatusMap: Record<ReportStatus, { label: string; variant: 'default' | 'success' | 'warning' | 'secondary' | 'destructive' }> = {
  [ReportStatus.PENDING]: { label: '待生成', variant: 'secondary' },
  [ReportStatus.GENERATING]: { label: '生成中', variant: 'warning' },
  [ReportStatus.COMPLETED]: { label: '已完成', variant: 'success' },
  [ReportStatus.FAILED]: { label: '失败', variant: 'destructive' },
}

// 维度名称映射
export const dimensionNameMap: Record<keyof DimensionScores, string> = {
  professional: '专业能力',
  logical: '逻辑思维',
  communication: '沟通表达',
  position_match: '岗位匹配',
  stress_resistance: '抗压能力',
}
