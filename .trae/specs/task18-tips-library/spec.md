# Task 18: 面试技巧库系统 — 详细设计规格（Spec）

> **Task 编号**：Task 18
> **优先级**：P2
> **对应功能**：F10 面试技巧库
> **所属阶段**：二期完整版
> **依从文档**：宪法 v1.1 §2.2.6 S-05、AGENTS.md v0.7
> **设计版本**：v1.0
> **设计日期**：2026-06-30

---

## 一、需求概述

### 1.1 目标

构建一个结构清晰、内容丰富的面试技巧文章库，支持 3 级分类浏览、关键词搜索、标签筛选、文章详情阅读，为用户提供系统化的面试知识学习路径。

### 1.2 功能范围（本期实现）

| 编号 | 功能点 | 优先级 | 是否实现 |
|------|--------|--------|---------|
| R1 | 3 级分类浏览 | P1 | ✅ 本期 |
| R2 | 关键词搜索 | P1 | ✅ 本期 |
| R3 | 标签筛选 | P1 | ✅ 本期 |
| R4 | 文章详情页 | P1 | ✅ 本期 |
| R5 | 收藏与点赞 | P2 | ❌ 暂不实现 |
| R6 | 阅读进度 | P2 | ❌ 暂不实现 |
| R7 | 智能关联 | P2 | ❌ 暂不实现 |
| R8 | 专题内容 | P1 | ✅ 本期（分类体系承载） |

### 1.3 非功能需求

| 编号 | 需求 | 标准 | 验证方式 |
|------|------|------|---------|
| NFR1 | 内容完整度 | ≥ 5 个一级分类、≥ 20 篇种子文章 | 种子数据计数 |
| NFR2 | 搜索响应 | ≤ 500ms（1000 篇规模） | 性能测试 |
| NFR3 | 分类层级 | 支持 3 级分类结构 | 数据结构验证 |
| NFR4 | 移动端适配 | 文章阅读移动端体验良好 | 手动测试 |
| NFR5 | 内容质量 | 种子文章专业准确 | 人工审核 |

---

## 二、系统架构

### 2.1 整体架构

```
前端 (React)
  ├── TipsHomePage (首页/分类/推荐)
  ├── TipsListPage (列表/筛选/排序)
  ├── TipsDetailPage (详情/目录/推荐)
  └── TipsSearchPage (搜索结果)
        │
        ▼
  tipsService (前端 API 层)
        │
        ▼
后端 (FastAPI)
  ├── Content Router (/api/articles/*)
  │   ├── GET /categories
  │   ├── GET /tags
  │   ├── GET / (列表)
  │   ├── GET /search
  │   ├── GET /{id}
  │   ├── GET /{id}/related
  │   └── POST /{id}/view
  │
  ├── ArticleService (业务逻辑)
  │   ├── 分类树构建
  │   ├── 文章查询
  │   ├── 全文搜索
  │   ├── 详情 + 目录提取
  │   ├── 相关推荐
  │   └── 阅读计数
  │
  └── 数据模型层
      ├── ArticleCategory (自关联分类树)
      ├── Article (文章主表)
      ├── ArticleTag (标签字典)
      └── ArticleTagRelation (多对多关联)
        │
        ▼
  PostgreSQL (GIN 全文索引 + 种子数据)
```

### 2.2 模块职责边界

| 模块 | 职责 | 不做什么 |
|------|------|---------|
| Router 层 | 参数解析、调用 Service、返回响应 | 不包含业务逻辑 |
| Service 层 | 业务逻辑、数据组装、目录提取 | 不直接处理 HTTP |
| Model 层 | 数据持久化、ORM 映射 | 不包含业务规则 |
| 前端 Service | API 调用封装、错误处理 | 不包含 UI 逻辑 |
| 前端 Page | 页面组装、状态管理、用户交互 | 不直接调用 axios |

---

## 三、数据模型设计

### 3.1 数据库表

#### article_categories（文章分类表）
- id, name, slug, parent_id, description, icon, sort_order, level, created_at, updated_at

#### articles（文章表）
- id, title, slug, summary, content_md, category_id, view_count, like_count
- read_time_minutes, is_featured, status, published_at, created_at, updated_at

#### article_tags（文章标签表）
- id, name, color, use_count, created_at

#### article_tag_relations（文章-标签关联表）
- article_id, tag_id（复合主键）

### 3.2 Pydantic 模型

ArticleCategory / ArticleTag / ArticleListItem / ArticleSearchResult
/ ArticleDetail / ArticleListResponse / ArticleSearchResponse

---

## 四、API 接口设计

### 4.1 端点总览

| 方法 | 路径 | 鉴权 | 说明 |
|------|------|------|------|
| GET | /api/articles/categories | 否 | 获取分类树 |
| GET | /api/articles/tags | 否 | 获取所有标签 |
| GET | /api/articles | 否 | 文章列表（分页+筛选） |
| GET | /api/articles/search | 否 | 全文搜索 |
| GET | /api/articles/{id} | 否 | 文章详情 |
| GET | /api/articles/{id}/related | 否 | 相关推荐 |
| POST | /api/articles/{id}/view | 否 | 记录阅读 |

---

## 五、种子数据规划

### 5.1 分类体系（5 一级 + 15 二级）

1. 面试基础 → 面试礼仪 / 面试流程 / 前期准备
2. 常见问题 → 自我介绍 / 离职原因 / 薪资谈判 / 优缺点
3. 能力提升 → 沟通技巧 / 逻辑思维 / 抗压能力
4. 专题攻略 → STAR 法则 / 行为面试 / 压力面试
5. 岗位专项 → 技术岗 / 产品岗 / 运营岗

### 5.2 种子文章（20 篇）

详见 §七.2

### 5.3 种子标签（15 个）

详见 §七.3

---

## 六、实施步骤

### Phase 1：数据模型 + 种子数据
1. 创建 4 个 SQLAlchemy 模型
2. 生成 Alembic 迁移脚本
3. 编写分类/标签/文章种子数据

### Phase 2：后端服务 + API
1. 实现 ArticleService（7 个核心方法）
2. 实现分类树、搜索、推荐、目录提取
3. ContentRouter 添加 7 个端点
4. 后端单元测试

### Phase 3：前端页面 + 组件
1. 创建 tipsService 前端 API 层
2. 创建 6 个通用组件
3. 实现 4 个页面
4. 路由配置 + 导航入口
5. 前端单元测试

### Phase 4：联调 + 验证
1. 前后端联调
2. E2E 测试
3. grill-me 反向审查

---

> **Spec v1.0** | 下一步：调用 writing-plans 制定详细实施计划
