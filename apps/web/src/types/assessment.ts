/** 职业测评相关类型（与 openapi.yaml assessment 标签下的 schema 对齐）
 *
 * 契约对齐：
 * - AssessmentType          ↔ openapi AssessmentType（holland/mbti）
 * - AssessmentStatus        ↔ openapi AssessmentStatus
 * - ReportStatus            ↔ openapi ReportStatus
 * - AssessmentListItem      ↔ openapi AssessmentListItem
 * - AssessmentQuestion      ↔ openapi AssessmentQuestion
 * - HollandScores           ↔ openapi HollandScores（R/I/A/S/E/C）
 * - MbtiDimension           ↔ openapi MbtiDimension
 * - MbtiScores              ↔ openapi MbtiScores（EI/SN/TF/JP）
 * - StartAssessmentResponse ↔ openapi StartAssessmentResponse
 * - SaveProgressRequest     ↔ openapi SaveProgressRequest
 * - SaveProgressResponse    ↔ openapi SaveProgressResponse
 * - SubmitAssessmentResponse ↔ openapi SubmitAssessmentResponse
 * - AssessmentDetailResponse ↔ openapi AssessmentDetailResponse
 */

/** 测评类型 */
export type AssessmentType = 'holland' | 'mbti'

/** 测评状态 */
export type AssessmentStatus = 'in_progress' | 'completed'

/** 报告状态 */
export type ReportStatus = 'none' | 'generating' | 'completed' | 'failed'

/** 题目类型：likert（5级量表）或 forced（二选一迫选） */
export type QuestionType = 'likert' | 'forced'

/** 测评列表项 */
export interface AssessmentListItem {
  id: number
  type: AssessmentType
  status: AssessmentStatus
  report_status: ReportStatus
  result_code: string | null
  progress: number
  created_at: string
  updated_at: string
  completed_at: string | null
}

/** 测评题目 */
export interface AssessmentQuestion {
  id: number
  question_text: string
  question_type: QuestionType
  dimension: string
  options: QuestionOption[]
}

/** 题目选项 */
export interface QuestionOption {
  value: number | string
  label: string
}

/** 霍兰德六维度得分（RIASEC） */
export interface HollandScores {
  R: number
  I: number
  A: number
  S: number
  E: number
  C: number
}

/** MBTI 维度两极 */
export type MbtiDimensionPole = 'E' | 'I' | 'S' | 'N' | 'T' | 'F' | 'J' | 'P'

/** MBTI 维度（EI/SN/TF/JP） */
export interface MbtiDimension {
  left: MbtiDimensionPole
  right: MbtiDimensionPole
  left_score: number
  right_score: number
}

/** MBTI 四维度得分 */
export interface MbtiScores {
  EI: MbtiDimension
  SN: MbtiDimension
  TF: MbtiDimension
  JP: MbtiDimension
}

/** 开始测评响应 */
export interface StartAssessmentResponse {
  assessment_id: number
  type: AssessmentType
  status: AssessmentStatus
  questions: AssessmentQuestion[]
  current_index: number
  answers: Record<string, number | string>
}

/** 保存进度请求 */
export interface SaveProgressRequest {
  current_index: number
  answers: Record<string, number | string>
}

/** 保存进度响应 */
export interface SaveProgressResponse {
  success: boolean
  updated_at: string
}

/** 提交测评响应 */
export interface SubmitAssessmentResponse {
  assessment_id: number
  status: AssessmentStatus
  report_status: ReportStatus
  result_code: string
  holland_scores?: HollandScores
  mbti_scores?: MbtiScores
  report_id?: number | null
  consistency_score: number
  is_reliable: boolean
  warnings: string[]
}

/** 测评详情响应 */
export interface AssessmentDetailResponse {
  id: number
  type: AssessmentType
  status: AssessmentStatus
  report_status: ReportStatus
  result_code: string | null
  questions: AssessmentQuestion[]
  answers: Record<string, number | string>
  current_index: number
  holland_scores?: HollandScores
  mbti_scores?: MbtiScores
  report_content?: string
  is_degraded?: boolean
  consistency_score?: number
  is_reliable?: boolean
  warnings?: string[]
  created_at: string
  updated_at: string
  completed_at: string | null
}

/** 报告生成中响应 */
export interface ReportGeneratingResponse {
  status: string
  estimated_time: number
  message: string
}
