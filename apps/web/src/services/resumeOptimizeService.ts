/**
 * 简历优化服务（Task 17）
 *
 * 契约对齐（与 openapi.yaml resume 标签对应）：
 *  - POST /api/resume/optimize → OptimizeResumeResponse
 *  - GET /api/resume/optimize/history → OptimizeHistoryListResponse
 *  - GET /api/resume/optimize/{id} → OptimizeResumeResponse
 *  - POST /api/resume/optimize/{id}/apply → ResumeResponse
 *  - POST /api/resume/cover-letter → CoverLetterResponse
 *  - POST /api/resume/self-intro → SelfIntroResponse
 *  - GET /api/resume/cover-letter/history → CoverLetterHistoryResponse
 */
import { api } from './api'
import type {
  CoverLetterHistoryResponse,
  CoverLetterRequest,
  CoverLetterResponse,
  OptimizeHistoryListResponse,
  OptimizeResumeRequest,
  OptimizeResumeResponse,
  SelfIntroRequest,
  SelfIntroResponse,
} from '@/types/resume-optimize'
import type { ResumeResponse } from '@/types/resume'

/** 发起简历优化 */
export async function optimizeResume(
  payload: OptimizeResumeRequest,
): Promise<OptimizeResumeResponse> {
  const { data } = await api.post<OptimizeResumeResponse>('/resume/optimize', payload)
  return data
}

/** 获取优化历史列表 */
export async function getOptimizeHistory(params: {
  page: number
  page_size: number
}): Promise<OptimizeHistoryListResponse> {
  const { data } = await api.get<OptimizeHistoryListResponse>('/resume/optimize/history', {
    params,
  })
  return data
}

/** 获取单条优化详情 */
export async function getOptimizeDetail(optimizationId: number): Promise<OptimizeResumeResponse> {
  const { data } = await api.get<OptimizeResumeResponse>(`/resume/optimize/${optimizationId}`)
  return data
}

/** 应用优化结果 */
export async function applyOptimization(optimizationId: number): Promise<ResumeResponse> {
  const { data } = await api.post<ResumeResponse>(`/resume/optimize/${optimizationId}/apply`)
  return data
}

/** 生成求职信 */
export async function generateCoverLetter(
  payload: CoverLetterRequest,
): Promise<CoverLetterResponse> {
  const { data } = await api.post<CoverLetterResponse>('/resume/cover-letter', payload)
  return data
}

/** 生成自我介绍稿 */
export async function generateSelfIntro(payload: SelfIntroRequest): Promise<SelfIntroResponse> {
  const { data } = await api.post<SelfIntroResponse>('/resume/self-intro', payload)
  return data
}

/** 获取求职信历史列表 */
export async function getCoverLetterHistory(params: {
  page: number
  page_size: number
}): Promise<CoverLetterHistoryResponse> {
  const { data } = await api.get<CoverLetterHistoryResponse>('/resume/cover-letter/history', {
    params,
  })
  return data
}
