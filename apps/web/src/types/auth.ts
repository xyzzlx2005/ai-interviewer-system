/**
 * 认证相关类型（与 openapi.yaml auth 标签下的 schema 一一对应）
 *
 * 契约对齐：
 * - UserInfo     ↔ openapi UserInfo
 * - UserResponse ↔ openapi UserResponse（多了 created_at）
 * - AuthResponse ↔ openapi AuthResponse（登录/注册成功响应）
 */

/** 用户基本信息（登录/注册响应中的 user 字段） */
export interface UserInfo {
  id: number
  /** 用户名（Web 端注册用户有值，微信登录用户为 null） */
  username: string | null
  /** 邮箱（预留字段，MVP 阶段不使用） */
  email: string | null
  /** 昵称 */
  nickname: string
  /** 头像 URL */
  avatar_url: string | null
}

/** 获取当前用户信息接口的响应（含创建时间） */
export interface UserResponse extends UserInfo {
  created_at: string
}

/** 登录/注册成功响应 */
export interface AuthResponse {
  /** JWT Token */
  access_token: string
  /** Token 类型，固定 bearer */
  token_type: string
  /** 用户信息 */
  user: UserInfo
}

/** 注册请求体 */
export interface RegisterRequest {
  /** 用户名（3-20 字符，字母数字下划线） */
  username: string
  /** 密码（至少 6 位） */
  password: string
  /** 昵称（可选，默认使用用户名） */
  nickname?: string
}

/** 登录请求体 */
export interface LoginRequest {
  username: string
  password: string
}

/** 微信授权登录请求体（小程序端使用，Web 端保留契约一致性） */
export interface WxLoginRequest {
  /** 小程序 wx.login() 获取的 code */
  code: string
}
