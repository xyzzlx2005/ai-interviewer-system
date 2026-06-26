/**
 * 岗位与题库相关类型（与 openapi.yaml content 标签下的 schema 对齐）
 *
 * 契约对齐：
 * - PositionItem   ↔ openapi PositionItem
 * - PositionDetail ↔ openapi PositionDetail
 * - QuestionItem   ↔ openapi QuestionItem
 */

/** 岗位分类（与 openapi positions 接口 category 枚举一致） */
export type PositionCategory = '技术' | '产品' | '运营' | '市场' | '设计' | '全部'

/** 题目类型（与 openapi QuestionItem.question_type 枚举一致） */
export type QuestionType = '技术题' | '行为题' | '场景题' | '压力题'

/** 难度等级（1-5） */
export type Difficulty = 1 | 2 | 3 | 4 | 5

/** 岗位列表项 */
export interface PositionItem {
  id: number
  title: string
  category: string
  /** 图标 URL 或 emoji（可选） */
  icon?: string
}

/** 岗位详情 */
export interface PositionDetail {
  id: number
  title: string
  category: string
  description: string
  /** 图标 URL 或 emoji（可选） */
  icon?: string
}

/** 题目项 */
export interface QuestionItem {
  id: number
  question_text: string
  /** 难度等级 1-5 */
  difficulty: number
  question_type: QuestionType
  /** 评分关键词列表（可选） */
  keywords?: string[]
}

/** 获取岗位列表查询参数 */
export interface GetPositionsParams {
  category?: PositionCategory
}

/** 按岗位获取题目列表查询参数 */
export interface GetQuestionsParams {
  /** 岗位 ID（必填） */
  position_id: number
  /** 难度等级 1-5（可选） */
  difficulty?: Difficulty
  /** 题目类型（可选） */
  question_type?: QuestionType
}
