import api from './api'
import type {
  AdminProfile,
  UpdateProfileForm,
  PasswordChangeForm,
  OperationLogListResponse,
  OperationLogListParams,
} from '@/types/profile'

// ========== 个人信息 API ==========

/**
 * 获取个人信息
 */
export async function getProfile(): Promise<AdminProfile> {
  const response = await api.get<AdminProfile>('/profile')
  return response.data
}

/**
 * 更新个人信息
 */
export async function updateProfile(data: UpdateProfileForm): Promise<AdminProfile> {
  const response = await api.put<AdminProfile>('/profile', data)
  return response.data
}

/**
 * 修改密码
 */
export async function changePassword(data: PasswordChangeForm): Promise<{ success: boolean }> {
  const response = await api.post<{ success: boolean }>('/profile/password', data)
  return response.data
}

// ========== 操作日志 API ==========

/**
 * 获取我的操作日志
 */
export async function getMyOperationLogs(
  params: OperationLogListParams = {},
): Promise<OperationLogListResponse> {
  const response = await api.get<OperationLogListResponse>('/profile/operation-logs', { params })
  return response.data
}
