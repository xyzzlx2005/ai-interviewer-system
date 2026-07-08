// 个人中心相关类型定义

export interface AdminProfile {
  id: number
  username: string
  nickname: string
  role: string
  avatar_url?: string | null
  email?: string | null
  created_at: string
  updated_at: string
  last_login_at?: string | null
  last_login_ip?: string | null
}

export interface UpdateProfileForm {
  nickname: string
  email?: string
  avatar_url?: string
}

export interface PasswordChangeForm {
  current_password: string
  new_password: string
  confirm_password: string
}

export interface OperationLogItem {
  id: number
  operation_type: string
  target_type?: string | null
  target_id?: number | null
  detail?: string | null
  ip_address?: string | null
  created_at: string
}

export interface OperationLogListResponse {
  items: OperationLogItem[]
  total: number
  page: number
  page_size: number
}

export interface OperationLogListParams {
  page?: number
  page_size?: number
  operation_type?: string
  target_type?: string
  start_date?: string
  end_date?: string
}

export interface LoginRecordItem {
  id: number
  login_time: string
  ip_address?: string | null
  user_agent?: string | null
  status: 'success' | 'failed'
  fail_reason?: string | null
}

// 偏好设置
export type ThemeMode = 'light' | 'dark' | 'system'
export type Language = 'zh-CN'
export type PageSize = 20 | 50 | 100
export type SidebarState = 'expanded' | 'collapsed'

export interface UserPreferences {
  theme: ThemeMode
  language: Language
  pageSize: PageSize
  sidebarState: SidebarState
  notificationEnabled: boolean
}

export const DEFAULT_PREFERENCES: UserPreferences = {
  theme: 'light',
  language: 'zh-CN',
  pageSize: 20,
  sidebarState: 'expanded',
  notificationEnabled: true,
}

const PREFERENCES_KEY = 'admin_preferences'

export function getPreferences(): UserPreferences {
  try {
    const stored = localStorage.getItem(PREFERENCES_KEY)
    if (stored) {
      return { ...DEFAULT_PREFERENCES, ...JSON.parse(stored) }
    }
  } catch {
    // ignore
  }
  return DEFAULT_PREFERENCES
}

export function setPreferences(prefs: Partial<UserPreferences>): void {
  const current = getPreferences()
  const updated = { ...current, ...prefs }
  localStorage.setItem(PREFERENCES_KEY, JSON.stringify(updated))
}

export function clearPreferences(): void {
  localStorage.removeItem(PREFERENCES_KEY)
}
