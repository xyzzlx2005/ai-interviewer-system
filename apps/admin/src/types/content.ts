// 文章状态枚举
export type ArticleStatus = 'draft' | 'published' | 'offline'

// 标签
export interface Tag {
  id: number
  name: string
  color?: string | null
  article_count?: number
  created_at: string
  updated_at: string
}

// 分类
export interface Category {
  id: number
  name: string
  slug?: string
  parent_id?: number | null
  description?: string | null
  sort_order?: number
  article_count?: number
  created_at: string
  updated_at: string
}

// 分类树节点
export interface CategoryTreeItem extends Category {
  children?: CategoryTreeItem[]
}

// 文章列表项
export interface ArticleListItem {
  id: number
  title: string
  summary?: string | null
  cover_image?: string | null
  status: ArticleStatus
  category_id?: number | null
  category_name?: string | null
  tags?: Tag[]
  view_count: number
  is_top?: boolean
  sort_order?: number
  author?: string | null
  created_at: string
  updated_at: string
  published_at?: string | null
}

// 文章详情
export interface ArticleDetail {
  id: number
  title: string
  summary?: string | null
  content: string
  cover_image?: string | null
  status: ArticleStatus
  category_id?: number | null
  category_name?: string | null
  tag_ids?: number[]
  tags?: Tag[]
  view_count: number
  is_top: boolean
  sort_order: number
  author?: string | null
  created_at: string
  updated_at: string
  published_at?: string | null
}

// 文章创建/更新参数
export interface ArticleFormData {
  title: string
  summary?: string
  content: string
  cover_image?: string
  category_id?: number | null
  tag_ids?: number[]
  is_top?: boolean
  sort_order?: number
}

// 文章列表查询参数
export interface ArticleListParams {
  page?: number
  page_size?: number
  keyword?: string
  category_id?: number
  tag_id?: number
  status?: ArticleStatus | ''
}

// 列表响应通用结构
export interface ListResponse<T> {
  items: T[]
  total: number
  page: number
  page_size: number
  count: number
}

// 分类创建/更新参数
export interface CategoryFormData {
  name: string
  slug?: string
  parent_id?: number | null
  description?: string
  sort_order?: number
}

// 标签创建/更新参数
export interface TagFormData {
  name: string
  color?: string
}

// 标签列表查询参数
export interface TagListParams {
  page?: number
  page_size?: number
  keyword?: string
}
