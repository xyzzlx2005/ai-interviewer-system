"""职业路径模板数据（3 个典型岗位）

路径模板设计原则：
- 三阶段：入门阶段 → 进阶阶段 → 高级阶段
- 每阶段 2-3 个核心节点
- 技能树 2-3 层深度
- 零预算：所有资源链接指向官方文档/开源资源
"""

# ========== 前端开发工程师路径 ==========
FRONTEND_PATHWAY = {
    "position_id": 1,
    "position_title": "前端开发工程师",
    "description": "从零基础到高级前端工程师的完整成长路线，覆盖 HTML/CSS/JavaScript 基础、主流框架、工程化与性能优化。",
    "difficulty": "入门级",
    "estimated_duration": "6-12 个月",
    "phases": [
        {
            "index": 0,
            "name": "入门阶段",
            "duration": "2-3 个月",
            "description": "掌握前端三剑客基础，能够独立完成静态页面开发",
            "milestones": [
                "独立完成个人简历网站",
                "熟练使用 Flexbox 和 Grid 布局",
                "掌握 JavaScript 基础语法和 DOM 操作"
            ],
            "promotion_criteria": "完成 3 个以上静态页面项目，通过基础能力自测"
        },
        {
            "index": 1,
            "name": "进阶阶段",
            "duration": "3-4 个月",
            "description": "掌握主流框架和工程化工具，能够参与中大型项目开发",
            "milestones": [
                "熟练使用 React/Vue 进行组件化开发",
                "掌握 Webpack/Vite 等构建工具",
                "了解前端性能优化方法"
            ],
            "promotion_criteria": "独立完成 1 个完整的 SPA 项目，通过框架能力考核"
        },
        {
            "index": 2,
            "name": "高级阶段",
            "duration": "3-5 个月",
            "description": "深入理解前端架构，具备技术方案设计和团队协作能力",
            "milestones": [
                "掌握前端架构设计与性能优化",
                "具备组件库开发能力",
                "了解服务端渲染和微前端"
            ],
            "promotion_criteria": "主导 1 个中大型项目前端架构设计，具备技术方案输出能力"
        }
    ],
    "nodes": [
        {
            "id": "fe-0-1",
            "phase_index": 0,
            "order": 1,
            "title": "HTML 与语义化",
            "description": "深入理解 HTML5 标签与语义化，构建结构清晰的页面",
            "core_tasks": ["学习 HTML5 新标签", "掌握语义化布局", "了解 SEO 基础"],
            "milestones": ["写出语义化的页面结构", "通过 W3C 校验"],
            "resources": [
                {"type": "article", "name": "MDN HTML 教程", "url": "https://developer.mozilla.org/zh-CN/docs/Web/HTML", "description": "Mozilla 官方 HTML 文档"},
                {"type": "course", "name": "HTML 入门教程", "url": "https://www.runoob.com/html/html-tutorial.html", "description": "菜鸟教程 HTML 基础"}
            ],
            "mastery_criteria": "能够独立完成语义化的页面结构设计"
        },
        {
            "id": "fe-0-2",
            "phase_index": 0,
            "order": 2,
            "title": "CSS 布局与动画",
            "description": "掌握现代 CSS 布局方案和动画效果",
            "core_tasks": ["Flexbox 布局", "Grid 布局", "CSS 动画与过渡", "响应式设计"],
            "milestones": ["实现复杂页面布局", "手写 CSS 动画效果"],
            "resources": [
                {"type": "article", "name": "MDN CSS 教程", "url": "https://developer.mozilla.org/zh-CN/docs/Web/CSS", "description": "Mozilla 官方 CSS 文档"},
                {"type": "project", "name": "CSS 游戏 Flexbox Froggy", "url": "https://flexboxfroggy.com/", "description": "通过游戏学习 Flexbox"}
            ],
            "mastery_criteria": "能够使用 Flexbox 和 Grid 实现任意布局"
        },
        {
            "id": "fe-0-3",
            "phase_index": 0,
            "order": 3,
            "title": "JavaScript 基础",
            "description": "掌握 JavaScript 核心语法和 DOM 操作",
            "core_tasks": ["ES6+ 语法", "DOM 操作", "事件处理", "异步编程基础"],
            "milestones": ["实现交互式网页", "掌握 Promise 用法"],
            "resources": [
                {"type": "book", "name": "JavaScript 高级程序设计", "url": "https://github.com/niceplugin/books/blob/master/JavaScript%E9%AB%98%E7%BA%A7%E7%A8%8B%E5%BA%8F%E8%AE%BE%E8%AE%A1%20%E7%AC%AC4%E7%89%88.pdf", "description": "红宝书，JS 经典教材"},
                {"type": "article", "name": "现代 JavaScript 教程", "url": "https://zh.javascript.info/", "description": "免费的高质量 JS 教程"}
            ],
            "mastery_criteria": "能够使用原生 JS 实现复杂交互功能"
        },
        {
            "id": "fe-1-1",
            "phase_index": 1,
            "order": 1,
            "title": "React 框架入门",
            "description": "掌握 React 核心概念和开发模式",
            "core_tasks": ["JSX 语法", "组件化思想", "Hooks 使用", "状态管理"],
            "milestones": ["完成 TodoList 应用", "理解 Hooks 原理"],
            "resources": [
                {"type": "article", "name": "React 官方文档", "url": "https://react.dev/", "description": "React 官方文档（中文）"},
                {"type": "course", "name": "React 入门教程", "url": "https://www.runoob.com/react/react-tutorial.html", "description": "菜鸟教程 React 基础"}
            ],
            "mastery_criteria": "能够独立开发基于 React 的 SPA 应用"
        },
        {
            "id": "fe-1-2",
            "phase_index": 1,
            "order": 2,
            "title": "前端工程化",
            "description": "掌握构建工具和工程化最佳实践",
            "core_tasks": ["Vite/Webpack 配置", "ESLint 与代码规范", "单元测试基础", "CI/CD 概念"],
            "milestones": ["配置项目构建环境", "配置 ESLint 和 Prettier"],
            "resources": [
                {"type": "article", "name": "Vite 官方文档", "url": "https://cn.vitejs.dev/", "description": "新一代前端构建工具"},
                {"type": "article", "name": "ESLint 官方文档", "url": "https://eslint.org/", "description": "JavaScript 代码检查工具"}
            ],
            "mastery_criteria": "能够从零配置一个前端项目工程化环境"
        },
        {
            "id": "fe-1-3",
            "phase_index": 1,
            "order": 3,
            "title": "TypeScript 进阶",
            "description": "掌握 TypeScript 类型系统，提升代码质量",
            "core_tasks": ["类型定义", "泛型编程", "高级类型", "类型体操基础"],
            "milestones": ["用 TS 重构已有项目", "编写类型声明文件"],
            "resources": [
                {"type": "article", "name": "TypeScript 官方文档", "url": "https://www.typescriptlang.org/docs/", "description": "TypeScript 官方文档"},
                {"type": "book", "name": "深入理解 TypeScript", "url": "https://github.com/jkchao/typescript-book-chinese", "description": "TypeScript 深入学习指南"}
            ],
            "mastery_criteria": "能够熟练运用 TypeScript 进行大型项目开发"
        },
        {
            "id": "fe-2-1",
            "phase_index": 2,
            "order": 1,
            "title": "性能优化",
            "description": "掌握前端性能优化方法论与实践",
            "core_tasks": ["加载性能优化", "运行时性能优化", "性能指标监控", "Lighthouse 审计"],
            "milestones": ["将首屏加载时间优化 50%", "Lighthouse 评分 90+"],
            "resources": [
                {"type": "article", "name": "Web 性能优化指南", "url": "https://web.dev/performance/", "description": "Google 官方性能指南"},
                {"type": "article", "name": "Lighthouse 文档", "url": "https://developer.chrome.com/docs/lighthouse/overview/", "description": "Google Lighthouse 审计工具"}
            ],
            "mastery_criteria": "能够独立制定并执行前端性能优化方案"
        },
        {
            "id": "fe-2-2",
            "phase_index": 2,
            "order": 2,
            "title": "前端架构设计",
            "description": "掌握前端架构设计原则与实践",
            "core_tasks": ["微前端架构", "组件库设计", "状态管理方案", "技术选型决策"],
            "milestones": ["设计并实现一个组件库", "制定团队技术规范"],
            "resources": [
                {"type": "article", "name": "微前端指南", "url": "https://micro-frontends.org/", "description": "微前端官方指南"},
                {"type": "article", "name": "React 设计模式", "url": "https://reactpatterns.com/", "description": "React 常用设计模式"}
            ],
            "mastery_criteria": "能够独立完成中大型项目前端架构设计"
        }
    ],
    "skill_tree": [
        {
            "id": "fe-skill-1",
            "name": "HTML/CSS",
            "level": 0,
            "description": "前端页面构建基础",
            "children": [
                {
                    "id": "fe-skill-1-1",
                    "name": "HTML5 语义化",
                    "level": 1,
                    "description": "语义化标签与 SEO 基础",
                    "children": [],
                    "learning_goal": "掌握 HTML5 新标签和语义化最佳实践",
                    "resources": [
                        {"type": "article", "name": "MDN HTML", "url": "https://developer.mozilla.org/zh-CN/docs/Web/HTML", "description": "Mozilla 官方文档"}
                    ],
                    "mastery_criteria": "能独立完成语义化页面结构设计",
                    "status": "not_started",
                    "progress": 0,
                    "is_priority": True
                },
                {
                    "id": "fe-skill-1-2",
                    "name": "CSS 布局",
                    "level": 1,
                    "description": "Flexbox/Grid/响应式",
                    "children": [
                        {
                            "id": "fe-skill-1-2-1",
                            "name": "Flexbox",
                            "level": 2,
                            "description": "弹性盒模型布局",
                            "children": [],
                            "learning_goal": "熟练使用 Flexbox 实现各种布局",
                            "resources": [],
                            "mastery_criteria": "能够用 Flexbox 实现任意布局",
                            "status": "not_started",
                            "progress": 0,
                            "is_priority": True
                        },
                        {
                            "id": "fe-skill-1-2-2",
                            "name": "Grid",
                            "level": 2,
                            "description": "网格布局",
                            "children": [],
                            "learning_goal": "掌握 CSS Grid 二维布局",
                            "resources": [],
                            "mastery_criteria": "能够用 Grid 实现复杂二维布局",
                            "status": "not_started",
                            "progress": 0,
                            "is_priority": False
                        }
                    ],
                    "learning_goal": "掌握现代 CSS 布局方案",
                    "resources": [],
                    "mastery_criteria": "能独立实现复杂页面布局",
                    "status": "not_started",
                    "progress": 0,
                    "is_priority": True
                }
            ],
            "learning_goal": "扎实的页面构建能力",
            "resources": [],
            "mastery_criteria": "能够独立完成静态页面开发",
            "status": "not_started",
            "progress": 0,
            "is_priority": True
        },
        {
            "id": "fe-skill-2",
            "name": "JavaScript",
            "level": 0,
            "description": "前端核心编程语言",
            "children": [
                {
                    "id": "fe-skill-2-1",
                    "name": "ES6+ 语法",
                    "level": 1,
                    "description": "现代 JavaScript 语法特性",
                    "children": [],
                    "learning_goal": "掌握 ES6+ 全部新特性",
                    "resources": [],
                    "mastery_criteria": "熟练运用箭头函数、解构、展开等语法",
                    "status": "not_started",
                    "progress": 0,
                    "is_priority": True
                },
                {
                    "id": "fe-skill-2-2",
                    "name": "异步编程",
                    "level": 1,
                    "description": "Promise/async-await/事件循环",
                    "children": [],
                    "learning_goal": "深入理解 JavaScript 异步编程",
                    "resources": [],
                    "mastery_criteria": "掌握 Promise 和 async/await，理解事件循环",
                    "status": "not_started",
                    "progress": 0,
                    "is_priority": True
                }
            ],
            "learning_goal": "熟练运用 JavaScript 进行开发",
            "resources": [],
            "mastery_criteria": "能够独立开发复杂前端交互功能",
            "status": "not_started",
            "progress": 0,
            "is_priority": True
        },
        {
            "id": "fe-skill-3",
            "name": "React 框架",
            "level": 0,
            "description": "主流前端 UI 框架",
            "children": [
                {
                    "id": "fe-skill-3-1",
                    "name": "React Hooks",
                    "level": 1,
                    "description": "函数组件状态与副作用",
                    "children": [],
                    "learning_goal": "精通常用 Hooks 用法",
                    "resources": [],
                    "mastery_criteria": "熟练使用 useState/useEffect/useContext 等",
                    "status": "not_started",
                    "progress": 0,
                    "is_priority": True
                },
                {
                    "id": "fe-skill-3-2",
                    "name": "状态管理",
                    "level": 1,
                    "description": "Redux/Zustand/Context",
                    "children": [],
                    "learning_goal": "掌握前端状态管理方案",
                    "resources": [],
                    "mastery_criteria": "能够根据场景选择合适的状态管理方案",
                    "status": "not_started",
                    "progress": 0,
                    "is_priority": False
                }
            ],
            "learning_goal": "掌握 React 全家桶",
            "resources": [],
            "mastery_criteria": "能够独立开发中大型 React 应用",
            "status": "not_started",
            "progress": 0,
            "is_priority": True
        }
    ]
}


