const { BaseService } = require('./api')

class AssessmentService extends BaseService {
  async getList() {
    try { return await this.request.get('/career/assessments') }
    catch (e) { return this._handleError(e) }
  }
  async start(params) {
    try { return await this.request.post('/career/assessments/start', params) }
    catch (e) { return this._handleError(e) }
  }
  async getDetail(id) {
    try { return await this.request.get(`/career/assessments/${id}`) }
    catch (e) { return this._handleError(e) }
  }
  async saveProgress(id, data) {
    try { return await this.request.put(`/career/assessments/${id}/progress`, data) }
    catch (e) { return this._handleError(e) }
  }
  async submit(id) {
    try { return await this.request.post(`/career/assessments/${id}/submit`) }
    catch (e) { return this._handleError(e) }
  }
  async regenerateReport(id) {
    try { return await this.request.post(`/career/assessments/${id}/report/regenerate`) }
    catch (e) { return this._handleError(e) }
  }
}

module.exports = { assessmentService: new AssessmentService() }
