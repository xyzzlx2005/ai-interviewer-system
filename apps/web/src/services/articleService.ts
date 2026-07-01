/**
 * 文章技巧库服务（与 openapi.yaml content 标签端点一一对应）
 *
 * 契约对齐：
 *  - GET /api/articles/categories   → ArticleCategoryNode[]
 *  - GET /api/articles/tags         → ArticleTagItem[]
 *  - GET /api/articles              → ArticleListResponse
 *  - GET /api/articles/search       → ArticleSearchResponse
 *  - GET /api/articles/{id}         → ArticleDetail
 *  - GET /api/articles/{id}/related → ArticleListItem[]
 *  - POST /api/articles/{id}/view   → { article_id, view_count }
 *
 * 说明：文章技巧库为公开内容，无需 Token。
 */
import { api } from './api'
import type {
  ArticleCategoryNode,
  ArticleDetail,
  ArticleListItem,
  ArticleListResponse,
  ArticleSearchResponse,
  ArticleTagItem,
  GetArticlesParams,
  SearchArticlesParams,
} from '@/types/article'

/** 获取文章分类树（3 级结构） */
export async function getArticleCategories(): Promise<ArticleCategoryNode[]> {
  const { data } = await api.get<ArticleCategoryNode[]>('/articles/categories')
  return data
}

/** 获取所有文章标签 */
export async function getArticleTags(): Promise<ArticleTagItem[]> {
  const { data } = await api.get<ArticleTagItem[]>('/articles/tags')
  return data
}

/** 获取文章列表（分页 + 筛选） */
export async function getArticles(params: GetArticlesParams): Promise<ArticleListResponse> {
  const { data } = await api.get<ArticleListResponse>('/articles', { params })
  return data
}

/** 全文搜索文章 */
export async function searchArticles(params: SearchArticlesParams): Promise<ArticleSearchResponse> {
  const { data } = await api.get<ArticleSearchResponse>('/articles/search', { params })
  return data
}

/** 获取文章详情 */
export async function getArticle(articleId: number): Promise<ArticleDetail> {
  const { data } = await api.get<ArticleDetail>(`/articles/${articleId}`)
  return data
}

/** 获取相关文章推荐 */
export async function getRelatedArticles(articleId: number, limit = 5): Promise<ArticleListItem[]> {
  const { data } = await api.get<ArticleListItem[]>(`/articles/${articleId}/related`, {
    params: { limit },
  })
  return data
}

/** 记录文章阅读（增加阅读量） */
export async function recordArticleView(
  articleId: number,
): Promise<{ article_id: number; view_count: number }> {
  const { data } = await api.post<{ article_id: number; view_count: number }>(
    `/articles/${articleId}/view`,
  )
  return data
}
