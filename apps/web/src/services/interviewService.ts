/**
 * 面试服务（与 openapi.yaml interview 标签端点一一对应）
 *
 * 契约对齐：
 *  - POST /api/interview/sessions              → SessionResponse（含第一题）
 *  - GET  /api/interview/sessions              → SessionListItem[]
 *  - GET  /api/interview/sessions/{session_id} → SessionDetail（含对话回放）
 *  - POST /api/interview/next_question         → NextQuestionResponse
 *  - POST /api/interview/sessions/{session_id}/end → EndSessionResponse
 *  - POST /api/interview/candidate_question    → CandidateAnswerResponse（反问环节）
 *  - GET  /api/interview/sessions/{session_id}/report → InterviewReportResponse（Task 19）
 *  - POST /api/interview/sessions/{session_id}/report/regenerate → ReportGeneratingResponse（Task 19）
 *
 * 降级策略（契约约定）：next_question 在 DeepSeek 超时时返回内存题库题目，
 * 前端无感；end 由系统计算总分与维度评分。
 * 报告服务：GET report 在生成中返回 202，完成返回 200，AI 不可用时 is_degraded=true。
 */
import { api } from './api'
import type {
  CandidateAnswerResponse,
  CandidateQuestionRequest,
  CreateSessionRequest,
  EndSessionResponse,
  GetSessionsParams,
  InterviewReportResponse,
  NextQuestionRequest,
  NextQuestionResponse,
  ReportGeneratingResponse,
  SessionDetail,
  SessionListItem,
  SessionResponse,
} from '@/types/interview'

/**
 * 面试相关接口超时时间（60 秒）
 *
 * 原因：end_session / nextQuestion 等接口后端需串行执行
 * AI 反馈 + 维度评分 + 报告生成 + TTS 合成，总耗时可能较长。
 * 超时后前端自动降级，展示基础评分结果。
 */
const INTERVIEW_TIMEOUT_MS = 60_000

/** 创建面试会话（返回第一道题目） */
export async function createSession(payload: CreateSessionRequest): Promise<SessionResponse> {
  const { data } = await api.post<SessionResponse>('/interview/sessions', payload, {
    timeout: INTERVIEW_TIMEOUT_MS,
  })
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

/**
 * 提交回答并获取下一题 / 追问。
 *
 * 降级契约（openapi.yaml NextQuestionResponse.degraded）：
 *  - DeepSeek 正常返回：HTTP 200，degraded=false，next_question 为 AI 生成题
 *  - DeepSeek 超时降级：HTTP 200，degraded=true，next_question 为内存题库预置题
 *    前端应弹窗提示"AI 正在思考中，已切换至题库出题"（非阻塞，3s 自动关闭）
 *
 * 503 错误处理（契约一致性）：
 *  - 后端 503 的 error_code 为 SERVER_002 / SERVER_003 / ASR_002
 *    （见 apps/api/app/core/exceptions.py ERROR_HTTP_STATUS 映射）
 *  - 调用方应通过 ApiError.status === 503 判断服务不可用场景，
 *    而非依赖 ApiError.code（因后端 503 对应多个 error_code）。
 *  - 本函数不重写 code，保留后端原始 error_code 以便日志与监控。
 */
export async function nextQuestion(payload: NextQuestionRequest): Promise<NextQuestionResponse> {
  const { data } = await api.post<NextQuestionResponse>('/interview/next_question', payload, {
    timeout: INTERVIEW_TIMEOUT_MS,
  })
  return data
}

/** 结束面试并生成评分（总分 + 维度评分 + 反馈） */
export async function endSession(sessionId: number): Promise<EndSessionResponse> {
  const { data } = await api.post<EndSessionResponse>(`/interview/sessions/${sessionId}/end`, {
    timeout: INTERVIEW_TIMEOUT_MS,
  })
  return data
}

/** 候选人反问：向 AI 面试官提问，返回回答和问题质量评分 */
export async function candidateQuestion(
  payload: CandidateQuestionRequest,
): Promise<CandidateAnswerResponse> {
  const { data } = await api.post<CandidateAnswerResponse>(
    '/interview/candidate_question',
    payload,
    {
      timeout: INTERVIEW_TIMEOUT_MS,
    },
  )
  return data
}

/**
 * 获取面试评估报告（Task 19）
 *
 * 契约对齐：
 * - 200 → InterviewReportResponse（报告已生成）
 * - 202 → ReportGeneratingResponse（报告生成中，请稍后重试）
 * - 404 → 会话不存在或无权限
 * - 500 → 报告生成失败
 *
 * 注意：202 是 2xx 状态码，axios 将其视为成功响应。
 * 调用方通过返回数据中的 status 字段判断是否为生成中状态。
 */
export async function getInterviewReport(
  sessionId: number,
): Promise<InterviewReportResponse | ReportGeneratingResponse> {
  const { data } = await api.get<InterviewReportResponse | ReportGeneratingResponse>(
    `/interview/sessions/${sessionId}/report`,
  )
  return data
}

/**
 * 重新生成评估报告（Task 19）
 *
 * 契约对齐：
 * - 202 → ReportGeneratingResponse（已接受请求，生成中）
 * - 400 → 报告正在生成中，请勿重复请求
 * - 404 → 会话不存在或无权限
 */
export async function regenerateInterviewReport(
  sessionId: number,
): Promise<ReportGeneratingResponse> {
  const { data } = await api.post<ReportGeneratingResponse>(
    `/interview/sessions/${sessionId}/report/regenerate`,
  )
  return data
}