# ========== 后端开发工程师路径 ==========
BACKEND_PATHWAY = {
    "position_id": 2,
    "position_title": "后端开发工程师",
    "description": "从零基础到高级后端工程师的成长路线，涵盖编程语言、数据库、框架、分布式系统等核心技能。",
    "difficulty": "入门级",
    "estimated_duration": "8-14 个月",
    "phases": [
        {
            "index": 0,
            "name": "入门阶段",
            "duration": "2-3 个月",
            "description": "掌握一门编程语言和基础数据库知识，能够开发简单 Web 应用",
            "milestones": [
                "熟练掌握 Python/Java 基础语法",
                "掌握 SQL 基础和数据库设计",
                "独立完成一个简单 CRUD 项目"
            ],
            "promotion_criteria": "完成 2 个以上后端项目，通过基础能力考核"
        },
        {
            "index": 1,
            "name": "进阶阶段",
            "duration": "3-5 个月",
            "description": "掌握主流框架和中间件，能够参与企业级后端开发",
            "milestones": [
                "熟练使用主流后端框架（FastAPI/Spring Boot）",
                "掌握 Redis 缓存和消息队列",
                "了解微服务架构和 RESTful API 设计"
            ],
            "promotion_criteria": "独立完成 1 个中大型后端项目，通过框架能力考核"
        },
        {
            "index": 2,
            "name": "高级阶段",
            "duration": "3-6 个月",
            "description": "深入理解系统架构，具备高并发高可用系统设计能力",
            "milestones": [
                "掌握分布式系统设计",
                "具备数据库优化能力",
                "能够进行技术方案设计和技术选型"
            ],
            "promotion_criteria": "主导 1 个中大型项目后端架构设计，具备技术方案输出能力"
        }
    ],
    "nodes": [
        {
            "id": "be-0-1",
            "phase_index": 0,
            "order": 1,
            "title": "编程语言基础",
            "description": "掌握 Python/Java 核心语法和编程思维",
            "core_tasks": ["Python/Java 基础语法", "面向对象编程", "数据结构基础", "常用算法"],
            "milestones": ["完成 50+ 编程练习题", "实现常见数据结构"],
            "resources": [
                {"type": "book", "name": "Python 编程从入门到实践", "url": "https://github.com/ehmatthes/pcc_2e", "description": "Python 入门经典教材"},
                {"type": "article", "name": "Python 官方文档", "url": "https://docs.python.org/zh-cn/3/", "description": "Python 官方文档"}
            ],
            "mastery_criteria": "能够独立完成中等难度的编程题"
        },
        {
            "id": "be-0-2",
            "phase_index": 0,
            "order": 2,
            "title": "数据库基础",
            "description": "掌握关系型数据库和 SQL 语言",
            "core_tasks": ["SQL 语法", "数据库设计", "索引基础", "事务与并发"],
            "milestones": ["设计完整数据库 schema", "编写复杂 SQL 查询"],
            "resources": [
                {"type": "article", "name": "PostgreSQL 教程", "url": "https://www.runoob.com/postgresql/postgresql-tutorial.html", "description": "PostgreSQL 入门教程"},
                {"type": "book", "name": "SQL 必知必会", "url": "https://github.com/justjavac/sql-in-10-mins", "description": "SQL 入门经典"}
            ],
            "mastery_criteria": "能够设计合理的数据库 schema 并编写高效 SQL"
        },
        {
            "id": "be-1-1",
            "phase_index": 1,
            "order": 1,
            "title": "后端框架",
            "description": "掌握主流后端框架开发",
            "core_tasks": ["FastAPI/Spring Boot 框架", "RESTful API 设计", "ORM 使用", "中间件开发"],
            "milestones": ["开发完整 RESTful API", "实现用户认证授权"],
            "resources": [
                {"type": "article", "name": "FastAPI 官方文档", "url": "https://fastapi.tiangolo.com/zh/", "description": "FastAPI 官方中文文档"},
                {"type": "project", "name": "FastAPI 示例项目", "url": "https://github.com/tiangolo/full-stack-fastapi-postgresql", "description": "Full Stack FastAPI 模板"}
            ],
            "mastery_criteria": "能够独立开发完整的后端 API 服务"
        },
        {
            "id": "be-1-2",
            "phase_index": 1,
            "order": 2,
            "title": "缓存与消息队列",
            "description": "掌握 Redis 和消息中间件",
            "core_tasks": ["Redis 数据结构与使用", "缓存策略", "消息队列基础", "异步任务处理"],
            "milestones": ["实现缓存优化方案", "搭建异步任务系统"],
            "resources": [
                {"type": "article", "name": "Redis 官方文档", "url": "https://redis.io/docs/", "description": "Redis 官方文档"},
                {"type": "book", "name": "Redis 设计与实现", "url": "https://redisbook.readthedocs.io/", "description": "Redis 内部实现详解"}
            ],
            "mastery_criteria": "能够合理使用缓存和消息队列优化系统"
        },
        {
            "id": "be-2-1",
            "phase_index": 2,
            "order": 1,
            "title": "分布式系统",
            "description": "掌握分布式系统设计与实践",
            "core_tasks": ["分布式架构原理", "微服务设计", "分布式锁", "服务治理"],
            "milestones": ["设计分布式系统架构", "实现服务注册发现"],
            "resources": [
                {"type": "book", "name": "DDIA", "url": "https://github.com/Vonng/ddia", "description": "数据密集型应用系统设计"},
                {"type": "article", "name": "分布式系统概览", "url": "https://github.com/doocs/advanced-java", "description": "Java 进阶知识"}
            ],
            "mastery_criteria": "能够设计和实现分布式系统"
        },
        {
            "id": "be-2-2",
            "phase_index": 2,
            "order": 2,
            "title": "性能优化与架构设计",
            "description": "掌握系统性能优化和架构设计能力",
            "core_tasks": ["数据库优化", "系统性能调优", "高可用架构", "技术选型"],
            "milestones": ["优化慢查询 10 倍以上", "设计高可用方案"],
            "resources": [
                {"type": "article", "name": "数据库优化指南", "url": "https://use-the-index-luke.com/zh", "description": "SQL 索引优化指南"},
                {"type": "book", "name": "高可用架构", "url": "https://github.com/binhnguyennus/awesome-scalability", "description": "可扩展性架构设计"}
            ],
            "mastery_criteria": "能够独立进行系统架构设计和性能优化"
        }
    ],
    "skill_tree": [
        {
            "id": "be-skill-1",
            "name": "编程语言",
            "level": 0,
            "description": "后端开发语言基础",
            "children": [
                {
                    "id": "be-skill-1-1",
                    "name": "Python",
                    "level": 1,
                    "description": "Python 语言与生态",
                    "children": [],
                    "learning_goal": "熟练掌握 Python 开发",
                    "resources": [],
                    "mastery_criteria": "能够独立开发 Python 后端应用",
                    "status": "not_started",
                    "progress": 0,
                    "is_priority": True
                }
            ],
            "learning_goal": "扎实的编程基础",
            "resources": [],
            "mastery_criteria": "能够用所选语言独立开发应用",
            "status": "not_started",
            "progress": 0,
            "is_priority": True
        },
        {
            "id": "be-skill-2",
            "name": "数据库",
            "level": 0,
            "description": "数据库技术栈",
            "children": [
                {
                    "id": "be-skill-2-1",
                    "name": "SQL 与关系型数据库",
                    "level": 1,
                    "description": "PostgreSQL/MySQL 基础",
                    "children": [
                        {
                            "id": "be-skill-2-1-1",
                            "name": "SQL 查询优化",
                            "level": 2,
                            "description": "索引与查询优化",
                            "children": [],
                            "learning_goal": "掌握 SQL 优化技巧",
                            "resources": [],
                            "mastery_criteria": "能够优化慢查询",
                            "status": "not_started",
                            "progress": 0,
                            "is_priority": False
                        }
                    ],
                    "learning_goal": "掌握关系型数据库使用",
                    "resources": [],
                    "mastery_criteria": "能够设计数据库和编写高效 SQL",
                    "status": "not_started",
                    "progress": 0,
                    "is_priority": True
                },
                {
                    "id": "be-skill-2-2",
                    "name": "Redis",
                    "level": 1,
                    "description": "缓存数据库",
                    "children": [],
                    "learning_goal": "掌握 Redis 数据结构和使用场景",
                    "resources": [],
                    "mastery_criteria": "能够合理使用 Redis 优化系统",
                    "status": "not_started",
                    "progress": 0,
                    "is_priority": False
                }
            ],
            "learning_goal": "全面的数据库能力",
            "resources": [],
            "mastery_criteria": "能够设计和优化数据库系统",
            "status": "not_started",
            "progress": 0,
            "is_priority": True
        },
        {
            "id": "be-skill-3",
            "name": "后端框架",
            "level": 0,
            "description": "Web 开发框架",
            "children": [
                {
                    "id": "be-skill-3-1",
                    "name": "FastAPI",
                    "level": 1,
                    "description": "Python 高性能 Web 框架",
                    "children": [],
                    "learning_goal": "精通 FastAPI 开发",
                    "resources": [],
                    "mastery_criteria": "能够独立开发完整后端服务",
                    "status": "not_started",
                    "progress": 0,
                    "is_priority": True
                }
            ],
            "learning_goal": "掌握主流后端框架",
            "resources": [],
            "mastery_criteria": "能够使用框架独立开发项目",
            "status": "not_started",
            "progress": 0,
            "is_priority": True
        }
    ]
}


