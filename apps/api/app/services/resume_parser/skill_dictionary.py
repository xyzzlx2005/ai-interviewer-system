"""技能关键词词典

按技术领域分类的中英文技能关键词词典，用于简历技能提取。
"""

from typing import Final


class SkillCategory:
    """技能分类"""

    FRONTEND = "frontend"
    BACKEND = "backend"
    DATABASE = "database"
    DEVOPS = "devops"
    TOOLS = "tools"
    LANGUAGES = "languages"
    FRAMEWORKS = "frameworks"
    MOBILE = "mobile"
    CLOUD = "cloud"
    AI_ML = "ai_ml"
    OTHER = "other"


SKILL_DICTIONARY: Final[dict[str, dict[str, list[str]]]] = {
    SkillCategory.FRONTEND: {
        "HTML": ["HTML", "HTML5", "超文本标记语言"],
        "CSS": ["CSS", "CSS3", "层叠样式表", "Sass", "Less", "SCSS", "Stylus"],
        "JavaScript": [
            "JavaScript", "JS", "TypeScript", "TS", "ES6", "ES7", "ES8",
            "ECMAScript", "JavaScript 编程语言",
        ],
        "React": ["React", "React.js", "ReactJS", "React Native", "Next.js", "NextJS"],
        "Vue": ["Vue", "Vue.js", "VueJS", "Vue2", "Vue3", "Nuxt.js", "NuxtJS"],
        "Angular": ["Angular", "AngularJS", "Angular.js"],
        "Webpack": ["Webpack", "Vite", "Rollup", "Parcel", "构建工具"],
        "jQuery": ["jQuery", "JQuery"],
        "Bootstrap": ["Bootstrap", "Element UI", "ElementUI", "Ant Design", "Antd"],
        "TailwindCSS": ["TailwindCSS", "Tailwind CSS", "Tailwind"],
    },
    SkillCategory.BACKEND: {
        "Python": ["Python", "Python3", "Py", "Python 编程语言"],
        "Java": ["Java", "J2EE", "JDK", "Java 编程语言"],
        "Go": ["Go", "Golang", "Go 语言"],
        "Node.js": ["Node.js", "NodeJS", "Node", "Express", "Koa", "NestJS", "Nest.js"],
        "PHP": ["PHP", "Laravel", "ThinkPHP", "Yii", "Symfony"],
        "Ruby": ["Ruby", "Ruby on Rails", "Rails"],
        "C++": ["C++", "CPP", "Cplusplus"],
        "C": ["C语言", "C 语言"],
        "Rust": ["Rust", "Rust 编程语言"],
        "Django": ["Django", "Django REST framework", "DRF", "Flask", "FastAPI", "Tornado"],
        "Spring": ["Spring", "Spring Boot", "SpringBoot", "Spring MVC", "MyBatis", "Hibernate"],
        "Gin": ["Gin", "Gin框架", "Gin 框架", "Beego", "Echo"],
    },
    SkillCategory.DATABASE: {
        "SQL": ["SQL", "SQL语言", "SQL 语言", "Structured Query Language", "SQL查询", "SQL 查询"],
        "MySQL": ["MySQL", "MySQL数据库", "MySQL 数据库"],
        "PostgreSQL": ["PostgreSQL", "Postgres", "PG"],
        "MongoDB": ["MongoDB", "Mongo", "NoSQL"],
        "Redis": ["Redis", "Redis缓存", "Redis 缓存"],
        "Oracle": ["Oracle", "Oracle数据库", "Oracle 数据库"],
        "SQL Server": ["SQL Server", "SQLServer", "MSSQL"],
        "SQLite": ["SQLite", "Sqlite"],
        "Elasticsearch": ["Elasticsearch", "ES", "Elastic Search"],
        "Cassandra": ["Cassandra"],
        "DynamoDB": ["DynamoDB", "Dynamo DB"],
    },
    SkillCategory.DEVOPS: {
        "Docker": ["Docker", "Docker容器", "Docker 容器"],
        "Kubernetes": ["Kubernetes", "K8s", "K8S"],
        "Jenkins": ["Jenkins", "CI/CD", "CI CD", "持续集成", "持续部署"],
        "Git": ["Git", "Git版本控制", "Git 版本控制", "GitHub", "GitLab", "Bitbucket"],
        "Linux": ["Linux", "Unix", "Shell", "Bash", "Shell脚本", "Shell 脚本"],
        "Nginx": ["Nginx", "Nginx反向代理", "Nginx 反向代理", "Apache"],
        "Ansible": ["Ansible", "Terraform", "Puppet", "Chef"],
        "Prometheus": ["Prometheus", "Grafana", "监控告警"],
    },
    SkillCategory.TOOLS: {
        "Jira": ["Jira", "Confluence", "项目管理"],
        "Figma": ["Figma", "Sketch", "Photoshop", "PS", "设计工具"],
        "Postman": ["Postman", "接口测试", "API测试", "API 测试"],
        "VS Code": ["VS Code", "Visual Studio Code", "VSC", "IDE", "开发工具"],
        "Swagger": ["Swagger", "OpenAPI", "接口文档"],
        "Jest": ["Jest", "Mocha", "Chai", "单元测试", "自动化测试"],
        "WebDriver": ["Selenium", "WebDriver", "Puppeteer", "Playwright", "E2E测试"],
    },
    SkillCategory.MOBILE: {
        "Android": ["Android", "安卓", "Kotlin", "Android开发", "Android 开发"],
        "iOS": ["iOS", "Swift", "Objective-C", "iOS开发", "iOS 开发"],
        "Flutter": ["Flutter", "Dart", "跨平台开发"],
        "React Native": ["React Native", "RN", "移动端开发"],
        "Uni-app": ["Uni-app", "uniapp", "小程序", "微信小程序"],
    },
    SkillCategory.CLOUD: {
        "AWS": ["AWS", "Amazon Web Services", "亚马逊云"],
        "阿里云": ["阿里云", "Alibaba Cloud", "Aliyun"],
        "腾讯云": ["腾讯云", "Tencent Cloud"],
        "Azure": ["Azure", "Microsoft Azure", "微软云"],
        "GCP": ["GCP", "Google Cloud", "谷歌云"],
        "Serverless": ["Serverless", "无服务器", "Lambda", "云函数"],
    },
    SkillCategory.AI_ML: {
        "机器学习": ["机器学习", "Machine Learning", "ML", "监督学习", "无监督学习"],
        "深度学习": ["深度学习", "Deep Learning", "DL", "神经网络"],
        "TensorFlow": ["TensorFlow", "TF", "PyTorch", "Keras"],
        "NLP": ["NLP", "自然语言处理", "Natural Language Processing", "大语言模型", "LLM"],
        "计算机视觉": ["计算机视觉", "Computer Vision", "CV", "图像识别", "目标检测"],
        "数据挖掘": ["数据挖掘", "Data Mining", "数据分析", "Data Analysis"],
    },
}


