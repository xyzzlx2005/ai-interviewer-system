const { authService } = require('../../../services/authService')

Page({
  data: {
    username: '', password: '',
    submitting: false,
    usernameError: '', passwordError: '',
    alreadyLoggedIn: false
  },

  onLoad() {
    if (authService.isLoggedIn()) {
      this.setData({ alreadyLoggedIn: true })
      setTimeout(() => wx.navigateBack(), 1000)
    }
  },

  onUsernameInput(e) {
    this.setData({ username: e.detail.value, usernameError: '' })
  },

  onPasswordInput(e) {
    this.setData({ password: e.detail.value, passwordError: '' })
  },

  async doLogin() {
    const { username, password } = this.data

    // 校验
    let hasError = false
    if (!username.trim()) {
      this.setData({ usernameError: '请输入用户名' }); hasError = true
    } else if (username.trim().length < 3) {
      this.setData({ usernameError: '用户名至少 3 个字符' }); hasError = true
    }
    if (!password) {
      this.setData({ passwordError: '请输入密码' }); hasError = true
    } else if (password.length < 6) {
      this.setData({ passwordError: '密码至少 6 个字符' }); hasError = true
    }
    if (hasError) return

    this.setData({ submitting: true })
    try {
      const res = await authService.login({ username: username.trim(), password })
      const data = res && res.data
      if (data && data.access_token) {
        authService.saveLogin(data.access_token, data.user)
        wx.showToast({ title: '登录成功', icon: 'success' })
        setTimeout(() => wx.navigateBack(), 1000)
      } else {
        wx.showToast({ title: data?.message || '登录失败，请重试', icon: 'none' })
      }
    } catch (e) {
      wx.showToast({ title: e.message || '登录失败，请检查网络', icon: 'none' })
    }
    this.setData({ submitting: false })
  },

  goRegister() {
    wx.navigateTo({ url: '/pages/register/index/index' })
  }
})
