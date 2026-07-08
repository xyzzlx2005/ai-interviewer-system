"""扩展职业路径模板（P2 补充）

补充 3 个热门岗位路径：
- 软件测试工程师（QA）
- 数据分析师
- 运维/DevOps 工程师

遵循与 pathway_templates.py 相同的设计原则：
- 三阶段：入门 → 进阶 → 高级
- 每阶段 2-3 个核心节点
- 技能树 2-3 层深度
- 零预算：资源指向官方文档/开源资源
"""

# ========== 软件测试工程师路径 ==========
QA_TESTING_PATHWAY = {
    "position_id": 4,
    "position_title": "软件测试工程师",
    "description": "从功能测试到自动化测试的完整成长路线，覆盖测试理论、工具使用、自动化框架与性能测试。",
    "difficulty": "入门级",
    "estimated_duration": "6-10 个月",
    "phases": [
        {
            "index": 0,
            "name": "入门阶段",
            "duration": "2-3 个月",
            "description": "掌握测试基础理论和功能测试方法，能够独立完成测试用例设计与执行",
            "milestones": [
                "掌握软件测试基础理论和方法",
                "能够设计完整的测试用例",
                "熟练使用缺陷管理工具"
            ],
            "promotion_criteria": "独立完成中型项目的功能测试，产出高质量测试报告"
        },
        {
            "index": 1,
            "name": "进阶阶段",
            "duration": "2-3 个月",
            "description": "掌握自动化测试工具和框架，能够编写自动化测试脚本",
            "milestones": [
                "掌握 Selenium/Appium 自动化测试",
                "熟练使用接口测试工具",
                "了解 CI/CD 集成测试"
            ],
            "promotion_criteria": "独立搭建自动化测试框架，自动化用例覆盖率达到 60%"
        },
        {
            "index": 2,
            "name": "高级阶段",
            "duration": "2-4 个月",
            "description": "深入性能测试和测试架构，具备测试方案设计能力",
            "milestones": [
                "掌握性能测试方法和工具",
                "具备测试架构设计能力",
                "了解测试左移和质量保障体系"
            ],
            "promotion_criteria": "主导性能测试项目，设计团队测试流程规范"
        }
    ],
    "nodes": [
        {
            "id": "qa-0-1",
            "phase_index": 0,
            "order": 1,
            "title": "软件测试基础",
            "description": "掌握软件测试理论、测试方法和测试流程",
            "core_tasks": ["学习测试基础理论", "掌握测试用例设计方法", "了解测试流程和规范"],
            "milestones": ["设计完整的测试用例集", "理解各种测试类型"],
            "resources": [
                {"type": "article", "name": "软件测试入门教程", "url": "https://www.runoob.com/software-testing/software-testing-tutorial.html", "description": "菜鸟教程 软件测试基础"}
            ],
            "mastery_criteria": "能够独立设计测试用例并执行测试"
        },
        {
            "id": "qa-0-2",
            "phase_index": 0,
            "order": 2,
            "title": "功能测试实战",
            "description": "掌握功能测试方法、缺陷管理和测试报告撰写",
            "core_tasks": ["功能测试方法", "缺陷管理流程", "测试报告撰写", "兼容性测试"],
            "milestones": ["独立执行功能测试", "规范提交缺陷"],
            "resources": [
                {"type": "article", "name": "Jira 使用指南", "url": "https://www.atlassian.com/software/jira/guides", "description": "Jira 官方文档"}
            ],
            "mastery_criteria": "能够独立完成功能测试并产出测试报告"
        },
        {
            "id": "qa-1-1",
            "phase_index": 1,
            "order": 1,
            "title": "接口测试",
            "description": "掌握接口测试方法和工具，能够独立完成接口自动化测试",
            "core_tasks": ["HTTP/HTTPS 协议", "Postman 使用", "接口自动化框架", "断言与校验"],
            "milestones": ["用 Postman 完成接口测试", "编写接口自动化脚本"],
            "resources": [
                {"type": "article", "name": "Postman 官方文档", "url": "https://learning.postman.com/docs/introduction/overview/", "description": "Postman 官方学习文档"}
            ],
            "mastery_criteria": "能够独立完成接口自动化测试"
        },
        {
            "id": "qa-1-2",
            "phase_index": 1,
            "order": 2,
            "title": "UI 自动化测试",
            "description": "掌握 Selenium/Appium 自动化测试框架",
            "core_tasks": ["Selenium WebDriver", "元素定位与操作", "测试框架设计", "Page Object 模式"],
            "milestones": ["编写 UI 自动化测试用例", "搭建自动化测试框架"],
            "resources": [
                {"type": "article", "name": "Selenium 官方文档", "url": "https://www.selenium.dev/documentation/", "description": "Selenium 官方文档"}
            ],
            "mastery_criteria": "能够使用 Page Object 模式编写可维护的自动化测试"
        },
        {
            "id": "qa-2-1",
            "phase_index": 2,
            "order": 1,
            "title": "性能测试",
            "description": "掌握性能测试方法、工具和性能调优思路",
            "core_tasks": ["性能测试理论", "JMeter 使用", "性能指标分析", "性能调优思路"],
            "milestones": ["设计性能测试场景", "分析性能瓶颈"],
            "resources": [
                {"type": "article", "name": "JMeter 官方文档", "url": "https://jmeter.apache.org/usermanual/index.html", "description": "Apache JMeter 官方用户手册"}
            ],
            "mastery_criteria": "能够独立完成性能测试并出具性能测试报告"
        },
        {
            "id": "qa-2-2",
            "phase_index": 2,
            "order": 2,
            "title": "测试架构与质量保障",
            "description": "深入理解测试架构设计和质量保障体系建设",
            "core_tasks": ["CI/CD 集成测试", "测试左移", "质量度量体系", "测试流程优化"],
            "milestones": ["构建 CI/CD 测试流水线", "设计质量度量指标"],
            "resources": [
                {"type": "article", "name": "Jenkins 官方文档", "url": "https://www.jenkins.io/doc/", "description": "Jenkins 官方文档"}
            ],
            "mastery_criteria": "能够设计团队测试流程和质量保障体系"
        }
    ],
    "skill_tree": [
        {
            "id": "qa-skill-1",
            "name": "测试基础",
            "level": 0,
            "description": "软件测试理论与方法",
            "children": [
                {
                    "id": "qa-skill-1-1",
                    "name": "测试理论",
                    "level": 1,
                    "description": "测试方法与流程",
                    "children": [],
                    "learning_goal": "掌握软件测试基础理论",
                    "resources": [],
                    "mastery_criteria": "理解各种测试类型和方法",
                    "status": "not_started",
                    "progress": 0,
                    "is_priority": True
                },
                {
                    "id": "qa-skill-1-2",
                    "name": "用例设计",
                    "level": 1,
                    "description": "测试用例设计方法",
                    "children": [],
                    "learning_goal": "熟练设计测试用例",
                    "resources": [],
                    "mastery_criteria": "能够设计覆盖全面的测试用例",
                    "status": "not_started",
                    "progress": 0,
                    "is_priority": True
                }
            ],
            "learning_goal": "扎实的测试理论基础",
            "resources": [],
            "mastery_criteria": "能够独立设计测试方案和用例",
            "status": "not_started",
            "progress": 0,
            "is_priority": True
        },
        {
            "id": "qa-skill-2",
            "name": "自动化测试",
            "level": 0,
            "description": "自动化测试工具与框架",
            "children": [
                {
                    "id": "qa-skill-2-1",
                    "name": "接口测试",
                    "level": 1,
                    "description": "Postman/HttpClient",
                    "children": [],
                    "learning_goal": "掌握接口自动化测试",
                    "resources": [],
                    "mastery_criteria": "能够独立完成接口自动化",
                    "status": "not_started",
                    "progress": 0,
                    "is_priority": True
                },
                {
                    "id": "qa-skill-2-2",
                    "name": "UI 自动化",
                    "level": 1,
                    "description": "Selenium/Appium",
                    "children": [],
                    "learning_goal": "掌握 UI 自动化测试",
                    "resources": [],
                    "mastery_criteria": "能够编写可维护的 UI 自动化用例",
                    "status": "not_started",
                    "progress": 0,
                    "is_priority": False
                }
            ],
            "learning_goal": "全面的自动化测试能力",
            "resources": [],
            "mastery_criteria": "能够搭建自动化测试框架",
            "status": "not_started",
            "progress": 0,
            "is_priority": True
        },
        {
            "id": "qa-skill-3",
            "name": "测试工具",
            "level": 0,
            "description": "测试工具链与平台",
            "children": [
                {
                    "id": "qa-skill-3-1",
                    "name": "性能测试",
                    "level": 1,
                    "description": "JMeter/Locust",
                    "children": [],
                    "learning_goal": "掌握性能测试方法",
                    "resources": [],
                    "mastery_criteria": "能够独立完成性能测试",
                    "status": "not_started",
                    "progress": 0,
                    "is_priority": False
                },
                {
                    "id": "qa-skill-3-2",
                    "name": "CI/CD",
                    "level": 1,
                    "description": "Jenkins/GitLab CI",
                    "children": [],
                    "learning_goal": "掌握 CI/CD 集成测试",
                    "resources": [],
                    "mastery_criteria": "能够搭建自动化测试流水线",
                    "status": "not_started",
                    "progress": 0,
                    "is_priority": False
                }
            ],
            "learning_goal": "熟练使用各类测试工具",
            "resources": [],
            "mastery_criteria": "能够搭建完整的测试工具链",
            "status": "not_started",
            "progress": 0,
            "is_priority": False
        }
    ]
}

