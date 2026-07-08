const { storageManager } = require('./utils/storage')

App({
  globalData: {
    userInfo: null,
    token: '',
    isLoggedIn: false
  },

  onLaunch() {
    this.initApp()
  },

  onShow() {
    this.checkAuth()
  },

  initApp() {
    const token = storageManager.get('token')
    const userInfo = storageManager.get('userInfo')
    if (token && userInfo) {
      this.globalData.token = token
      this.globalData.userInfo = userInfo
      this.globalData.isLoggedIn = true
    }
  },

  checkAuth() {
    const token = storageManager.get('token')
    if (!token) {
      this.globalData.isLoggedIn = false
      this.globalData.userInfo = null
      this.globalData.token = ''
    }
  },

  logout() {
    this.globalData.token = ''
    this.globalData.userInfo = null
    this.globalData.isLoggedIn = false
    storageManager.remove('token')
    storageManager.remove('userInfo')
  }
})
