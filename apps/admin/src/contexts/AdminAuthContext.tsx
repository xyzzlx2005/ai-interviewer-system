import { createContext, useContext, useEffect, useReducer, type ReactNode } from 'react'
import {
  getAdminToken,
  setAdminToken,
  removeAdminToken,
  getAdminUser,
  setAdminUser,
  removeAdminUser,
  type AdminUserInfo,
} from '@/lib/auth'
import { adminLogin, adminLogout, getCurrentAdmin } from '@/services/adminAuth'
import { AUTH_EVENTS } from '@/services/api'

interface AdminAuthState {
  token: string | null
  user: AdminUserInfo | null
  isLoading: boolean
  isAuthenticated: boolean
}

type AdminAuthAction =
  | { type: 'INIT_START' }
  | { type: 'INIT_SUCCESS'; payload: { token: string | null; user: AdminUserInfo | null } }
  | { type: 'LOGIN_SUCCESS'; payload: { token: string; user: AdminUserInfo } }
  | { type: 'LOGOUT' }
  | { type: 'SET_LOADING'; payload: boolean }

const initialState: AdminAuthState = {
  token: null,
  user: null,
  isLoading: true,
  isAuthenticated: false,
}

function authReducer(state: AdminAuthState, action: AdminAuthAction): AdminAuthState {
  switch (action.type) {
    case 'INIT_START':
      return { ...state, isLoading: true }
    case 'INIT_SUCCESS':
      return {
        ...state,
        token: action.payload.token,
        user: action.payload.user,
        isAuthenticated: !!action.payload.token && !!action.payload.user,
        isLoading: false,
      }
    case 'LOGIN_SUCCESS':
      return {
        ...state,
        token: action.payload.token,
        user: action.payload.user,
        isAuthenticated: true,
        isLoading: false,
      }
    case 'LOGOUT':
      return {
        ...state,
        token: null,
        user: null,
        isAuthenticated: false,
        isLoading: false,
      }
    case 'SET_LOADING':
      return { ...state, isLoading: action.payload }
    default:
      return state
  }
}

interface AdminAuthContextType extends AdminAuthState {
  login: (username: string, password: string) => Promise<void>
  logout: () => Promise<void>
  refreshUser: () => Promise<void>
}

const AdminAuthContext = createContext<AdminAuthContextType | null>(null)

export function AdminAuthProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(authReducer, initialState)

  useEffect(() => {
    initAuth()
    const handleUnauthorized = () => {
      dispatch({ type: 'LOGOUT' })
    }
    window.addEventListener(AUTH_EVENTS.unauthorized, handleUnauthorized)
    return () => {
      window.removeEventListener(AUTH_EVENTS.unauthorized, handleUnauthorized)
    }
  }, [])

  async function initAuth() {
    dispatch({ type: 'INIT_START' })
    const token = getAdminToken()
    const user = getAdminUser()

    if (token && user) {
      try {
        const currentUser = await getCurrentAdmin()
        setAdminUser(currentUser)
        dispatch({
          type: 'INIT_SUCCESS',
          payload: { token, user: currentUser },
        })
      } catch {
        removeAdminToken()
        removeAdminUser()
        dispatch({ type: 'INIT_SUCCESS', payload: { token: null, user: null } })
      }
    } else {
      dispatch({ type: 'INIT_SUCCESS', payload: { token: null, user: null } })
    }
  }

  async function login(username: string, password: string) {
    dispatch({ type: 'SET_LOADING', payload: true })
    try {
      const result = await adminLogin({ username, password })
      setAdminToken(result.access_token)
      setAdminUser(result.user)
      dispatch({
        type: 'LOGIN_SUCCESS',
        payload: { token: result.access_token, user: result.user },
      })
    } finally {
      dispatch({ type: 'SET_LOADING', payload: false })
    }
  }

  async function logout() {
    try {
      await adminLogout()
    } catch {
      // ignore
    }
    removeAdminToken()
    removeAdminUser()
    dispatch({ type: 'LOGOUT' })
  }

  async function refreshUser() {
    try {
      const currentUser = await getCurrentAdmin()
      setAdminUser(currentUser)
      dispatch({
        type: 'LOGIN_SUCCESS',
        payload: { token: state.token!, user: currentUser },
      })
    } catch {
      // ignore
    }
  }

  return (
    <AdminAuthContext.Provider
      value={{
        ...state,
        login,
        logout,
        refreshUser,
      }}
    >
      {children}
    </AdminAuthContext.Provider>
  )
}

export function useAdminAuth() {
  const context = useContext(AdminAuthContext)
  if (!context) {
    throw new Error('useAdminAuth must be used within AdminAuthProvider')
  }
  return context
}
