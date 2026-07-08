const { BaseService } = require('./api')

class InterviewService extends BaseService {
  async createSession(positionId, pressureLevel = 'L2') {
    try {
      return await this.request.post('/interview/sessions', { position_id: positionId, pressure_level: pressureLevel })
    } catch (e) { return this._handleError(e) }
  }
  async getSessions(params = {}) {
    try { return await this.request.get('/interview/sessions', params) }
    catch (e) { return this._handleError(e) }
  }
  async getSession(sessionId) {
    try { return await this.request.get(`/interview/sessions/${sessionId}`) }
    catch (e) { return this._handleError(e) }
  }
  async nextQuestion(sessionId, questionId, answer) {
    try {
      return await this.request.post('/interview/next_question', { session_id: sessionId, question_id: questionId, answer })
    } catch (e) { return this._handleError(e) }
  }
  async endSession(sessionId) {
    try { return await this.request.post(`/interview/sessions/${sessionId}/end`) }
    catch (e) { return this._handleError(e) }
  }
  async candidateQuestion(sessionId, question) {
    try {
      return await this.request.post('/interview/candidate_question', { session_id: sessionId, question })
    } catch (e) { return this._handleError(e) }
  }
  async getReport(sessionId) {
    try { return await this.request.get(`/interview/sessions/${sessionId}/report`) }
    catch (e) { return this._handleError(e) }
  }
  async regenerateReport(sessionId) {
    try { return await this.request.post(`/interview/sessions/${sessionId}/report/regenerate`) }
    catch (e) { return this._handleError(e) }
  }
  async uploadAudio(filePath) {
    try {
      const res = await this.request.upload('/interview/asr', filePath, 'audio')
      return res.data
    } catch (e) { return this._handleError(e) }
  }
}

module.exports = { interviewService: new InterviewService() }
