/**
 * 职业测评服务（与 openapi.yaml assessment 标签端点一一对应）
 *
 * 契约对齐：
 *  - GET    /api/assessment/list                  → AssessmentListItem[]
 *  - POST   /api/assessment/start/{type}          → StartAssessmentResponse
 *  - GET    /api/assessment/{id}                  → AssessmentDetailResponse
 *  - POST   /api/assessment/{id}/progress         → SaveProgressResponse
 *  - POST   /api/assessment/{id}/submit           → SubmitAssessmentResponse
 *  - POST   /api/assessment/{id}/report/regenerate → void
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
  const { data } = await api.get<AssessmentListItem[]>('/assessment/list')
  return data
}

/** 开始测评（返回题目列表） */
export async function startAssessment(
  type: AssessmentType,
  signal?: AbortSignal,
): Promise<StartAssessmentResponse> {
  const { data } = await api.post<StartAssessmentResponse>(`/assessment/start/${type}`, undefined, {
    signal,
  })
  return data
}

/** 获取测评详情 */
export async function getAssessmentDetail(id: number): Promise<AssessmentDetailResponse> {
  const { data } = await api.get<AssessmentDetailResponse>(`/assessment/${id}`)
  return data
}

/** 保存答题进度 */
export async function saveProgress(
  id: number,
  dataPayload: SaveProgressRequest,
  signal?: AbortSignal,
): Promise<SaveProgressResponse> {
  const { data } = await api.post<SaveProgressResponse>(`/assessment/${id}/progress`, dataPayload, {
    signal,
  })
  return data
}

/** 提交测评 */
export async function submitAssessment(
  id: number,
  signal?: AbortSignal,
): Promise<SubmitAssessmentResponse> {
  const { data } = await api.post<SubmitAssessmentResponse>(`/assessment/${id}/submit`, undefined, {
    signal,
  })
  return data
}

/** 重新生成报告 */
export async function regenerateReport(id: number): Promise<void> {
  await api.post(`/assessment/${id}/report/regenerate`)
}
