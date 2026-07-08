// 系统设置相关类型定义

export type SettingGroup = 'basic' | 'interview' | 'notification' | 'security'

export interface SystemSetting {
  key: string
  value: string
  group: SettingGroup
  description?: string | null
  updated_at: string
}

export interface SettingGroupData {
  group: SettingGroup
  settings: Record<string, string>
}

// 基本设置
export interface BasicSettingsForm {
  site_name: string
  site_description: string
  user_registration_enabled: boolean
  default_user_role: string
  icp_info: string
  contact_email: string
}

// 面试设置
export interface InterviewSettingsForm {
  default_question_count: number
  interview_duration_limit: number
  max_followup_questions: number
  ai_model: string
  ai_timeout_seconds: number
  tts_enabled: boolean
}

// 通知设置
export interface NotificationSettingsForm {
  system_announcement: string
  email_notification_enabled: boolean
}

// 安全设置
export interface SecuritySettingsForm {
  password_min_length: number
  max_login_failures: number
  token_validity_days: number
  operation_log_retention_days: number
}

// 管理员相关
export type AdminRole = 'super_admin' | 'admin'

export interface AdminUser {
  id: number
  username: string
  nickname: string
  role: AdminRole
  is_active: boolean
  avatar_url?: string | null
  email?: string | null
  last_login_at?: string | null
  last_login_ip?: string | null
  created_at: string
  updated_at: string
}

export interface AdminListResponse {
  items: AdminUser[]
  total: number
  page: number
  page_size: number
}

export interface AdminListParams {
  page?: number
  page_size?: number
  keyword?: string
  role?: string
  is_active?: boolean
}

export interface CreateAdminForm {
  username: string
  password: string
  nickname: string
  role: AdminRole
  email?: string
}

export interface UpdateAdminRoleForm {
  role: AdminRole
}

export interface UpdateAdminStatusForm {
  is_active: boolean
}

export interface ResetPasswordResponse {
  success: boolean
  new_password?: string
}
