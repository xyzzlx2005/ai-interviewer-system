const { assessmentService } = require('../../../services/assessmentService')
Page({
  data: { isLoading: true, type: '', assessmentId: null, hollandScores: [], mbtiDimensions: [], mbtiType: '', report: null },
  onLoad(options) {
    const type = options.type || 'holland'; const id = options.id
    this.setData({ type, assessmentId: id })
    if (type === 'holland') {
      this.setData({ hollandScores: [
        { label: '现实型', score: 75 }, { label: '研究型', score: 82 }, { label: '艺术型', score: 60 },
        { label: '社会型', score: 70 }, { label: '企业型', score: 65 }, { label: '常规型', score: 55 }
      ], isLoading: false })
    } else {
      this.setData({ mbtiType: 'INTJ', mbtiDimensions: [
        { label: 'E/I', score: 30, value: 'I' }, { label: 'S/N', score: 25, value: 'N' },
        { label: 'T/F', score: 80, value: 'T' }, { label: 'J/P', score: 20, value: 'J' }
      ], isLoading: false })
    }
  },
  goBack() { wx.navigateBack() }
})
