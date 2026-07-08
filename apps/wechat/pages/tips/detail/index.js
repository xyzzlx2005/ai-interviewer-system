const { articleService } = require('../../../services/articleService')
const { formatDate } = require('../../../utils/format')
const { mdToNodes } = require('../../../utils/markdown')

Page({
  data: {
    article: null,
    nodes: [],
    related: [],
    headings: [],
    activeHeading: '',
    isLoading: true,
    liked: false
  },

  onLoad(query) {
    const articleId = query.articleId
    if (articleId) {
      this._loadDetail(articleId)
      this._recordView(articleId)
    } else {
      wx.showToast({ title: '参数错误', icon: 'none' })
      this.setData({ isLoading: false })
    }
  },

  onShareAppMessage() {
    const a = this.data.article
    if (!a) return { title: '面试技巧' }
    return {
      title: a.title,
      path: `/pages/tips/detail/index?articleId=${a.id}`
    }
  },

  async _loadDetail(id) {
    try {
      const res = await articleService.getDetail(id)
      const article = (res && res.data) || null

      let nodes = []
      if (article && article.content_md) {
        nodes = mdToNodes(article.content_md)
      }

      // Normalize tags
      if (article && article.tags) {
        article._tagNames = article.tags.map(t => t.name || t)
      }

      this.setData({
        article,
        nodes,
        headings: (article && article.headings) || [],
        activeHeading: '',
        isLoading: false
      })

      this._loadRelated(id)
    } catch (e) {
      console.error('[TipsDetail] load fail:', e)
      this.setData({ isLoading: false })
    }
  },

  async _recordView(id) {
    try { await articleService.recordView(id) } catch (e) { /* silent */ }
  },

  async _loadRelated(id) {
    try {
      const res = await articleService.getRelated(id)
      const items = (res && res.data && res.data.items) || []
      this.setData({ related: items.map(a => ({
        ...a,
        _tagNames: (a.tags || []).map(t => t.name || t).slice(0, 2)
      })) })
    } catch (e) { /* silent */ }
  },

  onHeadingTap(e) {
    const anchor = e.currentTarget.dataset.anchor
    const query = wx.createSelectorQuery()
    query.select(`#h-${anchor}`).boundingClientRect(rect => {
      if (rect) wx.pageScrollTo({ scrollTop: rect.top + rect.top - 100, duration: 300 })
    }).exec()
  },

  onRelatedTap(e) {
    const id = e.currentTarget.dataset.id
    wx.navigateTo({ url: `/pages/tips/detail/index?articleId=${id}` })
  },

  onLikeTap() {
    if (this.data.liked) {
      wx.showToast({ title: '已取消点赞', icon: 'none' })
      this.setData({ liked: false })
    } else {
      wx.showToast({ title: '点赞成功', icon: 'success' })
      this.setData({ liked: true })
    }
  },

  formatDate
})
