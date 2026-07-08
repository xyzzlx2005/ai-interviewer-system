const { articleService } = require('../../../services/articleService')
const { formatDate } = require('../../../utils/format')

Page({
  data: {
    categories: [],
    tags: [],
    featured: [],
    articles: [],
    isLoading: true
  },

  onShow() {
    this._loadAll()
  },

  async _loadAll() {
    this.setData({ isLoading: true })
    try {
      const [catRes, tagRes, featRes, artRes] = await Promise.all([
        articleService.getCategories(),
        articleService.getTags(),
        articleService.getArticles({ is_featured: true, page_size: 4 }),
        articleService.getArticles({ page_size: 6 })
      ])
      this.setData({
        categories: (catRes && catRes.data) || [],
        tags: (tagRes && tagRes.data) || [],
        featured: this._normalizeArticles((featRes && featRes.data && featRes.data.items) || []),
        articles: this._normalizeArticles((artRes && artRes.data && artRes.data.items) || []),
        isLoading: false
      })
    } catch (e) {
      console.error('[TipsHome] load fail:', e)
      this.setData({ isLoading: false })
    }
  },

  _normalizeArticles(list) {
    return list.map(a => ({
      ...a,
      _tagNames: (a.tags || []).map(t => t.name || t).slice(0, 3)
    }))
  },

  onSearchTap() {
    wx.navigateTo({ url: '/pages/tips/search/index' })
  },

  onCategoryTap(e) {
    const id = e.currentTarget.dataset.id
    wx.navigateTo({ url: `/pages/tips/list/index?categoryId=${id}` })
  },

  onSubCategoryTap(e) {
    const id = e.currentTarget.dataset.id
    wx.navigateTo({ url: `/pages/tips/list/index?categoryId=${id}` })
  },

  onTagTap(e) {
    const tag = e.currentTarget.dataset.tag
    wx.navigateTo({ url: `/pages/tips/list/index?tag=${encodeURIComponent(tag)}` })
  },

  onArticleTap(e) {
    const id = e.currentTarget.dataset.id
    wx.navigateTo({ url: `/pages/tips/detail/index?articleId=${id}` })
  },

  formatDate
})
