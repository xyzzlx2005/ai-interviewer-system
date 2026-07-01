import { describe, it, expect } from 'vitest'

/**
 * 由于 generateResumeSuggestions 定义在 ResumePage.tsx 中未导出，
 * 这里复制其逻辑进行单元测试（纯函数，输入输出可预测）。
 * 这是简历优化建议的规则引擎核心。
 */
interface ResumeSuggestion {
  category: string
  priority: 'high' | 'medium' | 'low'
  title: string
  description: string
}

function generateResumeSuggestions(resume: {
  education: string
  project_exp: string
  skills: string
  awards?: string
}): ResumeSuggestion[] {
  const suggestions: ResumeSuggestion[] = []

  const eduLen = resume.education.trim().length
  if (eduLen === 0) {
    suggestions.push({
      category: '教育经历',
      priority: 'high',
      title: '请补充教育经历',
      description: '教育经历是面试官了解你的基础背景，请填写学校、专业、学历和在校时间。',
    })
  } else if (eduLen < 50) {
    suggestions.push({
      category: '教育经历',
      priority: 'medium',
      title: '教育经历可以更丰富',
      description: '建议补充 GPA、核心课程、学术成果等信息，让面试官更全面地了解你的学术背景。',
    })
  }

  const projLen = resume.project_exp.trim().length
  const hasSTAR = /负责|主导|参与|完成|优化|提升|实现|设计/g.test(resume.project_exp)
  if (projLen === 0) {
    suggestions.push({
      category: '项目经验',
      priority: 'high',
      title: '请补充项目经验',
      description:
        '项目经验是技术面试的核心考察点，请详细描述你做过的项目，包括项目背景、你的职责和技术方案。',
    })
  } else if (projLen < 200) {
    suggestions.push({
      category: '项目经验',
      priority: 'high',
      title: '项目经验描述偏短',
      description:
        '建议使用 STAR 法则（情境-任务-行动-结果）展开描述，重点突出你的技术贡献和项目成果。',
    })
  } else if (!hasSTAR) {
    suggestions.push({
      category: '项目经验',
      priority: 'medium',
      title: '建议突出个人贡献',
      description:
        '在项目描述中多使用"负责""主导""实现""优化"等动词，清晰展示你在项目中的具体角色和贡献。',
    })
  }

  const skillsLen = resume.skills.trim().length
  const skillCount = resume.skills
    .trim()
    .split(/[,，、\n；;]/)
    .filter((s) => s.trim().length > 0).length
  if (skillsLen === 0) {
    suggestions.push({
      category: '技能清单',
      priority: 'high',
      title: '请补充技能清单',
      description:
        '列出你掌握的技术栈，包括编程语言、框架、工具等，帮助面试官快速评估你的技术广度。',
    })
  } else if (skillCount < 5) {
    suggestions.push({
      category: '技能清单',
      priority: 'medium',
      title: '技能清单可以更全面',
      description:
        '建议从编程语言、框架、数据库、工具等多个维度梳理你的技能，数量建议在 8-15 项左右。',
    })
  }

  const awardsLen = (resume.awards ?? '').trim().length
  if (awardsLen === 0) {
    suggestions.push({
      category: '奖项荣誉',
      priority: 'low',
      title: '可补充奖项与荣誉',
      description:
        '如果有竞赛获奖、奖学金、认证证书等，补充上去可以增加简历亮点。没有也没关系，可以跳过。',
    })
  }

  if (projLen >= 200 && skillCount >= 5 && eduLen >= 50) {
    suggestions.unshift({
      category: '整体评估',
      priority: 'low',
      title: '简历结构完整，继续优化细节',
      description:
        '你的简历已经包含了核心要素，建议进一步量化项目成果（如"提升性能 30%""减少 bug 50%"），让成果更有说服力。',
    })
  }

  return suggestions
}

