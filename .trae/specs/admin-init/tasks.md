# 运营管理后台初始化（P0）- 任务分解

> **依赖 spec**：[spec.md](./spec.md)
> **创建日期**：2026-07-01
> **负责人**：后端开发 Agent

---

## 任务总览

| 阶段 | 任务数 | 预估工时 | 依赖 |
|------|--------|----------|------|
| Phase 1：文档与契约 | 3 | 2h | 无 |
| Phase 2：数据模型 | 4 | 3h | Phase 1 |
| Phase 3：认证体系改造 | 2 | 2h | Phase 2 |
| Phase 4：后台功能实现 | 5 | 6h | Phase 3 |
| Phase 5：集成验证 | 2 | 2h | Phase 4 |
| **合计** | **16** | **15h** | - |

---

## Phase 1：文档与契约（设计优先）

### T-1.1 创建 spec.md 文档
- **状态**：✅ 已完成
- **负责人**：后端开发 Agent
- **产出**：`.trae/specs/admin-init/spec.md`
- **验收**：包含 5 个 Requirement + 6 个 Scenario（成功+失败），符合宪法 D-01/D-02
- **关联宪法**：原则 2（设计优先）、规则 D-01、D-02

### T-1.2 更新 openapi.yaml（后台端点契约）
- **状态**：⏸️ 待开始
- **负责人**：后端开发 Agent
- **产出**：`docs/openapi.yaml` 新增 admin tag 下所有端点
- **具体端点**：
  - 认证模块：POST login / POST logout / GET me / PUT password（4个）
  - 数据看板：GET summary / GET trends / GET top-positions（3个）
  - 用户管理：GET list / GET detail / PATCH status / POST reset-password（4个）
  - 操作日志：GET list（1个）
- **验收**：`@redocly/cli lint docs/openapi.yaml` 零 error，每个端点至少 400+500 两种错误响应
- **关联宪法**：原则 1（契约优先）、规则 D-03、P-10

### T-1.3 创建 checklist.md 验收清单
- **状态**：⏸️ 待开始
- **负责人**：测试 Agent
- **产出**：`.trae/specs/admin-init/checklist.md`
- **验收**：每条检查项均可独立验证，无模糊描述
- **关联宪法**：原则 5（可验证交付）

---

## Phase 2：数据模型

### T-2.1 User 模型新增 role 和 is_active 字段
- **状态**：⏸️ 待开始
- **负责人**：后端开发 Agent
- **产出**：`apps/api/app/models/user.py`
- **变更**：
  - 新增 `role` 字段：String(20), server_default="user", index=True
  - 新增 `is_active` 字段：Boolean, server_default=true
  - 同步更新 Pydantic Schema（排除敏感字段）
- **验收**：模型定义符合 SQLAlchemy 2.x 规范，字段注释清晰
- **关联宪法**：P-04（权限控制）

### T-2.2 Alembic 迁移脚本：users 表修改
- **状态**：⏸️ 待开始
- **负责人**：后端开发 Agent
- **产出**：`apps/api/alembic/versions/008_add_user_role_and_active.py`
- **变更**：
  - upgrade：添加 role 列 + is_active 列 + role 索引
  - downgrade：删除 role 列 + is_active 列 + role 索引
- **验收**：`alembic upgrade head` 和 `alembic downgrade -1` 均可正常执行
- **关联宪法**：B-06（数据库迁移）

### T-2.3 新增 OperationLog 模型
- **状态**：⏸️ 待开始
- **负责人**：后端开发 Agent
- **产出**：`apps/api/app/models/operation_log.py`
- **字段**：id / admin_id / operation_type / target_type / target_id / detail / ip_address / user_agent / created_at
- **索引**：admin_id / operation_type / target_type / target_id / created_at
- **验收**：模型定义完整，关系清晰（admin_id 外键可选）
- **关联宪法**：P-04（数据安全 - 操作审计）

### T-2.4 Alembic 迁移脚本：admin_operation_logs 表
- **状态**：⏸️ 待开始
- **负责人**：后端开发 Agent
- **产出**：`apps/api/alembic/versions/009_create_admin_operation_logs.py`
- **验收**：正向/反向迁移均可执行，索引创建正确
- **关联宪法**：B-06

---

## Phase 3：认证体系改造

### T-3.1 初始管理员账号 Seed 脚本
- **状态**：⏸️ 待开始
- **负责人**：后端开发 Agent
- **产出**：`apps/api/app/core/seed.py`（或在 lifespan 中执行）
- **逻辑**：
  - 从环境变量读取 ADMIN_INIT_USERNAME 和 ADMIN_INIT_PASSWORD
  - 检查 users 表是否存在该 username 且 role=admin 的记录
  - 不存在则创建（幂等）
  - 在应用 startup 时自动执行
- **验收**：首次启动创建成功，二次启动不重复创建，密码使用 bcrypt 哈希
- **关联宪法**：A-01（后台登录）、P-04

