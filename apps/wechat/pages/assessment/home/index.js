const { assessmentService } = require('../../../services/assessmentService')
Page({
  data: { assessments: [] },
  onShow() { this._load() },
  async _load() { try { const res = await assessmentService.getList(); this.setData({ assessments: (res && res.data && res.data.items) || [] }) } catch (e) {} },
  startAssessment(e) {
    const type = e.currentTarget.dataset.type
    wx.navigateTo({ url: `/pages/assessment/play/index?type=${type}` })
  },
  goResult(e) { wx.navigateTo({ url: `/pages/assessment/result/index?id=${e.currentTarget.dataset.id}` }) }
})
