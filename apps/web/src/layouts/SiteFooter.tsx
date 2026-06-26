import { SparklesIcon } from 'lucide-react'

/**
 * 页脚：版权与项目信息
 *
 * 视觉优化：品牌图标、分隔线、微妙背景色增强层次感。
 */
export function SiteFooter() {
  const year = new Date().getFullYear()

  return (
    <footer className="border-t border-border/40 bg-card/30 backdrop-blur-sm">
      <div className="mx-auto flex w-full max-w-7xl flex-col items-center gap-2 px-4 py-5 text-center text-sm text-muted-foreground sm:flex-row sm:justify-between sm:text-left">
        <div className="flex items-center gap-2">
          <div className="flex size-6 items-center justify-center rounded-md bg-brand-gradient">
            <SparklesIcon className="size-3 text-white" aria-hidden="true" />
          </div>
          <span className="font-medium text-foreground/80">AI 模拟面试官与职业规划系统</span>
        </div>
        <p className="text-xs">&copy; {year} 教学实践项目 &middot; 零预算方案</p>
      </div>
    </footer>
  )
}
