import api from './api'
import type {
  QuestionDetail,
  QuestionListParams,
  QuestionListResponse,
  QuestionCreateRequest,
  QuestionUpdateRequest,
  QuestionCategoryTreeItem,
  CategoryCreateRequest,
  CategoryUpdateRequest,
  BatchDeleteRequest,
  BatchUpdateCategoryRequest,
  ImportResult,
  QuestionListItem,
} from '@/types/questionBank'

const BASE_PATH = '/questions'

function mapQuestionListItem(raw: any): QuestionListItem {
  return {
    id: raw.id,
    title: raw.question_text,
    type: raw.question_type,
    category_id: raw.category?.id ?? null,
    category_name: raw.category?.name,
    difficulty: raw.difficulty,
    is_active: raw.is_active,
    created_at: raw.created_at,
    updated_at: raw.updated_at,
  }
}

function mapQuestionDetail(raw: any): QuestionDetail {
  return {
    id: raw.id,
    title: raw.question_text,
    type: raw.question_type,
    category_id: raw.category?.id ?? null,
    category_name: raw.category?.name,
    difficulty: raw.difficulty,
    options: raw.options || [],
    answer: raw.correct_answer || raw.reference_answer || '',
    analysis: raw.explanation || null,
    keywords: raw.keywords || [],
    is_active: raw.is_active,
    created_at: raw.created_at,
    updated_at: raw.updated_at,
  }
}

// ========== 题目相关 API ==========

export async function getQuestionList(
  params: QuestionListParams = {},
): Promise<QuestionListResponse> {
  const response = await api.get<any>(BASE_PATH, { params })
  const data = response.data
  return {
    items: data.items.map(mapQuestionListItem),
    total: data.total,
    page: data.page ?? params.page ?? 1,
    page_size: data.page_size ?? params.page_size ?? 20,
  }
}

export async function getQuestionDetail(id: number): Promise<QuestionDetail> {
  const response = await api.get<any>(`${BASE_PATH}/${id}`)
  return mapQuestionDetail(response.data)
}

export async function createQuestion(
  data: QuestionCreateRequest,
): Promise<QuestionDetail> {
  const response = await api.post<QuestionDetail>(BASE_PATH, data)
  return response.data
}

export async function updateQuestion(
  id: number,
  data: QuestionUpdateRequest,
): Promise<QuestionDetail> {
  const response = await api.put<QuestionDetail>(`${BASE_PATH}/${id}`, data)
  return response.data
}

export async function deleteQuestion(id: number): Promise<void> {
  await api.delete(`${BASE_PATH}/${id}`)
}

// ========== 批量操作 API ==========

export async function batchDeleteQuestions(
  data: BatchDeleteRequest,
): Promise<{ deleted_count: number }> {
  const response = await api.post<{ deleted_count: number }>(
    `${BASE_PATH}/batch-delete`,
    data,
  )
  return response.data
}

export async function batchUpdateCategory(
  data: BatchUpdateCategoryRequest,
): Promise<{ updated_count: number }> {
  const response = await api.post<{ updated_count: number }>(
    `${BASE_PATH}/batch-update-category`,
    data,
  )
  return response.data
}

// ========== 导入相关 API ==========

export async function importQuestions(file: File): Promise<ImportResult> {
  const formData = new FormData()
  formData.append('file', file)

  const response = await api.post<ImportResult>(`${BASE_PATH}/import`, formData, {
    headers: {
      'Content-Type': 'multipart/form-data',
    },
  })
  return response.data
}

// ========== 分类相关 API ==========

export async function getCategoryTree(): Promise<QuestionCategoryTreeItem[]> {
  const response = await api.get<{ items: QuestionCategoryTreeItem[] }>(
    `${BASE_PATH}/categories`,
  )
  return response.data.items
}

export async function createCategory(
  data: CategoryCreateRequest,
): Promise<QuestionCategoryTreeItem> {
  const response = await api.post<QuestionCategoryTreeItem>(
    `${BASE_PATH}/categories`,
    data,
  )
  return response.data
}

export async function updateCategory(
  id: number,
  data: CategoryUpdateRequest,
): Promise<QuestionCategoryTreeItem> {
  const response = await api.put<QuestionCategoryTreeItem>(
    `${BASE_PATH}/categories/${id}`,
    data,
  )
  return response.data
}

export async function deleteCategory(id: number): Promise<void> {
  await api.delete(`${BASE_PATH}/categories/${id}`)
}

// ========== 工具函数 ==========

/**
 * 扁平化树形分类结构，用于下拉选择
 */
export function flattenCategories(
  tree: QuestionCategoryTreeItem[],
  level = 0,
): Array<{ id: number; name: string; level: number }> {
  const result: Array<{ id: number; name: string; level: number }> = []

  for (const node of tree) {
    result.push({ id: node.id, name: node.name, level })
    if (node.children && node.children.length > 0) {
      result.push(...flattenCategories(node.children, level + 1))
    }
  }

  return result
}
