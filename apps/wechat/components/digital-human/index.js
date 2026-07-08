Component({
  properties: {
    status: { type: String, value: 'idle' },
    volume: { type: Number, value: 0 },
    showWave: { type: Boolean, value: true }
  },
  data: { scale: 1, waveBars: [10, 20, 30, 40, 30, 20, 10], statusEmoji: '🤖', statusText: '准备就绪', isActive: false },
  observers: {
    'status': function(s) { this._updateInfo(s) },
    'volume': function(v) { this.setData({ scale: 1 + (v / 100) * 0.08 }) }
  },
  lifetimes: { attached() { this._updateInfo(this.properties.status) } },
  methods: {
    _updateInfo(status) {
      const map = { idle: { emoji: '🤖', text: '准备就绪' }, listening: { emoji: '👂', text: '正在聆听...' }, thinking: { emoji: '🤔', text: '思考中...' }, speaking: { emoji: '💬', text: '正在说话...' }, ended: { emoji: '✅', text: '面试结束' } }
      const info = map[status] || map.idle
      this.setData({ statusEmoji: info.emoji, statusText: info.text, isActive: status === 'speaking' || status === 'listening' })
    },
    onTap() { this.triggerEvent('tap', { status: this.properties.status }) }
  }
})
