class StorageManager {
  constructor() { this.prefix = 'ai_interview_' }

  _getKey(key) { return this.prefix + key }

  get(key) {
    try {
      const raw = wx.getStorageSync(this._getKey(key))
      if (!raw) return null
      const parsed = typeof raw === 'string' ? JSON.parse(raw) : raw
      if (parsed && parsed.__expireAt && Date.now() > parsed.__expireAt) {
        wx.removeStorageSync(this._getKey(key))
        return null
      }
      return parsed && parsed.__value !== undefined ? parsed.__value : parsed
    } catch (e) { return null }
  }

  set(key, value, ttlSeconds = null) {
    try {
      let data = value
      if (ttlSeconds) {
        data = { __value: value, __expireAt: Date.now() + ttlSeconds * 1000 }
      }
      wx.setStorageSync(this._getKey(key), typeof data === 'object' ? JSON.stringify(data) : data)
      return true
    } catch (e) { return false }
  }

  remove(key) {
    try { wx.removeStorageSync(this._getKey(key)); return true } catch (e) { return false }
  }

  clear() {
    try { wx.clearStorageSync(); return true } catch (e) { return false }
  }
}

const storageManager = new StorageManager()
module.exports = { storageManager }
