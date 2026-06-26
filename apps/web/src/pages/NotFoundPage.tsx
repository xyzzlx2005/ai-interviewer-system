import { useNavigate } from 'react-router-dom'
import { Home, Sparkles } from 'lucide-react'

import { Button } from '@/components/ui/button'

/**
 * 404 页面
 *
 * 兜底所有未匹配路由。登录用户可返回岗位选择，未登录用户由守卫拦截。
 *
 * 视觉优化：增加品牌渐变装饰、大数字渐变效果、图标装饰。
 */
export function NotFoundPage() {
  const navigate = useNavigate()

  return (
    <div
      className="relative flex min-h-screen flex-col items-center justify-center gap-6 px-4 text-center overflow-hidden"
      data-page="not-found"
      data-role="error-page"
      data-error-code="404"
    >
      {/* 品牌背景装饰层 */}
      <div className="brand-bg" aria-hidden="true" />
      <div className="brand-grid" aria-hidden="true" />

      {/* 装饰性光晕 */}
      <div
        className="pointer-events-none absolute top-1/3 left-1/2 -translate-x-1/2 -translate-y-1/2 size-96 rounded-full bg-brand-gradient opacity-[0.07] blur-3xl"
        aria-hidden="true"
      />

      <div className="relative z-10 flex flex-col items-center gap-6 animate-fade-in-up">
        {/* 品牌图标 */}
        <div className="flex size-14 items-center justify-center rounded-2xl bg-brand-gradient shadow-lg shadow-accent/20">
          <Sparkles className="size-6 text-white" aria-hidden="true" />
        </div>

        {/* 404 大数字 */}
        <div className="flex flex-col items-center gap-2">
          <p
            className="text-8xl font-bold text-brand-gradient bg-clip-text text-transparent leading-none"
            data-role="error-code"
            data-value="404"
          >
            404
          </p>
          <h1 className="text-xl font-semibold text-foreground" data-role="page-title">
            页面未找到
          </h1>
          <p className="max-w-sm text-sm text-muted-foreground" data-role="error-description">
            你访问的页面不存在或已被移除。请检查链接是否正确，或返回首页继续使用。
          </p>
        </div>

        <Button
          onClick={() => navigate('/', { replace: true })}
          className="gap-2 bg-brand-gradient hover:opacity-90 transition-opacity"
          size="lg"
          data-role="home-button"
          data-action="navigate-home"
        >
          <Home className="size-4" aria-hidden="true" />
          返回首页
        </Button>
      </div>
    </div>
  )
}
