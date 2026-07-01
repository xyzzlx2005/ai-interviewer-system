/**
 * ReportContent 报告内容组件
 *
 * 功能：
 *  - 展示 AI 分析报告（Markdown 格式或纯文本）
 *  - 降级时显示黄色警告条
 */
import React from 'react'
import { AlertTriangleIcon, FileTextIcon, SparklesIcon } from 'lucide-react'

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'

interface ReportContentProps {
  content?: string | null
  isDegraded?: boolean
  isLoading?: boolean
}

/**
 * 简单的 Markdown 渲染（仅支持基础语法，避免引入大型依赖）
 * 支持：标题（#）、列表（-）、粗体（**）、段落
 */
function renderSimpleMarkdown(content: string) {
  const lines = content.split('\n')
  const blocks: Array<{ type: string; content: string; items?: string[] }> = []
  let currentList: string[] | null = null

  function flushList() {
    if (currentList && currentList.length > 0) {
      blocks.push({ type: 'ul', content: '', items: [...currentList] })
      currentList = null
    }
  }

  lines.forEach((line) => {
    const trimmed = line.trim()

    if (trimmed === '') {
      flushList()
      return
    }

    if (trimmed.startsWith('# ')) {
      flushList()
      blocks.push({ type: 'h1', content: trimmed.slice(2) })
      return
    }
    if (trimmed.startsWith('## ')) {
      flushList()
      blocks.push({ type: 'h2', content: trimmed.slice(3) })
      return
    }
    if (trimmed.startsWith('### ')) {
      flushList()
      blocks.push({ type: 'h3', content: trimmed.slice(4) })
      return
    }

    if (trimmed.startsWith('- ') || trimmed.startsWith('* ')) {
      if (!currentList) {
        currentList = []
      }
      currentList.push(trimmed.slice(2))
      return
    }

    flushList()
    blocks.push({ type: 'p', content: trimmed })
  })

  flushList()

  return blocks.map((block, index) => {
    switch (block.type) {
      case 'h1':
        return (
          <h1 key={index} className="mt-6 text-xl font-bold text-foreground">
            {renderInlineMarkdown(block.content)}
          </h1>
        )
      case 'h2':
        return (
          <h2 key={index} className="mt-5 text-lg font-semibold text-foreground">
            {renderInlineMarkdown(block.content)}
          </h2>
        )
      case 'h3':
        return (
          <h3 key={index} className="mt-4 text-base font-semibold text-foreground">
            {renderInlineMarkdown(block.content)}
          </h3>
        )
      case 'ul':
        return (
          <ul key={index} className="my-2 list-disc space-y-1 pl-5 text-sm">
            {block.items?.map((item, i) => (
              <li key={i}>{renderInlineMarkdown(item)}</li>
            ))}
          </ul>
        )
      case 'p':
      default:
        return (
          <p key={index} className="my-2 text-sm leading-relaxed text-foreground/90">
            {renderInlineMarkdown(block.content)}
          </p>
        )
    }
  })
}

/** 行内 Markdown：粗体（**text**） */
function renderInlineMarkdown(text: string): React.ReactNode {
  const parts = text.split(/(\*\*[^*]+\*\*)/g)
  return parts.map((part, i) => {
    if (part.startsWith('**') && part.endsWith('**')) {
      return (
        <strong key={i} className="font-semibold text-foreground">
          {part.slice(2, -2)}
        </strong>
      )
    }
    return part
  })
}

export function ReportContent({
  content,
  isDegraded = false,
  isLoading = false,
}: ReportContentProps) {
  if (isLoading) {
    return (
      <Card data-role="report-loading">
        <CardHeader className="pb-2">
          <CardTitle className="flex items-center gap-2 text-lg">
            <Skeleton className="size-5 rounded" />
            <Skeleton className="h-5 w-32" />
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3 pt-4">
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-5/6" />
          <Skeleton className="h-4 w-4/6" />
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-3/4" />
        </CardContent>
      </Card>
    )
  }

  if (!content) {
    return (
      <Card data-role="report-empty">
        <CardContent className="flex flex-col items-center gap-3 py-12">
          <FileTextIcon className="size-10 text-muted-foreground/50" />
          <p className="text-sm text-muted-foreground">暂无报告内容</p>
        </CardContent>
      </Card>
    )
  }

  return (
    <div className="space-y-4" data-role="report-content">
      {/* 降级警告 */}
      {isDegraded && (
        <div
          className="flex items-start gap-3 rounded-xl border border-warning/30 bg-warning/10 p-4"
          role="alert"
          data-role="report-degraded-warning"
        >
          <AlertTriangleIcon className="mt-0.5 size-5 flex-shrink-0 text-warning" />
          <div className="flex-1">
            <p className="text-sm font-medium text-warning-foreground">AI 深度分析暂不可用</p>
            <p className="mt-1 text-sm text-warning-foreground/80">
              当前展示的是基础评估报告。AI 服务恢复后可点击&ldquo;重新生成&rdquo;获取完整深度分析。
            </p>
          </div>
        </div>
      )}

      {/* 报告内容卡片 */}
      <Card data-role="report-content-card">
        <CardHeader className="pb-2">
          <CardTitle className="flex items-center gap-2 text-lg">
            <SparklesIcon className="size-5 text-accent" />
            AI 分析报告
          </CardTitle>
        </CardHeader>
        <CardContent className="pt-4">
          <div className="prose prose-sm max-w-none" data-role="report-text">
            {renderSimpleMarkdown(content)}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
