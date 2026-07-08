const { industryService } = require('../../../services/industryService')
const { formatDate } = require('../../../utils/format')

Page({
  data: {
    loading: true,
    error: false,

    // Filters
    industryCode: 'internet',
    positionCode: 'frontend',
    cityCode: 'beijing',
    experienceLevel: 'mid',
    periodType: 'year',

    // Filter options
    industries: [
      { code: 'internet', name: '互联网' },
      { code: 'ai', name: '人工智能' },
      { code: 'finance', name: '金融科技' },
    ],
    cities: [
      { code: 'beijing', name: '北京' },
      { code: 'shanghai', name: '上海' },
      { code: 'shenzhen', name: '深圳' },
      { code: 'hangzhou', name: '杭州' },
    ],
    experienceLevels: [
      { code: 'entry', name: '初级' },
      { code: 'mid', name: '中级' },
      { code: 'senior', name: '高级' },
      { code: 'executive', name: '专家' },
    ],
    periodTypes: [
      { code: 'year', name: '年度' },
      { code: 'quarter', name: '季度' },
      { code: 'month', name: '月度' },
    ],

    // Tabs
    activeTab: 'overview',
    tabs: [
      { key: 'overview', label: '概览' },
      { key: 'salary', label: '薪资趋势' },
      { key: 'demand', label: '需求趋势' },
      { key: 'skills', label: '技能排行' },
      { key: 'analysis', label: 'AI 分析' },
    ],

    // Data
    overview: null,
    salaryTrend: null,
    demandTrend: null,
    skillRanking: null,
    analysis: null,
    analysisLoading: false,

    // UI
    showFilter: false,
    filterSummary: '互联网 · 北京',
    showIndustryPicker: false,
    showCityPicker: false,
    showExperiencePicker: false,
    showPeriodPicker: false,
    showPositionPicker: false,
  },

  onLoad() {
    this._updateFilterSummary()
    this._loadAll()
  },

  _updateFilterSummary() {
    const { industryCode, cityCode, industries, cities } = this.data
    const ind = industries.find(i => i.code === industryCode)
    const city = cities.find(c => c.code === cityCode)
    this.setData({
      filterSummary: `${ind ? ind.name : industryCode} · ${city ? city.name : cityCode}`
    })
  },

  async _loadAll() {
    this.setData({ loading: true, error: false })
    try {
      const { industryCode, positionCode, cityCode, experienceLevel, periodType } = this.data
      const [overviewRes, salaryRes, demandRes, skillRes] = await Promise.all([
        industryService.getOverview({ industry_code: industryCode }),
        industryService.getSalaryTrend({
          industry_code: industryCode,
          position_code: positionCode,
          city_code: cityCode,
          experience_level: experienceLevel,
        }),
        industryService.getDemandTrend({
          industry_code: industryCode,
          position_code: positionCode,
          city_code: cityCode,
          period_type: periodType,
        }),
        industryService.getSkillRanking({
          industry_code: industryCode,
          top_technical: 15,
          top_soft: 10,
        }),
      ])

      // Precompute formatted display values (WXML不支持.toFixed/Math.min等)
      let overview = (overviewRes && overviewRes.data) || null
      if (overview) {
        if (overview.stats) {
          const s = overview.stats
          s._avg_salary = s.avg_salary.toFixed(0) + 'K'
          s._salary_yoy = (s.salary_yoy >= 0 ? '+' : '') + s.salary_yoy.toFixed(1) + '%'
          s._total_demand = (s.total_demand / 10000).toFixed(1) + '万'
          s._demand_yoy = (s.demand_yoy >= 0 ? '+' : '') + s.demand_yoy.toFixed(1) + '%'
          s._demand_ratio = s.demand_ratio.toFixed(2)
        }
        if (overview.hot_positions) {
          overview.hot_positions = overview.hot_positions.map(p => ({
            ...p,
            _demand_display: (p.demand_count / 10000).toFixed(1) + '万',
            _yoy_display: (p.yoy_growth >= 0 ? '+' : '') + p.yoy_growth.toFixed(1) + '%',
          }))
        }
        if (overview.top_skills) {
          overview.top_skills = overview.top_skills.map(s => ({
            ...s,
            _heat_display: s.heat_score.toFixed(0),
          }))
        }
        if (overview.demand_trend) {
          overview.demand_trend = overview.demand_trend.map(item => ({
            ...item,
            _ratio_display: item.demand_ratio.toFixed(2),
          }))
        }
      }

      let salaryTrend = (salaryRes && salaryRes.data) || null
      if (salaryTrend && salaryTrend.data) {
        salaryTrend.data = salaryTrend.data.map(item => ({
          ...item,
          _p25: item.p25.toFixed(0) + 'K',
          _p50: item.p50.toFixed(0) + 'K',
          _p75: item.p75.toFixed(0) + 'K',
          _p90: item.p90.toFixed(0) + 'K',
        }))
      }

      let demandTrend = (demandRes && demandRes.data) || null
      if (demandTrend && demandTrend.data) {
        demandTrend.data = demandTrend.data.map(item => ({
          ...item,
          _demand_bar_pct: Math.min(item.demand_count / 1000, 100),
          _supply_bar_pct: Math.min(item.supply_count / 1000, 100),
          _ratio_display: item.demand_ratio.toFixed(2),
          _yoy_display: (item.yoy_growth >= 0 ? '+' : '') + item.yoy_growth.toFixed(1) + '%',
        }))
      }

      let skillRanking = (skillRes && skillRes.data) || null
      if (skillRanking) {
        if (skillRanking.technical_skills) {
          skillRanking.technical_skills = skillRanking.technical_skills.map(item => ({
            ...item,
            _heat_display: item.heat_score.toFixed(0),
            _yoy_display: (item.yoy_growth >= 0 ? '+' : '') + item.yoy_growth.toFixed(0) + '%',
          }))
        }
        if (skillRanking.soft_skills) {
          skillRanking.soft_skills = skillRanking.soft_skills.map(item => ({
            ...item,
            _heat_display: item.heat_score.toFixed(0),
          }))
        }
      }

      this.setData({
        overview: (overviewRes && overviewRes.data) || null,
        salaryTrend: (salaryRes && salaryRes.data) || null,
        demandTrend: (demandRes && demandRes.data) || null,
        skillRanking: (skillRes && skillRes.data) || null,
      })
    } catch (e) {
      console.error('[Industry] data load fail:', e)
      wx.showToast({ title: '数据加载失败', icon: 'none' })
      this.setData({ error: true })
    } finally {
      this.setData({ loading: false })
    }
  },

  async _loadAnalysis() {
    const { industryCode, positionCode, cityCode } = this.data
    this.setData({ analysisLoading: true })
    try {
      const res = await industryService.getAnalysis(industryCode, {
        position_code: positionCode,
        city_code: cityCode,
      })
      this.setData({ analysis: (res && res.data) || null })
    } catch (e) {
      console.error('[Industry] analysis load fail:', e)
      wx.showToast({ title: '分析加载失败', icon: 'none' })
    } finally {
      this.setData({ analysisLoading: false })
    }
  },

  // ========== Tab Switching ==========

  onSwitchTab(e) {
    const key = e.currentTarget.dataset.key
    if (key === this.data.activeTab) return
    this.setData({ activeTab: key })
    if (key === 'analysis' && !this.data.analysis) {
      this._loadAnalysis()
    }
  },

  // ========== Filter Events ==========

  toggleFilter() {
    this.setData({ showFilter: !this.data.showFilter })
  },

  onSelectIndustry(e) {
    const code = e.currentTarget.dataset.code
    this.setData({ industryCode: code, showIndustryPicker: false })
    this._updateFilterSummary()
    this._loadAll()
  },

  onSelectCity(e) {
    const code = e.currentTarget.dataset.code
    this.setData({ cityCode: code, showCityPicker: false })
    this._updateFilterSummary()
    this._loadAll()
  },

  onSelectExperience(e) {
    const code = e.currentTarget.dataset.code
    this.setData({ experienceLevel: code, showExperiencePicker: false })
    this._loadAll()
  },

  onSelectPeriod(e) {
    const code = e.currentTarget.dataset.code
    this.setData({ periodType: code, showPeriodPicker: false })
    this._loadAll()
  },

  // ========== Actions ==========

  onRefreshAnalysis() {
    this._loadAnalysis()
  },

  goCompare() {
    wx.navigateTo({ url: '/pages/industry/compare/index' })
  },

  goBack() {
    wx.navigateBack()
  },

  formatDate,
})
