const { resumeService } = require('../../../services/resumeService')
const { authService } = require('../../../services/authService')

/**
 * 简历优化建议规则引擎（对齐 Web 端 generateResumeSuggestions）
 * 基于内容长度、结构完整性、关键词丰富度等维度给出建议
 */
function generateResumeSuggestions(resume) {
  const suggestions = []
  if (!resume) return suggestions

  const eduLen = (resume.education || '').trim().length
  if (eduLen === 0) {
    suggestions.push({ category: '教育经历', priority: 'high', title: '请补充教育经历', description: '教育经历是面试官了解你的基础背景，请填写学校、专业、学历和在校时间。' })
  } else if (eduLen < 50) {
    suggestions.push({ category: '教育经历', priority: 'medium', title: '教育经历可以更丰富', description: '建议补充 GPA、核心课程、学术成果等信息，让面试官更全面地了解你的学术背景。' })
  }

  const projLen = (resume.project_exp || '').trim().length
  const hasSTAR = /负责|主导|参与|完成|优化|提升|实现|设计/g.test(resume.project_exp || '')
  if (projLen === 0) {
    suggestions.push({ category: '项目经验', priority: 'high', title: '请补充项目经验', description: '项目经验是技术面试的核心考察点，请详细描述你做过的项目，包括项目背景、你的职责和技术方案。' })
  } else if (projLen < 200) {
    suggestions.push({ category: '项目经验', priority: 'high', title: '项目经验描述偏短', description: '建议使用 STAR 法则（情境-任务-行动-结果）展开描述，重点突出你的技术贡献和项目成果。' })
  } else if (!hasSTAR) {
    suggestions.push({ category: '项目经验', priority: 'medium', title: '建议突出个人贡献', description: '在项目描述中多使用"负责""主导""实现""优化"等动词，清晰展示你在项目中的具体角色和贡献。' })
  }

  const skillsText = (resume.skills || '').trim()
  const skillsLen = skillsText.length
  const skillCount = skillsText ? skillsText.split(/[,，、\n；;]/).filter(s => s.trim().length > 0).length : 0
  if (skillsLen === 0) {
    suggestions.push({ category: '技能清单', priority: 'high', title: '请补充技能清单', description: '列出你掌握的技术栈，包括编程语言、框架、工具等，帮助面试官快速评估你的技术广度。' })
  } else if (skillCount < 5) {
    suggestions.push({ category: '技能清单', priority: 'medium', title: '技能清单可以更全面', description: '建议从编程语言、框架、数据库、工具等多个维度梳理你的技能，数量建议在 8-15 项左右。' })
  }

  const awardsLen = (resume.awards || '').trim().length
  if (awardsLen === 0) {
    suggestions.push({ category: '奖项荣誉', priority: 'low', title: '可补充奖项与荣誉', description: '如果有竞赛获奖、奖学金、认证证书等，补充上去可以增加简历亮点。没有也没关系，可以跳过。' })
  }

  if (projLen >= 200 && skillCount >= 5 && eduLen >= 50) {
    suggestions.unshift({ category: '整体评估', priority: 'low', title: '简历结构完整，继续优化细节', description: '你的简历已经包含了核心要素，建议进一步量化项目成果（如"提升性能 30%""减少 bug 50%"），让成果更有说服力。' })
  }

  return suggestions
}

Page({
  data: {
    isLoading: true, hasResume: false, pageStatus: 'loading',
    resume: null,
    education: '', project_exp: '', skills: '', awards: '',
    suggestions: [], showSuggestions: true
  },

  onShow() {
    if (!authService.isLoggedIn()) { wx.showToast({ title: '请先登录', icon: 'none' }); return }
    this._load()
  },

  async _load() {
    this.setData({ isLoading: true })
    try {
      const res = await resumeService.get()
      const data = res && res.data
      if (data) {
        this.setData({
          hasResume: true, pageStatus: 'loaded', isLoading: false, resume: data,
          education: data.education || '',
          project_exp: data.project_exp || '',
          skills: data.skills || '',
          awards: data.awards || '',
          suggestions: generateResumeSuggestions(data)
        })
      } else {
        this.setData({ hasResume: false, pageStatus: 'empty', isLoading: false })
      }
    } catch (e) {
      this.setData({ hasResume: false, pageStatus: 'empty', isLoading: false })
    }
  },

  uploadResume() {
    wx.chooseMessageFile({ count: 1, type: 'file', success: async (r) => {
      if (r.tempFiles.length) {
        wx.showLoading({ title: '解析中...' })
        try {
          const data = await resumeService.parse(r.tempFiles[0].path)
          wx.hideLoading()
          if (data && data.extracted_data) {
            const ed = data.extracted_data
            // 自动保存提取的数据，使编辑页能正确加载
            await resumeService.update({
              education: ed.education || '',
              project_exp: ed.project_exp || '',
              skills: ed.skills || '',
              awards: ''
            })
            wx.showModal({ title: '解析完成', content: '简历解析成功，是否查看并编辑？', success: (r2) => {
              if (r2.confirm) wx.navigateTo({ url: '/pages/resume/edit/index' })
              else this._load()
            }})
          } else { wx.showToast({ title: '解析成功', icon: 'success' }); this._load() }
        } catch (e) { wx.hideLoading(); wx.showToast({ title: '解析失败', icon: 'none' }) }
      }
    }})
  },

  createManually() { wx.navigateTo({ url: '/pages/resume/edit/index' }) },
  goEdit() { wx.navigateTo({ url: '/pages/resume/edit/index' }) },
  goOptimize() { wx.navigateTo({ url: '/pages/resume/optimize/index' }) },
  goCoverLetter() { wx.navigateTo({ url: '/pages/resume/cover-letter/index' }) },
  goSelfIntro() { wx.navigateTo({ url: '/pages/resume/self-intro/index' }) },
  dismissSuggestions() { this.setData({ showSuggestions: false }) }
})
