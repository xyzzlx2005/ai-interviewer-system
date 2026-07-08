const app = getApp()

Page({
  data: { ttsEnabled: true, vibrateEnabled: false, cacheSize: '0KB' },
  onShow() {
    const settings = app.globalData.settings || {}
    this.setData({
      ttsEnabled: settings.ttsEnabled !== false,
      vibrateEnabled: !!settings.vibrateEnabled
    })
  },
  toggleTts(e) {
    const val = e.detail.value
    if (!app.globalData.settings) app.globalData.settings = {}
    app.globalData.settings.ttsEnabled = val
    this.setData({ ttsEnabled: val })
  },
  toggleVibrate(e) {
    const val = e.detail.value
    if (!app.globalData.settings) app.globalData.settings = {}
    app.globalData.settings.vibrateEnabled = val
    this.setData({ vibrateEnabled: val })
  },
  clearCache() {
    wx.showModal({
      title: '确认清除',
      content: '确定要清除缓存吗？',
      success: (r) => {
        if (r.confirm) {
          wx.clearStorageSync()
          this.setData({ cacheSize: '0KB' })
          wx.showToast({ title: '已清除', icon: 'success' })
        }
      }
    })
  },
  about() {
    wx.showModal({ title: '关于', content: 'AI模拟面试官与职业规划系统 v1.0.0\n帮助您提升面试技能，规划职业生涯', showCancel: false })
  }
})
