import api from './api'
import type {
  ArticleListItem,
  ArticleDetail,
  ArticleListParams,
  ArticleFormData,
  Category,
  CategoryTreeItem,
  CategoryFormData,
  Tag,
  TagFormData,
  TagListParams,
  ListResponse,
} from '@/types/content'

// ========== 文章 API ==========

// 获取文章列表
export async function getArticleList(
  params: ArticleListParams = {},
): Promise<ListResponse<ArticleListItem>> {
  const response = await api.get<ListResponse<ArticleListItem>>('/content/articles', { params })
  return response.data
}

// 获取文章详情
export async function getArticleDetail(id: number): Promise<ArticleDetail> {
  const response = await api.get<ArticleDetail>(`/content/articles/${id}`)
  return response.data
}

// 创建文章
export async function createArticle(data: ArticleFormData): Promise<ArticleDetail> {
  const response = await api.post<ArticleDetail>('/content/articles', data)
  return response.data
}

// 更新文章
export async function updateArticle(id: number, data: ArticleFormData): Promise<ArticleDetail> {
  const response = await api.put<ArticleDetail>(`/content/articles/${id}`, data)
  return response.data
}

// 删除文章
export async function deleteArticle(id: number): Promise<void> {
  await api.delete(`/content/articles/${id}`)
}

// 发布文章
export async function publishArticle(id: number): Promise<ArticleDetail> {
  const response = await api.patch<ArticleDetail>(`/content/articles/${id}/publish`)
  return response.data
}

// 下架文章（转为草稿）
export async function draftArticle(id: number): Promise<ArticleDetail> {
  const response = await api.patch<ArticleDetail>(`/content/articles/${id}/draft`)
  return response.data
}

// ========== 分类 API ==========

// 获取分类树形列表
export async function getCategoryTree(): Promise<CategoryTreeItem[]> {
  const response = await api.get<{ items: CategoryTreeItem[] }>('/content/categories')
  return response.data.items
}

// 获取分类列表（扁平）
export async function getCategoryList(): Promise<Category[]> {
  const response = await api.get<{ items: Category[] }>('/content/categories', {
    params: { flat: true },
  })
  return response.data.items
}

// 创建分类
export async function createCategory(data: CategoryFormData): Promise<Category> {
  const response = await api.post<Category>('/content/categories', data)
  return response.data
}

// 更新分类
export async function updateCategory(id: number, data: CategoryFormData): Promise<Category> {
  const response = await api.put<Category>(`/content/categories/${id}`, data)
  return response.data
}

// 删除分类
export async function deleteCategory(id: number): Promise<void> {
  await api.delete(`/content/categories/${id}`)
}

// ========== 标签 API ==========

// 获取标签列表
export async function getTagList(params: TagListParams = {}): Promise<ListResponse<Tag>> {
  const response = await api.get<ListResponse<Tag>>('/content/tags', { params })
  return response.data
}

// 获取所有标签（不分页，用于下拉选择）
export async function getAllTags(): Promise<Tag[]> {
  const response = await api.get<{ items: Tag[] }>('/content/tags/all')
  return response.data.items
}

// 创建标签
export async function createTag(data: TagFormData): Promise<Tag> {
  const response = await api.post<Tag>('/content/tags', data)
  return response.data
}

// 更新标签
export async function updateTag(id: number, data: TagFormData): Promise<Tag> {
  const response = await api.put<Tag>(`/content/tags/${id}`, data)
  return response.data
}

// 删除标签
export async function deleteTag(id: number): Promise<void> {
  await api.delete(`/content/tags/${id}`)
}
