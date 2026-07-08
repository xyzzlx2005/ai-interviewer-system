const { BaseService } = require('./api')

class PositionService extends BaseService {
  async getList(params = {}) {
    try {
      const res = await this.request.get('/positions', params)
      if (res && res.data && res.data.items) return res.data.items
      if (res && res.data) return res.data
      return res
    } catch (e) { return this._handleError(e) }
  }
  async getDetail(id) {
    try { return await this.request.get(`/positions/${id}`) }
    catch (e) { return this._handleError(e) }
  }
}

module.exports = { positionService: new PositionService() }
