/**
 * 简历服务（与 openapi.yaml resume 标签端点一一对应）
 *
 * 契约对齐：
 *  - GET /api/resume → ResumeResponse（404 NOT_FOUND_002 表示未录入）
 *  - PUT /api/resume → ResumeResponse（upsert，更新或新建）
 *
 * 设计约束（宪法 P-06）：MVP 手动录入，不做文件解析。
 */
import { api } from './api'
import type { ResumeResponse, ResumeUpdateRequest } from '@/types/resume'

/** 获取当前用户简历 */
export async function getResume(): Promise<ResumeResponse> {
  const { data } = await api.get<ResumeResponse>('/resume')
  return data
}

/** 更新简历（手动录入，upsert 语义） */
export async function updateResume(payload: ResumeUpdateRequest): Promise<ResumeResponse> {
  const { data } = await api.put<ResumeResponse>('/resume', payload)
  return data
}
