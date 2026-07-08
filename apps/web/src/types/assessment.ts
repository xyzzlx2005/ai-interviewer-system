/** 职业测评相关类型（与 openapi.yaml career 标签下的 schema 对齐）
 *
 * 契约对齐：
 * - AssessmentType          ↔ openapi AssessmentType（holland/mbti）
 * - AssessmentStatus        ↔ openapi AssessmentStatus
 * - ReportStatus            ↔ openapi ReportStatus
 * - AssessmentListItem      ↔ openapi AssessmentListItem
 * - AssessmentQuestion      ↔ openapi AssessmentQuestion
 * - HollandScores           ↔ openapi HollandScores
 * - MbtiDimension           ↔ openapi MbtiDimension
 * - MbtiScores              ↔ openapi MbtiScores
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

/** 题目选项（后端返回纯字符串数组，前端按索引作为 value） */
export type QuestionOption = string

/** 测评列表项（后端字段名） */
export interface AssessmentListItem {
  id: number
  assessment_type: AssessmentType
  status: AssessmentStatus
  report_status: ReportStatus
  type_code: string | null
  total_score: number | null
  is_degraded: boolean
  created_at: string
  completed_at: string | null
}

/** 测评题目（与后端 AssessmentQuestion 对齐） */
export interface AssessmentQuestion {
  question_id: number
  question_text: string
  question_type: 'likert' | 'forced_choice'
  dimension: string | null
  options: string[]
}

/** 霍兰德六维度得分（RIASEC） */
export interface HollandScores {
  realistic: number
  investigative: number
  artistic: number
  social: number
  enterprising: number
  conventional: number
}

/** MBTI 单维度 */
export interface MbtiDimension {
  left_label: string
  right_label: string
  left_score: number
  right_score: number
  dominant: string
  percentage: number
}

/** MBTI 四维度得分 */
export interface MbtiScores {
  ei: MbtiDimension
  sn: MbtiDimension
  tf: MbtiDimension
  jp: MbtiDimension
}

/** 开始测评响应 */
export interface StartAssessmentResponse {
  assessment_id: number
  assessment_type: AssessmentType
  total_questions: number
  questions: AssessmentQuestion[]
  current_question: number
  answers: Record<string, number | string>
}

/** 保存进度请求 */
export interface SaveProgressRequest {
  current_question: number
  answers: Record<string, number | string>
}

/** 保存进度响应 */
export interface SaveProgressResponse {
  assessment_id: number
  current_question: number
  saved: boolean
  version: number
}

/** 提交测评响应 */
export interface SubmitAssessmentResponse {
  assessment_id: number
  status: AssessmentStatus
  type_code: string
  scores: Record<string, number>
  report_status: ReportStatus
  report_content: string | null
  is_degraded: boolean
  consistency_score: number
  is_reliable: boolean
  warnings: string[]
}

/** 测评详情响应 */
export interface AssessmentDetailResponse {
  id: number
  assessment_type: AssessmentType
  status: AssessmentStatus
  current_question: number
  answers: Record<string, number | string>
  scores: Record<string, number>
  type_code: string | null
  report_content: string | null
  is_degraded: boolean
  report_status: ReportStatus
  created_at: string
  completed_at: string | null
}

/** 报告生成中响应 */
export interface ReportGeneratingResponse {
  status: string
  estimated_time: number
  message: string
}
