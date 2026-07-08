const { authService } = require('../../../services/authService')

Page({
  data: {
    username: '', nickname: '', password: '', confirmPassword: '',
    submitting: false,
    usernameError: '', nicknameError: '', passwordError: '', confirmPasswordError: ''
  },

  onUsernameInput(e) { this.setData({ username: e.detail.value, usernameError: '' }) },
  onNicknameInput(e) { this.setData({ nickname: e.detail.value, nicknameError: '' }) },
  onPasswordInput(e) { this.setData({ password: e.detail.value, passwordError: '' }) },
  onConfirmPasswordInput(e) { this.setData({ confirmPassword: e.detail.value, confirmPasswordError: '' }) },

  async doRegister() {
    const { username, nickname, password, confirmPassword } = this.data

    // 校验
    let hasError = false
    if (!username.trim()) {
      this.setData({ usernameError: '请输入用户名' }); hasError = true
    } else if (username.trim().length < 3) {
      this.setData({ usernameError: '用户名至少 3 个字符' }); hasError = true
    } else if (!/^[a-zA-Z0-9_]+$/.test(username.trim())) {
      this.setData({ usernameError: '用户名只能包含字母、数字和下划线' }); hasError = true
    }
    if (nickname && nickname.length > 20) {
      this.setData({ nicknameError: '昵称不超过 20 个字符' }); hasError = true
    }
    if (!password) {
      this.setData({ passwordError: '请输入密码' }); hasError = true
    } else if (password.length < 6) {
      this.setData({ passwordError: '密码至少 6 个字符' }); hasError = true
    }
    if (!confirmPassword) {
      this.setData({ confirmPasswordError: '请确认密码' }); hasError = true
    } else if (password !== confirmPassword) {
      this.setData({ confirmPasswordError: '两次密码输入不一致' }); hasError = true
    }
    if (hasError) return

    this.setData({ submitting: true })
    try {
      const payload = { username: username.trim(), password }
      if (nickname.trim()) payload.nickname = nickname.trim()
      const res = await authService.register(payload)
      const data = res && res.data
      if (data && data.access_token) {
        // 注册成功自动登录
        authService.saveLogin(data.access_token, data.user)
        wx.showToast({ title: '注册成功，欢迎加入', icon: 'success' })
        setTimeout(() => wx.navigateBack(), 1000)
      } else {
        wx.showToast({ title: data?.message || '注册成功', icon: 'success' })
        setTimeout(() => wx.navigateBack(), 1000)
      }
    } catch (e) {
      const msg = e.message || ''
      if (msg.includes('已存在') || msg.includes('exist') || msg.includes('duplicate')) {
        this.setData({ usernameError: '用户名已被使用' })
      } else {
        wx.showToast({ title: msg || '注册失败，请重试', icon: 'none' })
      }
    }
    this.setData({ submitting: false })
  },

  goLogin() { wx.navigateBack() }
})
