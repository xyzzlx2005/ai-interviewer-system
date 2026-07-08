const { BaseService } = require('./api')
const { storageManager } = require('../utils/storage')

class AuthService extends BaseService {
  async login(params) {
    try { return await this.request.post('/auth/login', { username: params.username, password: params.password }) }
    catch (e) { return this._handleError(e) }
  }
  async register(params) {
    try { return await this.request.post('/auth/register', { username: params.username, password: params.password, nickname: params.nickname }) }
    catch (e) { return this._handleError(e) }
  }
  async wxLogin(code) {
    try { return await this.request.post('/auth/wx-login', { code }) }
    catch (e) { return this._handleError(e) }
  }
  async getMe() {
    try { return await this.request.get('/auth/me') }
    catch (e) { return this._handleError(e) }
  }
  isLoggedIn() {
    return !!storageManager.get('token')
  }
  logout() {
    const app = getApp()
    if (app) {
      app.globalData.token = null
      app.globalData.userInfo = null
      app.globalData.isLoggedIn = false
    }
    storageManager.remove('token')
    storageManager.remove('userInfo')
  }

  saveLogin(token, userInfo) {
    const app = getApp()
    if (app) {
      app.globalData.token = token
      app.globalData.userInfo = userInfo
      app.globalData.isLoggedIn = true
    }
    storageManager.set('token', token, 7 * 24 * 60 * 60)
    storageManager.set('userInfo', userInfo, 7 * 24 * 60 * 60)
  }
}

module.exports = { authService: new AuthService() }
