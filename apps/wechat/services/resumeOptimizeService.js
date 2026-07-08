const { BaseService } = require('./api')

class ResumeOptimizeService extends BaseService {
  async optimize(data) {
    try { return await this.request.post('/resume/optimize', data) }
    catch (e) { return this._handleError(e) }
  }
  async getHistory() {
    try { return await this.request.get('/resume/optimize/history') }
    catch (e) { return this._handleError(e) }
  }
  async getDetail(id) {
    try { return await this.request.get(`/resume/optimize/${id}`) }
    catch (e) { return this._handleError(e) }
  }
  async apply(id) {
    try { return await this.request.post(`/resume/optimize/${id}/apply`) }
    catch (e) { return this._handleError(e) }
  }
  async generateCoverLetter(data) {
    try { return await this.request.post('/resume/cover-letter', data) }
    catch (e) { return this._handleError(e) }
  }
  async generateSelfIntro(data) {
    try { return await this.request.post('/resume/self-intro', data) }
    catch (e) { return this._handleError(e) }
  }
  async getCoverLetterHistory() {
    try { return await this.request.get('/resume/cover-letter/history') }
    catch (e) { return this._handleError(e) }
  }
}

module.exports = { resumeOptimizeService: new ResumeOptimizeService() }