def get_all_skill_keywords() -> dict[str, str]:
    """获取所有技能关键词及其标准化名称的映射

    Returns:
        关键词（小写）到标准化技能名称的映射
    """
    result: dict[str, str] = {}

    for category, skills in SKILL_DICTIONARY.items():
        for skill_name, keywords in skills.items():
            for keyword in keywords:
                result[keyword.lower()] = skill_name

    return result


def get_skill_category(skill_name: str) -> str | None:
    """获取技能所属分类

    Args:
        skill_name: 标准化技能名称

    Returns:
        分类名称，如果未找到则返回 None
    """
    for category, skills in SKILL_DICTIONARY.items():
        if skill_name in skills:
            return category
    return None


def get_all_categories() -> list[str]:
    """获取所有技能分类

    Returns:
        分类名称列表
    """
    return list(SKILL_DICTIONARY.keys())


SYNONYM_MAP: Final[dict[str, str]] = {
    "js": "JavaScript",
    "javascript": "JavaScript",
    "ts": "TypeScript",
    "typescript": "TypeScript",
    "pg": "PostgreSQL",
    "postgresql": "PostgreSQL",
    "postgres": "PostgreSQL",
    "vue": "Vue.js",
    "vue.js": "Vue.js",
    "vuejs": "Vue.js",
    "react": "React",
    "react.js": "React",
    "reactjs": "React",
    "node": "Node.js",
    "node.js": "Node.js",
    "nodejs": "Node.js",
    "fe": "前端",
    "frontend": "前端",
    "front-end": "前端",
    "be": "后端",
    "backend": "后端",
    "back-end": "后端",
    "css": "CSS",
    "html": "HTML",
    "sql": "SQL",
    "git": "Git",
    "java": "Java",
    "python": "Python",
    "go": "Go",
    "golang": "Go",
}


def normalize_skill_name(name: str) -> str:
    """将各种写法统一为标准名称

    Args:
        name: 技能名称

    Returns:
        标准化后的技能名称
    """
    name_lower = name.lower()
    if name_lower in SYNONYM_MAP:
        return SYNONYM_MAP[name_lower]
    return name.capitalize()
