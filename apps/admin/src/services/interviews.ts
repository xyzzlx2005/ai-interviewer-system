import api from './api'
import type {
  InterviewListParams,
  InterviewListResponse,
  InterviewDetail,
  InterviewReport,
  InterviewOverviewStats,
  TrendStatsResponse,
  PositionDistributionResponse,
  ScoreDistributionResponse,
  InterviewListItem,
} from '@/types/interview'

function mapInterviewListItem(raw: any): InterviewListItem {
  const reportStatusMap: Record<string, string> = {
    not_generated: 'pending',
    generating: 'generating',
    generated: 'completed',
    completed: 'completed',
    failed: 'failed',
  }
  const mappedReportStatus = reportStatusMap[raw.report_status] || 'pending'

  const statusMap: Record<string, string> = {
    in_progress: 'in_progress',
    completed: 'completed',
    cancelled: 'cancelled',
    canceled: 'cancelled',
    timeout: 'cancelled',
    ended: 'completed',
  }
  const mappedStatus = statusMap[raw.status] || raw.status || 'in_progress'

  return {
    id: raw.id,
    user: {
      id: raw.user_id,
      nickname: raw.user_nickname || '未知用户',
      avatar_url: raw.user_avatar || null,
    },
    position: {
      id: raw.position_id,
      name: raw.position_title || '未知岗位',
    },
    status: mappedStatus as any,
    final_score: raw.total_score ?? null,
    question_count: raw.question_count || 0,
    duration_seconds: raw.duration_seconds ?? null,
    report_status: mappedReportStatus as any,
    started_at: raw.start_time || raw.created_at,
    ended_at: raw.completed_at || raw.end_time || null,
  }
}

// 获取面试列表
export async function getInterviewList(
  params: InterviewListParams = {},
): Promise<InterviewListResponse> {
  const cleanedParams: Record<string, any> = {}
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && value !== '') {
      cleanedParams[key] = value
    }
  }
  const response = await api.get<any>('/interviews', { params: cleanedParams })
  const data = response.data
  return {
    items: data.items.map(mapInterviewListItem),
    total: data.total,
    page: data.page ?? params.page ?? 1,
    page_size: data.page_size ?? params.page_size ?? 20,
  }
}

// 获取面试详情
export async function getInterviewDetail(interviewId: number): Promise<InterviewDetail> {
  const response = await api.get<any>(`/interviews/${interviewId}`)
  const raw = response.data
  return {
    ...mapInterviewListItem(raw),
    messages: raw.messages || [],
    messages_total: raw.messages_total || 0,
  }
}

// 获取面试报告
export async function getInterviewReport(interviewId: number): Promise<InterviewReport> {
  const response = await api.get<InterviewReport>(`/interviews/${interviewId}/report`)
  return response.data
}

// 导出 CSV
export async function exportInterviewsCsv(
  params: InterviewListParams = {},
): Promise<Blob> {
  const cleanedParams: Record<string, any> = {}
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && value !== '') {
      cleanedParams[key] = value
    }
  }
  const response = await api.get('/interviews/export', {
    params: cleanedParams,
    responseType: 'blob',
  })
  return response.data
}

// 总览统计
export async function getInterviewOverviewStats(): Promise<InterviewOverviewStats> {
  const response = await api.get<InterviewOverviewStats>('/interviews/stats/overview')
  return response.data
}

// 趋势统计
export async function getInterviewTrendStats(params?: {
  start_date?: string
  end_date?: string
}): Promise<TrendStatsResponse> {
  const response = await api.get<TrendStatsResponse>('/interviews/stats/trend', { params })
  return response.data
}

// 按岗位统计
export async function getInterviewPositionStats(): Promise<PositionDistributionResponse> {
  const response = await api.get<PositionDistributionResponse>(
    '/interviews/stats/by-position',
  )
  return response.data
}

// 得分分布统计
export async function getInterviewScoreDistribution(): Promise<ScoreDistributionResponse> {
  const response = await api.get<ScoreDistributionResponse>(
    '/interviews/stats/score-distribution',
  )
  return response.data
}

// 触发下载 CSV 文件
export function downloadCsv(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  URL.revokeObjectURL(url)
}