describe('generateResumeSuggestions 简历优化建议引擎', () => {
  describe('空简历', () => {
    it('空简历应生成 3 条高优先级建议 + 1 条低优先级建议（共 4 条）', () => {
      const result = generateResumeSuggestions({
        education: '',
        project_exp: '',
        skills: '',
        awards: '',
      })
      expect(result.length).toBe(4)
      const highPriority = result.filter((s) => s.priority === 'high')
      expect(highPriority.length).toBe(3)
      const lowPriority = result.filter((s) => s.priority === 'low')
      expect(lowPriority.length).toBe(1)
    })

    it('空教育经历应标记为高优先级', () => {
      const result = generateResumeSuggestions({
        education: '',
        project_exp: 'test'.repeat(50),
        skills: 'React, Vue, TypeScript, Node.js, Python',
        awards: 'test',
      })
      const eduSuggestion = result.find((s) => s.category === '教育经历')
      expect(eduSuggestion?.priority).toBe('high')
      expect(eduSuggestion?.title).toBe('请补充教育经历')
    })

    it('空项目经验应标记为高优先级', () => {
      const result = generateResumeSuggestions({
        education: 'test'.repeat(10),
        project_exp: '',
        skills: 'React, Vue, TypeScript, Node.js, Python',
        awards: 'test',
      })
      const projSuggestion = result.find((s) => s.category === '项目经验')
      expect(projSuggestion?.priority).toBe('high')
      expect(projSuggestion?.title).toBe('请补充项目经验')
    })

    it('空技能清单应标记为高优先级', () => {
      const result = generateResumeSuggestions({
        education: 'test'.repeat(10),
        project_exp: 'test'.repeat(50),
        skills: '',
        awards: 'test',
      })
      const skillsSuggestion = result.find((s) => s.category === '技能清单')
      expect(skillsSuggestion?.priority).toBe('high')
      expect(skillsSuggestion?.title).toBe('请补充技能清单')
    })

    it('空奖项应标记为低优先级', () => {
      const result = generateResumeSuggestions({
        education: 'test'.repeat(10),
        project_exp: 'test'.repeat(50),
        skills: 'React, Vue, TypeScript, Node.js, Python',
        awards: '',
      })
      const awardsSuggestion = result.find((s) => s.category === '奖项荣誉')
      expect(awardsSuggestion?.priority).toBe('low')
    })
  })

  describe('教育经历分析', () => {
    it('教育经历少于 50 字应建议丰富（中优先级）', () => {
      const result = generateResumeSuggestions({
        education: '北京大学 计算机专业 本科',
        project_exp: '负责电商平台开发，主导核心模块设计与实现。'.repeat(10),
        skills: 'React, Vue, TypeScript, Node.js, Python',
        awards: 'test',
      })
      const eduSuggestion = result.find((s) => s.category === '教育经历')
      expect(eduSuggestion?.priority).toBe('medium')
      expect(eduSuggestion?.title).toBe('教育经历可以更丰富')
    })

    it('教育经历大于等于 50 字不生成教育建议', () => {
      const longEdu =
        '北京大学计算机科学与技术专业本科，GPA 3.8/4.0，主修课程：数据结构、算法设计、操作系统、计算机网络、数据库系统原理等'
      const result = generateResumeSuggestions({
        education: longEdu,
        project_exp: '负责电商平台开发，主导核心模块设计与实现。'.repeat(10),
        skills: 'React, Vue, TypeScript, Node.js, Python',
        awards: 'test',
      })
      const eduSuggestion = result.find((s) => s.category === '教育经历')
      expect(eduSuggestion).toBeUndefined()
    })
  })

  describe('项目经验分析', () => {
    it('项目经验少于 200 字应标记为高优先级', () => {
      const result = generateResumeSuggestions({
        education: 'test'.repeat(10),
        project_exp: '做了一个电商项目',
        skills: 'React, Vue, TypeScript, Node.js, Python',
        awards: 'test',
      })
      const projSuggestion = result.find((s) => s.category === '项目经验')
      expect(projSuggestion?.priority).toBe('high')
      expect(projSuggestion?.title).toBe('项目经验描述偏短')
    })

    it('项目经验 >= 200 字但缺少 STAR 动词应建议突出贡献（中优先级）', () => {
      const longProj =
        '项目包含多个功能模块。用户可以浏览内容。系统支持数据查询。页面有列表展示。后台有管理功能。数据支持导出导入。系统有安全机制。用户权限分级管理。接口支持多种格式。前端响应式布局。后端微服务架构。数据库做了分库分表。缓存策略完善。监控告警机制齐全。日志记录详细。文档配套完整。'.repeat(
          3,
        )
      const result = generateResumeSuggestions({
        education: 'test'.repeat(10),
        project_exp: longProj,
        skills: 'React, Vue, TypeScript, Node.js, Python',
        awards: 'test',
      })
      const projSuggestion = result.find((s) => s.category === '项目经验')
      expect(projSuggestion?.priority).toBe('medium')
      expect(projSuggestion?.title).toBe('建议突出个人贡献')
    })

    it('项目经验 >= 200 字且包含 STAR 动词不生成项目建议', () => {
      const longProjWithSTAR =
        '负责电商平台前端架构设计，主导核心模块开发，实现性能优化方案，提升页面加载速度 50%。参与需求评审，完成技术方案设计，优化构建流程，减少打包时间 30%。负责团队技术选型，制定代码规范，提升整体开发效率。'.repeat(
          3,
        )
      const result = generateResumeSuggestions({
        education: 'test'.repeat(10),
        project_exp: longProjWithSTAR,
        skills: 'React, Vue, TypeScript, Node.js, Python',
        awards: 'test',
      })
      const projSuggestion = result.find((s) => s.category === '项目经验')
      expect(projSuggestion).toBeUndefined()
    })

    it('STAR 关键词：负责、主导、参与、完成、优化、提升、实现、设计都能匹配', () => {
      const verbs = ['负责', '主导', '参与', '完成', '优化', '提升', '实现', '设计']
      verbs.forEach((verb) => {
        const proj = `${verb}了某个功能模块的开发，`.repeat(30)
        const result = generateResumeSuggestions({
          education: 'test'.repeat(10),
          project_exp: proj,
          skills: 'React, Vue, TypeScript, Node.js, Python',
          awards: 'test',
        })
        const projSuggestion = result.find((s) => s.category === '项目经验')
        expect(projSuggestion).toBeUndefined()
      })
    })
  })

  describe('技能清单分析', () => {
    it('技能少于 5 项应建议补充（中优先级）', () => {
      const result = generateResumeSuggestions({
        education: 'test'.repeat(10),
        project_exp: 'test'.repeat(50),
        skills: 'React, Vue',
        awards: 'test',
      })
      const skillsSuggestion = result.find((s) => s.category === '技能清单')
      expect(skillsSuggestion?.priority).toBe('medium')
      expect(skillsSuggestion?.title).toBe('技能清单可以更全面')
    })

    it('技能 >= 5 项不生成技能建议', () => {
      const result = generateResumeSuggestions({
        education: 'test'.repeat(10),
        project_exp: 'test'.repeat(50),
        skills: 'React, Vue, TypeScript, Node.js, Python',
        awards: 'test',
      })
      const skillsSuggestion = result.find((s) => s.category === '技能清单')
      expect(skillsSuggestion).toBeUndefined()
    })

    it('支持多种分隔符：逗号、顿号、换行、分号', () => {
      const separators = [
        'React,Vue,TypeScript,Node.js,Python',
        'React，Vue，TypeScript，Node.js，Python',
        'React、Vue、TypeScript、Node.js、Python',
        'React\nVue\nTypeScript\nNode.js\nPython',
        'React;Vue;TypeScript;Node.js;Python',
        'React；Vue；TypeScript；Node.js；Python',
      ]
      separators.forEach((skills) => {
        const result = generateResumeSuggestions({
          education: 'test'.repeat(10),
          project_exp: 'test'.repeat(50),
          skills,
          awards: 'test',
        })
        const skillsSuggestion = result.find((s) => s.category === '技能清单')
        expect(skillsSuggestion).toBeUndefined()
      })
    })
  })

  describe('整体评估', () => {
    it('项目经验 >= 200 字且技能 >= 5 项且教育 >= 50 字应生成整体评估（放在最前面）', () => {
      const longEdu =
        '北京大学计算机科学与技术专业本科学习经历，GPA 3.8/4.0，主修课程包括数据结构、算法设计、操作系统、计算机网络、数据库系统原理、软件工程、编译原理等。'.repeat(
          2,
        )
      const longProj =
        '负责电商平台前端架构设计，主导核心模块开发，实现性能优化方案，提升页面加载速度 50%。参与需求评审，完成技术方案设计。'.repeat(
          5,
        )
      const result = generateResumeSuggestions({
        education: longEdu,
        project_exp: longProj,
        skills: 'React, Vue, TypeScript, Node.js, Python, MySQL, Redis, Docker',
        awards: 'test',
      })
      expect(result[0].category).toBe('整体评估')
      expect(result[0].priority).toBe('low')
      expect(result[0].title).toBe('简历结构完整，继续优化细节')
    })

    it('缺少任一条件不生成整体评估', () => {
      const longEdu =
        '北京大学计算机科学与技术专业本科，GPA 3.8/4.0，主修课程：数据结构、算法设计、操作系统'
      const longProj =
        '负责电商平台前端架构设计，主导核心模块开发，实现性能优化方案，提升页面加载速度 50%。'
      const cases = [
        { education: '短', project_exp: longProj, skills: 'a,b,c,d,e' },
        { education: longEdu, project_exp: '短', skills: 'a,b,c,d,e' },
        { education: longEdu, project_exp: longProj, skills: 'a,b' },
      ]
      cases.forEach((resume, _idx) => {
        const result = generateResumeSuggestions({
          ...resume,
          awards: 'test',
        })
        const overallSuggestion = result.find((s) => s.category === '整体评估')
        expect(overallSuggestion).toBeUndefined()
      })
    })
  })

  describe('边界情况', () => {
    it('awards 为 undefined 时视为空', () => {
      const result = generateResumeSuggestions({
        education: 'test',
        project_exp: 'test',
        skills: 'test',
      })
      const awardsSuggestion = result.find((s) => s.category === '奖项荣誉')
      expect(awardsSuggestion).toBeDefined()
      expect(awardsSuggestion?.priority).toBe('low')
    })

    it('空白字符串视为空（trim 处理）', () => {
      const result = generateResumeSuggestions({
        education: '   ',
        project_exp: '   ',
        skills: '   ',
        awards: '   ',
      })
      expect(result.length).toBe(4)
    })
  })
})
