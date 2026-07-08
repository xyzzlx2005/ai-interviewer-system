import { Outlet } from 'react-router-dom'

import { useOnlineStatus } from '@/hooks/use-online-status'
import { SiteFooter } from '@/layouts/SiteFooter'
import { SiteHeader } from '@/layouts/SiteHeader'

/**
 * 全局布局：浮动 Header + Main（考虑浮动导航高度的顶部 padding）+ Footer
 *
 * 仅用于受保护路由；公开页面（登录/注册）不使用此布局，以获得全屏表单体验。
 *
 * 视觉优化：添加品牌背景装饰层（渐变光晕 + 网格纹理），页面内容进入淡入动画。
 * 科技感设计：浮动导航栏，内容区域预留顶部空间避免被遮挡。
 */
export function RootLayout() {
  // 全局在线状态检测（Req-5）：挂载 online/offline 监听 + Toast + 失败 GET 请求队列
  useOnlineStatus()

  return (
    <div className="relative flex min-h-screen flex-col">
      {/* 品牌背景装饰层 */}
      <div className="brand-bg" aria-hidden="true" />
      <div className="brand-grid" aria-hidden="true" />

      <SiteHeader />
      <main className="flex-1 pt-20 sm:pt-24">
        <div className="mx-auto w-full max-w-7xl px-4 py-6 animate-fade-in">
          <Outlet />
        </div>
      </main>
      <SiteFooter />
    </div>
  )
}
