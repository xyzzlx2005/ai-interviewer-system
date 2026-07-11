# 技巧库模块组件（article）

技巧库文章浏览与导航的展示组件群，承接「分类筛选 → 标签筛选 → 文章列表 → 文章详情阅读」的内容消费闭环。

> 设计规范真源：`.trae/specs/task18-tips-library/spec.md`
> API 契约真源：`docs/openapi.yaml` content 标签

---

## 1. 目录结构

```text
components/article/
├── ArticleCard.tsx       文章卡片（标题 + 摘要 + 分类/标签 + 阅读量/阅读时间）
├── ArticleToc.tsx        文章目录导航（标题锚点跳转 + 阅读位置高亮）
├── CategoryTree.tsx      分类树（多级折叠 + 选中高亮）
├── MarkdownRenderer.tsx  轻量 Markdown 渲染器（正则实现，零依赖）
└── TagCloud.tsx          标签云（多选 + 使用次数展示）

types/
└── article.ts            文章相关类型定义（ArticleListItem / ArticleCategoryNode / ArticleTagItem 等）
```

---

## 2. ArticleCard 组件

### 2.1 职责

展示单篇文章卡片信息，点击跳转到文章详情页（`/tips/{id}`）：

- 顶部：分类 Badge + 精选 Badge（`is_featured` 时显示书签图标）
- 标题（最多 2 行截断）+ 摘要（最多 2 行截断）
- 标签列表（最多显示前 3 个）
- 底部：阅读量、点赞数、阅读时间
- 悬停微交互：阴影抬升 + 上移 0.5 + ring 高亮

### 2.2 Props API

| 属性名 | 类型 | 默认值 | 说明 |
|--------|------|--------|------|
| `article` | `ArticleListItem` | - | 必填，文章列表项数据 |
| `className` | `string` | - | 可选，附加类名 |

### 2.3 使用示例

```tsx
import { ArticleCard } from '@/components/article/ArticleCard'
import type { ArticleListItem } from '@/types/article'

function ArticleGrid({ articles }: { articles: ArticleListItem[] }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {articles.map((article) => (
        <ArticleCard key={article.id} article={article} />
      ))}
    </div>
  )
}
```

### 2.4 设计取舍

- 卡片整体为 `<Link>` 包裹，点击跳转文章详情，不暴露 `onClick` 回调
- 使用 `line-clamp-2` 截断标题和摘要，保持网格视觉整齐
- 标签最多展示前 3 个，避免标签过多撑高卡片

---

## 3. ArticleToc 组件

### 3.1 职责

文章目录导航（Table of Contents），从 Markdown 提取的标题列表生成可点击的锚点导航：

- 点击标题平滑滚动到对应位置（`scrollIntoView({ behavior: 'smooth' })`）
- 当前阅读位置高亮（`activeAnchor` 匹配时高亮）
- 三级标题缩进层级：h1 无缩进、h2 缩进 1 级、h3 缩进 2 级 + 缩小字号
- 无标题时不渲染（返回 `null`）

### 3.2 Props API

| 属性名 | 类型 | 默认值 | 说明 |
|--------|------|--------|------|
| `headings` | `HeadingItem[]` | - | 必填，标题列表 |
| `activeAnchor` | `string` | - | 可选，当前活跃锚点 ID，高亮对应标题 |
| `onHeadingClick` | `(anchor: string) => void` | - | 可选，标题点击回调 |
| `className` | `string` | - | 可选，附加类名 |

### HeadingItem 类型（内部定义）

```ts
interface HeadingItem {
  level: number    // 标题层级：1/2/3
  text: string     // 标题文本
  anchor: string   // 锚点 ID（HTML element id）
}
```

### 3.3 使用示例

```tsx
import { ArticleToc } from '@/components/article/ArticleToc'

function TocSidebar({ headings, activeAnchor }: {
  headings: Array<{ level: number; text: string; anchor: string }>
  activeAnchor?: string
}) {
  return (
    <ArticleToc
      headings={headings}
      activeAnchor={activeAnchor}
      onHeadingClick={(anchor) => console.log('跳转到', anchor)}
    />
  )
}
```

### 3.4 设计取舍

- 组件内部直接操作 DOM（`document.getElementById` + `scrollIntoView`），不依赖第三方滚动库
- 活跃锚点由父组件控制（通常通过 `IntersectionObserver` 监听滚动位置），保持组件受控
- 无标题时返回 `null`，避免渲染空导航区域

---

## 4. CategoryTree 组件

### 4.1 职责

分类树组件，支持多级折叠/展开，点击选择分类：

- 每个分类节点显示：折叠箭头（有子节点时）、文件夹图标、分类名称
- 点击分类节点：触发 `onSelect` 回调 + 切换展开/折叠状态
- 选中高亮：`bg-primary/10 text-primary font-medium`
- 默认展开第一层（`level < 1`）
- 有子节点的分类使用 `FolderOpenIcon`（展开时）/ `FolderIcon`（折叠时）区分

### 4.2 Props API

| 属性名 | 类型 | 默认值 | 说明 |
|--------|------|--------|------|
| `categories` | `ArticleCategoryNode[]` | - | 必填，分类树根节点列表（含 `children` 嵌套） |
| `selectedId` | `number` | - | 可选，当前选中分类 ID |
| `onSelect` | `(category: ArticleCategoryNode) => void` | - | 必填，分类选择回调 |
| `className` | `string` | - | 可选，附加类名 |

### 4.3 使用示例

