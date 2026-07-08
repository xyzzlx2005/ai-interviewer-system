const { authService } = require('../../../services/authService')
const { positionService } = require('../../../services/positionService')
const { MOCK } = require('../../../config/mock')

Page({
  data: { keyword: '', selectedCategory: 'all', selectedPressure: 'L2', positions: [], isLoading: true,
    pressureOptions: [
      { key: 'L1', label: '温和', color: '#10B981' }, { key: 'L2', label: '普通', color: '#4F46E5' }, { key: 'L3', label: '高压', color: '#EF4444' }
    ],
    categories: MOCK.categories
  },
  onLoad() { this._load() },
  onShow() { this._load() },
  onPullDownRefresh() { this._load().then(() => wx.stopPullDownRefresh()) },
  async _load() {
    this.setData({ isLoading: true })
    try {
      const params = { page: 1, page_size: 20, keyword: this.data.keyword }
      if (this.data.selectedCategory !== 'all') params.category = this.data.selectedCategory
      const items = await positionService.getList(params)
      this.setData({ positions: items || MOCK.positions, isLoading: false })
    } catch (e) {
      this.setData({ positions: MOCK.positions, isLoading: false })
    }
  },
  onSearchInput(e) { this.setData({ keyword: e.detail.value }) },
  onSearch() { this._load() },
  selectCategory(e) { this.setData({ selectedCategory: e.currentTarget.dataset.id }); this._load() },
  selectPressure(e) { const k = e.currentTarget.dataset.key; if (k) this.setData({ selectedPressure: k }) },
  selectPosition(e) {
    if (!authService.isLoggedIn()) { wx.showModal({ title: '需要登录', content: '开始面试需要先登录', success: (r) => { if (r.confirm) wx.navigateTo({ url: '/pages/login/index/index' }) } }); return }
    const id = e.currentTarget.dataset.id
    const pos = this.data.positions.find(p => p.id === id)
    if (!pos) return
    wx.showModal({ title: '确认开始', content: `确定要开始「${pos.title}」的模拟面试吗？`, success: (r) => {
      if (r.confirm) wx.navigateTo({ url: `/pages/interview/room/index?positionId=${id}&positionTitle=${encodeURIComponent(pos.title)}&pressureLevel=${this.data.selectedPressure}` })
    }})
  }
})
