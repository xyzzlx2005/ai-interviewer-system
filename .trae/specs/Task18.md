# Task 18: 面试技巧库系统 — 开发文档

> **Task 编号**：Task 18
> **优先级**：P2
> **对应功能**：F10 面试技巧库
> **所属阶段**：二期完整版
> **依从文档**：宪法 v1.1 §2.2.6 S-05、AGENTS.md v0.7 §7 二期技术决策
> **预计工时**：1.5 周

***

## 一、功能需求说明

### 1.1 背景与目标

面试技巧库是用户获取面试知识、提升面试能力的重要内容模块。Task 18 的目标是构建一个结构清晰、内容丰富的面试技巧文章库，支持：

* 3 级分类浏览

* 关键词搜索

* 标签筛选

* 文章详情阅读

* 与岗位/题目智能关联推荐（P2，二期可选）

### 1.2 核心功能需求

| 编号 | 功能点     | 优先级 | 详细说明                    |
| -- | ------- | --- | ----------------------- |
| R1 | 3 级分类浏览 | P1  | 一级分类 → 二级分类 → 文章列表，层级清晰 |
| R2 | 关键词搜索   | P1  | 全文搜索文章标题和内容，支持高亮        |
| R3 | 标签筛选    | P1  | 按标签维度交叉筛选，支持多标签组合       |
| R4 | 文章详情页   | P1  | 文章正文展示、目录导航、相关推荐        |
| R5 | 收藏与点赞   | P2  | 用户可收藏文章、点赞互动            |
| R6 | 阅读进度    | P2  | 记录阅读位置，继续阅读             |
| R7 | 智能关联    | P2  | 与岗位、面试题智能关联推荐           |
| R8 | 专题内容    | P1  | STAR 法则等精选专题合集          |

### 1.3 非功能需求

| 编号   | 需求    | 标准                   |
| ---- | ----- | -------------------- |
| NFR1 | 内容完整度 | 至少 5 个一级分类、20+ 篇种子文章 |
| NFR2 | 搜索响应  | 搜索结果返回 ≤ 500ms       |
| NFR3 | 分类层级  | 支持 3 级分类结构，清晰明确      |
| NFR4 | 移动端适配 | 文章阅读在移动端体验良好         |
| NFR5 | 内容质量  | 种子文章经审核，专业准确         |

### 1.4 使用场景

**Scenario 1: 分类浏览面试技巧**

* GIVEN: 用户进入面试技巧库首页

* WHEN: 用户点击某个一级分类

* THEN:

  1. 展示该分类下的二级分类列表
  2. 展示该分类下的文章列表（按热度/时间排序）
  3. 用户可切换标签筛选
  4. 用户点击文章进入详情页阅读

**Scenario 2: 关键词搜索技巧文章**

* GIVEN: 用户在搜索框输入关键词"STAR法则"

* WHEN: 用户提交搜索

* THEN:

  1. 在文章标题和正文中搜索匹配
  2. 返回命中的文章列表，关键词高亮
  3. 按相关度排序
  4. 支持按分类、标签二次筛选

**Scenario 3: 专题内容阅读**

* GIVEN: 用户浏览到 STAR 法则专题

* WHEN: 用户点击进入专题

* THEN:

  1. 展示专题介绍和学习路径
  2. 展示相关文章列表（结构化案例）
  3. 用户可按顺序阅读或自由选择

***

## 二、技术实现方案

### 2.1 技术选型

| 模块          | 技术方案                                   | 说明          |
| ----------- | -------------------------------------- | ----------- |
| 数据存储        | PostgreSQL + existing content\_service | 复用现有基础设施    |
| 全文搜索        | PostgreSQL tsvector + trigram          | 数据库内置，零额外成本 |
| Markdown 渲染 | react-markdown                         | 前端渲染文章内容    |
| 分类体系        | 树状结构（自关联 parent\_id）                   | 支持 N 级分类    |
| 标签系统        | 多对多关系表                                 | 灵活的标签管理     |
| 搜索高亮        | 前端关键词高亮                                | 简单高效        |

### 2.2 整体架构

