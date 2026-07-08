const { resumeOptimizeService } = require('../../../services/resumeOptimizeService')
const { positionService } = require('../../../services/positionService')

Page({
  data: {
    activeTab: 'optimize',
    tabs: [{ key: 'optimize', label: '优化' }, { key: 'history', label: '历史' }],
    scopes: [
      { key: 'full', label: '全面优化' },
      { key: 'skills', label: '技能优化' },
      { key: 'projects', label: '项目优化' }
    ],
    selectedScope: 'full',
    positions: [],
    selectedPositionId: null,
    optimizing: false,
    result: null,
    history: [],
    historyLoading: false
  },

  switchTab(e) {
    this.setData({ activeTab: e.currentTarget.dataset.key })
    if (e.currentTarget.dataset.key === 'history') this._loadHistory()
  },

  selectScope(e) { this.setData({ selectedScope: e.currentTarget.dataset.key }) },
  selectPosition(e) { this.setData({ selectedPositionId: parseInt(e.currentTarget.dataset.id) }) },

  onLoad() { this._loadPositions() },

  async _loadPositions() {
    try {
      const items = await positionService.getList({ page: 1, page_size: 50 })
      if (items) this.setData({ positions: Array.isArray(items) ? items : [] })
    } catch (e) {}
  },

  async startOptimize() {
    this.setData({ optimizing: true, result: null })
    try {
      const payload = { optimize_type: this.data.selectedScope }
      if (this.data.selectedPositionId) payload.target_position_id = this.data.selectedPositionId
      const res = await resumeOptimizeService.optimize(payload)
      this.setData({ result: res.data || res, optimizing: false })
    } catch (e) {
      this.setData({ optimizing: false })
      wx.showToast({ title: '优化失败', icon: 'none' })
    }
  },

  async applyResult() {
    if (!this.data.result || !this.data.result.optimization_id) {
      wx.showToast({ title: '无可应用的结果', icon: 'none' })
      return
    }
    wx.showModal({
      title: '确认应用',
      content: '将优化结果应用到简历中，确认？',
      success: async (r) => {
        if (r.confirm) {
          try {
            await resumeOptimizeService.apply(this.data.result.optimization_id)
            wx.showToast({ title: '已应用到简历', icon: 'success' })
          } catch (e) {
            wx.showToast({ title: '应用失败', icon: 'none' })
          }
        }
      }
    })
  },

  resetResult() { this.setData({ result: null }) },

  async _loadHistory() {
    this.setData({ historyLoading: true })
    try {
      const res = await resumeOptimizeService.getHistory()
      this.setData({ history: (res && res.data && res.data.items) || [] })
    } catch (e) {}
    this.setData({ historyLoading: false })
  },

  viewHistory(e) {
    const id = e.currentTarget.dataset.id
    wx.showLoading({ title: '加载中...' })
    resumeOptimizeService.getDetail(id).then(res => {
      wx.hideLoading()
      const data = res && res.data
      if (data) {
        this.setData({ result: data, activeTab: 'optimize' })
      } else wx.showToast({ title: '无详情数据', icon: 'none' })
    }).catch(() => { wx.hideLoading(); wx.showToast({ title: '加载失败', icon: 'none' }) })
  },

  getScopeLabel(key) {
    const map = { full: '全面优化', skills: '技能优化', projects: '项目优化' }
    return map[key] || key
  }
})
