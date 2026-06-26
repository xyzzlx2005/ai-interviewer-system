/**
 * 面试服务（与 openapi.yaml interview 标签端点一一对应）
 *
 * 契约对齐：
 *  - POST /api/interview/sessions              → SessionResponse（含第一题）
 *  - GET  /api/interview/sessions              → SessionListItem[]
 *  - GET  /api/interview/sessions/{session_id} → SessionDetail（含对话回放）
 *  - POST /api/interview/next_question         → NextQuestionResponse
 *  - POST /api/interview/sessions/{session_id}/end → EndSessionResponse
 *
 * 降级策略（契约约定）：next_question 在 DeepSeek 超时时返回内存题库题目，
 * 前端无感；end 由系统计算总分与维度评分。
 */
import { api } from './api'
import type {
  CreateSessionRequest,
  EndSessionResponse,
  GetSessionsParams,
  NextQuestionRequest,
  NextQuestionResponse,
  SessionDetail,
  SessionListItem,
  SessionResponse,
} from '@/types/interview'

/** 创建面试会话（返回第一道题目） */
export async function createSession(payload: CreateSessionRequest): Promise<SessionResponse> {
  const { data } = await api.post<SessionResponse>('/interview/sessions', payload)
  return data
}

/** 获取面试记录列表（可按状态筛选） */
export async function getSessions(params?: GetSessionsParams): Promise<SessionListItem[]> {
  const { data } = await api.get<SessionListItem[]>('/interview/sessions', {
    params,
  })
  return data
}

/** 获取面试详情（含完整对话回放与评分） */
export async function getSession(sessionId: number): Promise<SessionDetail> {
  const { data } = await api.get<SessionDetail>(`/interview/sessions/${sessionId}`)
  return data
}

/** 提交回答并获取下一题 / 追问 */
export async function nextQuestion(payload: NextQuestionRequest): Promise<NextQuestionResponse> {
  const { data } = await api.post<NextQuestionResponse>('/interview/next_question', payload)
  return data
}

/** 结束面试并生成评分（总分 + 维度评分 + 反馈） */
export async function endSession(sessionId: number): Promise<EndSessionResponse> {
  const { data } = await api.post<EndSessionResponse>(`/interview/sessions/${sessionId}/end`)
  return data
}