```
用户访问技巧库
      │
      ▼
┌──────────────────────────────┐
│   前端 (React)                │
│   - 分类树导航                │
│   - 搜索框                    │
│   - 文章列表/详情             │
│   - 标签筛选                  │
└────────────┬─────────────────┘
             │
             ▼
┌──────────────────────────────┐
│   Content Router              │
│   GET /articles               │
│   GET /articles/{id}          │
│   GET /article-categories     │
│   GET /article-tags           │
│   GET /articles/search        │
└────────────┬─────────────────┘
             │
             ▼
┌──────────────────────────────┐
│   ArticleService              │
│   - 分类树构建                │
│   - 文章查询（分类/标签/搜索）│
│   - 详情获取 + 相关推荐       │
│   - 阅读计数                  │
└────────────┬─────────────────┘
             │
             ▼
┌──────────────────────────────┐
│   PostgreSQL                  │
│   article_categories 表       │
│   articles 表                 │
│   article_tags 表             │
│   article_tag_relations 表    │
└──────────────────────────────┘
```

### 2.3 分类体系设计

**一级分类（5 个）**：

1. 面试基础（礼仪/流程/准备）
2. 常见问题（自我介绍/优缺点/职业规划）
3. 能力提升（沟通/逻辑/抗压）
4. 专题攻略（STAR 法则/行为面试/压力面试）
5. 岗位专项（技术岗/产品岗/运营岗）

**二级分类示例**：

* 面试基础 → 面试礼仪、面试流程、前期准备

* 常见问题 → 自我介绍、离职原因、薪资谈判

* 专题攻略 → STAR 法则深度解析、行为面试技巧

### 2.4 搜索方案设计

使用 PostgreSQL 内置的全文搜索能力：

```sql
-- 全文搜索索引
CREATE INDEX idx_articles_search ON articles
USING GIN (to_tsvector('simple', title || ' ' || content));

-- 搜索查询
SELECT * FROM articles
WHERE to_tsvector('simple', title || ' ' || content)
      @@ plainto_tsquery('simple', :keyword);
```

**零额外成本**：不引入 Elasticsearch 等外部组件，完全基于 PostgreSQL。

***

## 三、接口设计

### 3.1 API 端点列表

| 方法   | 路径                           | 说明                 | 鉴权 |
| ---- | ---------------------------- | ------------------ | -- |
| GET  | `/api/articles/categories`   | 获取分类树              | 否  |
| GET  | `/api/articles/tags`         | 获取所有标签             | 否  |
| GET  | `/api/articles`              | 获取文章列表（支持分类/标签/分页） | 否  |
| GET  | `/api/articles/search`       | 搜索文章               | 否  |
| GET  | `/api/articles/{id}`         | 获取文章详情             | 否  |
| GET  | `/api/articles/{id}/related` | 获取相关文章             | 否  |
| POST | `/api/articles/{id}/view`    | 记录阅读（+1 阅读量）       | 否  |

> **注意**：技巧库为公开内容，所有 GET 接口无需登录（与岗位库、题库一致）。

### 3.2 接口详细设计

#### GET /api/articles/categories

**功能**：获取完整的分类树结构

**查询参数**：无

**成功响应（200）**：

```json
{
  "categories": [
    {
      "id": 1,
      "name": "面试基础",
      "slug": "basics",
      "description": "面试礼仪、流程、准备指南",
      "icon": "book-open",
      "sort_order": 1,
      "children": [
        {
          "id": 11,
          "name": "面试礼仪",
          "slug": "etiquette",
          "children": [
            { "id": 111, "name": "着装礼仪", "slug": "dress", "children": [] }
          ]
        }
      ]
    }
  ]
}
```

#### GET /api/articles

**功能**：获取文章列表，支持多条件筛选

**查询参数**：

| 参数           | 类型      | 必填 | 说明                                   |
| ------------ | ------- | -- | ------------------------------------ |
| category\_id | Integer | 否  | 分类 ID（支持任意级分类）                       |
| tag\_ids     | String  | 否  | 标签 ID 列表，逗号分隔                        |
| sort         | String  | 否  | 排序方式：hot（热度）/ newest（最新）/ views（阅读量） |
| page         | Integer | 否  | 页码，默认 1                              |
| page\_size   | Integer | 否  | 每页数量，默认 10                           |

**成功响应（200）**：

```json
{
  "items": [
    {
      "id": 1,
      "title": "STAR法则：让你的面试回答更有说服力",
      "summary": "STAR法则是情境(Situation)、任务(Task)、行动(Action)、结果(Result)的缩写...",
      "category_id": 41,
      "category_name": "STAR法则",
      "tags": [
        { "id": 1, "name": "STAR法则", "color": "blue" },
        { "id": 5, "name": "行为面试", "color": "green" }
      ],
      "view_count": 1234,
      "like_count": 56,
      "read_time_minutes": 8,
      "created_at": "2026-06-15T10:00:00Z"
    }
  ],
  "total": 42,
  "page": 1,
  "page_size": 10
}
```

