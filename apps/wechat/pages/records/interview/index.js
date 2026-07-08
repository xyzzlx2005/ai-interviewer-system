const { interviewService } = require('../../../services/interviewService')
const { formatDate } = require('../../../utils/format')

function getScoreLevel(score) {
  if (score == null) return { label: '待评估', cls: 'none' }
  if (score >= 80) return { label: '优秀', cls: 'excellent' }
  if (score >= 60) return { label: '良好', cls: 'good' }
  return { label: '待提升', cls: 'poor' }
}

Page({
  data: { sessions: [], isLoading: true, filterStatus: '', keyword: '', statusList: [{ value: '', label: '全部' }, { value: '已结束', label: '已结束' }, { value: '进行中', label: '进行中' }] },
  onShow() { this._load() },
  async _load() {
    this.setData({ isLoading: true })
    try {
      const params = { page: 1, page_size: 20 }
      if (this.data.filterStatus) params.status = this.data.filterStatus
      if (this.data.keyword) params.keyword = this.data.keyword
      const res = await interviewService.getSessions(params)
      this.setData({ sessions: (res && res.data && res.data.items) || (res && res.data) || [], isLoading: false })
    } catch (e) { this.setData({ sessions: [], isLoading: false }) }
  },
  setFilter(e) { this.setData({ filterStatus: e.currentTarget.dataset.value }); this._load() },
  onSearchInput(e) { this.setData({ keyword: e.detail.value }) },
  onSearch() { this._load() },
  goDetail(e) {
    const id = e.currentTarget.dataset.id
    wx.navigateTo({ url: `/pages/records/detail/index?sessionId=${id}` })
  },
  continueSession(e) {
    const id = e.currentTarget.dataset.id
    const pos = e.currentTarget.dataset.position
    wx.navigateTo({ url: `/pages/interview/room/index?sessionId=${id}&positionId=${pos}` })
  },
  formatDate,
  getScoreLevel,
})
