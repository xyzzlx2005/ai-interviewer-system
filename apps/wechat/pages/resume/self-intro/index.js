const { resumeOptimizeService } = require('../../../services/resumeOptimizeService')
const { positionService } = require('../../../services/positionService')

Page({
  data: {
    positions: [],
    selectedPositionId: null,
    selectedDuration: '2min',
    durations: [
      { key: '1min', label: '1 分钟', desc: '电梯演讲，精简凝练' },
      { key: '2min', label: '2 分钟', desc: '标准长度，重点突出' },
      { key: '3min', label: '3 分钟', desc: '详细展开，内容丰富' }
    ],
    generating: false,
    result: null,
    estimatedWords: 0
  },

  onLoad() { this._loadPositions() },

  async _loadPositions() {
    try {
      const items = await positionService.getList({ page: 1, page_size: 50 })
      if (items) this.setData({ positions: Array.isArray(items) ? items : [] })
    } catch (e) {}
  },

  selectPosition(e) { this.setData({ selectedPositionId: parseInt(e.currentTarget.dataset.id) }) },
  selectDuration(e) { this.setData({ selectedDuration: e.currentTarget.dataset.key }) },

  async generate() {
    this.setData({ generating: true, result: null })
    try {
      const payload = { duration: this.data.selectedDuration }
      if (this.data.selectedPositionId) payload.position_id = this.data.selectedPositionId
      const res = await resumeOptimizeService.generateSelfIntro(payload)
      const data = res.data || res
      this.setData({
        result: data,
        generating: false,
        estimatedWords: data && data.content ? data.content.replace(/\s/g, '').length : 0
      })
    } catch (e) {
      this.setData({ generating: false })
      wx.showToast({ title: '生成失败', icon: 'none' })
    }
  },

  copyContent() {
    const r = this.data.result
    const text = r ? (r.content || JSON.stringify(r)) : ''
    wx.setClipboardData({ data: text, success: () => wx.showToast({ title: '已复制', icon: 'success' }) })
  },

  resetResult() { this.setData({ result: null }) },

  getDurationLabel(key) {
    const map = { '1min': '1 分钟', '2min': '2 分钟', '3min': '3 分钟' }
    return map[key] || key
  }
})