#### GET /api/articles/search

**功能**：全文搜索文章

**查询参数**：

| 参数           | 类型      | 必填 | 说明    |
| ------------ | ------- | -- | ----- |
| keyword      | String  | 是  | 搜索关键词 |
| category\_id | Integer | 否  | 限定分类  |
| page         | Integer | 否  | 页码    |
| page\_size   | Integer | 否  | 每页数量  |

**成功响应（200）**：

```json
{
  "items": [
    {
      "id": 1,
      "title": "STAR法则：让你的面试回答更有说服力",
      "highlight_title": "STAR<b>法则</b>：让你的面试回答更有说服力",
      "highlight_summary": "...使用 STAR<b>法则</b>来组织你的回答结构...",
      "category_name": "STAR法则",
      "tags": [...],
      "relevance_score": 0.92,
      "view_count": 1234,
      "created_at": "2026-06-15T10:00:00Z"
    }
  ],
  "total": 5,
  "page": 1
}
```

#### GET /api/articles/{id}

**功能**：获取文章详情

**成功响应（200）**：

```json
{
  "id": 1,
  "title": "STAR法则：让你的面试回答更有说服力",
  "content_md": "# STAR 法则详解\n\nSTAR法则是...",
  "category": { "id": 41, "name": "STAR法则", "parent_name": "专题攻略" },
  "tags": [
    { "id": 1, "name": "STAR法则", "color": "blue" }
  ],
  "view_count": 1235,
  "like_count": 56,
  "read_time_minutes": 8,
  "table_of_contents": [
    { "level": 2, "text": "什么是STAR法则", "anchor": "what-is-star" },
    { "level": 2, "text": "如何应用STAR法则", "anchor": "how-to-apply" }
  ],
  "created_at": "2026-06-15T10:00:00Z",
  "updated_at": "2026-06-20T14:30:00Z"
}
```

***

## 四、数据结构设计

### 4.1 数据库表设计

#### article\_categories（文章分类表）

| 字段          | 类型          | 约束                  | 说明               |
| ----------- | ----------- | ------------------- | ---------------- |
| id          | Integer     | PK                  | 分类 ID            |
| name        | String(50)  | NOT NULL            | 分类名称             |
| slug        | String(50)  | UNIQUE, NOT NULL    | URL 友好标识         |
| parent\_id  | Integer     | FK → self, nullable | 父分类 ID（NULL 为顶级） |
| description | String(200) | NULL                | 分类描述             |
| icon        | String(30)  | NULL                | 图标名称             |
| sort\_order | Integer     | DEFAULT 0           | 排序权重             |
| level       | Integer     | NOT NULL            | 层级（1/2/3）        |

#### articles（文章表）

| 字段                  | 类型          | 约束                       | 说明                 |
| ------------------- | ----------- | ------------------------ | ------------------ |
| id                  | Integer     | PK                       | 文章 ID              |
| title               | String(200) | NOT NULL                 | 文章标题               |
| slug                | String(200) | UNIQUE                   | URL 友好标识           |
| summary             | String(500) | NULL                     | 摘要                 |
| content\_md         | TEXT        | NOT NULL                 | Markdown 正文内容      |
| category\_id        | Integer     | FK → article\_categories | 所属分类（三级）           |
| view\_count         | Integer     | DEFAULT 0                | 阅读量                |
| like\_count         | Integer     | DEFAULT 0                | 点赞数                |
| read\_time\_minutes | Integer     | DEFAULT 5                | 预计阅读时间（分钟）         |
| is\_featured        | Boolean     | DEFAULT false            | 是否精选/推荐            |
| status              | String(20)  | DEFAULT 'published'      | 状态：draft/published |
| published\_at       | DateTime    | NULL                     | 发布时间               |
| created\_at         | DateTime    | DEFAULT now()            | 创建时间               |
| updated\_at         | DateTime    | DEFAULT now()            | 更新时间               |

#### article\_tags（文章标签表）

| 字段          | 类型         | 约束               | 说明                                 |
| ----------- | ---------- | ---------------- | ---------------------------------- |
| id          | Integer    | PK               | 标签 ID                              |
| name        | String(30) | UNIQUE, NOT NULL | 标签名称                               |
| color       | String(20) | DEFAULT 'blue'   | 标签颜色（blue/green/orange/red/purple） |
| use\_count  | Integer    | DEFAULT 0        | 使用次数（用于热门标签排序）                     |
| created\_at | DateTime   | DEFAULT now()    | 创建时间                               |

