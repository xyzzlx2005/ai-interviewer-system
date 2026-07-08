const { BaseService } = require('./api')

class TtsService extends BaseService {
  async generate(text) {
    try { return await this.request.post('/tts/generate', { text }) }
    catch (e) { return this._handleError(e) }
  }
}

module.exports = { ttsService: new TtsService() }
