# 内容管理模块 - 详细设计文档

> **模块**: 内容管理 (admin-content)  
> **优先级**: P1  
> **依赖模块**: admin-auth, admin-logs  
> **对应表**: articles, article_categories, article_tags, article_tag_relations

---

## 1. 模块概述

### 1.1 功能目标

为运营人员提供完整的内容创作与管理能力，支持文章的创建、编辑、发布、下架，以及分类和标签的层级管理。

### 1.2 现有基础

| 表名 | 状态 | 说明 |
|------|------|------|
| article_categories | ✅ 已存在 | 分类树（自关联 parent_id，支持 3 级） |
| articles | ✅ 已存在 | 文章主表，Markdown 存储 |
| article_tags | ✅ 已存在 | 标签字典表 |
| article_tag_relations | ✅ 已存在 | 文章-标签多对多关联 |

### 1.3 需新增/调整

- 新增：文章版本控制（article_versions 表，P2 可选）
- 新增：后台 CRUD API 接口（/api/admin/content/*）
- 新增：富文本/Markdown 编辑器前端集成
- 调整：文章状态机补充（draft → reviewing → published → archived）

---

## 2. 功能清单

### 2.1 文章管理

| 功能 | 说明 | 优先级 |
|------|------|--------|
| 文章列表 | 分页、搜索、分类筛选、状态筛选、标签筛选 | P1 |
| 创建文章 | 标题、分类、标签、内容、摘要、封面 | P1 |
| 编辑文章 | 修改文章内容，可选保存为草稿或直接发布 | P1 |
| 发布/下架 | 切换文章状态（published ↔ draft/archived） | P1 |
| 文章详情 | 查看文章完整信息与统计数据 | P1 |
| 删除文章 | 软删除（增加 deleted 字段，P2）或硬删除 | P1 |
| 精选设置 | 标记/取消精选文章 | P1 |
| 批量操作 | 批量发布、批量下架、批量移动分类 | P2 |

### 2.2 分类管理

| 功能 | 说明 | 优先级 |
|------|------|--------|
| 分类树 | 树形结构展示分类层级 | P1 |
| 新增分类 | 支持选择父分类，自动计算 level | P1 |
| 编辑分类 | 修改名称、描述、图标、排序 | P1 |
| 删除分类 | 删除前检查是否有子分类或文章 | P1 |
| 拖拽排序 | 同级分类拖拽调整顺序 | P2 |

### 2.3 标签管理

| 功能 | 说明 | 优先级 |
|------|------|--------|
| 标签列表 | 分页、搜索、使用次数排序 | P1 |
| 新增标签 | 名称、颜色（可选） | P1 |
| 编辑标签 | 修改名称、颜色 | P1 |
| 删除标签 | 删除同时解除文章关联 | P1 |
| 合并标签 | 将多个标签合并为一个 | P2 |

---

## 3. 数据模型设计

### 3.1 文章状态机

```
                    创建
  draft ────────────────────────► published
    │                              ▲    │
    │ 提交审核                      │    │ 下架
    ▼                              │    ▼
  reviewing ──审核通过──────────────┘  archived
       │
       └──审核驳回──► draft
```

| 状态 | 说明 | 可见性 |
|------|------|--------|
| `draft` | 草稿 | 仅作者/管理员可见 |
| `reviewing` | 审核中（可选） | 管理员可见 |
| `published` | 已发布 | 用户端可见 |
| `archived` | 已下架 | 仅管理员可见 |

> **P1 简化方案**: 仅保留 `draft` 和 `published` 两种状态，审核流程放入 P2。

### 3.2 数据模型（现有 + 补充）

#### articles 表（已有，补充字段）

| 字段 | 类型 | 说明 |
|------|------|------|
| id | Integer PK | 文章 ID |
| title | String(200) | 文章标题 |
| slug | String(200) unique | URL 友好标识 |
| summary | String(500) | 摘要 |
| content_md | Text | Markdown 正文 |
| content_html | Text | 渲染后的 HTML（P2 缓存） |
| category_id | Integer FK | 所属分类 |
| author_id | Integer FK | 作者（管理员用户 ID） |
| cover_image | String(500) | 封面图 URL |
| view_count | Integer | 阅读量 |
| like_count | Integer | 点赞数 |
| read_time_minutes | Integer | 预计阅读时间 |
| is_featured | Boolean | 是否精选 |
| status | String(20) | draft/published/archived |
| published_at | DateTime | 发布时间 |
| created_at | DateTime | 创建时间 |
| updated_at | DateTime | 更新时间 |

#### article_categories 表（已有，无变更）

支持 N 级分类树，通过 `parent_id` 自关联，`level` 标记层级。

#### article_tags 表（已有，无变更）

| 字段 | 类型 | 说明 |
|------|------|------|
| id | Integer PK | 标签 ID |
| name | String(30) unique | 标签名称 |
| color | String(20) | 标签颜色（blue/green/...） |
| use_count | Integer | 使用次数（冗余统计） |
| created_at | DateTime | 创建时间 |

#### article_tag_relations 表（已有，无变更）

多对多关联表，主键为 (article_id, tag_id)。

---

## 4. API 接口设计

### 4.1 文章管理接口

| 方法 | 路径 | 说明 | 请求体 | 响应 |
|------|------|------|--------|------|
| GET | `/api/admin/articles` | 文章列表（分页） | query: page, page_size, keyword, category_id, tag_id, status, is_featured | { items, total, page, page_size } |
| GET | `/api/admin/articles/:id` | 文章详情 | - | ArticleDetail |
| POST | `/api/admin/articles` | 创建文章 | { title, category_id, tag_ids[], content_md, summary, status } | Article |
| PUT | `/api/admin/articles/:id` | 更新文章 | { title, category_id, tag_ids[], content_md, summary, status } | Article |
| PATCH | `/api/admin/articles/:id/status` | 切换状态 | { status } | Article |
| PATCH | `/api/admin/articles/:id/featured` | 切换精选 | { is_featured } | Article |
| DELETE | `/api/admin/articles/:id` | 删除文章 | - | { success: true } |
| POST | `/api/admin/articles/batch` | 批量操作 | { ids, action, payload } | { success_count, fail_count } |

### 4.2 分类管理接口

| 方法 | 路径 | 说明 | 请求体 | 响应 |
|------|------|------|--------|------|
| GET | `/api/admin/categories` | 分类树（全量） | query: flatten? | Category[] 或树结构 |
| GET | `/api/admin/categories/:id` | 分类详情 | - | CategoryDetail |
| POST | `/api/admin/categories` | 新增分类 | { name, slug, parent_id, description, icon, sort_order } | Category |
| PUT | `/api/admin/categories/:id` | 更新分类 | { name, description, icon, sort_order } | Category |
| DELETE | `/api/admin/categories/:id` | 删除分类 | - | { success: true } |
| PATCH | `/api/admin/categories/sort` | 批量排序 | { items: [{id, sort_order}] } | { success: true } |

### 4.3 标签管理接口

| 方法 | 路径 | 说明 | 请求体 | 响应 |
|------|------|------|--------|------|
| GET | `/api/admin/tags` | 标签列表（分页） | query: page, page_size, keyword, sort_by | { items, total } |
| GET | `/api/admin/tags/all` | 全量标签（用于下拉选择） | - | Tag[] |
| POST | `/api/admin/tags` | 新增标签 | { name, color } | Tag |
| PUT | `/api/admin/tags/:id` | 更新标签 | { name, color } | Tag |
| DELETE | `/api/admin/tags/:id` | 删除标签 | - | { success: true } |
| POST | `/api/admin/tags/merge` | 合并标签 | { from_ids, to_id } | { success: true, merged_count } |

---

## 5. 前端页面设计

### 5.1 文章列表页

```
┌─────────────────────────────────────────────────────────────┐
│  搜索框 [________________]  [搜索]  [重置]                    │
│  分类: [全部 ▼]  状态: [全部 ▼]  标签: [全部 ▼]              │
│  [新建文章]                                                  │
├─────────────────────────────────────────────────────────────┤
│  ID  标题          分类    状态     阅读量  精选   操作       │
│  1   如何准备...   面试技巧  已发布  1234   ★    编辑/下架  │
│  2   简历优化...   简历指导  草稿     0     -    编辑/发布  │
│  ...                                                         │
├─────────────────────────────────────────────────────────────┤
│  共 156 条                    [上一页] 1 2 3 ... [下一页]    │
└─────────────────────────────────────────────────────────────┘
```

### 5.2 文章编辑页

```
┌─────────────────────────────────────────────────────────────┐
│  ← 返回列表                      [保存草稿]  [预览]  [发布]  │
├─────────────────────────────────────────────────────────────┤
│  标题: [_________________________________________________]  │
│                                                             │
│  分类: [面试技巧 ▼]  标签: [+ 添加标签]                      │
│  摘要: [_________________________________________________]  │
│  封面: [上传图片]                                             │
│                                                             │
│  ┌──────────┬──────────────────────────────────────────┐   │
│  │          │                                          │   │
│  │  目录     │         Markdown 编辑器                  │   │
│  │          │                                          │   │
│  │  · 标题1  │                                          │   │
│  │  · 标题2  │                                          │   │
│  │          │                                          │   │
│  └──────────┴──────────────────────────────────────────┘   │
│                                                             │
│  预计阅读时间: [5] 分钟   精选: [ ] 是                       │
└─────────────────────────────────────────────────────────────┘
```

### 5.3 分类管理页

```
┌──────────────────────────────┬──────────────────────────────┐
│  分类树                        │  分类详情/编辑                │
│  [+ 新增顶级分类]              │                              │
│                              │  名称: [___________]          │
│  ▼ 面试技巧                   │  Slug: [___________]          │
│    ▶ 技术面                   │  父分类: [面试技巧 ▼]        │
│    ▶ 行为面                   │  描述: [________________]    │
│  ▼ 简历指导                   │  图标: [___________]          │
│    · 简历优化                 │  排序: [___]                  │
│    · 投递技巧                 │                              │
│  ▼ 职业规划                   │  [保存]  [删除]              │
│    · 职业测评                 │                              │
│    · 路径规划                 │                              │
│                              │                              │
└──────────────────────────────┴──────────────────────────────┘
```

---

## 6. 关键业务逻辑

### 6.1 文章发布流程

```
用户点击发布
    │
    ▼
数据校验（标题、分类、内容非空）
    │
    ├── 校验失败 → 返回错误信息
    │
    ▼ 校验通过
更新文章状态为 published
记录操作日志
触发标签 use_count 重新统计
    │
    ▼
返回成功
```

### 6.2 分类删除校验

```
删除分类请求
    │
    ▼
检查是否有子分类
    │
    ├── 有子分类 → 拒绝删除，提示"请先删除子分类"
    │
    ▼ 无子分类
检查是否有文章关联
    │
    ├── 有文章 → 可选：① 移动到其他分类 ② 拒绝删除
    │
    ▼ 无文章
删除分类
更新父分类（如果有的话）
记录操作日志
```

### 6.3 标签自动维护

- **新增文章时**：批量插入关联关系，更新对应标签的 use_count
- **更新文章时**：先删除旧关联，再插入新关联，重新统计受影响标签的 use_count
- **删除文章时**：删除关联关系，更新对应标签的 use_count

---

## 7. 操作审计

| 操作 | operation_type | target_type |
|------|---------------|-------------|
| 创建文章 | create | article |
| 更新文章 | update | article |
| 删除文章 | delete | article |
| 发布/下架 | update | article |
| 新增分类 | create | category |
| 更新分类 | update | category |
| 删除分类 | delete | category |
| 新增标签 | create | tag |
| 删除标签 | delete | tag |

---

## 8. 开发任务分解

### 后端任务

1. ✅ 数据模型已存在
2. 新增 ContentAdminService（CRUD 业务逻辑）
3. 新增 /api/admin/articles 路由（8 个接口）
4. 新增 /api/admin/categories 路由（6 个接口）
5. 新增 /api/admin/tags 路由（6 个接口）
6. 操作日志埋点
7. 单元测试

### 前端任务

1. 文章列表页（搜索、筛选、分页）
2. 文章编辑页（Markdown 编辑器集成）
3. 分类管理页（树形组件）
4. 标签管理页（列表 + 弹窗编辑）
5. API 服务层封装
6. 路由配置与权限守卫
