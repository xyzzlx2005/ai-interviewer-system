import { SparklesIcon } from 'lucide-react'

/**
 * 页脚：玻璃拟态风格 + 科技感简洁设计
 *
 * 视觉设计：
 * - 玻璃拟态背景
 * - 顶部发光边框
 * - 科技感简洁布局
 */
export function SiteFooter() {
  const year = new Date().getFullYear()

  return (
    <footer className="relative border-t border-border/40 bg-surface/50 backdrop-blur-md">
      <div
        className="absolute inset-x-0 -top-px h-px bg-gradient-to-r from-transparent via-primary/30 to-transparent"
        aria-hidden="true"
      />
      <div className="mx-auto flex w-full max-w-7xl flex-col items-center gap-3 px-4 py-5 text-center text-sm text-muted-foreground sm:flex-row sm:justify-between sm:text-left">
        <div className="flex items-center gap-2.5">
          <div className="relative flex size-6 items-center justify-center rounded-md bg-brand-gradient shadow-sm shadow-primary/30">
            <SparklesIcon className="size-3 text-white" aria-hidden="true" />
          </div>
          <span className="font-medium text-foreground/80">AI 模拟面试官与职业规划系统</span>
        </div>
        <div className="flex items-center gap-4 text-xs">
          <span>&copy; {year} All rights reserved</span>
          <span className="hidden sm:inline text-border">|</span>
          <span className="hidden sm:inline text-primary/70 font-mono">v1.2.0</span>
        </div>
      </div>
    </footer>
  )
}
