import { useMemo } from 'react'

import { cn } from '@/lib/utils'

interface MarkdownRendererProps {
  content: string
  className?: string
}

/**
 * 轻量级 Markdown 渲染器
 *
 * 支持的语法：
 * - # / ## / ### 标题
 * - **粗体** *斜体*
 * - - / * 无序列表
 * - 1. 有序列表
 * - > 引用
 * - --- 分隔线
 * - `行内代码`
 * - 段落
 * - [链接文本](url)
 *
 * 设计取舍：不引入完整的 Markdown 库，用正则实现常用语法，
 * 优点是零依赖、轻量；缺点是不支持复杂语法（表格、代码块等）。
 * 技巧库文章以文字为主，这些语法足够使用。
 */
export function MarkdownRenderer({ content, className }: MarkdownRendererProps) {
  const html = useMemo(() => markdownToHtml(content), [content])

  return (
    <div
      className={cn(
        'prose prose-sm max-w-none',
        'prose-headings:scroll-mt-20 prose-headings:font-semibold',
        'prose-h1:text-2xl prose-h1:mt-8 prose-h1:mb-4',
        'prose-h2:text-xl prose-h2:mt-6 prose-h2:mb-3',
        'prose-h3:text-lg prose-h3:mt-5 prose-h3:mb-2',
        'prose-p:my-3 prose-p:leading-7 prose-p:text-foreground/90',
        'prose-ul:my-3 prose-ul:pl-6 prose-ul:list-disc',
        'prose-ol:my-3 prose-ol:pl-6 prose-ol:list-decimal',
        'prose-li:my-1',
        'prose-blockquote:my-4 prose-blockquote:border-l-4 prose-blockquote:border-primary/30',
        'prose-blockquote:pl-4 prose-blockquote:italic prose-blockquote:text-muted-foreground',
        'prose-hr:my-6 prose-hr:border-border',
        'prose-code:rounded prose-code:bg-muted prose-code:px-1.5 prose-code:py-0.5',
        'prose-code:text-sm prose-code:font-mono prose-code:text-primary',
        'prose-a:text-primary prose-a:no-underline hover:prose-a:underline',
        'prose-strong:font-semibold prose-strong:text-foreground',
        className,
      )}
      dangerouslySetInnerHTML={{ __html: html }}
    />
  )
}

function escapeHtml(text: string): string {
  const div = document.createElement('div')
  div.textContent = text
  return div.innerHTML
}

function markdownToHtml(markdown: string): string {
  if (!markdown) return ''

  let html = escapeHtml(markdown)

  // 处理代码段（先处理，避免内部语法被解析）
  html = html.replace(/```([\s\S]*?)```/g, (_match, code) => {
    return `<pre><code>${code.trim()}</code></pre>`
  })

  // 行内代码
  html = html.replace(/`([^`]+)`/g, '<code>$1</code>')

  // 标题
  html = html.replace(/^### (.+)$/gm, '<h3>$1</h3>')
  html = html.replace(/^## (.+)$/gm, '<h2>$1</h2>')
  html = html.replace(/^# (.+)$/gm, '<h1>$1</h1>')

  // 粗体和斜体
  html = html.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
  html = html.replace(/\*(.+?)\*/g, '<em>$1</em>')

  // 链接
  html = html.replace(
    /\[([^\]]+)\]\(([^)]+)\)/g,
    '<a href="$2" target="_blank" rel="noopener noreferrer">$1</a>',
  )

  // 分隔线
  html = html.replace(/^---$/gm, '<hr />')

  // 引用
  html = html.replace(/^&gt; (.+)$/gm, '<blockquote>$1</blockquote>')

  // 无序列表
  html = html.replace(/(?:^|\n)((?:[-*] .+(?:\n|$))+)/g, (_match, list) => {
    const items = list
      .trim()
      .split('\n')
      .map((line: string) => line.replace(/^[-*] /, ''))
      .map((item: string) => `<li>${item}</li>`)
      .join('')
    return `\n<ul>${items}</ul>\n`
  })

  // 有序列表
  html = html.replace(/(?:^|\n)((?:\d+\. .+(?:\n|$))+)/g, (_match, list) => {
    const items = list
      .trim()
      .split('\n')
      .map((line: string) => line.replace(/^\d+\. /, ''))
      .map((item: string) => `<li>${item}</li>`)
      .join('')
    return `\n<ol>${items}</ol>\n`
  })

  // 段落（剩余的非空行）
  const lines = html.split('\n')
  const result: string[] = []
  let inParagraph = false
  let paragraphLines: string[] = []

  for (const line of lines) {
    const trimmed = line.trim()
    const isBlockLine =
      trimmed.startsWith('<h') ||
      trimmed.startsWith('<ul') ||
      trimmed.startsWith('<ol') ||
      trimmed.startsWith('<blockquote') ||
      trimmed.startsWith('<hr') ||
      trimmed.startsWith('<pre') ||
      trimmed === '</ul>' ||
      trimmed === '</ol>' ||
      trimmed === '</blockquote>' ||
      trimmed === '</pre>' ||
      trimmed === ''

    if (isBlockLine) {
      if (inParagraph && paragraphLines.length > 0) {
        result.push(`<p>${paragraphLines.join(' ')}</p>`)
        paragraphLines = []
        inParagraph = false
      }
      result.push(line)
    } else {
      inParagraph = true
      paragraphLines.push(trimmed)
    }
  }

  if (inParagraph && paragraphLines.length > 0) {
    result.push(`<p>${paragraphLines.join(' ')}</p>`)
  }

  return result.join('\n')
}
