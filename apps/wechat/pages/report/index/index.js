const { interviewService } = require('../../../services/interviewService')
const { formatDate } = require('../../../utils/format')

const POLLING_INTERVAL_MS = 3000
const MAX_POLLING_COUNT = 20

function getScoreLevel(score) {
  if (score == null) return { label: '待评估', color: '#6B7280', bg: '#F3F4F6', textColor: '#6B7280' }
  if (score >= 80) return { label: '优秀', color: '#059669', bg: '#ECFDF5', textColor: '#059669' }
  if (score >= 60) return { label: '良好', color: '#D97706', bg: '#FFFBEB', textColor: '#D97706' }
  return { label: '待提升', color: '#DC2626', bg: '#FEF2F2', textColor: '#DC2626' }
}

function getDimColor(score) {
  if (score == null) return '#D1D5DB'
  if (score >= 80) return '#10B981'
  if (score >= 60) return '#F59E0B'
  return '#EF4444'
}

function getDimGradient(score) {
  if (score >= 80) return { from: '#10B981', to: '#059669' }
  if (score >= 60) return { from: '#F59E0B', to: '#D97706' }
  return { from: '#EF4444', to: '#DC2626' }
}

const DIM_CFG = [
  { key: 'professional', label: '专业能力' },
  { key: 'logical', label: '逻辑思维' },
  { key: 'communication', label: '沟通表达' },
  { key: 'resilience', label: '抗压能力' },
  { key: 'fit', label: '岗位匹配度' },
]

