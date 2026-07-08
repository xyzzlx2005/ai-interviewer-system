// 职业路径 API 服务（Task 16）

import api from './api'
import type {
  PathwayAdviceResponse,
  PathwayDetailResponse,
  PathwayListItem,
  PathwayListResponse,
  PathwayProgressResponse,
  PersonalizeRequest,
  ReportGeneratingResponse,
  SkillProgressRequest,
  SkillProgressResponse,
  SkillTreeResponse,
} from '../types/pathway'

// 获取职业路径列表
export async function getPathwayList(): Promise<PathwayListItem[]> {
  const response = await api.get<PathwayListResponse>('/career/pathways')
  return response.data.pathways
}

// 获取职业路径详情
export async function getPathwayDetail(positionId: number): Promise<PathwayDetailResponse> {
  const response = await api.get<PathwayDetailResponse>(`/career/pathways/${positionId}`)
  return response.data
}

// 获取技能树
export async function getSkillTree(positionId: number): Promise<SkillTreeResponse> {
  const response = await api.get<SkillTreeResponse>(`/career/pathways/${positionId}/skills`)
  return response.data
}

// 触发生成个性化建议
export async function triggerPersonalize(
  positionId: number,
  preferences?: PersonalizeRequest,
): Promise<ReportGeneratingResponse> {
  const response = await api.post<ReportGeneratingResponse>(
    `/career/pathways/${positionId}/personalize`,
    preferences || {},
  )
  return response.data
}

// 获取个性化建议
export async function getPathwayAdvice(
  positionId: number,
): Promise<PathwayAdviceResponse | ReportGeneratingResponse> {
  const response = await api.get(`/career/pathways/${positionId}/advice`)
  return response.data as PathwayAdviceResponse | ReportGeneratingResponse
}

// 更新技能进度
export async function updateSkillProgress(
  positionId: number,
  data: SkillProgressRequest,
): Promise<SkillProgressResponse> {
  const response = await api.put<SkillProgressResponse>(
    `/career/pathways/${positionId}/skill-progress`,
    data,
  )
  return response.data
}

// 获取整体进度
export async function getOverallProgress(positionId: number): Promise<PathwayProgressResponse> {
  const response = await api.get<PathwayProgressResponse>(`/career/pathways/${positionId}/progress`)
  return response.data
}

// 轮询获取 AI 建议，直到完成或失败
export async function pollPathwayAdvice(
  positionId: number,
  maxAttempts = 10,
  intervalMs = 2000,
): Promise<PathwayAdviceResponse | null> {
  for (let i = 0; i < maxAttempts; i++) {
    const result = await getPathwayAdvice(positionId)
    if (result.status === 'completed') {
      return result as PathwayAdviceResponse
    }
    if (result.status === 'failed') {
      return null
    }
    // 等待下一次轮询
    await new Promise((resolve) => setTimeout(resolve, intervalMs))
  }
  return null
}
