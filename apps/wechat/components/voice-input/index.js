const { interviewService } = require('../../services/interviewService')
const MAX_ASR_RETRIES = 2
const ASR_RETRY_DELAY = 500

function isDevTools() {
  try { return wx.getSystemInfoSync().platform === 'devtools' } catch (e) { return false }
}

Component({
  properties: {
    placeholder: { type: String, value: '输入你的回答...' },
    disabled: { type: Boolean, value: false }
  },

  data: {
    // 输入模式: 'text' | 'voice'
    inputMode: 'text',
    // 语音状态: 'idle' | 'recording' | 'recognizing' | 'error'
    voiceStatus: 'idle',
    // 文本内容
    textValue: '',
    // 录音时长（秒）
    duration: 0,
    durationText: '0"',
    // ASR 功能是否不可用
    asrDisabled: false,
    // 是否降级（录音不可用时的文本提示）
    useFallback: false,
    // 开发者工具标记
    isDevTools: false,
    // 音量电平（0-100，模拟波形用）
    volumeLevel: 0,
    // 波形动画数组（32个条的高度 0-1）
    waveform: new Array(16).fill(0),
    // 错误消息
    errorMessage: '',
  },

  lifetimes: {
    attached() {
      this.recorderManager = null
      this._asrRetryCount = 0
      this._asrFailCount = 0
      this._volumeTimer = null
      this._waveformInterval = null
      this._pendingText = ''
      this._inputTimer = null

      const devtools = isDevTools()
      this.setData({
        // 开发者工具中不禁用语音标签，让用户可点击查看提示
        asrDisabled: false,
        useFallback: devtools,
        isDevTools: devtools
      })
      if (!devtools) this._initRecorder()
    },
    detached() { this._cleanup() }
  },

  methods: {
    // ========== 初始化 ==========
    _initRecorder() {
      try {
        this.recorderManager = wx.getRecorderManager()
      } catch (e) {
        this.setData({ asrDisabled: true, useFallback: true })
        return
      }
      this.recorderManager.onStart(() => {
        console.log('[VoiceInput] 开始录音')
        this.setData({ voiceStatus: 'recording', errorMessage: '' })
        this._startVolumeSimulation()
        this._startDuration()
      })
      this.recorderManager.onStop(async (res) => {
        this._stopDuration()
        this._stopVolumeSimulation()
        if (res.duration < 800) {
          wx.showToast({ title: '录音时间太短', icon: 'none' })
          this.setData({ voiceStatus: 'idle' })
          return
        }
        this.setData({ voiceStatus: 'recognizing' })
        await this._uploadAndRecognize(res.tempFilePath)
      })
      this.recorderManager.onError((err) => {
        console.error('[VoiceInput] 录音错误', err)
        this._stopDuration()
        this._stopVolumeSimulation()
        this.setData({ voiceStatus: 'error', errorMessage: '录音失败，请重试' })
      })
    },

    // ========== 音量波形模拟 ==========
    _startVolumeSimulation() {
      // 模拟真实录音时的音量波动
      let phase = 0
      this._waveformInterval = setInterval(() => {
        phase += 0.15
        const baseLevel = 30 + Math.sin(phase) * 15 + Math.random() * 25
        const level = Math.min(100, Math.max(5, baseLevel))
        // 更新波形数组（跑马灯效果）
        const waveform = [...this.data.waveform]
        waveform.shift()
        waveform.push(level / 100)
        this.setData({ volumeLevel: Math.round(level), waveform })
      }, 80)
    },
    _stopVolumeSimulation() {
      if (this._waveformInterval) {
        clearInterval(this._waveformInterval)
        this._waveformInterval = null
      }
      this.setData({ volumeLevel: 0, waveform: new Array(16).fill(0) })
    },

    // ========== 录音时长 ==========
    _startDuration() {
      let d = 0
      this._durationTimer = setInterval(() => {
        d++
        this.setData({ duration: d, durationText: `${d}"` })
      }, 1000)
    },
    _stopDuration() {
      if (this._durationTimer) {
        clearInterval(this._durationTimer)
        this._durationTimer = null
      }
    },

    // ========== ASR 上传识别 ==========
    async _uploadAndRecognize(filePath) {
      wx.showLoading({ title: '识别中...', mask: true })
      try {
        const data = await interviewService.uploadAudio(filePath)
        wx.hideLoading()

        const text = data && data.text
        const confidence = data && data.confidence != null ? data.confidence : 0

        // 置信度检查（< 0.5 视为未识别到有效语音）
        if (!text || !text.trim() || confidence < 0.5) {
          this._asrFailCount++
          if (this._asrFailCount >= 3) {
            this.setData({ voiceStatus: 'error', errorMessage: '语音多次识别失败，建议使用文字输入' })
            wx.showToast({ title: '语音多次识别失败，建议使用文字输入', icon: 'none', duration: 3000 })
          } else {
            wx.showToast({ title: `未识别到有效语音，请重试 (${this._asrFailCount}/3)`, icon: 'none' })
            this.setData({ voiceStatus: 'idle' })
          }
          return
        }

        // 识别成功：重置失败计数
        this._asrFailCount = 0
        this._asrRetryCount = 0

        // 自动提交识别的文本（参考 Web 端行为）
        this.triggerEvent('recognized', { text: text.trim() })
        wx.showToast({ title: '识别完成', icon: 'success', duration: 1000 })
        this.setData({ voiceStatus: 'idle' })
      } catch (e) {
        wx.hideLoading()
        console.warn('[VoiceInput] ASR 请求失败:', e && e.message)
        this._retryOrFail(filePath)
      }
    },

    _onAsrFailed() {
      this.setData({
        inputMode: 'text',
        voiceStatus: 'error',
        errorMessage: '语音识别暂不可用，已切换至文字输入'
      })
      this.triggerEvent('modechange', { mode: 'text' })
      wx.showToast({ title: '语音识别暂不可用，已切换至文字输入', icon: 'none', duration: 2000 })
    },

    _retryOrFail(filePath) {
      this._asrRetryCount++
      if (this._asrRetryCount <= MAX_ASR_RETRIES) {
        wx.showToast({
          title: `识别失败，重试中 (${this._asrRetryCount}/${MAX_ASR_RETRIES})`,
          icon: 'none',
          duration: 1000
        })
        setTimeout(() => this._uploadAndRecognize(filePath), ASR_RETRY_DELAY)
      } else {
        this._asrRetryCount = 0
        this._onAsrFailed()
      }
    },

    // ========== 录音控制 ==========
    startRecord() {
      if (this.properties.disabled) return
      if (this.data.asrDisabled) {
        this._onAsrFailed()
        return
      }

      // 开发者工具：模拟语音输入（RecorderManager 无法在 DevTools 中录制真实音频）
      if (this.data.isDevTools) {
        this._simulateVoiceInDevTools()
        return
      }

      if (!this.recorderManager) {
        this._useFallback()
        return
      }

      // 请求录音权限
      wx.authorize({
        scope: 'scope.record',
        success: () => {
          try {
            this.recorderManager.start({
              duration: 60000,
              sampleRate: 16000,
              numberOfChannels: 1,
              encodeBitRate: 48000,
              format: 'mp3'
            })
            this.setData({ duration: 0, errorMessage: '' })
          } catch (e) {
            this._useFallback()
          }
        },
        fail: () => {
          wx.showModal({
            title: '需要录音权限',
            content: '请在设置中开启录音权限以使用语音输入，或使用文字输入。',
            showCancel: true,
            cancelText: '使用文字',
            confirmText: '去设置',
            success: (r) => { if (r.confirm) wx.openSetting() }
          })
        }
      })
    },

    stopRecord() {
      if (this.data.voiceStatus !== 'recording' || !this.recorderManager) return
      this.recorderManager.stop()
    },

    // ========== DevTools 语音模拟 ==========
    _simulateVoiceInDevTools() {
      this.setData({ voiceStatus: 'recording', duration: 0, durationText: '0"' })
      // 模拟录音 1.5 秒后自动"识别"
      setTimeout(() => {
        this.setData({ voiceStatus: 'recognizing' })
        wx.showModal({
          title: '模拟语音输入',
          content: '开发者工具不支持真机录音，请在此输入你要说的回答内容：',
          confirmText: '模拟回答',
          cancelText: '取消',
          editable: true,
          placeholderText: '输入你的回答...',
          success: (r) => {
            if (r.confirm && r.content && r.content.trim()) {
              // 直接使用用户输入作为 ASR 结果（跳过实际 API 调用）
              this.setData({ voiceStatus: 'idle', duration: 0, durationText: '0"' })
              this.triggerEvent('recognized', { text: r.content.trim() })
              wx.showToast({ title: '模拟识别完成', icon: 'success', duration: 1000 })
            } else {
              this.setData({ voiceStatus: 'idle', duration: 0, durationText: '0"' })
            }
          }
        })
      }, 1500)
    },

    // ========== 模式切换 ==========
    switchToVoice() {
      if (this.data.asrDisabled) {
        this._onAsrFailed()
        return
      }
      if (this.data.isDevTools) {
        // DevTools 中允许进入语音模式，点击录音按钮时会触发模拟输入
        this.setData({
          inputMode: 'voice',
          voiceStatus: 'idle',
          errorMessage: ''
        })
        this.triggerEvent('modechange', { mode: 'voice' })
        return
      }
      this.setData({
        inputMode: 'voice',
        voiceStatus: 'idle',
        errorMessage: ''
      })
      this.triggerEvent('modechange', { mode: 'voice' })
    },

    switchToText() {
      this._stopVolumeSimulation()
      this._stopDuration()
      this.setData({
        inputMode: 'text',
        voiceStatus: 'idle',
        errorMessage: ''
      })
      this.triggerEvent('modechange', { mode: 'text' })
    },

    // ========== 文本输入 ==========
    onTextInput(e) {
      this._pendingText = e.detail.value
      this._debounceInput()
    },

    _debounceInput() {
      if (this._inputTimer) clearTimeout(this._inputTimer)
      this._inputTimer = setTimeout(() => {
        this.setData({ textValue: this._pendingText })
      }, 300)
    },

    sendText() {
      const t = (this._pendingText || '').trim()
      if (!t) return
      this.triggerEvent('send', { text: t })
      this.setData({ textValue: '' })
      this._pendingText = ''
    },

    // ========== 降级处理 ==========
    _useFallback() {
      this.setData({
        asrDisabled: true,
        useFallback: true,
        inputMode: 'text',
        voiceStatus: 'idle'
      })
      this.triggerEvent('modechange', { mode: 'text' })
      wx.showToast({ title: '录音不可用，请使用文字输入', icon: 'none' })
    },

    // ========== 清理 ==========
    _cleanup() {
      this._stopDuration()
      this._stopVolumeSimulation()
      if (this._inputTimer) {
        clearTimeout(this._inputTimer)
        this._inputTimer = null
      }
    }
  }
})
