// 简历优化相关类型定义（Task 17）

export type OptimizeType = 'full' | 'skills' | 'projects'
export type ImprovementType = 'quantification' | 'structure' | 'wording' | 'keyword'
export type CoverLetterStyle = 'professional' | 'passionate' | 'concise'
export type SelfIntroDuration = '1min' | '2min' | '3min'

export interface ImprovementItem {
  section: string
  original_text: string
  optimized_text: string
  improvement_type: ImprovementType
  reason: string
}

export interface OptimizedContent {
  education?: string
  skills?: string
  project_exp?: string
  awards?: string
}

export interface OptimizeResumeRequest {
  target_position_id?: number
  optimize_type?: OptimizeType
}

export interface OptimizeResumeResponse {
  optimization_id: number
  optimize_type: string
  is_ai_generated: boolean
  optimized_content: OptimizedContent
  improvements: ImprovementItem[]
  overall_suggestions: string[]
  created_at: string
}

export interface OptimizeHistoryItem {
  id: number
  optimize_type: string
  is_ai_generated: boolean
  is_applied: boolean
  target_position: string | null
  created_at: string
}

export interface OptimizeHistoryListResponse {
  items: OptimizeHistoryItem[]
  total: number
  page: number
  page_size: number
}

export interface CoverLetterRequest {
  position_id?: number
  job_description?: string
  style?: CoverLetterStyle
}

export interface CoverLetterResponse {
  record_id: number
  content: string
  is_ai_generated: boolean
}

export interface SelfIntroRequest {
  position_id?: number
  duration?: SelfIntroDuration
}

export interface SelfIntroResponse {
  content: string
  is_ai_generated: boolean
}

export interface CoverLetterHistoryItem {
  id: number
  position_title: string | null
  style: string
  is_ai_generated: boolean
  created_at: string
}

export interface CoverLetterHistoryResponse {
  items: CoverLetterHistoryItem[]
  total: number
  page: number
  page_size: number
}
