/**
 * 错误码 → 中文提示映射（与 docs/openapi.yaml ErrorResponse.error_code 对齐）
 *
 * 设计目标：
 *  - 将后端 error_code 翻译为面向用户的中文提示，业务层无需重复硬编码文案
 *  - 提供兜底策略：未知错误码 / 网络异常 / 服务端错误均有合理提示
 *
 * 日志脱敏（宪法 P-07）：本文件仅处理错误码与文案，不接触敏感数据。
 */
import type { ErrorCode } from '@/types/errors'

/** 错误码 → 中文提示映射（6 大类 18 个，与 openapi.yaml 一致） */
export const ERROR_CODE_MESSAGES: Record<string, string> = {
  // 参数错误（400）
  PARAM_001: '请填写所有必填字段',
  PARAM_002: '参数格式不正确',
  PARAM_003: '参数值超出允许范围',
  PARAM_004: '该内容已存在（如用户名已被占用）',
  // 认证错误（401/403）
  AUTH_001: '请先登录',
  AUTH_002: '登录状态无效，请重新登录',
  AUTH_003: '登录已过期，请重新登录',
  AUTH_004: '用户名或密码错误',
  AUTH_005: '权限不足',
  // 资源不存在（404）
  NOT_FOUND_001: '用户不存在',
  NOT_FOUND_002: '简历不存在，请先录入',
  NOT_FOUND_003: '岗位不存在',
  NOT_FOUND_004: '面试记录不存在',
  // 业务错误（400）
  BUSINESS_001: '面试会话已结束',
  BUSINESS_002: '回答内容不能为空',
  // 限流错误（429）
  RATE_LIMIT_001: '操作过于频繁，请稍后再试',
  // 服务端错误（500/503）
  SERVER_001: '服务器繁忙，请稍后重试',
  SERVER_002: '服务暂时不可用，请稍后重试',
}

/** 默认错误提示（未匹配到已知错误码且无后端 message 时使用） */
export const DEFAULT_ERROR_MESSAGE = '操作失败，请稍后重试'

/** 网络异常提示（无响应 / 断网） */
export const NETWORK_ERROR_MESSAGE = '网络连接失败，请检查网络'

/** 请求超时提示 */
export const TIMEOUT_ERROR_MESSAGE = '请求超时，请稍后重试'

/** 服务端错误兜底提示（5xx 且无 error_code 时使用） */
export const SERVER_ERROR_MESSAGE = '服务器繁忙，请稍后重试'

/**
 * 根据错误码获取中文提示。
 *
 * 优先级：已知错误码映射 > 后端 message 兜底 > DEFAULT_ERROR_MESSAGE。
 *
 * @param code     后端 error_code（可能为空或未知）
 * @param fallback 后端返回的 message（可选，作为次级兜底）
 * @returns 面向用户的中文提示
 */
export function getErrorMessage(code?: string | null, fallback?: string): string {
  if (code && ERROR_CODE_MESSAGES[code]) {
    return ERROR_CODE_MESSAGES[code]
  }
  if (fallback) {
    return fallback
  }
  return DEFAULT_ERROR_MESSAGE
}

/** 类型守卫：判断字符串是否为契约中已知的错误码 */
export function isKnownErrorCode(code: string): code is ErrorCode {
  return code in ERROR_CODE_MESSAGES
}
