const { assessmentService } = require('../../../services/assessmentService')
Page({
  data: { isLoading: true, type: '', assessmentId: null, questions: [], currentIndex: 0, selectedAnswers: [], answering: [] },
  onLoad(options) {
    this.setData({ type: options.type || 'holland' })
    const mockQuestions = this._getMockQuestions(options.type || 'holland')
    this.setData({ questions: mockQuestions, selectedAnswers: new Array(mockQuestions.length).fill(''), isLoading: false })
  },
  selectOption(e) {
    const qi = parseInt(e.currentTarget.dataset.q); const opt = e.currentTarget.dataset.opt
    const answers = [...this.data.selectedAnswers]; answers[qi] = opt
    this.setData({ selectedAnswers: answers })
  },
  prevQuestion() { if (this.data.currentIndex > 0) this.setData({ currentIndex: this.data.currentIndex - 1 }) },
  nextQuestion() {
    if (this.data.currentIndex < this.data.questions.length - 1) { this.setData({ currentIndex: this.data.currentIndex + 1 }) }
    else { this.submitAssessment() }
  },
  submitAssessment() {
    wx.showModal({ title: '确认提交', content: '确定要提交测评答案吗？', success: async (r) => {
      if (r.confirm) {
        wx.showLoading({ title: '提交中...' })
        try { wx.hideLoading(); wx.showToast({ title: '提交成功', icon: 'success' }); wx.navigateTo({ url: `/pages/assessment/result/index?type=${this.data.type}` }) }
        catch (e) { wx.hideLoading(); wx.showToast({ title: '提交失败', icon: 'none' }) }
      }
    }})
  },
  _getMockQuestions(type) {
    if (type === 'holland') return this._generateHollandQuestions()
    return this._generateMbtiQuestions()
  },
  _generateHollandQuestions() {
    const dims = ['现实型', '研究型', '艺术型', '社会型', '企业型', '常规型']
    const questions = []
    dims.forEach((dim, di) => {
      for (let i = 0; i < 10; i++) {
        questions.push({ question: `我_${dim}：${['喜欢动手操作','喜欢观察分析','有创造力','乐于助人','有领导力','有条理'][di]}相关活动`, options: ['非常不同意', '不同意', '一般', '同意', '非常同意'] })
      }
    })
    return questions
  },
  _generateMbtiQuestions() {
    return [
      { question: '在社交场合中，你更喜欢？', options: ['与很多人交流', '与少数人深入交流'] },
      { question: '你更关注？', options: ['具体细节和事实', '整体概念和可能性'] },
      { question: '做决定时，你更依赖？', options: ['逻辑分析', '个人感受'] },
      { question: '你更喜欢？', options: ['按计划行事', '灵活应变'] },
      { question: '你更倾向于？', options: ['先说话后思考', '先思考后说话'] },
      { question: '你更擅长？', options: ['关注当下', '展望未来'] },
      { question: '你更看重？', options: ['公平公正', '和谐共处'] },
      { question: '你更喜欢？', options: ['整洁有序', '随性自然'] },
      { question: '你的精力来源是？', options: ['与人互动', '独处思考'] },
      { question: '你更相信？', options: ['亲身经验', '直觉判断'] },
    ]
  }
})
