/**
 * 行业数据模块类型定义
 *
 * 与后端 industry schema 一一对应
 */

// ========== 通用类型 ==========

export interface SalaryDataPoint {
  year: number
  p25: number
  p50: number
  p75: number
  p90: number
}

export interface DemandDataPoint {
  period: string
  demand_count: number
  supply_count: number
  demand_ratio: number
  yoy_growth: number
}

export interface SkillRankItem {
  rank: number
  skill_name: string
  skill_category: 'technical' | 'soft'
  heat_score: number
  yoy_growth: number
  mention_count: number
}

// ========== 行业概览 ==========

export interface IndustryOverviewStats {
  avg_salary: number
  salary_yoy: number
  total_demand: number
  demand_yoy: number
  demand_ratio: number
  hot_position: string
  hot_skill: string
}

export interface HotPositionItem {
  position_id: number
  position_code: string
  position_name: string
  demand_count: number
  yoy_growth: number
}

export interface IndustryOverviewResponse {
  industry_code: string
  industry_name: string
  stats: IndustryOverviewStats
  salary_trend: SalaryDataPoint[]
  demand_trend: DemandDataPoint[]
  top_skills: SkillRankItem[]
  hot_positions: HotPositionItem[]
  data_disclaimer: string
}

// ========== 薪资趋势 ==========

export interface SalaryTrendResponse {
  industry_code: string
  position_code: string
  city_code: string
  experience_level: string
  data: SalaryDataPoint[]
}

// ========== 需求趋势 ==========

export interface DemandTrendResponse {
  industry_code: string
  position_code: string
  city_code: string
  period_type: string
  data: DemandDataPoint[]
}

// ========== 技能排行 ==========

export interface SkillRankingResponse {
  industry_code: string
  technical_skills: SkillRankItem[]
  soft_skills: SkillRankItem[]
  top_technical_count: number
  top_soft_count: number
}

// ========== AI 行业分析 ==========

export interface IndustryAnalysisContent {
  current_situation: string
  driving_factors: string
  future_outlook: string
  risk_warning: string
}

export interface IndustryAnalysisResponse {
  industry_code: string
  industry_name: string
  content: IndustryAnalysisContent
  is_degraded: boolean
  generated_at: string
  expires_at: string
}

// ========== 岗位对比 ==========

export interface PositionCompareDimension {
  salary_level: number
  demand_heat: number
  entry_barrier: number
  growth_potential: number
  work_pressure: number
}

export interface PositionCompareItem {
  position_id: number
  position_code: string
  position_name: string
  avg_salary: number
  demand_count: number
  demand_yoy: number
  core_skills: string[]
  education_requirement: string
  dimensions: PositionCompareDimension
}

export interface PositionCompareResponse {
  positions: PositionCompareItem[]
  summary: string
  data_disclaimer: string
}

// ========== 可对比岗位列表 ==========

export interface ComparablePositionItem {
  position_id: number
  position_code: string
  position_name: string
  category: string
  avg_salary: number
  heat_score: number
}

export interface ComparablePositionListResponse {
  items: ComparablePositionItem[]
  total: number
}

// ========== 个性化推荐 ==========

export interface RecommendedPositionItem {
  position_id: number
  position_name: string
  category: string
  avg_salary: number
  match_score: number
  match_reason: string
  demand_heat: 'hot' | 'warm' | 'cool'
}

export interface RecommendedPositionResponse {
  recommendations: RecommendedPositionItem[]
  based_on: 'resume' | 'assessment' | 'both'
}

// ========== 查询参数 ==========

export interface GetOverviewParams {
  industry_code?: string
}

export interface GetSalaryTrendParams {
  industry_code?: string
  position_code?: string
  city_code?: string
  experience_level?: string
}

export interface GetDemandTrendParams {
  industry_code?: string
  position_code?: string
  city_code?: string
  period_type?: string
}

export interface GetSkillRankingParams {
  industry_code?: string
  top_technical?: number
  top_soft?: number
}

export interface GetAnalysisParams {
  industry_code: string
  position_code?: string
  city_code?: string
}

export interface GetPositionCompareParams {
  position_codes: string
  industry_code?: string
  city_code?: string
}

export interface GetComparablePositionsParams {
  industry_code?: string
  city_code?: string
}

export interface GetRecommendationsParams {
  industry_code?: string
}

// ========== 常量 ==========

export const INDUSTRIES = [
  { code: 'internet', name: '互联网' },
  { code: 'ai', name: '人工智能' },
  { code: 'finance', name: '金融科技' },
]

export const CITIES = [
  { code: 'beijing', name: '北京' },
  { code: 'shanghai', name: '上海' },
  { code: 'shenzhen', name: '深圳' },
  { code: 'hangzhou', name: '杭州' },
]

export const EXPERIENCE_LEVELS = [
  { code: 'entry', name: '初级' },
  { code: 'mid', name: '中级' },
  { code: 'senior', name: '高级' },
  { code: 'executive', name: '专家' },
]

export const PERIOD_TYPES = [
  { code: 'year', name: '年度' },
  { code: 'quarter', name: '季度' },
  { code: 'month', name: '月度' },
]
