const { interviewService } = require('../../../services/interviewService')

function getScoreLevel(score) {
  if (score == null) return { label: '待评估', cls: 'none' }
  if (score >= 80) return { label: '优秀', cls: 'excellent' }
  if (score >= 60) return { label: '良好', cls: 'good' }
  return { label: '待提升', cls: 'poor' }
}

const DIMENSION_LABELS = {
  professional: '专业能力',
  logical: '逻辑思维',
  communication: '沟通表达',
  resilience: '抗压能力',
  fit: '文化匹配'
}

Page({
  data: { isLoading: true, session: null, dimensionScores: [] },

  onLoad(query) {
    const sessionId = query.sessionId
    if (sessionId) {
      this.setData({ sessionId })
      this._load(sessionId)
    } else {
      this.setData({ isLoading: false })
    }
  },

  async _load(sessionId) {
    this.setData({ isLoading: true })
    try {
      const res = await interviewService.getSession(sessionId)
      const session = res.data || res
      const dimScores = []
      if (session.dimension_scores) {
        for (const [key, score] of Object.entries(session.dimension_scores)) {
          dimScores.push({ name: key, label: DIMENSION_LABELS[key] || key, score })
        }
      }
      this.setData({ session, dimensionScores: dimScores, isLoading: false })
    } catch (e) {
      wx.showToast({ title: '加载失败', icon: 'none' })
      this.setData({ isLoading: false })
    }
  },

  continueInterview() {
    const s = this.data.session
    wx.navigateTo({
      url: `/pages/interview/room/index?sessionId=${s.id}&positionId=${s.position_id || ''}`
    })
  },

  viewReport() {
    wx.navigateTo({
      url: `/pages/report/index/index?sessionId=${this.data.sessionId}`
    })
  },

  getScoreLevel,
})
