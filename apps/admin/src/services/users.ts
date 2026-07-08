import api from './api'

export interface UserItem {
  id: number
  username?: string | null
  nickname: string
  email?: string | null
  avatar_url?: string | null
  role: string
  is_active: boolean
  created_at: string
}

export interface UserListResponse {
  items: UserItem[]
  total: number
  page: number
  page_size: number
  count: number
}

export interface UserListParams {
  page?: number
  page_size?: number
  keyword?: string
  is_active?: boolean
  role?: string
}

export async function getUserList(params: UserListParams = {}): Promise<UserListResponse> {
  const response = await api.get<UserListResponse>('/users', { params })
  return response.data
}

export async function getUserDetail(userId: number): Promise<UserItem> {
  const response = await api.get<UserItem>(`/users/${userId}`)
  return response.data
}

export async function toggleUserStatus(
  userId: number,
  is_active: boolean,
): Promise<UserItem> {
  const response = await api.patch<UserItem>(`/users/${userId}/status`, { is_active })
  return response.data
}