# ========== 产品经理路径 ==========
PRODUCT_PATHWAY = {
    "position_id": 3,
    "position_title": "产品经理",
    "description": "从零基础到高级产品经理的成长路线，涵盖需求分析、产品设计、项目管理、数据驱动等核心能力。",
    "difficulty": "入门级",
    "estimated_duration": "6-10 个月",
    "phases": [
        {
            "index": 0,
            "name": "入门阶段",
            "duration": "1-2 个月",
            "description": "了解产品经理工作内容，掌握基础工具和方法论",
            "milestones": [
                "掌握需求调研方法",
                "能够编写 PRD 文档",
                "熟练使用原型设计工具"
            ],
            "promotion_criteria": "独立完成 1 份完整产品需求文档"
        },
        {
            "index": 1,
            "name": "进阶阶段",
            "duration": "2-4 个月",
            "description": "掌握产品设计和项目管理能力，能够独立负责功能模块",
            "milestones": [
                "具备产品功能设计能力",
                "掌握项目管理方法",
                "能够进行数据分析和效果评估"
            ],
            "promotion_criteria": "独立负责 1 个完整功能模块从 0 到 1 上线"
        },
        {
            "index": 2,
            "name": "高级阶段",
            "duration": "3-4 个月",
            "description": "具备产品规划和战略思维，能够主导产品线方向",
            "milestones": [
                "具备产品规划能力",
                "掌握商业模式分析",
                "能够进行团队协作和跨部门沟通"
            ],
            "promotion_criteria": "主导 1 条产品线或 1 个重要产品方向"
        }
    ],
    "nodes": [
        {
            "id": "pm-0-1",
            "phase_index": 0,
            "order": 1,
            "title": "产品思维与方法论",
            "description": "建立产品思维，掌握产品经理工作方法",
            "core_tasks": ["用户思维培养", "产品方法论学习", "行业分析方法", "竞品分析"],
            "milestones": ["完成 3 个产品分析报告", "输出 1 份竞品分析"],
            "resources": [
                {"type": "book", "name": "人人都是产品经理", "url": "https://book.douban.com/subject/4723930/", "description": "产品经理入门经典"},
                {"type": "article", "name": "产品分析框架", "url": "https://www.woshipm.com/", "description": "人人都是产品经理社区"}
            ],
            "mastery_criteria": "能够用产品思维分析问题并输出方案"
        },
        {
            "id": "pm-0-2",
            "phase_index": 0,
            "order": 2,
            "title": "需求分析与文档",
            "description": "掌握需求调研和 PRD 撰写",
            "core_tasks": ["用户调研方法", "需求分析技巧", "PRD 文档撰写", "用例设计"],
            "milestones": ["独立完成 1 份完整 PRD", "设计 10+ 用户故事"],
            "resources": [
                {"type": "book", "name": "用户故事地图", "url": "https://book.douban.com/subject/26827456/", "description": "需求分析方法"},
                {"type": "article", "name": "PRD 撰写指南", "url": "https://www.woshipm.com/pmd/203723.html", "description": "PRD 模板与写法"}
            ],
            "mastery_criteria": "能够独立完成高质量的需求文档"
        },
        {
            "id": "pm-1-1",
            "phase_index": 1,
            "order": 1,
            "title": "产品设计",
            "description": "掌握产品功能设计和交互设计",
            "core_tasks": ["功能架构设计", "交互设计原则", "原型工具使用", "UI 基础认知"],
            "milestones": ["完成 1 个完整产品原型", "输出产品设计方案"],
            "resources": [
                {"type": "article", "name": "交互设计指南", "url": "https://www.nngroup.com/articles/", "description": "Nielsen Norman Group 设计文章"},
                {"type": "book", "name": "设计心理学", "url": "https://book.douban.com/subject/4859621/", "description": "设计经典"}
            ],
            "mastery_criteria": "能够独立完成产品功能和交互设计"
        },
        {
            "id": "pm-1-2",
            "phase_index": 1,
            "order": 2,
            "title": "项目管理与协作",
            "description": "掌握项目管理和团队协作方法",
            "core_tasks": ["敏捷开发流程", "项目排期", "跨部门协作", "风险管理"],
            "milestones": ["主导 1 个项目从 0 到 1 上线", "掌握敏捷方法论"],
            "resources": [
                {"type": "book", "name": "用户故事与敏捷方法", "url": "https://book.douban.com/subject/5322072/", "description": "敏捷开发经典"},
                {"type": "article", "name": "Scrum 指南", "url": "https://www.scrum.org/resources/scrum-guide", "description": "官方 Scrum 指南"}
            ],
            "mastery_criteria": "能够管理中型项目并推动落地"
        },
        {
            "id": "pm-2-1",
            "phase_index": 2,
            "order": 1,
            "title": "数据分析",
            "description": "掌握数据驱动产品决策的方法",
            "core_tasks": ["数据指标体系", "A/B 测试", "用户行为分析", "数据驱动决策"],
            "milestones": ["设计产品数据指标体系", "完成 1 次完整数据分析报告"],
            "resources": [
                {"type": "book", "name": "精益数据分析", "url": "https://book.douban.com/subject/26278639/", "description": "数据分析方法"},
                {"type": "article", "name": "数据指标体系搭建", "url": "https://www.woshipm.com/data-analysis/", "description": "数据分析专栏"}
            ],
            "mastery_criteria": "能够通过数据驱动产品决策"
        },
        {
            "id": "pm-2-2",
            "phase_index": 2,
            "order": 2,
            "title": "产品战略与规划",
            "description": "具备产品规划和战略思维能力",
            "core_tasks": ["产品路线图", "商业模式分析", "市场定位", "竞争策略"],
            "milestones": ["制定年度产品路线图", "输出产品战略分析"],
            "resources": [
                {"type": "book", "name": "启示录", "url": "https://book.douban.com/subject/5322072/", "description": "产品管理圣经"},
                {"type": "book", "name": "跨越鸿沟", "url": "https://book.douban.com/subject/4263709/", "description": "产品生命周期理论"}
            ],
            "mastery_criteria": "能够制定产品战略和规划"
        }
    ],
    "skill_tree": [
        {
            "id": "pm-skill-1",
            "name": "需求分析",
            "level": 0,
            "description": "需求挖掘与分析能力",
            "children": [
                {
                    "id": "pm-skill-1-1",
                    "name": "用户调研",
                    "level": 1,
                    "description": "用户访谈与问卷",
                    "children": [],
                    "learning_goal": "掌握用户调研方法",
                    "resources": [],
                    "mastery_criteria": "能够独立完成用户调研",
                    "status": "not_started",
                    "progress": 0,
                    "is_priority": True
                },
                {
                    "id": "pm-skill-1-2",
                    "name": "PRD 撰写",
                    "level": 1,
                    "description": "产品需求文档",
                    "children": [],
                    "learning_goal": "能够撰写高质量 PRD",
                    "resources": [],
                    "mastery_criteria": "独立完成完整 PRD 文档",
                    "status": "not_started",
                    "progress": 0,
                    "is_priority": True
                }
            ],
            "learning_goal": "精准的需求分析能力",
            "resources": [],
            "mastery_criteria": "能够深入挖掘需求并转化为产品方案",
            "status": "not_started",
            "progress": 0,
            "is_priority": True
        },
        {
            "id": "pm-skill-2",
            "name": "产品设计",
            "level": 0,
            "description": "产品功能与交互设计",
            "children": [
                {
                    "id": "pm-skill-2-1",
                    "name": "功能设计",
                    "level": 1,
                    "description": "产品功能架构设计",
                    "children": [],
                    "learning_goal": "掌握产品功能设计方法",
                    "resources": [],
                    "mastery_criteria": "能够独立完成功能设计方案",
                    "status": "not_started",
                    "progress": 0,
                    "is_priority": True
                },
                {
                    "id": "pm-skill-2-2",
                    "name": "原型设计",
                    "level": 1,
                    "description": "Axure/Figma 原型",
                    "children": [],
                    "learning_goal": "熟练使用原型工具",
                    "resources": [],
                    "mastery_criteria": "能够独立完成高保真原型",
                    "status": "not_started",
                    "progress": 0,
                    "is_priority": False
                }
            ],
            "learning_goal": "优秀的产品设计能力",
            "resources": [],
            "mastery_criteria": "能够设计出用户体验良好的产品",
            "status": "not_started",
            "progress": 0,
            "is_priority": True
        },
        {
            "id": "pm-skill-3",
            "name": "项目管理",
            "level": 0,
            "description": "项目推进与协作",
            "children": [
                {
                    "id": "pm-skill-3-1",
                    "name": "敏捷开发",
                    "level": 1,
                    "description": "Scrum/Kanban 方法",
                    "children": [],
                    "learning_goal": "掌握敏捷开发方法论",
                    "resources": [],
                    "mastery_criteria": "能够推动敏捷项目落地",
                    "status": "not_started",
                    "progress": 0,
                    "is_priority": False
                }
            ],
            "learning_goal": "高效的项目管理能力",
            "resources": [],
            "mastery_criteria": "能够推动项目按时高质量交付",
            "status": "not_started",
            "progress": 0,
            "is_priority": False
        }
    ]
}

# 所有路径模板列表
PATHWAY_TEMPLATES = [
    FRONTEND_PATHWAY,
    BACKEND_PATHWAY,
    PRODUCT_PATHWAY,
]
