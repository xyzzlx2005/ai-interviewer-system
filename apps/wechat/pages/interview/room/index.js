const { interviewService } = require('../../../services/interviewService')
const { ttsService } = require('../../../services/ttsService')
const { formatDuration } = require('../../../utils/format')
const { safeMdToNodes } = require('../../../utils/markdown')
const { MOCK } = require('../../../config/mock')
const { API_HOST } = require('../../../config/api')

const THINKING_TIMEOUT_MS = 15000

function getScoreLevel(score) {
  if (score == null) return { label: '未评分', variant: 'default', color: '#6B7280', bg: '#F3F4F6' }
  if (score >= 80) return { label: '优秀', variant: 'success', color: '#059669', bg: '#ECFDF5' }
  if (score >= 60) return { label: '良好', variant: 'warning', color: '#D97706', bg: '#FFFBEB' }
  return { label: '待提升', variant: 'destructive', color: '#DC2626', bg: '#FEF2F2' }
}

Page({
  data: {
    pageStatus: 'loading', positionId: null, positionTitle: '', pressureLevel: 'L2',
    sessionId: null, interviewStatus: 'idle', messages: [], currentQuestionIndex: 0,
    totalQuestions: 8, progressPercent: 0, currentVolume: 0, timeElapsed: 0, timeDisplay: '00:00',
    scrollToId: '', currentQuestionId: null, currentScore: null,
    finalScore: null, feedback: '', dimensionScores: null, scoreLevel: null,
    messageIdCounter: 0, isMockMode: false, isNetConnected: true, showResult: false,
    _pendingAnswer: ''
  },

  onLoad(options) {
    const { positionId, positionTitle, pressureLevel, sessionId } = options
    this.setData({ positionId: parseInt(positionId), positionTitle: decodeURIComponent(positionTitle || '模拟面试'), pressureLevel: pressureLevel || 'L2' })
    wx.setNavigationBarTitle({ title: decodeURIComponent(positionTitle || '模拟面试') })
    this._initAudio()
    if (sessionId) this._resumeInterview(sessionId)
    else this._startInterview()
    this._listenNetwork()
  },

  onUnload() { this._cleanup() },
  onHide() { if (this._audioContext) this._audioContext.pause() },

  _listenNetwork() {
    wx.onNetworkStatusChange(res => {
      this.setData({ isNetConnected: res.isConnected })
      if (!res.isConnected) wx.showToast({ title: '网络已断开，请检查连接', icon: 'none', duration: 3000 })
    })
  },

  _initAudio() {
    this._audioContext = wx.createInnerAudioContext()
    this._audioContext.onEnded(() => this._onTTSEnded())
    this._audioContext.onError(() => this._onTTSEnded())
  },

  async _startInterview() {
    wx.showLoading({ title: '准备面试...' })
    try {
      const res = await interviewService.createSession(this.data.positionId, this.data.pressureLevel)
      const session = res && res.data
      if (session && session.session_id) this.setData({ sessionId: String(session.session_id) })
      wx.hideLoading(); this.setData({ pageStatus: 'interviewing' }); this._startTimer()
      const firstQ = session && session.current_question
      if (firstQ && firstQ.question_text) {
        this._addInterviewerMessage(firstQ.question_text, 'question', { parsedContent: safeMdToNodes(firstQ.question_text) })
        this.setData({ currentQuestionId: firstQ.question_id, totalQuestions: session.total_questions || 8 })
        this._speakText(firstQ.question_text)
      } else throw new Error('无首题')
    } catch (e) {
      wx.hideLoading(); console.error('[Interview] 创建失败:', e); this._startMockInterview()
    }
  },

  _startMockInterview() {
    this.setData({ pageStatus: 'interviewing', sessionId: 'mock_' + Date.now(), interviewStatus: 'thinking', isMockMode: true, totalQuestions: MOCK.questions.length })
    this._startTimer()
    setTimeout(() => {
      const q = '你好！欢迎参加今天的模拟面试。首先，请做一下自我介绍。'
      this._addInterviewerMessage(q, 'question', { parsedContent: safeMdToNodes(q) })
      this._speakText(q)
    }, 1500)
  },

  async _resumeInterview(sessionId) {
    wx.showLoading({ title: '恢复面试...' })
    try {
      const res = await interviewService.getSession(sessionId); wx.hideLoading()
      const session = res && res.data
      if (!session || session.status !== '进行中') { wx.showToast({ title: '该面试已结束或不存在', icon: 'none' }); setTimeout(() => wx.navigateBack(), 1500); return }
      this.setData({ sessionId: String(session.id || sessionId), positionTitle: session.position_title || this.data.positionTitle, pageStatus: 'interviewing', totalQuestions: 8 })
      const logs = session.dialogue_logs || []; let msgId = 0; const messages = []
      logs.forEach(log => {
        if (log.question_text) messages.push({ id: ++msgId, role: 'interviewer', type: 'question', content: log.question_text, parsedContent: safeMdToNodes(log.question_text), score: log.score, is_follow_up: log.is_follow_up })
        if (log.answer) messages.push({ id: ++msgId, role: 'candidate', content: log.answer })
      })
      this.setData({ messageIdCounter: msgId, messages, currentQuestionIndex: messages.filter(m => m.role === 'interviewer').length, currentScore: session.current_score })
      if (session.current_question && session.current_question.question_text) {
        this.setData({ currentQuestionId: session.current_question.question_id })
        this._addInterviewerMessage(session.current_question.question_text, 'question', { parsedContent: safeMdToNodes(session.current_question.question_text) })
        this._speakText(session.current_question.question_text)
      }
      this._startTimer()
    } catch (e) {
      wx.hideLoading(); console.error('[Interview] 恢复失败:', e)
      wx.showToast({ title: '恢复面试失败，重新开始', icon: 'none' }); this._startInterview()
    }
  },

  async _submitAndNext(answer) {
    const { sessionId, currentQuestionId } = this.data
    this._stopTTS()
    this.setData({ interviewStatus: 'thinking' })
    if (!sessionId || String(sessionId).startsWith('mock_')) return this._mockSubmitAndNext(answer)
    this._clearThinkingTimeout()
    this._thinkingTimer = setTimeout(() => { wx.showToast({ title: 'AI 思考超时，请重新作答', icon: 'none' }); this.setData({ interviewStatus: 'listening' }) }, THINKING_TIMEOUT_MS)
    try {
      const res = await interviewService.nextQuestion(sessionId, currentQuestionId, answer)
      this._clearThinkingTimeout()
      const result = res && res.data
      if (result && result.current_score != null) { this._updateLastInterviewerScore(result.current_score); this.setData({ currentScore: result.current_score }) }
      if (result && result.is_finished) { setTimeout(() => this._endInterview(), 800); return }
      const nextQ = result && result.next_question
      if (nextQ && nextQ.question_text) {
        const extra = { parsedContent: safeMdToNodes(nextQ.question_text) }
        if (result.is_follow_up) extra.is_follow_up = true
        this._addInterviewerMessage(nextQ.question_text, 'question', extra)
        this.setData({ currentQuestionId: nextQ.question_id, currentQuestionIndex: this.data.currentQuestionIndex + 1, progressPercent: Math.min(100, ((this.data.currentQuestionIndex + 1) / this.data.totalQuestions) * 100) })
        this._speakText(nextQ.question_text)
      } else { this._endInterview() }
      if (result && result.degraded) wx.showToast({ title: 'AI 正在思考中，已切换至普通出题模式', icon: 'none', duration: 2000 })
    } catch (e) {
      this._clearThinkingTimeout(); console.error('[Interview] nextQuestion 失败:', e)
      wx.showToast({ title: 'AI 正在思考中，已切换至普通出题模式', icon: 'none', duration: 2000 })
      this._mockSubmitAndNext(answer)
    }
  },

  _clearThinkingTimeout() { if (this._thinkingTimer) { clearTimeout(this._thinkingTimer); this._thinkingTimer = null } },

  _mockSubmitAndNext(answer) {
    this._updateLastInterviewerScore(Math.floor(Math.random() * 30 + 60))
    const idx = this.data.currentQuestionIndex; const total = this.data.totalQuestions
    this.setData({ currentQuestionIndex: idx + 1, progressPercent: Math.min(100, ((idx + 1) / total) * 100) })
    setTimeout(() => {
      if (idx + 1 >= total || idx >= MOCK.questions.length) this._endInterview()
      else { const q = MOCK.questions[idx]; this._addInterviewerMessage(q, 'question', { parsedContent: safeMdToNodes(q) }); this._speakText(q) }
    }, 1500)
  },

  _updateLastInterviewerScore(score) {
    const msgs = [...this.data.messages]
    for (let i = msgs.length - 1; i >= 0; i--) { if (msgs[i].role === 'interviewer') { msgs[i] = { ...msgs[i], score }; break } }
    this.setData({ messages: msgs })
  },

  async _speakText(text) {
    this._stopTTS()
    this.setData({ interviewStatus: 'speaking' })
    // TTS 安全超时：30 秒后自动切回 listening，防止状态卡死
    this._ttsSafetyTimer = setTimeout(() => {
      if (this.data.interviewStatus === 'speaking') {
        console.warn('[Interview] TTS 安全超时，强制切换至 listening')
        this._onTTSEnded()
      }
    }, 30000)
    try {
      const res = await ttsService.generate(text)
      const url = res && res.data && res.data.audio_url
      if (url && this._audioContext) { this._audioContext.src = API_HOST + url; this._audioContext.play(); this._simulateVolume() }
      else { setTimeout(() => this._onTTSEnded(), 2000) }
    } catch (e) { setTimeout(() => this._onTTSEnded(), 1500) }
  },

  _stopTTS() {
    if (this._ttsSafetyTimer) { clearTimeout(this._ttsSafetyTimer); this._ttsSafetyTimer = null }
    if (this._audioContext) { try { this._audioContext.stop() } catch (e) {} }; this.setData({ currentVolume: 0 })
  },

  _simulateVolume() {
    let f = 0; const iv = setInterval(() => {
      if (this.data.interviewStatus !== 'speaking') { clearInterval(iv); this.setData({ currentVolume: 0 }); return }
      this.setData({ currentVolume: Math.min(100, Math.max(0, 30 + Math.sin(f * 0.3) * 20 + Math.random() * 30)) }); f++
    }, 100)
  },

  _onTTSEnded() {
    this.setData({ interviewStatus: 'listening', currentVolume: 0 })
    // TTS 结束后，如有暂存的回答自动提交
    if (this.data._pendingAnswer) {
      const a = this.data._pendingAnswer
      this.setData({ _pendingAnswer: '' })
      this._addCandidateMessage(a)
      this._submitAndNext(a)
    }
  },

  _addInterviewerMessage(content, type = 'text', extra = {}) {
    const id = ++this.data.messageIdCounter
    this.setData({ messages: [...this.data.messages, { id, role: 'interviewer', type, content, ...extra }], scrollToId: `msg-${id}` })
  },

  _addCandidateMessage(content) {
    const id = ++this.data.messageIdCounter
    this.setData({ messages: [...this.data.messages, { id, role: 'candidate', content }], scrollToId: `msg-${id}` })
  },

  onSendMessage(e) { if (e.detail.text && e.detail.text.trim()) this._submitAnswer(e.detail.text) },
  onVoiceRecognized(e) { if (e.detail.text && e.detail.text.trim()) this._submitAnswer(e.detail.text) },

  _submitAnswer(answer) {
    if (!answer || !answer.trim()) return
    if (this.data.interviewStatus === 'listening') {
      this._addCandidateMessage(answer); this._submitAndNext(answer)
    } else if (this.data.interviewStatus === 'speaking') {
      // AI 正在说话，暂存回答等待 TTS 结束后自动提交
      this.setData({ _pendingAnswer: answer })
      wx.showToast({ title: '请稍候，AI 正在说话...', icon: 'none', duration: 1500 })
    }
    // thinking/ended 状态下忽略
  },

  async _endInterview() {
    this.setData({ interviewStatus: 'ended' }); this._stopTTS(); this._stopTimer(); this._clearThinkingTimeout()
    let finalScore = null, feedback = '', dimensionScores = null
    if (this.data.sessionId && !this.data.sessionId.startsWith('mock_')) {
      try { const res = await interviewService.endSession(this.data.sessionId); const d = res && res.data; if (d) { finalScore = d.final_score; feedback = d.feedback; dimensionScores = d.dimension_scores } } catch (e) { console.warn('[Interview] endSession:', e) }
    }
    this.setData({ pageStatus: 'result', showResult: true, finalScore, feedback, dimensionScores, scoreLevel: getScoreLevel(finalScore) })
  },

  confirmEnd() {
    wx.showActionSheet({
      itemList: ['确认结束面试', '暂存稍后继续'],
      success: (res) => {
        if (res.tapIndex === 0) this._endInterview()
        else if (res.tapIndex === 1) { wx.showToast({ title: '面试已暂存，可随时继续', icon: 'success' }); setTimeout(() => wx.navigateBack(), 1000) }
      }
    })
  },

  showCandidateQuestion() {
    wx.showModal({ title: '反问面试官', editable: true, content: '', placeholderText: '输入你想问面试官的问题...',
      success: async (r) => {
        if (r.confirm && r.content.trim()) {
          const q = r.content.trim(); this._addCandidateMessage(q); this.setData({ interviewStatus: 'thinking' })
          if (this.data.sessionId && !this.data.sessionId.startsWith('mock_')) {
            try { const res = await interviewService.candidateQuestion(this.data.sessionId, q); const d = res && res.data; const a = (d && d.answer) || '感谢你的提问。'; this._addInterviewerMessage(a, 'text', { parsedContent: safeMdToNodes(a) }); this._speakText(a); return } catch (e) { console.warn(e) }
          }
          setTimeout(() => { this._addInterviewerMessage('感谢你的提问，这是一个很好的问题。我们会在评估环节给予反馈。', 'text', { parsedContent: safeMdToNodes('感谢你的提问，这是一个很好的问题。我们会在评估环节给予反馈。') }); this.setData({ interviewStatus: 'listening' }) }, 2000)
        }
      }
    })
  },

  showHint() { wx.showModal({ title: '答题提示', content: '建议使用 STAR 法则回答：\nS - 情境（Situation）\nT - 任务（Task）\nA - 行动（Action）\nR - 结果（Result）', showCancel: false }) },

  onAvatarTap() {
    if (this.data.interviewStatus === 'listening') {
      const last = [...this.data.messages].reverse().find(m => m.role === 'interviewer' && m.type === 'question')
      if (last) this._speakText(last.content)
    }
  },

  onModeChange(e) { console.log('[Interview] 模式切换:', e.detail.mode) },
  viewReport() { wx.navigateTo({ url: `/pages/report/index/index?sessionId=${this.data.sessionId}` }) },
  goBack() { wx.navigateBack() },

  _startTimer() {
    this._timerInterval = setInterval(() => { const t = this.data.timeElapsed + 1; this.setData({ timeElapsed: t, timeDisplay: formatDuration(t) }) }, 1000)
  },

  _stopTimer() { if (this._timerInterval) { clearInterval(this._timerInterval); this._timerInterval = null } },

  _cleanup() {
    this._stopTimer(); this._clearThinkingTimeout(); this._stopTTS()
    if (this._ttsSafetyTimer) { clearTimeout(this._ttsSafetyTimer); this._ttsSafetyTimer = null }
    if (this._audioContext) { this._audioContext.destroy(); this._audioContext = null }
  }
})
