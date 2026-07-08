const { resumeService } = require('../../../services/resumeService')

Page({
  data: {
    loading: true, saving: false,
    education: '',
    project_exp: '',
    skills: '',
    awards: ''
  },

  onLoad() { this._load() },

  async _load() {
    this.setData({ loading: true })
    try {
      const res = await resumeService.get()
      const data = res && res.data
      if (data) {
        this.setData({
          education: data.education || '',
          project_exp: data.project_exp || '',
          skills: data.skills || '',
          awards: data.awards || ''
        })
      }
    } catch (e) { /* 新建态，保持空 */ }
    this.setData({ loading: false })
  },

  onEducationInput(e) { this.setData({ education: e.detail.value }) },
  onProjectExpInput(e) { this.setData({ project_exp: e.detail.value }) },
  onSkillsInput(e) { this.setData({ skills: e.detail.value }) },
  onAwardsInput(e) { this.setData({ awards: e.detail.value }) },

  async doSave() {
    const { education, project_exp, skills, awards } = this.data
    if (!education.trim()) { wx.showToast({ title: '请填写教育背景', icon: 'none' }); return }
    if (!project_exp.trim()) { wx.showToast({ title: '请填写项目经历', icon: 'none' }); return }
    if (!skills.trim()) { wx.showToast({ title: '请填写技能特长', icon: 'none' }); return }

    this.setData({ saving: true })
    try {
      await resumeService.update({
        education,
        project_exp,
        skills,
        awards: awards.trim() ? awards : undefined
      })
      wx.showToast({ title: '保存成功', icon: 'success' })
      setTimeout(() => wx.navigateBack(), 1000)
    } catch (e) {
      wx.showToast({ title: '保存失败', icon: 'none' })
    }
    this.setData({ saving: false })
  },

  onEducationFocus() {
    this.setData({ education: this.data.education || '' })
  }
})
