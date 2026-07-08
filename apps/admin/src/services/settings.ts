import api from './api'
import type {
  SystemSetting,
  SettingGroup,
  SettingGroupData,
  AdminUser,
  AdminListResponse,
  AdminListParams,
  CreateAdminForm,
  ResetPasswordResponse,
} from '@/types/settings'

// ========== 系统设置 API ==========

/**
 * 获取所有设置
 */
export async function getAllSettings(): Promise<SystemSetting[]> {
  const response = await api.get<SystemSetting[]>('/settings')
  return response.data
}

/**
 * 获取指定分组的设置
 */
export async function getSettingsByGroup(group: SettingGroup): Promise<SettingGroupData> {
  const response = await api.get<any>(`/settings/${group}`)
  const data = response.data
  const settings: Record<string, string> = {}
  if (data.items) {
    for (const item of data.items) {
      settings[item.key] = item.value
    }
  }
  return {
    group: data.group,
    settings,
  }
}

/**
 * 批量更新设置
 */
export async function batchUpdateSettings(
  group: SettingGroup,
  settings: Record<string, string | boolean | number>,
): Promise<SystemSetting[]> {
  const response = await api.put<SystemSetting[]>('/settings', {
    group,
    settings,
  })
  return response.data
}

/**
 * 更新单个设置
 */
export async function updateSetting(key: string, value: string): Promise<SystemSetting> {
  const response = await api.patch<SystemSetting>(`/settings/${key}`, { value })
  return response.data
}

// ========== 管理员管理 API ==========

/**
 * 获取管理员列表
 */
export async function getAdminList(params: AdminListParams = {}): Promise<AdminListResponse> {
  const response = await api.get<AdminListResponse>('/admins', { params })
  return response.data
}

/**
 * 获取管理员详情
 */
export async function getAdminDetail(adminId: number): Promise<AdminUser> {
  const response = await api.get<AdminUser>(`/admins/${adminId}`)
  return response.data
}

/**
 * 新增管理员
 */
export async function createAdmin(data: CreateAdminForm): Promise<AdminUser> {
  const response = await api.post<AdminUser>('/admins', data)
  return response.data
}

/**
 * 修改管理员角色
 */
export async function updateAdminRole(adminId: number, role: string): Promise<AdminUser> {
  const response = await api.patch<AdminUser>(`/admins/${adminId}/role`, { role })
  return response.data
}

/**
 * 启用/禁用管理员
 */
export async function updateAdminStatus(adminId: number, is_active: boolean): Promise<AdminUser> {
  const response = await api.patch<AdminUser>(`/admins/${adminId}/status`, { is_active })
  return response.data
}

/**
 * 重置管理员密码
 */
export async function resetAdminPassword(adminId: number): Promise<ResetPasswordResponse> {
  const response = await api.post<ResetPasswordResponse>(`/admins/${adminId}/reset-password`)
  return response.data
}