#### article\_tag\_relations（文章-标签关联表）

| 字段          | 类型      | 约束                     | 说明    |
| ----------- | ------- | ---------------------- | ----- |
| article\_id | Integer | FK → articles, PK      | 文章 ID |
| tag\_id     | Integer | FK → article\_tags, PK | 标签 ID |

### 4.2 Pydantic 模型

```python
class ArticleCategory(BaseModel):
    id: int
    name: str
    slug: str
    description: str | None
    icon: str | None
    sort_order: int
    level: int
    children: list["ArticleCategory"] = []

class ArticleTag(BaseModel):
    id: int
    name: str
    color: str

class ArticleListItem(BaseModel):
    id: int
    title: str
    summary: str | None
    category_id: int
    category_name: str
    tags: list[ArticleTag]
    view_count: int
    like_count: int
    read_time_minutes: int
    created_at: datetime

class ArticleSearchResult(ArticleListItem):
    highlight_title: str
    highlight_summary: str
    relevance_score: float

class ArticleDetail(BaseModel):
    id: int
    title: str
    content_md: str
    category: dict
    tags: list[ArticleTag]
    view_count: int
    like_count: int
    read_time_minutes: int
    table_of_contents: list[dict]
    created_at: datetime
    updated_at: datetime

class ArticleListResponse(BaseModel):
    items: list[ArticleListItem]
    total: int
    page: int
    page_size: int
```

### 4.3 种子数据规划

**分类种子**：5 个一级分类 + 15 个二级分类 + 30+ 三级分类

**文章种子**：20+ 篇精选文章，覆盖：

| 分类   | 文章数 | 示例文章                    |
| ---- | --- | ----------------------- |
| 面试基础 | 4 篇 | 《面试前必做的10项准备》《面试礼仪完全指南》 |
| 常见问题 | 5 篇 | 《如何做一个出色的自我介绍》《谈谈你的优缺点》 |
| 能力提升 | 4 篇 | 《提升沟通能力的5个技巧》《逻辑思维训练方法》 |
| 专题攻略 | 5 篇 | 《STAR法则深度解析》《压力面试应对策略》  |
| 岗位专项 | 3 篇 | 《技术岗面试准备指南》《产品经理面试要点》   |

***

## 五、开发步骤

### Phase 1: 数据模型与种子数据（0.5 周）

| 步骤  | 内容               | 交付物                     |
| --- | ---------------- | ----------------------- |
| 1.1 | 设计并创建 4 张数据表     | Alembic 迁移脚本            |
| 1.2 | 实现 Pydantic 数据模型 | `schemas/content.py` 更新 |
| 1.3 | 编写分类种子数据         | `article_categories` 种子 |
| 1.4 | 编写标签种子数据         | `article_tags` 种子       |
| 1.5 | 编写文章种子数据（20+ 篇）  | `articles` + 关联表种子      |

### Phase 2: 后端服务与 API（0.5 周）

| 步骤  | 内容                          | 交付物                           |
| --- | --------------------------- | ----------------------------- |
| 2.1 | 实现 ArticleService（查询/详情/搜索） | `services/article_service.py` |
| 2.2 | 实现分类树构建逻辑                   | ArticleService                |
| 2.3 | 实现 PostgreSQL 全文搜索          | ArticleService                |
| 2.4 | 实现相关文章推荐（同分类/同标签）           | ArticleService                |
| 2.5 | 实现 ContentRouter 文章相关端点     | `routers/content.py` 更新       |

### Phase 3: 前端页面与组件（0.5 周）

| 步骤  | 内容                      | 交付物                        |
| --- | ----------------------- | -------------------------- |
| 3.1 | 技巧库首页（分类导航 + 推荐文章）      | `pages/TipsHomePage.tsx`   |
| 3.2 | 文章列表页（筛选 + 排序 + 分页）     | `pages/TipsListPage.tsx`   |
| 3.3 | 文章详情页（Markdown 渲染 + 目录） | `pages/TipsDetailPage.tsx` |
| 3.4 | 搜索结果页                   | `pages/TipsSearchPage.tsx` |
| 3.5 | 通用组件（分类树、文章卡片、标签云）      | `components/tips/`         |
| 3.6 | 路由配置 + 导航入口             | 路由文件更新                     |

