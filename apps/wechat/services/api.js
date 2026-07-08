const { request } = require('../utils/request')

class BaseService {
  constructor() {
    this.request = request
  }

  _handleError(error) {
    console.error(`[${this.constructor.name}] Error:`, error)
    throw error
  }
}

module.exports = { BaseService }
