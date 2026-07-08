import api from './api'

export interface OperationLogItem {
  id: number
  admin_id: number
  admin_username: string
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
  count: number
}

export interface OperationLogListParams {
  page?: number
  page_size?: number
  operation_type?: string
  admin_id?: number
  target_type?: string
  start_date?: string
  end_date?: string
}

export async function getOperationLogs(
  params: OperationLogListParams = {},
): Promise<OperationLogListResponse> {
  const response = await api.get<OperationLogListResponse>('/logs', { params })
  return response.data
}
