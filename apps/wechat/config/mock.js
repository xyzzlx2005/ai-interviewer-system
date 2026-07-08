const MOCK = {
  positions: [
    { id: 1, title: '前端开发工程师', level: '初级', icon: '💻', tags: ['React', 'Vue', 'JavaScript'], category: 1 },
    { id: 2, title: 'Java后端开发工程师', level: '中级', icon: '☕', tags: ['Spring Boot', 'MySQL', 'Redis'], category: 2 },
    { id: 3, title: '产品经理', level: '初级', icon: '📊', tags: ['需求分析', '原型设计', 'Axure'], category: 3 },
    { id: 4, title: 'UI设计师', level: '初级', icon: '🎨', tags: ['Figma', 'Sketch', '交互设计'], category: 4 },
    { id: 5, title: 'Python开发工程师', level: '中级', icon: '🐍', tags: ['Django', 'Flask', '爬虫'], category: 2 },
    { id: 6, title: '数据分析师', level: '初级', icon: '📈', tags: ['SQL', 'Excel', 'Python'], category: 5 }
  ],
  questions: [
    '请做一下自我介绍。',
    '你为什么对这个岗位感兴趣？',
    '请描述一个你遇到的最大挑战，以及你是如何克服的。',
    '你的职业规划是什么？',
    '请谈谈你最近参与的一个项目，你在其中担任什么角色？',
    '你如何看待团队协作？能举例说明你在团队中解决冲突的经历吗？',
    '你对新技术的学习方式是什么？最近在学习什么新技术？',
    '你有什么问题想问我吗？'
  ],
  categories: [
    { id: 'all', name: '全部' }, { id: 1, name: '前端开发' }, { id: 2, name: '后端开发' },
    { id: 3, name: '产品经理' }, { id: 4, name: 'UI设计' }, { id: 5, name: '数据分析' }
  ]
}

module.exports = { MOCK }
