/**
 * 简历相关类型（与 openapi.yaml resume 标签下的 schema 对齐）
 *
 * 契约对齐：
 * - ResumeUpdateRequest ↔ openapi ResumeUpdateRequest
 * - ResumeResponse     ↔ openapi ResumeResponse
 * - ParseResumeResponse ↔ openapi ParseResumeResponse
 * - ExtractedData      ↔ openapi ExtractedData
 * - ConfidenceScores   ↔ openapi ConfidenceScores
 * - PersonalInfo       ↔ openapi PersonalInfo
 */

/** 简历更新请求体（手动录入） */
export interface ResumeUpdateRequest {
  /** 教育背景（多行文本） */
  education: string
  /** 项目经历（多行文本） */
  project_exp: string
  /** 技能特长（多行文本） */
  skills: string
  /** 获奖情况（多行文本，可选） */
  awards?: string
}

/** 简历响应体 */
export interface ResumeResponse {
  id: number
  user_id: number
  education: string
  project_exp: string
  skills: string
  /** 获奖情况（可选，未填写时可能为空字符串或不存在） */
  awards?: string
  /** 最后更新时间 */
  updated_at: string
}

/** 提取模式 */
export type ExtractMode = 'basic' | 'structured'

/** 文件类型 */
export type FileType = 'pdf' | 'docx'

/** 个人基本信息 */
export interface PersonalInfo {
  name?: string | null
  phone?: string | null
  email?: string | null
}

/** 提取的结构化数据 */
export interface ExtractedData {
  /** 教育背景（可直接填入表单） */
  education?: string | null
  /** 技能关键词（逗号分隔或多行） */
  skills?: string | null
  /** 项目经历（可直接填入表单） */
  project_exp?: string | null
  /** 工作经历 */
  work_exp?: string | null
  /** 个人基本信息 */
  personal_info?: PersonalInfo
}

/** 各字段提取置信度（0-1） */
export interface ConfidenceScores {
  education: number
  skills: number
  project_exp: number
}

/** 简历解析结果响应 */
export interface ParseResumeResponse {
  /** 解析是否成功 */
  success: boolean
  /** 原始文件名 */
  file_name: string
  /** 文件类型 */
  file_type: FileType
  /** 提取的原始文本长度 */
  raw_text_length: number
  /** 提取的结构化数据 */
  extracted_data: ExtractedData
  /** 各字段置信度 */
  confidence: ConfidenceScores
  /** 解析警告信息 */
  warnings: string[]
}
