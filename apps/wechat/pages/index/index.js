const { authService } = require('../../services/authService')

Page({
  data: {},
  startInterview() { this._checkAuth(() => wx.switchTab({ url: '/pages/interview/select/index' })) },
  goResume() { this._checkAuth(() => wx.navigateTo({ url: '/pages/resume/index/index' })) },
  goAssessment() { this._checkAuth(() => wx.navigateTo({ url: '/pages/assessment/home/index' })) },
  goPathway() { this._checkAuth(() => wx.navigateTo({ url: '/pages/pathway/index/index' })) },
  goTips() { wx.navigateTo({ url: '/pages/tips/home/index' }) },
  goIndustry() { this._checkAuth(() => wx.navigateTo({ url: '/pages/industry/index/index' })) },
  _checkAuth(cb) {
    if (!authService.isLoggedIn()) {
      wx.showModal({ title: '需要登录', content: '请先登录后使用此功能', success: (r) => { if (r.confirm) wx.navigateTo({ url: '/pages/login/index/index' }) } })
      return
    }
    cb()
  }
})
