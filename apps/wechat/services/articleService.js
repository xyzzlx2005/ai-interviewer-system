const { BaseService } = require('./api')

class ArticleService extends BaseService {
  async getCategories() {
    try { return await this.request.get('/articles/categories') }
    catch (e) { return this._handleError(e) }
  }
  async getTags() {
    try { return await this.request.get('/articles/tags') }
    catch (e) { return this._handleError(e) }
  }
  async getArticles(params = {}) {
    try { return await this.request.get('/articles', params) }
    catch (e) { return this._handleError(e) }
  }
  async search(params) {
    try { return await this.request.get('/articles/search', params) }
    catch (e) { return this._handleError(e) }
  }
  async getDetail(id) {
    try { return await this.request.get(`/articles/${id}`) }
    catch (e) { return this._handleError(e) }
  }
  async getRelated(id) {
    try { return await this.request.get(`/articles/${id}/related`) }
    catch (e) { return this._handleError(e) }
  }
  async recordView(id) {
    try { return await this.request.post(`/articles/${id}/view`) }
    catch (e) { /* silent */ }
  }
}

module.exports = { articleService: new ArticleService() }
