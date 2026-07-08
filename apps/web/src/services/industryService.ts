/**
 * 行业数据服务
 *
 * 对应后端 /api/industry/* 端点
 */
import { api } from './api'
import type {
  GetOverviewParams,
  GetSalaryTrendParams,
  GetDemandTrendParams,
  GetSkillRankingParams,
  GetAnalysisParams,
  GetPositionCompareParams,
  GetComparablePositionsParams,
  GetRecommendationsParams,
  IndustryOverviewResponse,
  SalaryTrendResponse,
  DemandTrendResponse,
  SkillRankingResponse,
  IndustryAnalysisResponse,
  PositionCompareResponse,
  ComparablePositionListResponse,
  RecommendedPositionResponse,
} from '@/types/industry'

/** 获取行业概览数据 */
export async function getIndustryOverview(
  params?: GetOverviewParams,
): Promise<IndustryOverviewResponse> {
  const { data } = await api.get<IndustryOverviewResponse>('/industry/overview', { params })
  return data
}

/** 获取薪资趋势数据 */
export async function getSalaryTrend(params?: GetSalaryTrendParams): Promise<SalaryTrendResponse> {
  const { data } = await api.get<SalaryTrendResponse>('/industry/salary-trend', { params })
  return data
}

/** 获取需求趋势数据 */
export async function getDemandTrend(params?: GetDemandTrendParams): Promise<DemandTrendResponse> {
  const { data } = await api.get<DemandTrendResponse>('/industry/demand-trend', { params })
  return data
}

/** 获取技能热度排行 */
export async function getSkillRanking(
  params?: GetSkillRankingParams,
): Promise<SkillRankingResponse> {
  const { data } = await api.get<SkillRankingResponse>('/industry/skill-ranking', { params })
  return data
}

/** 获取 AI 行业分析 */
export async function getIndustryAnalysis(
  params: GetAnalysisParams,
): Promise<IndustryAnalysisResponse> {
  const { industry_code, ...rest } = params
  const { data } = await api.get<IndustryAnalysisResponse>(`/industry/${industry_code}/analysis`, {
    params: rest,
  })
  return data
}

/** 获取岗位对比数据 */
export async function getPositionCompare(
  params: GetPositionCompareParams,
): Promise<PositionCompareResponse> {
  const { data } = await api.get<PositionCompareResponse>('/industry/compare', { params })
  return data
}

/** 获取可对比岗位列表 */
export async function getComparablePositions(
  params?: GetComparablePositionsParams,
): Promise<ComparablePositionListResponse> {
  const { data } = await api.get<ComparablePositionListResponse>('/industry/positions', { params })
  return data
}

/** 获取个性化岗位推荐（需登录） */
export async function getPositionRecommendations(
  params?: GetRecommendationsParams,
): Promise<RecommendedPositionResponse> {
  const { data } = await api.get<RecommendedPositionResponse>('/industry/recommendations', {
    params,
  })
  return data
}
