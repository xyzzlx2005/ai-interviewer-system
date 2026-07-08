import api from './api'

export interface UserOperationLogItem {
  id: number
  user_id: number
  username: string | null
  operation_type: string
  target_type?: string | null
  target_id?: number | null
  detail?: string | null
  ip_address?: string | null
  created_at: string
}

export interface UserOperationLogListResponse {
  items: UserOperationLogItem[]
  total: number
  page: number
  page_size: number
}

export interface UserOperationLogListParams {
  page?: number
  page_size?: number
  operation_type?: string
  user_id?: number
  target_type?: string
}

export async function getUserOperationLogs(
  params: UserOperationLogListParams = {},
): Promise<UserOperationLogListResponse> {
  const response = await api.get<UserOperationLogListResponse>('/user-logs', { params })
  return response.data
}
