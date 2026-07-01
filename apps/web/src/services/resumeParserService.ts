/**
 * 简历解析服务（与 openapi.yaml resume/parse 端点对齐）
 *
 * 契约对齐：
 *  - POST /api/resume/parse → ParseResumeResponse
 *
 * 设计说明：
 *  - 使用 FormData 上传文件，multipart/form-data
 *  - 错误处理与现有 api 服务一致（ApiError 统一抛出）
 */
import { api } from './api'
import type { ExtractMode, ParseResumeResponse } from '@/types/resume'

/**
 * 解析简历文件
 * @param file 简历文件（.pdf 或 .docx）
 * @param extractMode 提取模式（basic 或 structured），默认 structured
 */
export async function parseResume(
  file: File,
  extractMode: ExtractMode = 'structured',
): Promise<ParseResumeResponse> {
  const formData = new FormData()
  formData.append('file', file)
  formData.append('extract_mode', extractMode)

  const { data } = await api.post<ParseResumeResponse>('/resume/parse', formData, {
    headers: {
      'Content-Type': 'multipart/form-data',
    },
  })
  return data
}
