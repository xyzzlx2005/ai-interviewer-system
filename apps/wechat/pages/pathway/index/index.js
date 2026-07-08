const { pathwayService } = require('../../../services/pathwayService')
const { formatDate } = require('../../../utils/format')

// API 状态值: not_started / learning / mastered
const STATUS_MAP = {
  not_started: { next: 'learning', label: '开始学习', color: '#6366F1' },
  learning: { next: 'mastered', label: '标记完成', color: '#F59E0B' },
  mastered: { next: 'mastered', label: '已完成', color: '#10B981' }
}
const STATUS_LABEL = { not_started: '未开始', learning: '学习中', mastered: '已掌握' }

Page({
  data: {
    // path list
    pathways: [],
    loading: true,
    // selected pathway
    selectedId: null,
    selectedPathway: null,
    phases: [],
    nodes: [],
    pathwayLoading: false,
    // tabs
    activeTab: 'map',
    // progress dashboard
    progressPercent: 0,
    skillSummary: null,
    pathwayProgress: null,
    // skill tree
    skillTree: [],
    flatSkills: [],
    collapsedMap: {},
    // detail panel
    selectedNode: null,
    selectedSkill: null,
    detailItem: null,
    // AI
    advice: null,
    adviceLoading: false,
    aiGenerating: false,
    isDegraded: false,
    // personalize form
    showPersonalizeForm: false,
    personalizing: false,
    formData: { targetPosition: '', experience: '', goals: '' },
    // helpers
    STATUS_MAP,
    STATUS_LABEL,
    updatingSkill: false
  },

  onLoad() {
    this._loadPathways()
  },

  // ------------------- Pathway List -------------------

  async _loadPathways() {
    this.setData({ loading: true })
    try {
      const res = await pathwayService.getList()
      let pathways = []
      if (res && res.data) {
        const d = res.data
        pathways = d.pathways || d.data || d
      }
      // Normalize field names
      pathways = (Array.isArray(pathways) ? pathways : []).map(p => ({
        pathway_id: p.pathway_id || p.id,
        position_id: p.position_id || p.id,
        position_title: p.position_title || p.title || '',
        description: p.description || '',
        total_phases: p.total_phases || p.phases || 0,
        total_nodes: p.total_nodes || p.nodes || 0,
        total_skills: p.total_skills || p.skills || 0,
        difficulty: p.difficulty || p.level || '中级'
      }))
      this.setData({ pathways, loading: false })
      // Auto-select first
      if (pathways.length > 0) {
        this.setData({ selectedId: pathways[0].position_id })
        this._loadAllDetail(pathways[0].position_id)
      }
    } catch (e) {
      console.error('[Pathway] load list fail:', e)
      this.setData({ loading: false })
    }
  },

  // ------------------- Pathway Selection -------------------

  selectPathway(e) {
    const id = Number(e.currentTarget.dataset.id) || e.currentTarget.dataset.id
    if (id === this.data.selectedId) return
    this.setData({
      selectedId: id,
      selectedPathway: null, phases: [], nodes: [],
      selectedNode: null, selectedSkill: null, detailItem: null,
      skillSummary: null, pathwayProgress: null, progressPercent: 0,
      advice: null, isDegraded: false, aiGenerating: false,
      pathwayLoading: true
    })
    this._loadAllDetail(id)
  },

  async _loadAllDetail(id) {
    this.setData({ pathwayLoading: true })
    try {
      const [detailRes, skillRes, progressRes, adviceRes] = await Promise.all([
        pathwayService.getDetail(id),
        pathwayService.getSkillTree(id),
        pathwayService.getProgress(id),
        pathwayService.getAdvice(id).catch(() => null)  // 静默加载已有建议
      ])
      // Process detail
      let detail = detailRes && detailRes.data ? (detailRes.data.data || detailRes.data) : null
      if (detail) {
        const phases = detail.phases || []
        const nodes = detail.nodes || []
        // Pre-group nodes by phase_index so WXML doesn't need nested loop index access
        const phasesWithNodes = phases.map((phase, idx) => ({
          ...phase,
          phaseNodes: nodes.filter(n => n.phase_index === idx)
        }))
        this.setData({
          selectedPathway: detail,
          phases: phasesWithNodes,
          nodes,
          isDegraded: !!detail.is_degraded
        })
      }
      // Process skill tree
      if (skillRes && skillRes.data) {
        const st = skillRes.data.data || skillRes.data
        const tree = st.skill_tree || st.skills || st.nodes || []
        const summary = st.summary || null
        const normalized = this._normalizeSkillTree(tree)
        this.setData({ skillTree: normalized, flatSkills: this._flattenTree(normalized), skillSummary: summary })
      }
      // Process progress
      if (progressRes && progressRes.data) {
        const pr = progressRes.data.data || progressRes.data
        const pp = pr.pathway_progress || pr
        const sp = pr.skill_progress || null
        const rate = pp ? (pp.node_completion_rate || (pp.total > 0 ? (pp.completed / pp.total) * 100 : 0)) : 0
        this.setData({
          pathwayProgress: pp,
          skillSummary: sp, // 始终使用最新 API 数据
          progressPercent: Math.round(rate)
        })
      }
      // Process existing advice (if previously generated)
      if (adviceRes && adviceRes.data) {
        const ad = adviceRes.data.data || adviceRes.data
        if (ad.status === 'completed') {
          ad._formattedDate = formatDate(ad.created_at || ad.generated_at || Date.now())
          this.setData({ advice: ad, isDegraded: !!ad.is_degraded })
        } else if (ad.status === 'generating') {
          this.setData({ aiGenerating: true })
          this._pollAdvice(id)
        }
      }
    } catch (e) {
      console.error('[Pathway] load detail fail:', e)
    }
    this.setData({ pathwayLoading: false })
  },

  _flattenTree(nodes, depth = 0) {
    const result = []
    for (const n of nodes) {
      const hasChildren = n.children && n.children.length > 0
      // default: nodes at depth > 1 start collapsed; user preference via collapsedMap overrides
      const defaultCollapsed = depth > 1
      const userPref = this.data.collapsedMap[n.id]
      const collapsed = userPref !== undefined ? userPref : defaultCollapsed
      result.push({ ...n, depth, hasChildren, collapsed })
      if (hasChildren && !collapsed) {
        result.push(...this._flattenTree(n.children, depth + 1))
      }
    }
    return result
  },

  _normalizeSkillTree(nodes) {
    return (Array.isArray(nodes) ? nodes : []).map(n => {
      // 兼容旧数据：API 可能返回 "in_progress"/"completed" 等旧状态值
      const statusMap = { 'in_progress': 'learning', 'completed': 'mastered' }
      const rawStatus = n.status || 'not_started'
      return {
      id: n.id || n.skill_id,
      name: n.name || '',
      level: n.level || 0,
      description: n.description || '',
      children: this._normalizeSkillTree(n.children || []),
      learning_goal: n.learning_goal || '',
      resources: n.resources || [],
      mastery_criteria: n.mastery_criteria || '',
      status: statusMap[rawStatus] || rawStatus,
      progress: n.progress || 0,
      is_priority: !!n.is_priority
    }})
  },

  // ------------------- Tab Switch -------------------

  switchTab(e) {
    const tab = e.currentTarget.dataset.tab
    this.setData({ activeTab: tab, selectedNode: null, selectedSkill: null, detailItem: null })
  },

  // ------------------- Node / Skill Selection -------------------

  onNodeTap(e) {
    const nodeId = e.currentTarget.dataset.id
    const node = this.data.nodes.find(n => n.id === nodeId || n.node_id === nodeId)
    if (node) {
      this.setData({ selectedNode: node, selectedSkill: null, detailItem: { type: 'node', data: node } })
    }
  },

  clearDetail() { this.setData({ selectedNode: null, selectedSkill: null, detailItem: null }) },

  onSkillTap(e) {
    const skillId = e.currentTarget.dataset.id
    const skill = this._findSkillById(this.data.skillTree, skillId)
    if (!skill) return
    this.setData({ selectedSkill: skill, selectedNode: null, detailItem: { type: 'skill', data: skill } })
  },

  onSkillStatusUpdate(e) {
    const id = e.currentTarget.dataset.id
    const status = e.currentTarget.dataset.status
    if (!id || !status) return
    this._updateSkill(id, status)
  },

  toggleSkillExpand(e) {
    const id = e.currentTarget.dataset.id
    const node = this.data.flatSkills.find(n => n.id === id)
    if (!node) return
    this.setData({ [`collapsedMap.${id}`]: !node.collapsed })
    const flatSkills = this._flattenTree(this.data.skillTree)
    this.setData({ flatSkills })
  },

  _findSkillById(tree, id) {
    for (const n of tree) {
      if (n.id === id) return n
      if (n.children && n.children.length > 0) {
        const found = this._findSkillById(n.children, id)
        if (found) return found
      }
    }
    return null
  },

  async _updateSkill(skillId, newStatus) {
    if (!this.data.selectedId || this.data.updatingSkill) return
    this.setData({ updatingSkill: true })
    try {
      const progress = newStatus === 'mastered' ? 100 : newStatus === 'learning' ? 50 : 0
      await pathwayService.updateSkill(this.data.selectedId, { skill_id: skillId, status: newStatus, progress })
      wx.showToast({ title: '更新成功', icon: 'success' })
      this._loadAllDetail(this.data.selectedId)
    } catch (e) {
      console.error('[Pathway] update skill fail:', e)
      wx.showToast({ title: '更新失败', icon: 'error' })
    } finally {
      this.setData({ updatingSkill: false })
    }
  },

  // ------------------- AI Personalize -------------------

  showPersonalize() {
    if (!this.data.selectedId) { wx.showToast({ title: '请先选择一条职业路径', icon: 'none' }); return }
    this.setData({ showPersonalizeForm: true })
  },
  hidePersonalize() { this.setData({ showPersonalizeForm: false }) },
  onFormInput(e) {
    const field = e.currentTarget.dataset.field
    this.setData({ [`formData.${field}`]: e.detail.value })
  },

  async submitPersonalize() {
    const { targetPosition, experience, goals } = this.data.formData
    if (!targetPosition || !targetPosition.trim()) {
      wx.showToast({ title: '请输入目标职位', icon: 'none' })
      return
    }
    this.setData({ personalizing: true })
    try {
      await pathwayService.personalize(this.data.selectedId, {
        target_position: targetPosition.trim(),
        experience: experience.trim(),
        goals: goals.trim()
      })
      wx.showToast({ title: 'AI 分析已启动', icon: 'success' })
      this.setData({ showPersonalizeForm: false, personalizing: false, aiGenerating: true })
      // Poll for advice
      this._pollAdvice(this.data.selectedId)
    } catch (e) {
      console.error('[Pathway] personalize fail:', e)
      this.setData({ personalizing: false, aiGenerating: false })
    }
  },

  async _pollAdvice(positionId, maxAttempts = 10) {
    for (let i = 0; i < maxAttempts; i++) {
      await new Promise(r => setTimeout(r, 2000))
      try {
        const res = await pathwayService.getAdvice(positionId)
        const adviceData = res && res.data ? (res.data.data || res.data) : null
        if (adviceData && adviceData.status === 'completed') {
          adviceData._formattedDate = formatDate(adviceData.created_at || adviceData.generated_at || Date.now())
          this.setData({ advice: adviceData, aiGenerating: false, isDegraded: !!adviceData.is_degraded })
          wx.showToast({ title: 'AI 建议已生成', icon: 'success' })
          return
        }
        if (adviceData && adviceData.status === 'failed') break
      } catch (e) {
        console.warn('[Pathway] poll advice fail:', e)
      }
    }
    this.setData({ aiGenerating: false })
    if (!this.data.advice) {
      wx.showModal({
        title: '生成超时',
        content: 'AI 建议生成超时，是否重新尝试？',
        success: (r) => { if (r.confirm) this.showPersonalize() }
      })
    }
  },

  // ------------------- AI Advice -------------------

  loadAdvice() {
    if (!this.data.selectedId) { wx.showToast({ title: '请先选择路径', icon: 'none' }); return }
    if (this.data.advice && !this.data.aiGenerating) return
    this.setData({ adviceLoading: true })
    this._pollAdvice(this.data.selectedId)
    this.setData({ adviceLoading: false })
  }
})
