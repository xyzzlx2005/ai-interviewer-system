const { resumeOptimizeService } = require('../../../services/resumeOptimizeService')
const { positionService } = require('../../../services/positionService')

Page({
  data: {
    activeTab: 'generate',
    tabs: [{ key: 'generate', label: '生成' }, { key: 'history', label: '历史' }],
    positions: [],
    selectedPositionId: null,
    jdText: '',
    selectedStyle: 'professional',
    styles: [
      { key: 'professional', label: '专业正式', desc: '适合传统行业、大厂' },
      { key: 'passionate', label: '热情真诚', desc: '适合创业公司、创意岗' },
      { key: 'concise', label: '简洁有力', desc: '适合技术岗、效率优先' }
    ],
    generating: false,
    result: null,
    history: [],
    historyLoading: false
  },

  onLoad() { this._loadPositions() },

  switchTab(e) {
    this.setData({ activeTab: e.currentTarget.dataset.key })
    if (e.currentTarget.dataset.key === 'history') this._loadHistory()
  },

  async _loadPositions() {
    try {
      const items = await positionService.getList({ page: 1, page_size: 50 })
      if (items) this.setData({ positions: Array.isArray(items) ? items : [] })
    } catch (e) {}
  },

  selectPosition(e) { this.setData({ selectedPositionId: parseInt(e.currentTarget.dataset.id) }) },
  onJdInput(e) { this.setData({ jdText: e.detail.value }) },
  selectStyle(e) { this.setData({ selectedStyle: e.currentTarget.dataset.key }) },

  async generate() {
    this.setData({ generating: true, result: null })
    try {
      const payload = { style: this.data.selectedStyle }
      if (this.data.selectedPositionId) payload.position_id = this.data.selectedPositionId
      if (this.data.jdText) payload.job_description = this.data.jdText
      const res = await resumeOptimizeService.generateCoverLetter(payload)
      this.setData({ result: res.data || res, generating: false })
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

  async _loadHistory() {
    this.setData({ historyLoading: true })
    try {
      const res = await resumeOptimizeService.getCoverLetterHistory()
      this.setData({ history: (res && res.data && res.data.items) || [] })
    } catch (e) {}
    this.setData({ historyLoading: false })
  },

  getStyleLabel(key) {
    const map = { professional: '专业正式', passionate: '热情真诚', concise: '简洁有力' }
    return map[key] || key
  }
})