### T-3.2 调整 get_current_admin 依赖
- **状态**：⏸️ 待开始
- **负责人**：后端开发 Agent
- **产出**：`apps/api/app/core/dependencies.py`
- **变更**：
  - 从"虚拟账号对比"改为"查询数据库 role=admin"
  - 校验逻辑：Token 有效 → 查询用户 → 检查 role 字段 == "admin" → 检查 is_active == true
  - 失败返回 401 / 403
- **验收**：admin 用户可通过，普通用户返回 403，禁用用户返回 401
- **关联宪法**：A-07（权限控制）、P-04

---

## Phase 4：后台功能实现

### T-4.1 后台认证路由与 Service
- **状态**：⏸️ 待开始
- **负责人**：后端开发 Agent
- **产出**：
  - `apps/api/app/routers/admin/auth.py`
  - `apps/api/app/services/admin_auth_service.py`
- **功能**：
  - POST /api/admin/auth/login：用户名密码登录（校验 role=admin + is_active）
  - POST /api/admin/auth/logout：登出（前端清除 Token 即可，后端可选记录日志）
  - GET /api/admin/auth/me：获取当前管理员信息
  - PUT /api/admin/auth/password：修改密码（需验证旧密码）
- **验收**：4 个端点均可用，错误码符合规范
- **关联宪法**：A-01

### T-4.2 操作日志 Service
- **状态**：⏸️ 待开始
- **负责人**：后端开发 Agent
- **产出**：`apps/api/app/services/operation_log_service.py`
- **功能**：
  - 异步记录操作日志（fire-and-forget，不阻塞主流程）
  - 敏感字段自动脱敏
  - 从 request 提取 IP 和 UA
- **验收**：日志写入正确，失败不影响主流程
- **关联宪法**：P-04（数据安全）

### T-4.3 数据看板路由与 Service
- **状态**：⏸️ 待开始
- **负责人**：后端开发 Agent
- **产出**：
  - `apps/api/app/routers/admin/dashboard.py`
  - `apps/api/app/services/dashboard_service.py`
- **功能**：
  - GET /api/admin/dashboard/summary：6 项核心指标
  - GET /api/admin/dashboard/trends：用户增长 + 面试次数趋势（近 30 天）
  - GET /api/admin/dashboard/top-positions：热门岗位 TOP 10
- **验收**：数据准确，查询性能 P95 < 500ms
- **关联宪法**：A-05（数据看板）

### T-4.4 用户管理路由与 Service
- **状态**：⏸️ 待开始
- **负责人**：后端开发 Agent
- **产出**：
  - `apps/api/app/routers/admin/users.py`
  - `apps/api/app/services/user_admin_service.py`
- **功能**：
  - GET /api/admin/users：分页列表 + 搜索 + 筛选 + 排序
  - GET /api/admin/users/{id}：用户详情（含简历概览 + 面试记录摘要）
  - PATCH /api/admin/users/{id}/status：禁用/启用
  - POST /api/admin/users/{id}/reset-password：重置密码（生成随机 12 位密码）
- **验收**：4 个端点均可用，敏感操作记录日志
- **关联宪法**：A-02（用户管理）

### T-4.5 路由注册与中间件适配
- **状态**：⏸️ 待开始
- **负责人**：后端开发 Agent
- **产出**：`apps/api/app/main.py` 和路由注册
- **变更**：
  - 注册 admin auth / dashboard / users 路由
  - 统一 `/api/admin/` 前缀
  - 后台接口复用现有限流、日志中间件
  - 操作日志中间件（可选，统一记录）
- **验收**：所有后台路由可正常访问，前缀正确
- **关联宪法**：P-04（接口前缀隔离）

---

## Phase 5：集成验证

### T-5.1 代码规范检查
- **状态**：⏸️ 待开始
- **负责人**：测试 Agent
- **命令**：`ruff check .`（后端）
- **验收**：零 error，零 warning（可选）
- **关联宪法**：B-01

### T-5.2 契约一致性验证
- **状态**：⏸️ 待开始
- **负责人**：测试 Agent
- **内容**：
  - openapi.yaml 通过 @redocly/cli lint
  - 实现端点与契约一一对应
  - 请求/响应 Schema 一致
- **验收**：零偏差
- **关联宪法**：B-02、原则 1

---

## 任务依赖图

```
Phase 1 (文档)
  T-1.1 spec.md
    ↓
  T-1.2 openapi.yaml ──→ T-1.3 checklist.md
    ↓
Phase 2 (数据模型)
  T-2.1 User模型修改
    ↓
  T-2.2 users迁移脚本
    ↓
  T-2.3 OperationLog模型
    ↓
  T-2.4 operation_logs迁移脚本
    ↓
Phase 3 (认证改造)
  T-3.1 seed脚本
    ↓
  T-3.2 get_current_admin改造
    ↓
Phase 4 (功能实现)
  T-4.1 admin认证 ──→ T-4.2 操作日志
    ↓                    ↓
  T-4.3 数据看板     T-4.4 用户管理
    ↓                    ↓
  T-4.5 路由注册 ←──────┘
    ↓
Phase 5 (验证)
  T-5.1 ruff check
    ↓
  T-5.2 契约验证
```