```tsx
import { useState } from 'react'
import { CategoryTree } from '@/components/article/CategoryTree'
import type { ArticleCategoryNode } from '@/types/article'

function CategorySidebar({ categories }: { categories: ArticleCategoryNode[] }) {
  const [selectedId, setSelectedId] = useState<number | undefined>()

  return (
    <CategoryTree
      categories={categories}
      selectedId={selectedId}
      onSelect={(cat) => setSelectedId(cat.id)}
    />
  )
}
```

### 4.4 设计取舍

- 递归渲染子节点（`CategoryTreeNode` 内部调用自身），天然支持无限层级
- 缩进通过 `paddingLeft` inline style 控制（`level * 12 + 12px`）
- 点击有子节点的分类时同时触发选中 + 展开/折叠，简化交互步骤

---

## 5. MarkdownRenderer 组件

### 5.1 职责

轻量级 Markdown 渲染器，将 Markdown 文本转换为 HTML 并渲染。使用正则表达式实现，零第三方依赖。

支持的 Markdown 语法：

| 语法 | 示例 | 说明 |
|------|------|------|
| 标题 | `# / ## / ###` | 三级标题 |
| 粗体 | `**文本**` | `<strong>` |
| 斜体 | `*文本*` | `<em>` |
| 无序列表 | `- 文本` / `* 文本` | `<ul><li>` |
| 有序列表 | `1. 文本` | `<ol><li>` |
| 引用 | `> 文本` | `<blockquote>` |
| 分隔线 | `---` | `<hr />` |
| 行内代码 | `` `代码` `` | `<code>` |
| 代码块 | ` ```code``` ` | `<pre><code>` |
| 链接 | `[文本](url)` | `<a target="_blank">` |
| 段落 | 普通文本 | `<p>` |

### 5.2 Props API

| 属性名 | 类型 | 默认值 | 说明 |
|--------|------|--------|------|
| `content` | `string` | - | 必填，Markdown 原文 |
| `className` | `string` | - | 可选，附加类名 |

### 5.3 使用示例

```tsx
import { MarkdownRenderer } from '@/components/article/MarkdownRenderer'

function ArticleBody({ content }: { content: string }) {
  return (
    <article className="prose prose-sm max-w-none">
      <MarkdownRenderer content={content} />
    </article>
  )
}
```

### 5.4 安全措施

- 所有输入文本先经 `escapeHtml` 转义（使用 `document.createElement('div').textContent`），防止 XSS
- 转义后再应用 Markdown 正则替换，确保标签内容为纯文本

### 5.5 设计取舍

- 不引入完整 Markdown 库（如 `react-markdown`、`marked`），用正则实现常用语法，降低 bundle 体积
- 技巧库文章以文字为主，不支持表格、脚注、复杂嵌套等高级语法
- 使用 `dangerouslySetInnerHTML` 渲染，但输入已转义，安全可控
- 配合 Tailwind Typography 插件（`prose` 类名）统一排版样式

---

## 6. TagCloud 组件

### 6.1 职责

标签云组件，展示所有标签并支持多选：

- 标签以 Badge 形式排列（`flex-wrap`）
- 选中状态：`variant="default"`（实心填充）
- 未选中状态：`variant="outline"`（描边）
- 使用次数展示：标签名后跟 `(N)`（`use_count > 0` 时显示）

### 6.2 Props API

| 属性名 | 类型 | 默认值 | 说明 |
|--------|------|--------|------|
| `tags` | `ArticleTagItem[]` | - | 必填，标签列表 |
| `selectedTagIds` | `number[]` | `[]` | 可选，已选中的标签 ID 列表 |
| `onTagClick` | `(tag: ArticleTagItem) => void` | - | 必填，标签点击回调 |
| `className` | `string` | - | 可选，附加类名 |

### 6.3 使用示例

```tsx
import { useState } from 'react'
import { TagCloud } from '@/components/article/TagCloud'
import type { ArticleTagItem } from '@/types/article'

function TagFilter({ tags }: { tags: ArticleTagItem[] }) {
  const [selectedIds, setSelectedIds] = useState<number[]>([])

  function handleTagClick(tag: ArticleTagItem) {
    setSelectedIds((prev) =>
      prev.includes(tag.id)
        ? prev.filter((id) => id !== tag.id)
        : [...prev, tag.id],
    )
  }

  return (
    <TagCloud
      tags={tags}
      selectedTagIds={selectedIds}
      onTagClick={handleTagClick}
    />
  )
}
```

### 6.4 设计取舍

- 多选逻辑由父组件管理（`selectedTagIds` 为受控值），组件本身不维护选中状态
- 点击标签仅触发 `onTagClick` 回调，选中/取消选中由父组件决定，保持组件无状态

---

## 7. 关联 API 调用（openapi.yaml content 标签）

| 方法 | 端点 | 用途 | 调用位置 |
|------|------|------|---------|
| GET | `/api/content/categories` | 获取分类树 | `TipsPage` |
| GET | `/api/content/tags` | 获取标签列表 | `TipsPage` |
| GET | `/api/content/articles` | 获取文章列表（支持分类/标签筛选/分页） | `TipsPage` |
| GET | `/api/content/articles/{article_id}` | 获取文章详情（含 Markdown 正文和标题） | `ArticleDetailPage` |
| GET | `/api/content/articles/search` | 搜索文章 | `TipsPage`（搜索模式） |

---

## 8. 注意事项

- `MarkdownRenderer` 使用 `dangerouslySetInnerHTML`，虽然输入已转义，但仍需确保后端返回的文章内容可信
- `ArticleToc` 的 `headings` 数据来源于文章详情接口的 `headings` 字段，由后端从 Markdown 中提取
- `CategoryTree` 默认展开第一层（`level < 1`），深层分类需用户手动展开
- `TagCloud` 的 `use_count` 为可选字段，后端可能不返回此值
