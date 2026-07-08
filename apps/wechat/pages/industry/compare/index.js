const { industryService } = require('../../../services/industryService')

Page({
  data: {
    loading: true,
    error: false,
    positions: [],
    selectedIds: [],
    compareData: null,
    compareSummary: '',
    disclaimer: '',
    comparing: false,
    compareDone: false,

    // Dimension labels and colors (used for the dimension comparison section)
    dimensions: [
      { key: 'salary_level', label: '薪资水平', color: '#3B82F6' },
      { key: 'demand_heat', label: '需求热度', color: '#10B981' },
      { key: 'entry_barrier', label: '入门门槛', color: '#8B5CF6' },
      { key: 'growth_potential', label: '发展前景', color: '#F59E0B' },
      { key: 'work_pressure', label: '工作压力', color: '#EF4444' },
    ],

    colors: ['#3B82F6', '#8B5CF6', '#EC4899'],
  },

  onLoad() {
    this._loadPositions()
  },

  async _loadPositions() {
    this.setData({ loading: true, error: false })
    try {
      const res = await industryService.getPositions()
      const data = (res && res.data) || null
      const positions = (data && data.items) || []
      positions.forEach(p => { p._salary_display = p.avg_salary.toFixed(0) + 'K' })
      this.setData({ positions })
      this._updateSelectedFlags()
    } catch (e) {
      console.error('[Compare] load fail:', e)
      wx.showToast({ title: '职位列表加载失败', icon: 'none' })
      this.setData({ error: true })
    } finally {
      this.setData({ loading: false })
    }
  },

  onTogglePosition(e) {
    const id = e.currentTarget.dataset.id
    let selected = [...this.data.selectedIds]
    const idx = selected.indexOf(id)
    if (idx > -1) {
      selected.splice(idx, 1)
    } else {
      if (selected.length >= 3) {
        wx.showToast({ title: '最多选择3个职位对比', icon: 'none' })
        return
      }
      selected.push(id)
    }
    this.setData({ selectedIds: selected, compareDone: false, compareData: null })
    this._updateSelectedFlags()
  },

  _updateSelectedFlags() {
    const { positions, selectedIds } = this.data
    const updated = positions.map(p => ({
      ...p,
      _selected: selectedIds.indexOf(p.position_id) > -1
    }))
    this.setData({ positions: updated })
  },

  async doCompare() {
    if (this.data.selectedIds.length < 2) {
      wx.showToast({ title: '请至少选择2个职位', icon: 'none' })
      return
    }
    this.setData({ comparing: true })
    try {
      const codes = this.data.selectedIds
        .map(id => {
          const pos = this.data.positions.find(p => p.position_id === id)
          return pos ? pos.position_code : null
        })
        .filter(Boolean)
        .join(',')

      if (!codes) {
        wx.showToast({ title: '职位编码无效', icon: 'none' })
        this.setData({ comparing: false })
        return
      }

      const res = await industryService.compare({ position_codes: codes })
      const data = (res && res.data) || null
      const rawPositions = (data && data.positions) || []

      // Flatten dimensions onto each position for WXML access
      const compareData = rawPositions.map((pos, idx) => {
        const dims = pos.dimensions || {}
        return {
          position_name: pos.position_name,
          avg_salary: pos.avg_salary,
          demand_count: pos.demand_count,
          demand_yoy: pos.demand_yoy,
          education_requirement: pos.education_requirement,
          core_skills: pos.core_skills || [],
          _avg_salary_display: pos.avg_salary.toFixed(0) + 'K',
          _demand_yoy_display: (pos.demand_yoy >= 0 ? '+' : '') + pos.demand_yoy.toFixed(1) + '%',
          _color: this.data.colors[idx % this.data.colors.length],
          // Flatten 5 dimension values
          _salary_level: dims.salary_level || 0,
          _demand_heat: dims.demand_heat || 0,
          _entry_barrier: dims.entry_barrier || 0,
          _growth_potential: dims.growth_potential || 0,
          _work_pressure: dims.work_pressure || 0,
        }
      })

      this.setData({
        compareData,
        compareSummary: (data && data.summary) || '',
        disclaimer: (data && data.data_disclaimer) || '',
        compareDone: true,
      })
    } catch (e) {
      console.error('[Compare] compare fail:', e)
      wx.showToast({ title: '对比数据加载失败', icon: 'none' })
    } finally {
      this.setData({ comparing: false })
    }
  },

  goBack() {
    wx.navigateBack()
  },

  goIndustryHome() {
    wx.navigateTo({ url: '/pages/industry/index/index' })
  },
})
