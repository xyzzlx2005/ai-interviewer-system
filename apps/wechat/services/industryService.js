const { BaseService } = require('./api')

class IndustryService extends BaseService {
  async getOverview(params = {}) {
    try { return await this.request.get('/industry/overview', params) }
    catch (e) { return this._handleError(e) }
  }
  async getSalaryTrend(params = {}) {
    try { return await this.request.get('/industry/salary-trend', params) }
    catch (e) { return this._handleError(e) }
  }
  async getDemandTrend(params = {}) {
    try { return await this.request.get('/industry/demand-trend', params) }
    catch (e) { return this._handleError(e) }
  }
  async getSkillRanking(params = {}) {
    try { return await this.request.get('/industry/skill-ranking', params) }
    catch (e) { return this._handleError(e) }
  }
  async getAnalysis(code, params = {}) {
    try { return await this.request.get(`/industry/${code}/analysis`, params) }
    catch (e) { return this._handleError(e) }
  }
  async getPositions() {
    try { return await this.request.get('/industry/positions') }
    catch (e) { return this._handleError(e) }
  }
  async compare(params = {}) {
    try { return await this.request.get('/industry/compare', params) }
    catch (e) { return this._handleError(e) }
  }
  async getRecommendations() {
    try { return await this.request.get('/industry/recommendations') }
    catch (e) { return this._handleError(e) }
  }
}

module.exports = { industryService: new IndustryService() }
