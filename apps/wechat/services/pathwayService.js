const { BaseService } = require('./api')

class PathwayService extends BaseService {
  async getList() {
    try { return await this.request.get('/career/pathways') }
    catch (e) { return this._handleError(e) }
  }
  async getDetail(positionId) {
    try { return await this.request.get(`/career/pathways/${positionId}`) }
    catch (e) { return this._handleError(e) }
  }
  async getSkillTree(positionId) {
    try { return await this.request.get(`/career/pathways/${positionId}/skills`) }
    catch (e) { return this._handleError(e) }
  }
  async getProgress(positionId) {
    try { return await this.request.get(`/career/pathways/${positionId}/progress`) }
    catch (e) { return this._handleError(e) }
  }
  async personalize(positionId, preferences = {}) {
    try { return await this.request.post(`/career/pathways/${positionId}/personalize`, preferences) }
    catch (e) { return this._handleError(e) }
  }
  async getAdvice(positionId) {
    try { return await this.request.get(`/career/pathways/${positionId}/advice`) }
    catch (e) { return this._handleError(e) }
  }
  async updateSkill(positionId, data) {
    try { return await this.request.put(`/career/pathways/${positionId}/skill-progress`, data) }
    catch (e) { return this._handleError(e) }
  }
}

module.exports = { pathwayService: new PathwayService() }
