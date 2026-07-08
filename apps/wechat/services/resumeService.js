const { BaseService } = require('./api')

class ResumeService extends BaseService {
  async get() {
    try { return await this.request.get('/resume') }
    catch (e) {
      if (e && e.error_code === 'NOT_FOUND_002') return { data: null }
      return this._handleError(e)
    }
  }
  async update(data) {
    try { return await this.request.put('/resume', data) }
    catch (e) { return this._handleError(e) }
  }
  async parse(filePath) {
    try {
      const res = await this.request.upload('/resume/parse', filePath, 'file')
      return res.data
    } catch (e) { return this._handleError(e) }
  }
}

module.exports = { resumeService: new ResumeService() }
