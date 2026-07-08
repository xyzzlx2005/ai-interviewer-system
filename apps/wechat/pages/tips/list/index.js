const { articleService } = require('../../../services/articleService')
const { formatDate } = require('../../../utils/format')

Page({
  data: {
    articles: [],
    isLoading: true,
    isLoadingMore: false,
    hasMore: true,
    page: 1,
    pageSize: 10,
    categoryId: '',
    tag: ''
  },

  onLoad(query) {
    const categoryId = query.categoryId || ''
    const tag = query.tag || ''
    wx.setNavigationBarTitle({ title: tag ? `标签: ${tag}` : categoryId ? '分类文章' : '文章列表' })
    this.setData({ categoryId, tag })
    this._loadArticles(1, true)
  },

  onPullDownRefresh() {
    this._loadArticles(1, true, () => wx.stopPullDownRefresh())
  },

  onReachBottom() {
    if (this.data.hasMore && !this.data.isLoadingMore) {
      this._loadArticles(this.data.page + 1, false)
    }
  },

  async _loadArticles(page, replace, callback) {
    const isLoadingMore = !replace
    if (isLoadingMore) this.setData({ isLoadingMore: true })
    else this.setData({ isLoading: true })

    try {
      const params = { page, page_size: this.data.pageSize }
      if (this.data.categoryId) params.category_id = this.data.categoryId

      const res = await articleService.getArticles(params)
      const items = this._normalizeArticles((res && res.data && res.data.items) || [])

      this.setData({
        articles: replace ? items : this.data.articles.concat(items),
        page,
        hasMore: items.length >= this.data.pageSize,
        isLoading: false,
        isLoadingMore: false
      })
    } catch (e) {
      this.setData({ isLoading: false, isLoadingMore: false, hasMore: false })
    }

    if (callback) callback()
  },

  _normalizeArticles(list) {
    return list.map(a => ({
      ...a,
      _tagNames: (a.tags || []).map(t => t.name || t).slice(0, 3)
    }))
  },

  onArticleTap(e) {
    const id = e.currentTarget.dataset.id
    wx.navigateTo({ url: `/pages/tips/detail/index?articleId=${id}` })
  },

  formatDate
})