Page({
  data: {
    pageState: 'loading',
    sessionId: null,
    scoreLevel: null,
    formattedDate: '',
    positionTitle: '',
    dimensions: [],
    strengths: [],
    weaknesses: [],
    questionReviews: [],
    improvementTips: [],
    summary: '',
    totalScore: 0,
    isDegraded: false,
    generatingMessage: '',
    estimatedTime: null,
    errorMessage: '',
    isRegenerating: false,
    expandedQuestions: [],
  },

  _pollingCount: 0,
  _pollingTimer: null,
  _mounted: false,

  onLoad(options) {
    this._mounted = true
    const sid = options.sessionId || options.id
    if (!sid) {
      this.setData({ pageState: 'error', errorMessage: '缺少面试ID' })
      return
    }
    this.setData({ sessionId: sid })
    if (String(sid).startsWith('mock_')) {
      this.setData({ pageState: 'error', errorMessage: '模拟面试暂无报告' })
      return
    }
    this._fetchReport()
  },

  onUnload() {
    this._mounted = false
    this._clearPolling()
  },

  onReady() {
    if (this.data.pageState === 'ready') {
      this._drawRadarChart()
    }
  },

  _clearPolling() {
    if (this._pollingTimer) {
      clearTimeout(this._pollingTimer)
      this._pollingTimer = null
    }
  },

  async _fetchReport() {
    this._clearPolling()
    if (!this._mounted) return
    this.setData({ pageState: 'loading' })
    try {
      const res = await interviewService.getReport(this.data.sessionId)
      if (!this._mounted) return
      const result = res && res.data
      if (!result) {
        this.setData({ pageState: 'error', errorMessage: '报告数据为空' })
        return
      }
      if (result.status === 'generating') {
        this._pollingCount++
        this.setData({
          pageState: 'generating',
          generatingMessage: result.message || 'AI 正在分析面试表现，请稍候...',
          estimatedTime: result.estimated_time || null,
        })
        if (this._pollingCount < MAX_POLLING_COUNT) {
          this._pollingTimer = setTimeout(() => this._fetchReport(), POLLING_INTERVAL_MS)
        } else {
          this.setData({ pageState: 'error', errorMessage: '报告生成超时，可点击"重新生成"重试' })
        }
        return
      }
      this._pollingCount = 0
      this._processReport(result)
    } catch (e) {
      console.error('[Report] 加载失败:', e)
      if (!this._mounted) return
      this.setData({ pageState: 'error', errorMessage: e.errMsg || e.message || '报告加载失败' })
    }
  },

  _processReport(report) {
    const totalScore = report.total_score ?? report.overall_score ?? report.score ?? 0
    const summary = report.summary || report.feedback || ''
    const positionTitle = report.position_title || ''
    const createdAt = report.created_at || ''
    const isDegraded = report.is_degraded === true

    const dimScores = report.dimension_scores || {}
    const dimensions = DIM_CFG.map(cfg => {
      const score = dimScores[cfg.key] ?? 0
      const g = getDimGradient(score)
      return {
        key: cfg.key,
        label: cfg.label,
        score,
        color: getDimColor(score),
        gradFrom: g.from,
        gradTo: g.to,
      }
    })

    const strengths = Array.isArray(report.strengths) ? report.strengths : []
    const weaknesses = Array.isArray(report.weaknesses) ? report.weaknesses : []

    const questionReviews = (report.question_reviews || []).map((q, idx) => ({
      index: idx,
      question_id: q.question_id || idx,
      question_text: q.question_text || '',
      question_type: q.question_type || '综合题',
      user_answer: q.user_answer || '',
      score: q.score ?? 0,
      highlights: q.highlights || [],
      improvements: q.improvements || [],
    }))

    const improvementTips = (report.improvement_tips || []).map((tip, idx) => ({
      index: idx,
      title: tip.title || `建议${idx + 1}`,
      content: tip.content || '',
      practice_method: tip.practice_method || '',
      expected_effect: tip.expected_effect || '',
    }))

    this.setData({
      pageState: 'ready',
      totalScore,
      scoreLevel: getScoreLevel(totalScore),
      formattedDate: formatDate(createdAt),
      positionTitle,
      dimensions,
      strengths,
      weaknesses,
      questionReviews,
      improvementTips,
      summary,
      isDegraded,
    }, () => {
      this._drawRadarChart()
    })
  },

  async onRegenerate() {
    this.setData({ isRegenerating: true })
    try {
      await interviewService.regenerateReport(this.data.sessionId)
      this._pollingCount = 0
      this.setData({
        pageState: 'generating',
        generatingMessage: '已接受请求，报告重新生成中',
        estimatedTime: null,
        isRegenerating: false,
      })
      this._pollingTimer = setTimeout(() => this._fetchReport(), POLLING_INTERVAL_MS)
    } catch (e) {
      console.error('[Report] 重新生成失败:', e)
      this.setData({ isRegenerating: false })
      wx.showToast({ title: '重新生成失败', icon: 'none' })
    }
  },

  onRetry() {
    this._pollingCount = 0
    this._fetchReport()
  },

  toggleQuestion(e) {
    const idx = e.currentTarget.dataset.index
    let arr = [...this.data.expandedQuestions]
    const pos = arr.indexOf(idx)
    if (pos > -1) arr.splice(pos, 1)
    else arr.push(idx)
    this.setData({ expandedQuestions: arr })
  },

  goBack() {
    wx.navigateBack()
  },

  goHistory() {
    wx.navigateTo({ url: '/pages/records/index/index' })
  },

  _drawRadarChart() {
    const dims = this.data.dimensions
    if (!dims || dims.length === 0) return
    wx.nextTick(() => {
      const query = wx.createSelectorQuery()
      query.select('#radarCanvas')
        .fields({ node: true, size: true })
        .exec((res) => {
          if (!res || !res[0] || !res[0].node) return
          const canvas = res[0].node
          const ctx = canvas.getContext('2d')
          const dpr = wx.getSystemInfoSync().pixelRatio
          const w = res[0].width
          const h = res[0].height
          canvas.width = w * dpr
          canvas.height = h * dpr
          ctx.scale(dpr, dpr)

          const cx = w / 2
          const cy = h / 2
          const radius = Math.min(cx, cy) * 0.6
          const count = dims.length
          const angleStep = (Math.PI * 2) / count

          const getPt = (idx, val) => {
            const a = idx * angleStep - Math.PI / 2
            const r = (val / 100) * radius
            return { x: cx + r * Math.cos(a), y: cy + r * Math.sin(a) }
          }
          const getLbPt = (idx) => {
            const a = idx * angleStep - Math.PI / 2
            const r = radius + 34
            return { x: cx + r * Math.cos(a), y: cy + r * Math.sin(a) }
          }

          const levels = 5
          ctx.strokeStyle = '#E5E7EB'
          ctx.lineWidth = 1
          for (let li = 0; li < levels; li++) {
            const lv = ((li + 1) / levels) * 100
            ctx.beginPath()
            for (let i = 0; i <= count; i++) {
              const p = getPt(i % count, lv)
              i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)
            }
            ctx.closePath()
            ctx.stroke()
          }

          for (let i = 0; i < count; i++) {
            const p = getPt(i, 100)
            ctx.beginPath()
            ctx.moveTo(cx, cy)
            ctx.lineTo(p.x, p.y)
            ctx.stroke()
          }

          ctx.beginPath()
          for (let i = 0; i < count; i++) {
            const p = getPt(i, dims[i].score)
            i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)
          }
          ctx.closePath()
          ctx.fillStyle = 'rgba(99, 102, 241, 0.18)'
          ctx.strokeStyle = '#6366F1'
          ctx.lineWidth = 2.5
          ctx.fill()
          ctx.stroke()

          ctx.fillStyle = '#6366F1'
          for (let i = 0; i < count; i++) {
            const p = getPt(i, dims[i].score)
            ctx.beginPath()
            ctx.arc(p.x, p.y, 4, 0, Math.PI * 2)
            ctx.fill()
          }

          ctx.textAlign = 'center'
          ctx.textBaseline = 'middle'
          for (let i = 0; i < count; i++) {
            const p = getLbPt(i)
            const isLeft = p.x < cx - 10
            const isRight = p.x > cx + 10
            ctx.textAlign = isLeft ? 'right' : isRight ? 'left' : 'center'
            ctx.font = '11px sans-serif'
            ctx.fillStyle = '#6B7280'
            ctx.fillText(dims[i].label, p.x, p.y - 6)
            ctx.font = 'bold 12px sans-serif'
            ctx.fillStyle = '#1F2937'
            ctx.fillText(String(dims[i].score), p.x, p.y + 10)
          }
        })
    })
  },
})
