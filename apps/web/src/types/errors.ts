/**
 * 错误码类型定义（与 docs/openapi.yaml ErrorResponse.error_code 对齐）
 *
 * 契约优先：本文件枚举的错误码必须与后端 openapi.yaml 中定义一致。
 * 由于 tsconfig 启用 erasableSyntaxOnly，禁止使用 enum，改用 const 数组 +
 * 字面量联合类型（编译期可擦除，无运行时开销）。
 */

/** 后端已定义的错误码（6 大类，共 18 个，与 openapi.yaml 一致） */
export const ERROR_CODES = [
  // 参数错误（400）
  'PARAM_001',
  'PARAM_002',
  'PARAM_003',
  'PARAM_004',
  // 认证错误（401/403）
  'AUTH_001',
  'AUTH_002',
  'AUTH_003',
  'AUTH_004',
  'AUTH_005',
  // 资源不存在（404）
  'NOT_FOUND_001',
  'NOT_FOUND_002',
  'NOT_FOUND_003',
  'NOT_FOUND_004',
  // 业务错误（400）
  'BUSINESS_001',
  'BUSINESS_002',
  // 限流错误（429）
  'RATE_LIMIT_001',
  // 服务端错误（500/503）
  'SERVER_001',
  'SERVER_002',
] as const

/** 已知错误码字面量联合类型 */
export type ErrorCode = (typeof ERROR_CODES)[number]

/** 错误码类别前缀（与 HTTP 状态码语义对应） */
export type ErrorCategory = 'PARAM' | 'AUTH' | 'NOT_FOUND' | 'BUSINESS' | 'RATE_LIMIT' | 'SERVER'

/**
 * 后端统一错误响应体（openapi.yaml ErrorResponse）
 *
 * error_code 用 string 而非 ErrorCode，因后端可能返回未在契约中枚举的新码，
 * 前端需宽容接收并兜底提示。
 */
export interface ErrorResponse {
  /** 错误码，格式 {类别}_{3位数字} */
  error_code: string
  /** 错误信息（中文，面向开发者） */
  message: string
  /** 错误详情（可选，如具体字段名等） */
  details?: Record<string, unknown>
}
