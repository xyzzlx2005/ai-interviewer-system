/**
 * 文章技巧库相关类型（与 openapi.yaml content 标签下的 schema 对齐）
 *
 * 契约对齐：
 * - ArticleCategoryNode ↔ openapi ArticleCategoryNode
 * - ArticleTagItem ↔ openapi ArticleTagItem
 * - ArticleListItem ↔ openapi ArticleListItem
 * - ArticleDetail ↔ openapi ArticleDetail
 * - ArticleListResponse ↔ openapi ArticleListResponse
 * - ArticleSearchResponse ↔ openapi ArticleSearchResponse
 */

/** 文章标签 */
export interface ArticleTagItem {
  id: number
  name: string
  color: string
  use_count?: number
}

/** 分类树节点（含子节点） */
export interface ArticleCategoryNode {
  id: number
  name: string
  slug: string
  level: number
  description?: string
  icon?: string
  sort_order: number
  children: ArticleCategoryNode[]
}

/** 文章列表项 */
export interface ArticleListItem {
  id: number
  title: string
  summary?: string
  category_id: number
  category_name: string
  view_count: number
  like_count: number
  read_time_minutes: number
  is_featured: boolean
  tags: ArticleTagItem[]
  published_at?: string
}

/** 文章详情 */
export interface ArticleDetail {
  id: number
  title: string
  summary?: string
  content_md: string
  category_id: number
  category_name: string
  view_count: number
  like_count: number
  read_time_minutes: number
  is_featured: boolean
  tags: ArticleTagItem[]
  headings: Array<{
    level: number
    text: string
    anchor: string
  }>
  published_at?: string
}

/** 文章列表分页响应 */
export interface ArticleListResponse {
  items: ArticleListItem[]
  total: number
  page: number
  page_size: number
}

/** 文章搜索结果项 */
export interface ArticleSearchResult {
  id: number
  title: string
  summary?: string
  category_name: string
  highlight?: string
  tags: ArticleTagItem[]
}

/** 文章搜索响应 */
export interface ArticleSearchResponse {
  items: ArticleSearchResult[]
  total: number
  keywords: string
}

/** 获取文章列表查询参数 */
export interface GetArticlesParams {
  category_id?: number
  tag_ids?: string
  is_featured?: boolean
  page?: number
  page_size?: number
}

/** 搜索文章查询参数 */
export interface SearchArticlesParams {
  keywords: string
  page?: number
  page_size?: number
}
