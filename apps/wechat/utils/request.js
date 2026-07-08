const { storageManager } = require('./storage')
const { API_BASE } = require('../config/api')

class HttpRequest {
  constructor(baseURL) {
    this.baseURL = baseURL
    this.requestInterceptors = []
    this.responseInterceptors = []
    this.defaultTimeout = 30000
    this.retryCount = 2
    this.retryDelay = 1000
  }

  addRequestInterceptor(fn) { this.requestInterceptors.push(fn) }
  addResponseInterceptor(fn) { this.responseInterceptors.push(fn) }

  async request(options) {
    let config = {
      url: options.url,
      method: options.method || 'GET',
      data: options.data || {},
      header: options.header || {},
      timeout: options.timeout || this.defaultTimeout,
      dataType: options.dataType || 'json'
    }
    for (const fn of this.requestInterceptors) { config = fn(config) || config }
    if (!config.url.startsWith('http')) { config.url = this.baseURL + config.url }
    return this._doRequest(config, 0)
  }

  async _doRequest(config, retryIndex) {
    try {
      const response = await this._wxRequest(config)
      let result = response
      for (const fn of this.responseInterceptors) { result = fn(result, config) || result }
      return result
    } catch (error) {
      if (config.method === 'GET' && retryIndex < this.retryCount) {
        await this._sleep(this.retryDelay * Math.pow(2, retryIndex))
        return this._doRequest(config, retryIndex + 1)
      }
      throw error
    }
  }

  _wxRequest(config) {
    return new Promise((resolve, reject) => {
      wx.request({
        url: config.url, method: config.method, data: config.data,
        header: config.header, timeout: config.timeout, dataType: config.dataType,
        success: (res) => resolve({ data: res.data, statusCode: res.statusCode, header: res.header, config }),
        fail: (err) => reject({ message: err.errMsg || '网络请求失败', config })
      })
    })
  }

  _sleep(ms) { return new Promise(r => setTimeout(r, ms)) }

  get(url, params = {}, opts = {}) {
    const qs = this._buildQuery(params)
    return this.request({ ...opts, url: qs ? `${url}?${qs}` : url, method: 'GET' })
  }

  post(url, data = {}, opts = {}) {
    return this.request({ ...opts, url, method: 'POST', data })
  }

  put(url, data = {}, opts = {}) {
    return this.request({ ...opts, url, method: 'PUT', data })
  }

  delete(url, opts = {}) {
    return this.request({ ...opts, url, method: 'DELETE' })
  }

  upload(url, filePath, name = 'file', formData = {}) {
    return new Promise((resolve, reject) => {
      const token = storageManager.get('token')
      const fullUrl = url.startsWith('http') ? url : this.baseURL + url
      wx.uploadFile({
        url: fullUrl, filePath, name, formData,
        header: token ? { Authorization: `Bearer ${token}` } : {},
        success: (res) => {
          let data
          try { data = JSON.parse(res.data) } catch (e) { data = res.data }
          const response = { data, statusCode: res.statusCode, header: res.header, config: { url: fullUrl } }
          
          if (res.statusCode === 401) {
            storageManager.remove('token')
            storageManager.remove('userInfo')
            wx.showToast({ title: '登录已过期，请重新登录', icon: 'none' })
            reject({ message: 'Token 已过期', error_code: data?.error_code || 'AUTH_001', statusCode: res.statusCode, data })
          } else if (res.statusCode === 403) {
            reject({ message: data?.message || '没有权限访问', error_code: data?.error_code || 'AUTH_002', statusCode: res.statusCode, data })
          } else if (res.statusCode >= 500) {
            reject({ message: data?.message || '服务器错误', error_code: data?.error_code || 'SERVER_001', statusCode: res.statusCode, data })
          } else if (res.statusCode >= 400) {
            reject({ message: data?.message || data?.detail || `请求失败`, error_code: data?.error_code || 'BAD_REQUEST', statusCode: res.statusCode, data })
          } else {
            if (res.header) {
              const newToken = res.header['x-token-renewed'] || res.header['x-new-token']
              if (newToken) { storageManager.set('token', newToken, 7 * 24 * 60 * 60) }
            }
            resolve(response)
          }
        },
        fail: (err) => reject({ message: err.errMsg || '上传失败', statusCode: 0 })
      })
    })
  }

  _buildQuery(params) {
    if (!params) return ''
    return Object.keys(params).filter(k => params[k] !== undefined && params[k] !== null && params[k] !== '')
      .map(k => `${encodeURIComponent(k)}=${encodeURIComponent(params[k])}`).join('&')
  }
}

const request = new HttpRequest(API_BASE)

request.addRequestInterceptor((config) => {
  const token = storageManager.get('token')
  if (token) { config.header.Authorization = `Bearer ${token}` }
  config.header['Content-Type'] = 'application/json'
  return config
})

request.addResponseInterceptor((response, config) => {
  const { data, statusCode, header } = response
  const newToken = header && (header['x-token-renewed'] || header['x-new-token'])
  if (newToken) { storageManager.set('token', newToken, 7 * 24 * 60 * 60) }
  
  if (statusCode === 401) {
    if (config.url.includes('/auth/login') || config.url.includes('/auth/register')) {
      const msg = data?.message || (Array.isArray(data?.detail) ? data.detail.map(d => d.msg || d.message).join('；') : data.detail) || '用户名或密码错误'
      throw { message: msg, error_code: data?.error_code || 'AUTH_004', statusCode, data }
    }
    storageManager.remove('token')
    storageManager.remove('userInfo')
    wx.showToast({ title: '登录已过期，请重新登录', icon: 'none' })
    throw { message: 'Token 已过期', error_code: data?.error_code || 'AUTH_001', statusCode, data }
  }
  if (statusCode === 403) {
    const msg = data?.message || (Array.isArray(data?.detail) ? data.detail.map(d => d.msg || d.message).join('；') : data.detail) || '没有权限访问'
    throw { message: msg, error_code: data?.error_code || 'AUTH_002', statusCode, data }
  }
  if (statusCode >= 400 && statusCode < 500) {
    const msg = data?.message || (Array.isArray(data?.detail) ? data.detail.map(d => d.msg || d.message).join('；') : data.detail) || '请求参数错误'
    throw { message: msg, error_code: data?.error_code || 'BAD_REQUEST', statusCode, data }
  }
  if (statusCode >= 500) {
    const msg = data?.message || '服务器错误'
    throw { message: msg, error_code: data?.error_code || 'SERVER_001', statusCode, data }
  }
  if (data && data.error_code) {
    throw { message: data.message || '请求失败', error_code: data.error_code, details: data.details, statusCode, data }
  }
  return response
})

module.exports = { request, HttpRequest }
