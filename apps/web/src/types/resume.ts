/**
 * 简历相关类型（与 openapi.yaml resume 标签下的 schema 对齐）
 *
 * 契约对齐：
 * - ResumeUpdateRequest ↔ openapi ResumeUpdateRequest
 * - ResumeResponse     ↔ openapi ResumeResponse
 *
 * 设计约束（宪法 P-06）：MVP 简历为手动录入，三个多行文本框（教育/项目/技能）
 * + 可选获奖，不做文件解析。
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