# ========== 数据分析师路径 ==========
DATA_ANALYST_PATHWAY = {
    "position_id": 5,
    "position_title": "数据分析师",
    "description": "从数据处理到商业分析的完整成长路线，覆盖 SQL、Python 数据分析、可视化与商业思维。",
    "difficulty": "入门级",
    "estimated_duration": "5-9 个月",
    "phases": [
        {
            "index": 0,
            "name": "入门阶段",
            "duration": "1-2 个月",
            "description": "掌握数据分析基础工具和 SQL 数据查询能力",
            "milestones": [
                "熟练使用 SQL 进行数据查询",
                "掌握 Excel 高级功能",
                "了解统计学基础"
            ],
            "promotion_criteria": "能够独立完成数据提取和基础分析"
        },
        {
            "index": 1,
            "name": "进阶阶段",
            "duration": "2-3 个月",
            "description": "掌握 Python 数据分析和可视化工具，能够完成专题分析",
            "milestones": [
                "掌握 Python 数据分析库",
                "熟练使用数据可视化工具",
                "能够撰写分析报告"
            ],
            "promotion_criteria": "独立完成业务专题分析并产出分析报告"
        },
        {
            "index": 2,
            "name": "高级阶段",
            "duration": "2-4 个月",
            "description": "深入机器学习和数据挖掘，具备建模和策略优化能力",
            "milestones": [
                "掌握常用机器学习算法",
                "具备数据建模能力",
                "了解大数据处理技术"
            ],
            "promotion_criteria": "能够独立完成数据建模项目并驱动业务决策"
        }
    ],
    "nodes": [
        {
            "id": "da-0-1",
            "phase_index": 0,
            "order": 1,
            "title": "SQL 数据查询",
            "description": "掌握 SQL 查询语法和数据库操作",
            "core_tasks": ["SQL 基础语法", "多表关联查询", "聚合与分组", "窗口函数"],
            "milestones": ["熟练编写复杂 SQL 查询", "理解数据库设计"],
            "resources": [
                {"type": "course", "name": "SQL 教程", "url": "https://www.runoob.com/sql/sql-tutorial.html", "description": "菜鸟教程 SQL 基础"},
                {"type": "article", "name": "LeetCode SQL 练习", "url": "https://leetcode.cn/problemset/database/", "description": "LeetCode 数据库题库"}
            ],
            "mastery_criteria": "能够编写复杂 SQL 查询满足业务需求"
        },
        {
            "id": "da-0-2",
            "phase_index": 0,
            "order": 2,
            "title": "Excel 与统计学基础",
            "description": "掌握 Excel 高级功能和统计学基础知识",
            "core_tasks": ["Excel 高级函数", "数据透视表", "描述性统计", "概率基础"],
            "milestones": ["熟练使用数据透视表", "理解统计指标含义"],
            "resources": [
                {"type": "article", "name": "Excel 教程", "url": "https://support.microsoft.com/zh-cn/excel", "description": "Microsoft Excel 官方帮助"}
            ],
            "mastery_criteria": "能够使用 Excel 完成数据分析任务"
        },
        {
            "id": "da-1-1",
            "phase_index": 1,
            "order": 1,
            "title": "Python 数据分析",
            "description": "掌握 Python 数据分析核心库",
            "core_tasks": ["NumPy 数值计算", "Pandas 数据处理", "数据清洗技巧", "特征工程基础"],
            "milestones": ["熟练使用 Pandas 处理数据", "完成数据清洗项目"],
            "resources": [
                {"type": "book", "name": "利用 Python 进行数据分析", "url": "https://wesmckinney.com/book/", "description": "Python for Data Analysis 官方在线版"}
            ],
            "mastery_criteria": "能够使用 Python 完成复杂数据处理任务"
        },
        {
            "id": "da-1-2",
            "phase_index": 1,
            "order": 2,
            "title": "数据可视化",
            "description": "掌握数据可视化工具和图表设计原则",
            "core_tasks": ["Matplotlib/Seaborn", "Tableau/Power BI", "图表设计原则", "数据故事化"],
            "milestones": ["制作专业的数据看板", "用图表讲述数据故事"],
            "resources": [
                {"type": "article", "name": "Matplotlib 官方文档", "url": "https://matplotlib.org/stable/contents.html", "description": "Matplotlib 官方文档"}
            ],
            "mastery_criteria": "能够设计清晰有效的数据可视化方案"
        },
        {
            "id": "da-2-1",
            "phase_index": 2,
            "order": 1,
            "title": "机器学习基础",
            "description": "掌握常用机器学习算法和应用场景",
            "core_tasks": ["监督学习算法", "无监督学习算法", "模型评估方法", "Scikit-learn 使用"],
            "milestones": ["理解常用算法原理", "应用算法解决业务问题"],
            "resources": [
                {"type": "course", "name": "Andrew Ng 机器学习", "url": "https://www.coursera.org/learn/machine-learning", "description": "Coursera 机器学习课程"}
            ],
            "mastery_criteria": "能够选择合适算法并完成建模"
        },
        {
            "id": "da-2-2",
            "phase_index": 2,
            "order": 2,
            "title": "商业分析与策略",
            "description": "培养商业思维和数据驱动决策能力",
            "core_tasks": ["业务指标体系", "AB 测试方法", "增长数据分析", "策略分析方法"],
            "milestones": ["设计业务指标体系", "主导 AB 测试分析"],
            "resources": [
                {"type": "book", "name": "精益数据分析", "url": "https://book.douban.com/subject/25779152/", "description": "Lean Analytics 中译本"}
            ],
            "mastery_criteria": "能够通过数据分析驱动业务决策"
        }
    ],
    "skill_tree": [
        {
            "id": "da-skill-1",
            "name": "数据工具",
            "level": 0,
            "description": "数据分析基础工具",
            "children": [
                {
                    "id": "da-skill-1-1",
                    "name": "SQL",
                    "level": 1,
                    "description": "数据库查询语言",
                    "children": [],
                    "learning_goal": "熟练编写 SQL 查询",
                    "resources": [],
                    "mastery_criteria": "能够编写复杂 SQL",
                    "status": "not_started",
                    "progress": 0,
                    "is_priority": True
                },
                {
                    "id": "da-skill-1-2",
                    "name": "Python",
                    "level": 1,
                    "description": "Pandas/Numpy",
                    "children": [],
                    "learning_goal": "掌握 Python 数据分析",
                    "resources": [],
                    "mastery_criteria": "熟练使用 Pandas 处理数据",
                    "status": "not_started",
                    "progress": 0,
                    "is_priority": True
                }
            ],
            "learning_goal": "熟练使用数据分析工具",
            "resources": [],
            "mastery_criteria": "能够高效处理各类数据",
            "status": "not_started",
            "progress": 0,
            "is_priority": True
        },
        {
            "id": "da-skill-2",
            "name": "分析方法",
            "level": 0,
            "description": "数据分析方法与思维",
            "children": [
                {
                    "id": "da-skill-2-1",
                    "name": "统计学",
                    "level": 1,
                    "description": "统计分析基础",
                    "children": [],
                    "learning_goal": "掌握统计分析方法",
                    "resources": [],
                    "mastery_criteria": "理解统计概念并应用",
                    "status": "not_started",
                    "progress": 0,
                    "is_priority": True
                },
                {
                    "id": "da-skill-2-2",
                    "name": "可视化",
                    "level": 1,
                    "description": "数据可视化表达",
                    "children": [],
                    "learning_goal": "有效呈现数据洞察",
                    "resources": [],
                    "mastery_criteria": "设计专业的数据可视化",
                    "status": "not_started",
                    "progress": 0,
                    "is_priority": True
                }
            ],
            "learning_goal": "系统的数据分析思维",
            "resources": [],
            "mastery_criteria": "能够独立完成业务分析项目",
            "status": "not_started",
            "progress": 0,
            "is_priority": True
        },
        {
            "id": "da-skill-3",
            "name": "建模能力",
            "level": 0,
            "description": "机器学习与数据建模",
            "children": [
                {
                    "id": "da-skill-3-1",
                    "name": "机器学习",
                    "level": 1,
                    "description": "常用算法与应用",
                    "children": [],
                    "learning_goal": "掌握常用机器学习算法",
                    "resources": [],
                    "mastery_criteria": "能够应用算法解决问题",
                    "status": "not_started",
                    "progress": 0,
                    "is_priority": False
                },
                {
                    "id": "da-skill-3-2",
                    "name": "商业洞察",
                    "level": 1,
                    "description": "数据驱动决策",
                    "children": [],
                    "learning_goal": "培养数据驱动思维",
                    "resources": [],
                    "mastery_criteria": "通过数据分析驱动决策",
                    "status": "not_started",
                    "progress": 0,
                    "is_priority": False
                }
            ],
            "learning_goal": "高级数据建模能力",
            "resources": [],
            "mastery_criteria": "能够独立完成数据建模项目",
            "status": "not_started",
            "progress": 0,
            "is_priority": False
        }
    ]
}

