import { Link, NavLink, useNavigate } from 'react-router-dom'
import { ChevronDownIcon, LogOutIcon, SparklesIcon } from 'lucide-react'
import { toast } from 'sonner'

import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { buttonVariants } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { cn } from '@/lib/utils'
import { useAuth } from '@/stores/AuthContext'

/** 主导航项 */
const NAV_ITEMS = [
  { to: '/positions', label: '岗位选择' },
  { to: '/tips', label: '面试技巧' },
  { to: '/resume', label: '我的简历' },
  { to: '/assessment', label: '职业测评' },
  { to: '/pathway', label: '职业路径' },
  { to: '/industry', label: '行业洞察' },
  { to: '/history', label: '面试记录' },
] as const

/**
 * 顶部导航栏：品牌标识 + 主导航 + 用户菜单（Avatar + DropdownMenu）
 *
 * 视觉优化：品牌图标增加渐变背景光晕、导航项 active 状态使用紫/蓝渐变底部指示条、
 * header 增加微妙底部阴影和背景模糊增强层次感。
 */
export function SiteHeader() {
  const navigate = useNavigate()
  const { user, logout } = useAuth()
  const initial = user?.username?.charAt(0)?.toUpperCase() ?? 'U'

  function handleLogout() {
    logout()
    toast.success('已退出登录')
    navigate('/login', { replace: true })
  }

  return (
    <header className="sticky top-0 z-40 border-b border-border/60 bg-background/80 backdrop-blur-xl supports-[backdrop-filter]:bg-background/70 shadow-sm">
      <div className="mx-auto flex h-14 w-full max-w-7xl items-center gap-4 px-4">
        {/* 品牌标识 */}
        <Link
          to="/positions"
          className="group flex items-center gap-2.5 font-semibold tracking-tight transition-all duration-200 hover:opacity-90"
        >
          <div className="relative flex size-8 items-center justify-center rounded-lg bg-brand-gradient shadow-md shadow-accent/20 transition-transform duration-200 group-hover:scale-105">
            <SparklesIcon className="size-4 text-white" aria-hidden="true" />
          </div>
          <span className="hidden sm:inline text-base font-bold text-foreground">
            AI 模拟面试官
          </span>
        </Link>

        {/* 分隔线 */}
        <div className="hidden h-6 w-px bg-border/40 sm:block" aria-hidden="true" />

        {/* 主导航 */}
        <nav className="flex items-center gap-1">
          {NAV_ITEMS.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                cn(
                  'relative px-3.5 py-2 text-sm font-semibold rounded-md transition-all duration-200',
                  'hover:text-foreground hover:bg-card/80',
                  isActive ? 'text-foreground bg-card/90 shadow-sm' : 'text-foreground/80',
                )
              }
            >
              {({ isActive }) => (
                <>
                  {item.label}
                  {isActive && (
                    <span
                      className="absolute bottom-0 left-1/2 h-0.5 w-8 -translate-x-1/2 rounded-full bg-brand-gradient shadow-sm"
                      aria-hidden="true"
                    />
                  )}
                </>
              )}
            </NavLink>
          ))}
        </nav>

        {/* 用户菜单 */}
        <div className="ml-auto">
          <DropdownMenu>
            <DropdownMenuTrigger
              className={cn(
                buttonVariants({ variant: 'ghost' }),
                'gap-2 hover:bg-card/60 transition-all duration-200',
              )}
            >
              <Avatar size="sm">
                <AvatarFallback className="bg-primary/20 text-primary font-medium">
                  {initial}
                </AvatarFallback>
              </Avatar>
              <span className="hidden text-sm sm:inline">{user?.username ?? '用户'}</span>
              <ChevronDownIcon
                className="size-4 opacity-50 transition-transform duration-200 group-data-[state=open]/button:rotate-180"
                aria-hidden="true"
              />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-48">
              <DropdownMenuGroup>
                <DropdownMenuLabel className="flex flex-col gap-0.5">
                  <span className="text-xs text-muted-foreground">当前用户</span>
                  <span>{user?.username ?? '用户'}</span>
                </DropdownMenuLabel>
              </DropdownMenuGroup>
              <DropdownMenuSeparator />
              <DropdownMenuItem variant="destructive" onClick={handleLogout} className="gap-2">
                <LogOutIcon className="size-4" aria-hidden="true" />
                退出登录
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
    </header>
  )
}
