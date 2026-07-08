export const QuestionType = {
  SINGLE_CHOICE: 'single_choice',
  MULTIPLE_CHOICE: 'multiple_choice',
  TRUE_FALSE: 'true_false',
  SHORT_ANSWER: 'short_answer',
  ESSAY: 'essay',
  CODING: 'coding',
} as const

export type QuestionType = typeof QuestionType[keyof typeof QuestionType]

export const Difficulty = {
  EASY: 'easy',
  MEDIUM: 'medium',
  HARD: 'hard',
} as const

export type Difficulty = typeof Difficulty[keyof typeof Difficulty]

// 题型标签映射
export const QuestionTypeLabel: Record<QuestionType, string> = {
  [QuestionType.SINGLE_CHOICE]: '单选题',
  [QuestionType.MULTIPLE_CHOICE]: '多选题',
  [QuestionType.TRUE_FALSE]: '判断题',
  [QuestionType.SHORT_ANSWER]: '简答题',
  [QuestionType.ESSAY]: '论述题',
  [QuestionType.CODING]: '编程题',
}

// 难度标签映射
export const DifficultyLabel: Record<Difficulty, string> = {
  [Difficulty.EASY]: '简单',
  [Difficulty.MEDIUM]: '中等',
  [Difficulty.HARD]: '困难',
}

// 选项接口
export interface QuestionOption {
  label: string // A, B, C, D 或 true/false
  content: string
  is_correct?: boolean
}

// 题目列表项
export interface QuestionListItem {
  id: number
  title: string
  type: QuestionType
  category_id: number | null
  category_name?: string
  difficulty: Difficulty
  is_active: boolean
  created_at: string
  updated_at: string
}

// 题目详情
export interface QuestionDetail {
  id: number
  title: string
  type: QuestionType
  category_id: number | null
  category_name?: string
  difficulty: Difficulty
  options: QuestionOption[]
  answer: string // 参考答案或正确答案标识
  analysis: string | null
  keywords: string[]
  is_active: boolean
  created_at: string
  updated_at: string
}

// 创建/更新题目请求
export interface QuestionCreateRequest {
  title: string
  type: QuestionType
  category_id: number | null
  difficulty: Difficulty
  options: QuestionOption[]
  answer: string
  analysis?: string
  keywords?: string[]
  is_active: boolean
}

export type QuestionUpdateRequest = Partial<QuestionCreateRequest>

// 题目列表查询参数
export interface QuestionListParams {
  page?: number
  page_size?: number
  keyword?: string
  category_id?: number
  type?: QuestionType
  difficulty?: Difficulty
  is_active?: boolean
}

// 题目列表响应
export interface QuestionListResponse {
  items: QuestionListItem[]
  total: number
  page: number
  page_size: number
}

// 分类接口
export interface QuestionCategory {
  id: number
  name: string
  parent_id: number | null
  sort_order: number
  question_count: number
  created_at: string
  updated_at: string
}

// 树形分类节点
export interface QuestionCategoryTreeItem extends QuestionCategory {
  children?: QuestionCategoryTreeItem[]
}

// 创建/更新分类请求
export interface CategoryCreateRequest {
  name: string
  parent_id?: number | null
  sort_order?: number
}

export type CategoryUpdateRequest = Partial<CategoryCreateRequest>

// 批量操作
export interface BatchDeleteRequest {
  ids: number[]
}

export interface BatchUpdateCategoryRequest {
  ids: number[]
  category_id: number
}

// 导入结果
export interface ImportResult {
  success_count: number
  fail_count: number
  total_count: number
  details: ImportDetail[]
}

export interface ImportDetail {
  row: number
  success: boolean
  title?: string
  error_message?: string
}