# ========== 运维/DevOps 工程师路径 ==========
DEVOPS_PATHWAY = {
    "position_id": 6,
    "position_title": "运维/DevOps 工程师",
    "description": "从系统运维到 DevOps 的完整成长路线，覆盖 Linux、网络、云原生、CI/CD 与自动化运维。",
    "difficulty": "中级",
    "estimated_duration": "7-12 个月",
    "phases": [
        {
            "index": 0,
            "name": "入门阶段",
            "duration": "2-3 个月",
            "description": "掌握 Linux 系统管理和网络基础，能够完成基础运维工作",
            "milestones": [
                "熟练使用 Linux 命令行",
                "掌握 Shell 脚本编写",
                "理解网络基础协议"
            ],
            "promotion_criteria": "独立完成服务器基础运维和故障排查"
        },
        {
            "index": 1,
            "name": "进阶阶段",
            "duration": "2-3 个月",
            "description": "掌握容器化和 CI/CD 工具链，能够搭建自动化运维体系",
            "milestones": [
                "掌握 Docker 容器技术",
                "熟悉 Kubernetes 基础",
                "能够搭建 CI/CD 流水线"
            ],
            "promotion_criteria": "独立搭建容器化部署和 CI/CD 流水线"
        },
        {
            "index": 2,
            "name": "高级阶段",
            "duration": "3-6 个月",
            "description": "深入云原生和可观测性，具备架构设计和性能优化能力",
            "milestones": [
                "深入 Kubernetes 运维",
                "掌握监控告警体系",
                "了解基础设施即代码"
            ],
            "promotion_criteria": "主导云原生架构设计和平台稳定性建设"
        }
    ],
    "nodes": [
        {
            "id": "ops-0-1",
            "phase_index": 0,
            "order": 1,
            "title": "Linux 系统管理",
            "description": "掌握 Linux 系统管理和常用服务部署",
            "core_tasks": ["Linux 命令行", "用户与权限管理", "服务管理", "日志分析"],
            "milestones": ["熟练使用常用 Linux 命令", "部署常见服务"],
            "resources": [
                {"type": "article", "name": "鸟哥的 Linux 私房菜", "url": "https://linux.vbird.org/", "description": "经典 Linux 学习教程"}
            ],
            "mastery_criteria": "能够独立完成 Linux 系统管理工作"
        },
        {
            "id": "ops-0-2",
            "phase_index": 0,
            "order": 2,
            "title": "Shell 与网络基础",
            "description": "掌握 Shell 脚本编程和网络基础知识",
            "core_tasks": ["Shell 脚本编程", "TCP/IP 协议", "常见网络服务", "网络排错"],
            "milestones": ["编写自动化运维脚本", "排查常见网络问题"],
            "resources": [
                {"type": "article", "name": "Shell 脚本教程", "url": "https://www.runoob.com/linux/linux-shell.html", "description": "菜鸟教程 Shell 编程"}
            ],
            "mastery_criteria": "能够编写 Shell 脚本实现运维自动化"
        },
        {
            "id": "ops-1-1",
            "phase_index": 1,
            "order": 1,
            "title": "Docker 容器技术",
            "description": "掌握 Docker 容器化技术和镜像构建",
            "core_tasks": ["Docker 基础命令", "Dockerfile 编写", "容器网络", "数据卷管理"],
            "milestones": ["构建 Docker 镜像", "部署容器化应用"],
            "resources": [
                {"type": "article", "name": "Docker 官方文档", "url": "https://docs.docker.com/", "description": "Docker 官方文档"}
            ],
            "mastery_criteria": "能够使用 Docker 部署和管理应用"
        },
        {
            "id": "ops-1-2",
            "phase_index": 1,
            "order": 2,
            "title": "CI/CD 与自动化",
            "description": "掌握 CI/CD 工具链和自动化运维实践",
            "core_tasks": ["Jenkins/GitLab CI", "自动化部署", "配置管理", "Ansible 使用"],
            "milestones": ["搭建 CI/CD 流水线", "实现自动化部署"],
            "resources": [
                {"type": "article", "name": "GitLab CI/CD 文档", "url": "https://docs.gitlab.com/ee/ci/", "description": "GitLab CI/CD 官方文档"}
            ],
            "mastery_criteria": "能够搭建完整的 CI/CD 流水线"
        },
        {
            "id": "ops-2-1",
            "phase_index": 2,
            "order": 1,
            "title": "Kubernetes 云原生",
            "description": "深入 Kubernetes 集群管理和云原生技术",
            "core_tasks": ["K8s 架构与组件", "Pod 与控制器", "Service 与 Ingress", "Helm 包管理"],
            "milestones": ["部署和管理 K8s 集群", "排查容器化问题"],
            "resources": [
                {"type": "article", "name": "Kubernetes 官方文档", "url": "https://kubernetes.io/zh-cn/docs/home/", "description": "K8s 官方中文文档"}
            ],
            "mastery_criteria": "能够独立运维 Kubernetes 集群"
        },
        {
            "id": "ops-2-2",
            "phase_index": 2,
            "order": 2,
            "title": "监控与可观测性",
            "description": "构建监控告警体系和可观测性平台",
            "core_tasks": ["Prometheus/Grafana", "ELK 日志栈", "链路追踪", "告警策略"],
            "milestones": ["搭建监控告警系统", "实现全链路可观测"],
            "resources": [
                {"type": "article", "name": "Prometheus 官方文档", "url": "https://prometheus.io/docs/introduction/overview/", "description": "Prometheus 官方文档"}
            ],
            "mastery_criteria": "能够设计和实施完整的可观测性方案"
        }
    ],
    "skill_tree": [
        {
            "id": "ops-skill-1",
            "name": "系统运维",
            "level": 0,
            "description": "操作系统与基础运维",
            "children": [
                {
                    "id": "ops-skill-1-1",
                    "name": "Linux",
                    "level": 1,
                    "description": "Linux 系统管理",
                    "children": [],
                    "learning_goal": "熟练使用 Linux",
                    "resources": [],
                    "mastery_criteria": "独立完成系统运维",
                    "status": "not_started",
                    "progress": 0,
                    "is_priority": True
                },
                {
                    "id": "ops-skill-1-2",
                    "name": "网络基础",
                    "level": 1,
                    "description": "TCP/IP 与网络排错",
                    "children": [],
                    "learning_goal": "掌握网络基础知识",
                    "resources": [],
                    "mastery_criteria": "能够排查常见网络问题",
                    "status": "not_started",
                    "progress": 0,
                    "is_priority": True
                }
            ],
            "learning_goal": "扎实的系统运维基础",
            "resources": [],
            "mastery_criteria": "能够独立完成基础运维工作",
            "status": "not_started",
            "progress": 0,
            "is_priority": True
        },
        {
            "id": "ops-skill-2",
            "name": "云原生技术",
            "level": 0,
            "description": "容器化与编排",
            "children": [
                {
                    "id": "ops-skill-2-1",
                    "name": "Docker",
                    "level": 1,
                    "description": "容器化技术",
                    "children": [],
                    "learning_goal": "掌握 Docker 技术",
                    "resources": [],
                    "mastery_criteria": "熟练使用 Docker",
                    "status": "not_started",
                    "progress": 0,
                    "is_priority": True
                },
                {
                    "id": "ops-skill-2-2",
                    "name": "Kubernetes",
                    "level": 1,
                    "description": "容器编排",
                    "children": [],
                    "learning_goal": "掌握 K8s 运维",
                    "resources": [],
                    "mastery_criteria": "独立运维 K8s 集群",
                    "status": "not_started",
                    "progress": 0,
                    "is_priority": True
                }
            ],
            "learning_goal": "全面的云原生能力",
            "resources": [],
            "mastery_criteria": "能够设计云原生架构",
            "status": "not_started",
            "progress": 0,
            "is_priority": True
        },
        {
            "id": "ops-skill-3",
            "name": "DevOps 工具链",
            "level": 0,
            "description": "CI/CD 与自动化",
            "children": [
                {
                    "id": "ops-skill-3-1",
                    "name": "CI/CD",
                    "level": 1,
                    "description": "持续集成与部署",
                    "children": [],
                    "learning_goal": "搭建 CI/CD 流水线",
                    "resources": [],
                    "mastery_criteria": "设计自动化交付流程",
                    "status": "not_started",
                    "progress": 0,
                    "is_priority": False
                },
                {
                    "id": "ops-skill-3-2",
                    "name": "可观测性",
                    "level": 1,
                    "description": "监控日志追踪",
                    "children": [],
                    "learning_goal": "构建可观测性体系",
                    "resources": [],
                    "mastery_criteria": "设计监控告警方案",
                    "status": "not_started",
                    "progress": 0,
                    "is_priority": False
                }
            ],
            "learning_goal": "高效的 DevOps 工具链",
            "resources": [],
            "mastery_criteria": "能够构建完整的 DevOps 平台",
            "status": "not_started",
            "progress": 0,
            "is_priority": False
        }
    ]
}

# 扩展路径模板列表
EXTENDED_PATHWAY_TEMPLATES = [
    QA_TESTING_PATHWAY,
    DATA_ANALYST_PATHWAY,
    DEVOPS_PATHWAY,
]
