# 运营管理后台 - 系统设计开发文档

> **文档版本**: v1.0  
> **创建日期**: 2026-07-01  
> **维护者**: 架构师 Agent  
> **项目阶段**: 运营后台 P1 开发准备  
> **依从文档**: [Agent 宪法](file:///d:/IDEA专业版/项目/AI模拟面试官与职业规划系统/.trae/rules/constitution.md) | [AGENTS.md](file:///d:/IDEA专业版/项目/AI模拟面试官与职业规划系统/AGENTS.md)

---

## 目录

### 第一部分：总体设计

- [1. 项目概述](#1-项目概述)
- [2. 系统总体架构](#2-系统总体架构)
- [3. 技术选型说明](#3-技术选型说明)
- [4. 模块划分与依赖关系](#4-模块划分与依赖关系)
- [5. 数据库 ER 图](#5-数据库-er-图)

### 第二部分：模块详细设计

| 模块 | 文档 | 优先级 | 状态 |
|------|------|--------|------|
| 内容管理 | [内容管理模块设计](./modules/01-content-management.md) | P1 | ✅ 已设计 |
| 题库管理 | [题库管理模块设计](./modules/02-question-bank.md) | P1 | ✅ 已设计 |
| 面试记录 | [面试记录管理模块设计](./modules/03-interview-records.md) | P1 | ✅ 已设计 |
| 图表组件 | [图表组件模块设计](./modules/04-charts.md) | P1 | ✅ 已设计 |
| 系统设置 | [系统设置模块设计](./modules/05-system-settings.md) | P2 | ✅ 已设计 |
| 个人中心 | [管理员个人中心设计](./modules/06-admin-profile.md) | P2 | ✅ 已设计 |

### 第三部分：开发规范

- [API 接口规范与开发规范](./07-api-dev-guidelines.md)
  - 包含：API 设计规范、后端开发规范、前端开发规范、数据库规范、安全规范、Git 规范

### 第四部分：测试与部署

- [测试策略与部署方案](./08-testing-deployment.md)
  - 包含：测试分层、后端/前端测试策略、性能测试、部署架构、CI/CD、环境搭建、验收标准

---

## 1. 项目概述

### 1.1 项目背景

运营管理后台是 AI 模拟面试与职业规划系统的管理端，为平台管理员提供用户管理、内容运营、题库维护、数据监控等能力，支撑平台日常运营与数据驱动决策。

### 1.2 设计目标

| 目标 | 说明 |
|------|------|
| **可维护性** | 模块化架构，清晰的职责边界，便于后续功能扩展 |
| **安全性** | 后台接口与用户端完全隔离，细粒度权限控制，操作全程审计 |
| **高效性** | 列表查询性能优化，批量操作支持，提升运营效率 |
| **可观测性** | 核心指标可视化，异常告警，数据驱动运营决策 |

### 1.3 目标用户

- **超级管理员**: 拥有全部权限，负责系统配置与人员管理
- **内容运营**: 负责文章、题库等内容的创建与维护
- **数据运营**: 负责数据分析与报表导出

---

## 2. 系统总体架构

### 2.1 架构总览

```
┌─────────────────────────────────────────────────────────────┐
│                     运营管理后台前端 (React)                   │
│  ┌─────────┬──────────┬──────────┬──────────┬─────────────┐  │
│  │  登录页  │  仪表盘   │ 内容管理  │ 题库管理  │ 面试记录...  │  │
│  └─────────┴──────────┴──────────┴──────────┴─────────────┘  │
└──────────────────────────┬──────────────────────────────────┘
                           │ HTTPS /api/admin/*
                           ▼
┌─────────────────────────────────────────────────────────────┐
│                    FastAPI 后端 (单体应用)                     │
│  ┌────────────────────────────────────────────────────────┐ │
│  │                    中间件层                               │ │
│  │   CORS │ JWT 鉴权 │ 限流 │ 操作日志 │ 错误处理          │ │
│  └────────────────────────────────────────────────────────┘ │
│  ┌─────────┬──────────┬──────────┬──────────┬─────────────┐  │
│  │ Auth    │ Content  │ Question │ Interview│ System      │  │
│  │ 模块    │ 模块     │ 模块     │ 模块     │ 模块        │  │
│  └─────────┴──────────┴──────────┴──────────┴─────────────┘  │
│  ┌────────────────────────────────────────────────────────┐ │
│  │                    Service 层                             │ │
│  └────────────────────────────────────────────────────────┘ │
└──────────────────────────┬──────────────────────────────────┘
                           │ SQLAlchemy Async
                           ▼
┌─────────────────────────────────────────────────────────────┐
│              PostgreSQL (Supabase 免费层)                     │
│  users │ articles │ questions │ interview_sessions │ ...     │
└─────────────────────────────────────────────────────────────┘
```

### 2.2 架构原则

| 原则 | 说明 | 依从宪法 |
|------|------|---------|
| **契约优先** | API 契约先行，前后端基于 openapi.yaml 并行开发 | 原则 1 |
| **单体架构** | FastAPI 单体应用，路由模块划分，不做微服务 | 禁止 P-03 |
| **路径隔离** | 后台接口统一使用 `/api/admin/` 前缀，与用户端完全隔离 | P-04 规则 |
| **JWT 鉴权** | 独立于用户端的 admin role 校验，无状态认证 | 技术决策 7 |
| **操作审计** | 所有敏感操作记录操作日志，支持追溯 | P-04 数据安全 |
| **零预算** | 所有技术选型基于免费方案，无付费依赖 | 原则 4 |

### 2.3 前后端协作流程

```
┌─────────────┐
│  架构师 Agent │─────── 产出 docs/openapi.yaml (唯一事实来源)
└──────┬──────┘
       │
       ├───────────────────┐
       ▼                   ▼
┌──────────────┐  ┌──────────────┐
│  后端开发 Agent │  │ 前端开发 Agent │
│  实现 API 接口  │  │  实现页面组件  │
└──────┬───────┘  └──────┬───────┘
       │                 │
       └────────┬────────┘
                ▼
       ┌──────────────┐
       │  测试 Agent    │
       │  契约测试 + E2E │
       └──────────────┘
```

---

## 3. 技术选型说明

### 3.1 前端技术栈

| 技术 | 版本 | 用途 | 决策依据 |
|------|------|------|---------|
| React | 19.x | UI 框架 | 与用户门户保持一致，降低维护成本 |
| TypeScript | 6.x | 类型系统 | 类型安全，减少运行时错误 |
| Vite | 8.x | 构建工具 | 开发体验好，构建速度快 |
| Tailwind CSS | 4.x | CSS 框架 | 原子化 CSS，统一设计语言 |
| shadcn/ui | base-nova | 组件库 | 高质量组件，可定制性强 |
| React Router | 6.x | 路由管理 | 声明式路由，支持嵌套路由 |
| Axios | 1.x | HTTP 客户端 | Promise-based，拦截器支持好 |
| ECharts | 6.x | 图表库 | 功能全面，中文社区活跃 |
| Sonner | 2.x | Toast 通知 | 轻量级，体验好 |
| Lucide React | 1.x | 图标库 | 简洁现代，一致性好 |

### 3.2 后端技术栈

| 技术 | 版本 | 用途 | 决策依据 |
|------|------|------|---------|
| Python | 3.11+ | 编程语言 | 异步支持好，生态丰富 |
| FastAPI | latest | Web 框架 | 异步高性能，自动生成 API 文档 |
| SQLAlchemy | 2.x | ORM | 异步支持成熟，功能强大 |
| Alembic | latest | 数据库迁移 | SQLAlchemy 官方迁移工具 |
| PostgreSQL | 15+ | 数据库 | Supabase 免费层支持，功能强大 |
| bcrypt | latest | 密码哈希 | 安全可靠，salt rounds=12 |
| PyJWT | latest | JWT 认证 | 滑动窗口续期方案 |

### 3.3 为什么不用这些？

| 技术 | 不使用原因 | 替代方案 |
|------|-----------|---------|
| Redis | 零预算约束 + 学生项目复杂度 | 进程内缓存（LRU） |
| Nginx 网关 | 禁止独立网关层 | FastAPI 中间件 |
| 微服务架构 | 项目规模不需要 + 运维复杂 | 单体应用 + 路由模块 |
| Elasticsearch | 零预算 + 数据量小 | PostgreSQL LIKE + 简单索引 |
| MinIO / OSS | 零预算约束 | 本地文件存储（temp/ 目录） |

---

## 4. 模块划分与依赖关系

### 4.1 模块清单

| 模块 | 英文标识 | 优先级 | 核心功能 |
|------|---------|--------|---------|
| 认证模块 | admin-auth | P0 | 登录、登出、Token 续期、权限校验 |
| 数据看板 | admin-dashboard | P0 | 核心指标概览、趋势图表、快捷入口 |
| 用户管理 | admin-users | P0 | 用户列表、搜索、启用/禁用、详情查看 |
| 操作日志 | admin-logs | P0 | 操作记录查询、筛选、导出 |
| 内容管理 | admin-content | P1 | 文章 CRUD、分类管理、标签管理 |
| 题库管理 | admin-questions | P1 | 题目 CRUD、分类管理、批量导入 |
| 面试记录 | admin-interviews | P1 | 面试会话列表、详情查看、报告查看 |
| 图表组件 | admin-charts | P1 | ECharts 封装、通用图表组件 |
| 系统设置 | admin-settings | P2 | 系统参数配置、权限管理、通知设置 |
| 个人中心 | admin-profile | P2 | 个人信息、密码修改、偏好设置 |

### 4.2 模块依赖关系

```
                    ┌──────────────┐
                    │  admin-auth  │ ← 所有模块依赖
                    └──────┬───────┘
                           │
         ┌─────────────────┼─────────────────┐
         ▼                 ▼                 ▼
  ┌─────────────┐   ┌─────────────┐   ┌─────────────┐
  │ admin-users │   │ admin-logs  │   │ admin-dashboard
  └─────────────┘   └─────────────┘   └──────┬──────┘
                                              │
                        ┌─────────────────────┤
                        ▼                     ▼
                 ┌─────────────┐       ┌─────────────┐
                 │ admin-charts│       │ admin-content │
                 └─────────────┘       └──────┬──────┘
                                              │
                        ┌─────────────────────┼───────────┐
                        ▼                     ▼           ▼
                 ┌─────────────┐       ┌─────────────┐  ┌──────────────┐
                 │admin-questions     │admin-interviews│  │admin-settings│
                 └─────────────┘       └─────────────┘  └──────┬───────┘
                                                                │
                                                                ▼
                                                         ┌──────────────┐
                                                         │admin-profile │
                                                         └──────────────┘
```

---

## 5. 数据库 ER 图

### 5.1 运营后台相关表总览

```
┌─────────────────────┐
│       users         │
├─────────────────────┤
│ id (PK)             │
│ username            │
│ hashed_password     │
│ nickname            │
│ role (user/admin)   │◄───── 关键：role 字段区分管理员
│ is_active           │
│ created_at          │
└─────────┬───────────┘
          │ 1
          │
          │ N
┌─────────▼───────────┐          ┌─────────────────────┐
│ admin_operation_logs│          │  article_categories │
├─────────────────────┤          ├─────────────────────┤
│ id (PK)             │          │ id (PK)             │
│ admin_id (FK)       │          │ name                │
│ operation_type      │          │ parent_id (自引用)   │
│ target_type         │          │ level               │
│ target_id           │          │ sort_order          │
│ detail              │          └─────────┬───────────┘
│ ip_address          │                    │ 1
│ user_agent          │                    │
│ created_at          │                    │ N
└─────────────────────┘          ┌─────────▼───────────┐
                                 │      articles       │
┌─────────────────────┐          ├─────────────────────┤
│  article_tags       │          │ id (PK)             │
├─────────────────────┤          │ title               │
│ id (PK)             │          │ category_id (FK)    │
│ name                │          │ content_md          │
│ color               │          │ status              │
│ use_count           │          │ view_count          │
└─────────┬───────────┘          │ is_featured         │
          │ M                    └─────────┬───────────┘
          │                                │
          └──────────┬─────────────────────┘
                     │ N:M
            ┌────────▼──────────┐
            │ article_tag_rels  │
            └───────────────────┘

┌─────────────────────┐          ┌─────────────────────┐
│     positions       │          │   question_bank     │
├─────────────────────┤          ├─────────────────────┤
│ id (PK)             │          │ id (PK)             │
│ name                │          │ position_id (FK)    │
│ description         │          │ question_text       │
└─────────┬───────────┘          │ difficulty          │
          │ 1                    │ question_type       │
          │                      │ keywords (JSON)     │
          │ N                    └─────────────────────┘
┌─────────▼───────────┐
│ interview_sessions  │          ┌─────────────────────┐
├─────────────────────┤          │  interview_reports  │
│ id (PK)             │          ├─────────────────────┤
│ user_id (FK)        │          │ id (PK)             │
│ position_id (FK)    │          │ session_id (FK)     │
│ status              │          │ total_score         │
│ final_score         │          │ dimension_scores    │
│ start_time          │          │ strengths           │
│ end_time            │          │ weaknesses          │
└─────────────────────┘          └─────────────────────┘

┌─────────────────────┐
│  system_settings    │
├─────────────────────┤
│ id (PK)             │
│ key (唯一)          │
│ value               │
│ type                │
│ description         │
│ updated_at          │
└─────────────────────┘
```

### 5.2 关键字段说明

| 表名 | 关键字段 | 说明 |
|------|---------|------|
| users | `role` | `user` / `admin`，后台接口必须校验 role=admin |
| users | `is_active` | 账号启用状态，禁用后无法登录 |
| admin_operation_logs | `operation_type` | login/create/update/delete/reset_password |
| admin_operation_logs | `target_type` | user/article/question/position/setting |
| articles | `status` | draft/published/archived |
| question_bank | `question_type` | technical/behavioral/situational/stress |
| interview_sessions | `status` | in_progress/completed/cancelled |

---

## 6. 开发路线图

### 6.1 阶段划分

| 阶段 | 目标 | 模块 | 预估工时 |
|------|------|------|---------|
| **P0** | 后台基础框架 | 认证、仪表盘、用户管理、操作日志 | 已完成 |
| **P1** | 核心运营能力 | 内容管理、题库管理、面试记录、图表组件 | 3-4 周 |
| **P2** | 高级功能 | 系统设置、个人中心、批量操作、导出 | 2-3 周 |
| **P3** | 优化迭代 | 性能优化、安全加固、体验优化 | 1-2 周 |

### 6.2 P1 开发顺序

```
第1周: 内容管理模块（文章 + 分类 + 标签）
  │
  ▼
第2周: 题库管理模块（题目 + 分类 + 批量导入）
  │
  ▼
第3周: 面试记录模块 + 图表组件
  │
  ▼
第4周: 集成测试 + Bug 修复 + 文档完善
```

---

## 文档索引

| 文档 | 路径 | 说明 |
|------|------|------|
| 内容管理模块设计 | [modules/01-content-management.md](./modules/01-content-management.md) | 文章/分类/标签 CRUD 详细设计 |
| 题库管理模块设计 | [modules/02-question-bank.md](./modules/02-question-bank.md) | 题目/分类/批量导入详细设计 |
| 面试记录管理设计 | [modules/03-interview-records.md](./modules/03-interview-records.md) | 面试会话/报告查看详细设计 |
| 图表组件设计 | [modules/04-charts.md](./modules/04-charts.md) | ECharts 封装与通用组件 |
| 系统设置设计 | [modules/05-system-settings.md](./modules/05-system-settings.md) | 系统参数与权限管理 |
| 个人中心设计 | [modules/06-admin-profile.md](./modules/06-admin-profile.md) | 管理员个人信息与设置 |
| API 接口规范 | [api/api-specification.md](./api/api-specification.md) | 后台 API 设计规范 |
| 前端开发规范 | [standards/frontend-standards.md](./standards/frontend-standards.md) | 编码规范与最佳实践 |
| 后端开发规范 | [standards/backend-standards.md](./standards/backend-standards.md) | 编码规范与最佳实践 |
| 数据库设计规范 | [standards/database-standards.md](./standards/database-standards.md) | 表设计与迁移规范 |
| 测试策略 | [testing/test-strategy.md](./testing/test-strategy.md) | 测试方案与覆盖率要求 |
| 部署方案 | [deployment/deployment-guide.md](./deployment/deployment-guide.md) | 部署流程与配置说明 |
