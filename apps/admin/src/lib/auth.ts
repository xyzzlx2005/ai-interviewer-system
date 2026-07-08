const TOKEN_KEY = 'admin_token'
const USER_KEY = 'admin_user'

export function getAdminToken(): string | null {
  return localStorage.getItem(TOKEN_KEY)
}

export function setAdminToken(token: string) {
  localStorage.setItem(TOKEN_KEY, token)
}

export function removeAdminToken() {
  localStorage.removeItem(TOKEN_KEY)
}

export interface AdminUserInfo {
  id: number
  username: string
  nickname: string
  role: string
  avatar_url?: string | null
}

export function getAdminUser(): AdminUserInfo | null {
  const data = localStorage.getItem(USER_KEY)
  if (data) {
    try {
      return JSON.parse(data) as AdminUserInfo
    } catch {
      return null
    }
  }
  return null
}

export function setAdminUser(user: AdminUserInfo) {
  localStorage.setItem(USER_KEY, JSON.stringify(user))
}

export function removeAdminUser() {
  localStorage.removeItem(USER_KEY)
}

export function clearAdminAuth() {
  removeAdminToken()
  removeAdminUser()
}
