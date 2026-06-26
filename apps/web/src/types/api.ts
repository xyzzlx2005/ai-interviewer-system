/**
 * API 通用类型（跨模块共享）
 *
 * 各业务实体的请求/响应类型分散在对应子模块（auth.ts / resume.ts 等），
 * 本文件仅定义通用辅助类型与统一错误响应的聚合导出。
 */

/** 后端统一错误响应体（来自 errors.ts，聚合导出方便一处引入） */
export type { ErrorResponse } from './errors'

/** 请求可选配置（透传给 axios，如取消信号） */
export interface RequestOptions {
  signal?: AbortSignal
}

/** 通用列表查询参数（limit 等公共字段） */
export interface ListQuery {
  limit?: number
}
