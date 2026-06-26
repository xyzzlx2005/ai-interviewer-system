/**
 * 岗位与题库服务（与 openapi.yaml content 标签端点一一对应）
 *
 * 契约对齐：
 *  - GET /api/positions             → PositionItem[]
 *  - GET /api/positions/{position_id} → PositionDetail
 *  - GET /api/questions             → QuestionItem[]（需 position_id）
 *
 * 说明：岗位与题库为公开内容，无需 Token（openapi 未声明 security）。
 */
import { api } from './api'
import type {
  GetPositionsParams,
  GetQuestionsParams,
  PositionDetail,
  PositionItem,
  QuestionItem,
} from '@/types/position'

/** 获取岗位列表（可按分类筛选） */
export async function getPositions(params?: GetPositionsParams): Promise<PositionItem[]> {
  const { data } = await api.get<PositionItem[]>('/positions', { params })
  return data
}

/** 获取岗位详情 */
export async function getPosition(positionId: number): Promise<PositionDetail> {
  const { data } = await api.get<PositionDetail>(`/positions/${positionId}`)
  return data
}

/** 按岗位获取题目列表（position_id 必填） */
export async function getQuestions(params: GetQuestionsParams): Promise<QuestionItem[]> {
  const { data } = await api.get<QuestionItem[]>('/questions', { params })
  return data
}
