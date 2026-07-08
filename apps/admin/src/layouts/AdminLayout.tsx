import { useState, useEffect } from 'react'
import { Link, NavLink, useNavigate, useLocation } from 'react-router-dom'
import {
  LayoutDashboard,
  Users,
  FileText,
  BookOpen,
  Settings,
  LogOut,
  Menu,
  X,
  User,
  ChevronDown,
  ChevronRight,
  List,
  FolderTree,
  Shield,
  UserCircle,
} from 'lucide-react'
import { useAdminAuth } from '@/contexts/AdminAuthContext'
import { cn } from '@/lib/utils'

interface MenuItem {
  title: string
  icon: React.ComponentType<{ className?: string }>
  path?: string
  disabled?: boolean
  children?: MenuItem[]
}

const menuItems: MenuItem[] = [
  {
    title: '数据看板',
    icon: LayoutDashboard,
    path: '/dashboard',
  },
  {
    title: '用户管理',
    icon: Users,
    path: '/users',
  },
  {
    title: '内容管理',
    icon: BookOpen,
    path: '/content',
    children: [
      {
        title: '文章列表',
        icon: List,
        path: '/content/articles',
      },
      {
        title: '分类管理',
        icon: FolderTree,
        path: '/content/categories',
      },
      {
        title: '标签管理',
        icon: FolderTree,
        path: '/content/tags',
      },
    ],
  },
  {
    title: '题库管理',
    icon: BookOpen,
    path: '/question-bank',
    children: [
      {
        title: '题目列表',
        icon: List,
        path: '/question-bank/questions',
      },
      {
        title: '分类管理',
        icon: FolderTree,
        path: '/question-bank/categories',
      },
    ],
  },
  {
    title: '面试记录',
    icon: FileText,
    path: '/interviews',
  },
  {
    title: '操作日志',
    icon: FileText,
    path: '/logs',
  },
  {
    title: '用户操作日志',
    icon: FileText,
    path: '/user-logs',
  },
  {
    title: '管理员管理',
    icon: Shield,
    path: '/settings/admins',
    requireSuperAdmin: true,
  } as any,
  {
    title: '个人中心',
    icon: UserCircle,
    path: '/profile',
  },
]

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const [sidebarOpen, setSidebarOpen] = useState(true)
  const [expandedMenus, setExpandedMenus] = useState<Set<string>>(
    () => new Set(['内容管理', '题库管理', '系统设置']),
  )
  const { user, logout } = useAdminAuth()
  const navigate = useNavigate()
  const location = useLocation()

  async function handleLogout() {
    await logout()
    navigate('/login')
  }

  function toggleMenu(title: string) {
    setExpandedMenus((prev) => {
      const next = new Set(prev)
      if (next.has(title)) {
        next.delete(title)
      } else {
        next.add(title)
      }
      return next
    })
  }

  function isPathActive(path: string): boolean {
    return location.pathname === path || location.pathname.startsWith(path + '/')
  }

  function isMenuActive(item: MenuItem): boolean {
    if (item.path && isPathActive(item.path)) {
      return true
    }
    if (item.children) {
      return item.children.some((child) => child.path && isPathActive(child.path))
    }
    return false
  }

  useEffect(() => {
    setExpandedMenus((prev) => {
      const next = new Set(prev)
      for (const item of menuItems) {
        if (item.children && item.children.length > 0) {
          if (item.children.some((child) => child.path && isPathActive(child.path))) {
            next.add(item.title)
          }
        }
      }
      return next
    })
  }, [location.pathname])

  return (
    <div className="min-h-screen bg-background flex">
      {/* Sidebar */}
      <aside
        className={cn(
          'bg-sidebar-background text-sidebar-foreground flex flex-col transition-all duration-300',
          sidebarOpen ? 'w-64' : 'w-16',
        )}
      >
        {/* Logo */}
        <div className="h-16 flex items-center px-4 border-b border-sidebar-border">
          <Link
            to="/dashboard"
            className="flex items-center gap-3 font-bold text-lg text-white"
          >
            <div className="w-8 h-8 bg-sidebar-primary rounded-lg flex items-center justify-center text-white font-bold">
              AI
            </div>
            {sidebarOpen && <span>运营后台</span>}
          </Link>
        </div>

        {/* Menu */}
        <nav className="flex-1 py-4 px-2 space-y-1 overflow-y-auto">
          {menuItems.map((item) => {
            const active = isMenuActive(item)
            const Icon = item.icon
            const isExpanded = expandedMenus.has(item.title)
            const hasChildren = item.children && item.children.length > 0

            return (
              <div key={item.title}>
                {hasChildren ? (
                  <button
                    onClick={() => sidebarOpen && toggleMenu(item.title)}
                    className={cn(
                      'w-full flex items-center gap-3 px-3 py-2.5 rounded-lg transition-colors',
                      active
                        ? 'bg-sidebar-primary/10 text-sidebar-primary-foreground bg-sidebar-primary/20'
                        : 'text-sidebar-foreground/70 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground',
                      item.disabled && 'opacity-50 cursor-not-allowed',
                    )}
                    disabled={item.disabled}
                  >
                    <Icon className="w-5 h-5 flex-shrink-0" />
                    {sidebarOpen && <span className="text-sm flex-1 text-left">{item.title}</span>}
                    {sidebarOpen && (
                      isExpanded ? (
                        <ChevronDown className="w-4 h-4 flex-shrink-0" />
                      ) : (
                        <ChevronRight className="w-4 h-4 flex-shrink-0" />
                      )
                    )}
                    {sidebarOpen && item.disabled && (
                      <span className="ml-auto text-xs bg-sidebar-accent px-2 py-0.5 rounded">
                        待开发
                      </span>
                    )}
                  </button>
                ) : (
                  <NavLink
                    to={item.path || '#'}
                    onClick={(e) => {
                      if (item.disabled) {
                        e.preventDefault()
                      }
                    }}
                    className={cn(
                      'flex items-center gap-3 px-3 py-2.5 rounded-lg transition-colors',
                      active
                        ? 'bg-sidebar-primary/10 text-sidebar-primary-foreground bg-sidebar-primary/20'
                        : 'text-sidebar-foreground/70 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground',
                      item.disabled && 'opacity-50 cursor-not-allowed',
                    )}
                  >
                    <Icon className="w-5 h-5 flex-shrink-0" />
                    {sidebarOpen && <span className="text-sm">{item.title}</span>}
                    {sidebarOpen && item.disabled && (
                      <span className="ml-auto text-xs bg-sidebar-accent px-2 py-0.5 rounded">
                        待开发
                      </span>
                    )}
                  </NavLink>
                )}

                {/* 子菜单 */}
                {sidebarOpen && hasChildren && isExpanded && (
                  <div className="mt-1 ml-4 space-y-1 border-l border-sidebar-border pl-2">
                    {item.children!.map((child) => {
                      const childActive = child.path && isPathActive(child.path)
                      const ChildIcon = child.icon

                      return (
                        <NavLink
                          key={child.title}
                          to={child.path || '#'}
                          onClick={(e) => {
                            if (child.disabled) {
                              e.preventDefault()
                            }
                          }}
                          className={cn(
                            'flex items-center gap-3 px-3 py-2 rounded-lg transition-colors text-sm',
                            childActive
                              ? 'bg-sidebar-primary/10 text-sidebar-primary-foreground bg-sidebar-primary/20'
                              : 'text-sidebar-foreground/70 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground',
                            child.disabled && 'opacity-50 cursor-not-allowed',
                          )}
                        >
                          {ChildIcon && <ChildIcon className="w-4 h-4 flex-shrink-0" />}
                          <span>{child.title}</span>
                        </NavLink>
                      )
                    })}
                  </div>
                )}
              </div>
            )
          })}
        </nav>

        {/* User */}
        <div className="p-3 border-t border-sidebar-border">
          <Link
            to="/profile"
            className="flex items-center gap-3 px-2 py-2 rounded-lg hover:bg-sidebar-accent transition-colors"
          >
            <div className="w-8 h-8 rounded-full bg-sidebar-accent flex items-center justify-center">
              <User className="w-4 h-4 text-sidebar-foreground" />
            </div>
            {sidebarOpen && (
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium truncate">{user?.nickname}</p>
                <p className="text-xs text-sidebar-muted truncate">{user?.username}</p>
              </div>
            )}
          </Link>
          <div className="mt-2 space-y-1">
            <NavLink
              to="/profile"
              className={cn(
                'w-full flex items-center gap-3 px-3 py-2 rounded-lg text-sm transition-colors',
                'text-sidebar-foreground/70 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground',
              )}
            >
              <UserCircle className="w-5 h-5" />
              {sidebarOpen && <span>个人中心</span>}
            </NavLink>
            <button
              onClick={handleLogout}
              className={cn(
                'w-full flex items-center gap-3 px-3 py-2 rounded-lg text-sm text-sidebar-foreground/70 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground transition-colors',
              )}
            >
              <LogOut className="w-5 h-5" />
              {sidebarOpen && <span>退出登录</span>}
            </button>
          </div>
        </div>
      </aside>

      {/* Main */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Header */}
        <header className="h-16 bg-card border-b border-border flex items-center px-6 gap-4">
          <button
            onClick={() => setSidebarOpen(!sidebarOpen)}
            className="p-2 hover:bg-accent rounded-lg transition-colors"
          >
            {sidebarOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
          <div className="flex-1" />
          <div className="flex items-center gap-3">
            <Link
              to="/profile"
              className="flex items-center gap-2 hover:bg-accent px-2 py-1 rounded-md transition-colors"
            >
              <div className="w-7 h-7 rounded-full bg-muted flex items-center justify-center">
                <User className="w-4 h-4 text-muted-foreground" />
              </div>
              <span className="text-sm text-muted-foreground">
                {user?.role === 'super_admin' ? '超级管理员' : user?.role === 'admin' ? '管理员' : '用户'}
              </span>
            </Link>
          </div>
        </header>

        {/* Content */}
        <main className="flex-1 p-6 overflow-auto">{children}</main>
      </div>
    </div>
  )
}
