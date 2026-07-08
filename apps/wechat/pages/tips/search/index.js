const { articleService } = require('../../../services/articleService')
const { formatDate } = require('../../../utils/format')

Page({
  data: {
    keyword: '',
    results: [],
    total: 0,
    isLoading: false,
    hasMore: true,
    page: 1,
    pageSize: 10,
    showClear: false,
    hasSearched: false
  },

  onLoad() {
    this._searchTimer = null
  },

  onUnload() {
    if (this._searchTimer) { clearTimeout(this._searchTimer); this._searchTimer = null }
  },

  onKeywordInput(e) {
    const keyword = e.detail.value
    this.setData({ keyword, showClear: keyword.length > 0 })
    if (this._searchTimer) clearTimeout(this._searchTimer)
    if (keyword.trim()) {
      this._searchTimer = setTimeout(() => this._doSearch(1, true), 500)
    } else {
      this.setData({ results: [], total: 0, hasMore: true, page: 1, hasSearched: false })
    }
  },

  onClear() {
    this.setData({ keyword: '', results: [], total: 0, showClear: false, hasMore: true, page: 1, hasSearched: false })
  },

  onReachBottom() {
    if (this.data.hasMore && !this.data.isLoading && this.data.keyword.trim()) {
      this._doSearch(this.data.page + 1, false)
    }
  },

  async _doSearch(page, replace) {
    this.setData({ isLoading: true })
    try {
      const res = await articleService.search({ keyword: this.data.keyword.trim(), page, page_size: this.data.pageSize })
      const data = res && res.data
      const items = this._normalizeResults((data && data.items) || [])
      this.setData({
        results: replace ? items : this.data.results.concat(items),
        total: data && data.total != null ? data.total : this.data.total,
        page,
        hasMore: items.length >= this.data.pageSize,
        isLoading: false,
        hasSearched: true
      })
    } catch (e) {
      this.setData({ isLoading: false, hasMore: false, hasSearched: true })
    }
  },

  _normalizeResults(list) {
    return list.map(a => ({
      ...a,
      _tagNames: (a.tags || []).map(t => t.name || t).slice(0, 3)
    }))
  },

  onResultTap(e) {
    const id = e.currentTarget.dataset.id
    wx.navigateTo({ url: `/pages/tips/detail/index?articleId=${id}` })
  },

  formatDate
})
