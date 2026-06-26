/**
 * 全局错误边界（ErrorBoundary）
 *
 * 职责：
 *  - 捕获子组件渲染期抛出的异常，显示降级 UI 而非整页白屏
 *  - 提供「重试」按钮重置内部状态，触发子组件重新渲染
 *
 * 设计取舍：
 *  - 采用 class component（React 错误边界必须为 class，含 getDerivedStateFromError / componentDidCatch）
 *  - 降级 UI 复用 ErrorState 组件保持视觉一致
 *  - 不区分错误类型，统一走同一降级路径（学生项目无需细分）
 */
import { Component, type ErrorInfo, type ReactNode } from 'react'

import { ErrorState } from '@/components/ui/error-state'

interface ErrorBoundaryProps {
  children: ReactNode
}

interface ErrorBoundaryState {
  hasError: boolean
  error: Error | null
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false, error: null }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, error }
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('[ErrorBoundary] 渲染异常:', error.message, info.componentStack)
  }

  handleReset = (): void => {
    this.setState({ hasError: false, error: null })
  }

  render(): ReactNode {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-screen items-center justify-center p-4">
          <ErrorState
            title="页面出错了"
            description="页面渲染时发生异常，请尝试重试。如问题持续，请刷新页面。"
            onRetry={this.handleReset}
            retryLabel="重试"
          />
        </div>
      )
    }
    return this.props.children
  }
}
