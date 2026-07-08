/**
 * 职业测评服务（与 openapi.yaml career 标签下的 assessment 端点一一对应）
 *
 * 契约对齐：
 *  - GET    /api/career/assessments                  → AssessmentListItem[]
 *  - POST   /api/career/assessments/start            → StartAssessmentResponse
 *  - GET    /api/career/assessments/{id}             → AssessmentDetailResponse
 *  - PUT    /api/career/assessments/{id}/progress    → SaveProgressResponse
 *  - POST   /api/career/assessments/{id}/submit      → SubmitAssessmentResponse
 *  - POST   /api/career/assessments/{id}/report/regenerate → void
 *
 * 降级策略（契约约定）：报告在 AI 不可用时返回 is_degraded=true，
 * 前端显示黄色警告条提示用户。
 */
import { api } from './api'
import type {
  AssessmentDetailResponse,
  AssessmentListItem,
  AssessmentType,
  SaveProgressRequest,
  SaveProgressResponse,
  StartAssessmentResponse,
  SubmitAssessmentResponse,
} from '@/types/assessment'

/** 获取测评历史列表 */
export async function getAssessmentList(): Promise<AssessmentListItem[]> {
  const { data } = await api.get<AssessmentListItem[]>('/career/assessments')
  return data
}

/** 开始测评（返回题目列表） */
export async function startAssessment(
  type: AssessmentType,
  signal?: AbortSignal,
): Promise<StartAssessmentResponse> {
  const { data } = await api.post<StartAssessmentResponse>(
    '/career/assessments/start',
    { assessment_type: type },
    { signal },
  )
  return data
}

/** 获取测评详情 */
export async function getAssessmentDetail(id: number): Promise<AssessmentDetailResponse> {
  const { data } = await api.get<AssessmentDetailResponse>(`/career/assessments/${id}`)
  return data
}

/** 保存答题进度 */
export async function saveProgress(
  id: number,
  dataPayload: SaveProgressRequest,
  signal?: AbortSignal,
): Promise<SaveProgressResponse> {
  const { data } = await api.put<SaveProgressResponse>(
    `/career/assessments/${id}/progress`,
    dataPayload,
    { signal },
  )
  return data
}

/** 提交测评 */
export async function submitAssessment(
  id: number,
  signal?: AbortSignal,
): Promise<SubmitAssessmentResponse> {
  const { data } = await api.post<SubmitAssessmentResponse>(
    `/career/assessments/${id}/submit`,
    undefined,
    { signal },
  )
  return data
}

/** 重新生成报告 */
export async function regenerateReport(id: number): Promise<void> {
  await api.post(`/career/assessments/${id}/report/regenerate`)
}