***

## 六、测试要点

### 6.1 单元测试

| 测试模块  | 测试要点              | 用例数 |
| ----- | ----------------- | --- |
| 分类树构建 | 多级分类、空分类、排序正确性    | 5+  |
| 文章查询  | 按分类筛选、按标签筛选、分页、排序 | 10+ |
| 全文搜索  | 关键词匹配、多关键词、无结果、高亮 | 10+ |
| 相关推荐  | 同分类推荐、同标签推荐、数量控制  | 5+  |
| 阅读计数  | 重复访问计数、并发计数正确性    | 3+  |

### 6.2 集成测试

| 测试场景    | 测试要点                         |
| ------- | ---------------------------- |
| 分类浏览    | 首页 → 一级分类 → 二级分类 → 文章列表 → 详情 |
| 搜索流程    | 输入关键词 → 搜索结果 → 点击进入详情        |
| 标签筛选    | 选择单个标签、多个标签组合、标签+分类交叉筛选      |
| 种子数据完整性 | 所有分类有文章、所有文章有标签、链接有效         |

### 6.3 验收指标（S-05）

* ✅ 支持 3 级分类浏览

* ✅ 支持关键词搜索（标题+正文）

* ✅ 支持标签筛选（多标签组合）

* ✅ 文章内容完整（Markdown 正确渲染）

* ✅ 20+ 篇种子文章，5+ 一级分类

* ✅ 移动端阅读体验良好

* ✅ 搜索响应时间 ≤ 500ms（1000 篇文章规模下）

***

## 七、注意事项与约束

### 7.1 内容管理

1. **种子数据质量**：所有种子文章需经过内容审核，确保专业准确
2. **Markdown 规范**：统一使用标准 Markdown 语法，便于前端渲染
3. **目录生成**：文章目录从 Markdown 标题自动提取，无需手动维护
4. **图片处理**：文章内图片使用外部 CDN 或 base64，暂不做图片上传

### 7.2 性能优化

1. **搜索性能**：使用 GIN 索引，确保 1000 篇以内搜索 < 500ms
2. **分类树缓存**：分类树数据变动少，可使用内存缓存
3. **阅读计数**：使用数据库 `UPDATE ... SET view_count = view_count + 1`，原子操作
4. **分页**：列表接口强制分页，防止大查询

### 7.3 前端 UX 注意事项

1. **阅读体验**：正文字号适中、行高合适、宽度限制（700-800px）
2. **目录导航**：侧边栏悬浮目录，滚动高亮当前章节
3. **搜索体验**：输入防抖（300ms）、搜索历史、热门搜索词
4. **标签交互**：标签点击筛选、多选标签、取消筛选
5. **移动端适配**：分类导航折叠、文章宽度自适应、手势返回

### 7.4 后续扩展预留

* 文章收藏/点赞功能（表结构预留字段）

* 评论功能（可后续扩展）

* 文章版本历史

* 与面试题/岗位的智能关联（F10.3，P2）

***

## 八、依赖与风险

### 8.1 依赖项

| 依赖             | 类型   | 说明                         |
| -------------- | ---- | -------------------------- |
| PostgreSQL     | 数据库  | 全文搜索依赖 pg\_trgm / tsvector |
| Content Router | 现有模块 | 技巧库作为内容模块的一部分              |
| react-markdown | 前端库  | Markdown 渲染（需确认是否已引入）      |
| 现有导航架构         | 前端   | 导航栏添加"技巧库"入口               |

### 8.2 风险与缓解

| 风险                | 概率 | 影响 | 缓解措施                |
| ----------------- | -- | -- | ------------------- |
| 种子文章内容质量参差不齐      | 中  | 中  | 建立内容审核标准，精选优质内容     |
| 搜索性能不达标           | 低  | 中  | 提前做性能测试，必要时加索引/优化查询 |
| 前端 Markdown 渲染性能差 | 低  | 低  | 长文章做虚拟化渲染，或限制单篇长度   |
| 分类体系设计不合理         | 中  | 低  | 参考主流内容平台，设计后评审      |
| 移动端阅读体验差          | 中  | 中  | 设计阶段优先考虑移动端，真机测试    |

***

## 九、相关文档

* 宪法 v1.1 §2.2.6 S-05 技巧库分类浏览验收标准

* 立项规划与功能清单.md F10 面试技巧库

* AGENTS.md §6 项目目录结构（Content Router）

* 现有 ContentService / content.py 代码

