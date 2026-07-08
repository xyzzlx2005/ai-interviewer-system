const { authService } = require('../../../services/authService')
const { storageManager } = require('../../../utils/storage')

Page({
  data: { userInfo: null, isLoggedIn: false, avatarLetter: '?' },

  onShow() {
    const app = getApp()
    // 优先从 globalData 读取，若没有则从 storage 恢复
    let userInfo = app.globalData.userInfo
    let isLoggedIn = app.globalData.isLoggedIn

    if (!userInfo && authService.isLoggedIn()) {
      const stored = storageManager.get('userInfo')
      if (stored) {
        userInfo = stored
        isLoggedIn = true
        app.globalData.userInfo = stored
        app.globalData.isLoggedIn = true
      }
    }

    const avatarLetter = userInfo
      ? (userInfo.nickname || userInfo.username || '用').charAt(0)
      : '?'

    this.setData({ userInfo, isLoggedIn, avatarLetter })
  },

  goLogin() { wx.navigateTo({ url: '/pages/login/index/index' }) },

  goResume() {
    if (!this.data.isLoggedIn) { this.goLogin(); return }
    wx.navigateTo({ url: '/pages/resume/index/index' })
  },

  goAssessment() {
    if (!this.data.isLoggedIn) { this.goLogin(); return }
    wx.navigateTo({ url: '/pages/assessment/home/index' })
  },

  goPathway() {
    if (!this.data.isLoggedIn) { this.goLogin(); return }
    wx.navigateTo({ url: '/pages/pathway/index/index' })
  },

  goIndustry() {
    if (!this.data.isLoggedIn) { this.goLogin(); return }
    wx.navigateTo({ url: '/pages/industry/index/index' })
  },

  goSettings() { wx.navigateTo({ url: '/pages/profile/settings/index' }) },

  logout() {
    wx.showModal({
      title: '确认退出',
      content: '确定要退出登录吗？',
      success: (r) => {
        if (r.confirm) {
          authService.logout()
          this.setData({ userInfo: null, isLoggedIn: false, avatarLetter: '?' })
          wx.showToast({ title: '已退出', icon: 'success' })
        }
      }
    })
  }
})
