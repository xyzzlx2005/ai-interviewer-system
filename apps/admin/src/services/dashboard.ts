import api from './api'

export interface DashboardSummary {
  total_users: number
  total_interviews: number
  total_resumes: number
  total_articles: number
  today_active_users: number
  today_interviews: number
  week_growth_users: number
  week_growth_interviews: number
  today_new_users: number
  active_users_7d: number
  avg_interview_duration: number
}

export interface UserGrowthSeries {
  name: string
  data: number[]
}

export interface UserGrowthResponse {
  xAxis: string[]
  series: UserGrowthSeries[]
}

export interface PositionDistributionItem {
  name: string
  value: number
}

export interface ScoreDistributionSeries {
  name: string
  data: number[]
}

export interface ScoreDistributionResponse {
  xAxis: string[]
  series: ScoreDistributionSeries[]
}

export async function getDashboardSummary(): Promise<DashboardSummary> {
  const response = await api.get<DashboardSummary>('/dashboard/summary')
  return response.data
}

export async function getUserGrowth(days = 7): Promise<UserGrowthResponse> {
  const response = await api.get<UserGrowthResponse>('/dashboard/user-growth', {
    params: { days },
  })
  return response.data
}

export async function getPositionDistribution(): Promise<PositionDistributionItem[]> {
  const response = await api.get<{ items: PositionDistributionItem[] }>(
    '/dashboard/position-distribution'
  )
  return response.data.items
}

export async function getScoreDistribution(): Promise<ScoreDistributionResponse> {
  const response = await api.get<ScoreDistributionResponse>(
    '/dashboard/score-distribution'
  )
  return response.data
}
