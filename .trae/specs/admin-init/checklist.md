# 运营管理后台初始化（P0）- 验收检查清单

> **对应 spec**：[spec.md](./spec.md)
> **对应 tasks**：[tasks.md](./tasks.md)
> **创建日期**：2026-07-01

---

## 说明

本清单每一项均可独立验证。✅ = 通过，❌ = 未通过，N/A = 不适用。

---

## 1. 文档与契约（Phase 1）

### 1.1 spec.md 完整性

| 编号 | 检查项 | 验证方式 | 状态 |
|------|--------|----------|------|
| D-01 | spec.md 存在于 `.trae/specs/admin-init/spec.md` | 文件存在性检查 | ⏸️ |
| D-02 | 至少包含 5 个 Requirement（R1~R5） | 手动审查 | ⏸️ |
| D-03 | 至少包含 6 个 Scenario（成功路径 + 失败路径） | 手动审查 | ⏸️ |
| D-04 | 所有 Scenario 均采用 GIVEN/WHEN/THEN 格式 | 手动审查 | ⏸️ |
| D-05 | 包含模块边界、数据流、数据模型设计章节 | 手动审查 | ⏸️ |
| D-06 | 包含降级策略设计 | 手动审查 | ⏸️ |

### 1.2 API 契约

| 编号 | 检查项 | 验证方式 | 状态 |
|------|--------|----------|------|
| C-01 | `docs/openapi.yaml` 包含 admin tag | 手动审查 | ⏸️ |
| C-02 | 认证模块 4 个端点全部定义（login/logout/me/password） | 手动审查 + 契约测试 | ⏸️ |
| C-03 | 数据看板 3 个端点全部定义（summary/trends/top-positions） | 手动审查 + 契约测试 | ⏸️ |
| C-04 | 用户管理 4 个端点全部定义（list/detail/status/reset-password） | 手动审查 + 契约测试 | ⏸️ |
| C-05 | 操作日志 1 个端点定义（list） | 手动审查 + 契约测试 | ⏸️ |
| C-06 | 每个端点至少定义 400 和 500 两种错误响应 Schema | 手动审查 | ⏸️ |
| C-07 | `@redocly/cli lint docs/openapi.yaml` 零 error | 命令行执行 | ⏸️ |
| C-08 | 错误响应使用统一的 `error_code` 字段 | 手动审查 | ⏸️ |
| C-09 | 后台接口均使用 `/api/admin/` 前缀 | 手动审查 | ⏸️ |
| C-10 | 需要鉴权的端点声明了 security 配置（Bearer Auth） | 手动审查 | ⏸️ |
| C-11 | 公开端点（如 login）显式声明 `security: []` | 手动审查 | ⏸️ |

---

## 2. 数据模型（Phase 2）

### 2.1 User 模型

| 编号 | 检查项 | 验证方式 | 状态 |
|------|--------|----------|------|
| M-01 | User 模型新增 `role` 字段（String(20), server_default="user"） | 代码审查 | ⏸️ |
| M-02 | User 模型新增 `is_active` 字段（Boolean, server_default=true） | 代码审查 | ⏸️ |
| M-03 | `role` 字段有索引（idx_users_role） | 代码审查 + 数据库检查 | ⏸️ |
| M-04 | Pydantic Schema 中 `hashed_password` 已排除 | 代码审查 | ⏸️ |
| M-05 | Alembic 迁移脚本 008 存在且 upgrade/downgrade 均可执行 | `alembic upgrade head` + `alembic downgrade -1` | ⏸️ |
| M-06 | 现有用户数据迁移后 role 默认为 "user"，is_active 默认为 true | 数据库验证 | ⏸️ |

### 2.2 OperationLog 模型

| 编号 | 检查项 | 验证方式 | 状态 |
|------|--------|----------|------|
| M-07 | OperationLog 模型文件存在（`app/models/operation_log.py`） | 文件存在性 | ⏸️ |
| M-08 | 包含所有必需字段：id/admin_id/operation_type/target_type/target_id/detail/ip_address/user_agent/created_at | 代码审查 | ⏸️ |
| M-09 | 索引正确：admin_id/operation_type/target_type/target_id/created_at | 代码审查 | ⏸️ |
| M-10 | Alembic 迁移脚本 009 存在且 upgrade/downgrade 均可执行 | 迁移命令验证 | ⏸️ |
| M-11 | 表名：`admin_operation_logs` | 代码审查 + 数据库检查 | ⏸️ |

---

## 3. 认证体系（Phase 3）

### 3.1 初始管理员 Seed

| 编号 | 检查项 | 验证方式 | 状态 |
|------|--------|----------|------|
| A-01 | Seed 脚本/逻辑存在（`app/core/seed.py` 或 lifespan） | 文件存在性 | ⏸️ |
| A-02 | 从环境变量读取 ADMIN_INIT_USERNAME 和 ADMIN_INIT_PASSWORD | 代码审查 | ⏸️ |
| A-03 | 幂等性：重复启动不重复创建 | 多次启动验证 | ⏸️ |
| A-04 | 密码使用 bcrypt 哈希存储（salt rounds=12） | 代码审查 + 数据库验证 | ⏸️ |
| A-05 | 应用启动时自动执行初始化 | 启动日志验证 | ⏸️ |
| A-06 | role 字段为 "admin" | 数据库验证 | ⏸️ |

### 3.2 管理员鉴权依赖

| 编号 | 检查项 | 验证方式 | 状态 |
|------|--------|----------|------|
| A-07 | `get_current_admin` 依赖存在于 `app/core/dependencies.py` | 代码审查 | ⏸️ |
| A-08 | 校验逻辑：Token 有效 → 查询用户 → 检查 role=="admin" → 检查 is_active==true | 代码审查 + 接口测试 | ⏸️ |
| A-09 | 普通用户 Token 访问后台接口返回 403（AUTH_005） | 接口测试 | ⏸️ |
| A-10 | 禁用管理员 Token 访问返回 401 | 接口测试 | ⏸️ |
| A-11 | 无效/过期 Token 返回 401 | 接口测试 | ⏸️ |
| A-12 | 返回的 User 对象不包含 hashed_password | 接口响应审查 | ⏸️ |

---

## 4. 功能实现（Phase 4）

### 4.1 后台认证模块

| 编号 | 检查项 | 验证方式 | 状态 |
|------|--------|----------|------|
| F-01 | `POST /api/admin/auth/login` 可用 | 接口测试 | ⏸️ |
| F-02 | 登录成功返回 access_token + user 信息（含 role=admin） | 接口测试 | ⏸️ |
| F-03 | 密码错误返回 AUTH_004（401） | 接口测试 | ⏸️ |
| F-04 | 管理员已禁用时返回账号已禁用 | 接口测试 | ⏸️ |
| F-05 | `GET /api/admin/auth/me` 返回当前管理员信息 | 接口测试 | ⏸️ |
| F-06 | `PUT /api/admin/auth/password` 支持修改密码（需旧密码） | 接口测试 | ⏸️ |
| F-07 | 旧密码错误返回 AUTH_004 | 接口测试 | ⏸️ |
| F-08 | `POST /api/admin/auth/logout` 可用 | 接口测试 | ⏸️ |
| F-09 | 管理员登录记录操作日志（operation_type=login） | 数据库验证 | ⏸️ |

### 4.2 数据看板模块

| 编号 | 检查项 | 验证方式 | 状态 |
|------|--------|----------|------|
| F-10 | `GET /api/admin/dashboard/summary` 可用 | 接口测试 | ⏸️ |
| F-11 | 返回 6 项指标：total_users/today_new_users/total_interviews/today_interviews/completion_rate/total_articles | 接口测试 | ⏸️ |
| F-12 | `GET /api/admin/dashboard/trends` 可用 | 接口测试 | ⏸️ |
| F-13 | 返回用户增长趋势 + 面试次数趋势（近 30 天，每日数据） | 接口测试 | ⏸️ |
| F-14 | `GET /api/admin/dashboard/top-positions` 可用 | 接口测试 | ⏸️ |
| F-15 | 返回 TOP 10 热门岗位（按面试次数排序） | 接口测试 | ⏸️ |
| F-16 | 所有看板接口 P95 响应时间 < 500ms | 性能测试 | ⏸️ |

### 4.3 用户管理模块

| 编号 | 检查项 | 验证方式 | 状态 |
|------|--------|----------|------|
| F-17 | `GET /api/admin/users` 可用，支持分页 | 接口测试 | ⏸️ |
| F-18 | 支持按用户名/昵称搜索（keyword 参数） | 接口测试 | ⏸️ |
| F-19 | 支持按状态筛选（is_active 参数） | 接口测试 | ⏸️ |
| F-20 | 支持按注册时间排序 | 接口测试 | ⏸️ |
| F-21 | `GET /api/admin/users/{id}` 可用，返回用户详情 | 接口测试 | ⏸️ |
| F-22 | 用户详情包含简历概览 + 面试记录摘要 | 接口测试 | ⏸️ |
| F-23 | `PATCH /api/admin/users/{id}/status` 可禁用/启用用户 | 接口测试 | ⏸️ |
| F-24 | 禁用后用户无法登录 | 接口测试 | ⏸️ |
| F-25 | `POST /api/admin/users/{id}/reset-password` 可用，返回新密码 | 接口测试 | ⏸️ |
| F-26 | 重置后的新密码可以登录 | 接口测试 | ⏸️ |
| F-27 | 敏感操作（禁用/启用/重置密码）记录操作日志 | 数据库验证 | ⏸️ |
| F-28 | 用户列表/详情不返回 hashed_password | 接口响应审查 | ⏸️ |

### 4.4 操作日志模块（基础）

| 编号 | 检查项 | 验证方式 | 状态 |
|------|--------|----------|------|
| F-29 | 操作日志表有数据写入 | 数据库验证 | ⏸️ |
| F-30 | 日志包含 admin_id、operation_type、target_type、target_id、ip_address、created_at | 数据库验证 | ⏸️ |
| F-31 | 敏感字段已脱敏（密码/Token 不在 detail 明文出现） | 数据库验证 | ⏸️ |
| F-32 | 日志写入失败不阻塞主业务流程 | 故障注入测试 | ⏸️ |
| F-33 | `GET /api/admin/operation-logs` 可用（P1，可选） | 接口测试 | ⏸️ |

### 4.5 路由与中间件

| 编号 | 检查项 | 验证方式 | 状态 |
|------|--------|----------|------|
| F-34 | 所有后台路由统一 `/api/admin/` 前缀 | 代码审查 | ⏸️ |
| F-35 | 后台路由已在 main.py 中注册 | 代码审查 | ⏸️ |
| F-36 | 后台接口复用现有限流中间件 | 代码审查 | ⏸️ |
| F-37 | 后台接口复用现有日志中间件 | 代码审查 | ⏸️ |
| F-38 | 后台接口复用现有 CORS 配置 | 代码审查 | ⏸️ |

---

## 5. 代码质量与安全（Phase 5）

### 5.1 代码规范

| 编号 | 检查项 | 验证方式 | 状态 |
|------|--------|----------|------|
| Q-01 | `ruff check apps/api/` 零 error | 命令行执行 | ⏸️ |
| Q-02 | 无 console.log / print 调试语句 | grep 搜索 | ⏸️ |
| Q-03 | 无注释掉的代码块 | 代码审查 | ⏸️ |
| Q-04 | 命名符合规范（snake_case 函数/变量，PascalCase 类） | 代码审查 | ⏸️ |

### 5.2 安全

| 编号 | 检查项 | 验证方式 | 状态 |
|------|--------|----------|------|
| S-01 | 密码使用 bcrypt 哈希（salt rounds=12） | 代码审查 | ⏸️ |
| S-02 | 所有后台接口有鉴权（login 除外） | 代码审查 + 接口测试 | ⏸️ |
| S-03 | 敏感数据（密码、Token）日志脱敏 | 代码审查 + 日志检查 | ⏸️ |
| S-04 | SQL 查询使用参数化（无字符串拼接 SQL） | 代码审查 | ⏸️ |
| S-05 | .env 文件未包含在 git 变更中 | git status | ⏸️ |

### 5.3 宪法合规性

| 编号 | 检查项 | 验证方式 | 状态 |
|------|--------|----------|------|
| CONST-01 | 符合原则 1（契约优先）：先有 openapi.yaml 再有实现 | 提交历史审查 | ⏸️ |
| CONST-02 | 符合原则 2（设计优先）：先有 spec.md 再有代码 | 提交历史审查 | ⏸️ |
| CONST-03 | 符合原则 3（架构优先）：单体架构 + 路由模块，无微服务 | 架构审查 | ⏸️ |
| CONST-04 | 符合原则 4（零预算）：无付费服务引入 | 依赖审查 | ⏸️ |
| CONST-05 | 符合 A-01（后台登录）：固定账号 + bcrypt + 登出 | 功能验证 | ⏸️ |
| CONST-06 | 符合 A-02（用户管理）：列表/搜索/禁用/详情 | 功能验证 | ⏸️ |
| CONST-07 | 符合 A-05（数据看板）：核心指标 + 趋势图表 | 功能验证 | ⏸️ |
| CONST-08 | 符合 A-07（权限控制）：/api/admin/ 前缀 + admin 角色校验 + 路由守卫 | 架构审查 + 测试 | ⏸️ |
| CONST-09 | 符合 P-04（后台专项规则）：接口前缀隔离 + 操作日志 + 数据安全 | 架构审查 | ⏸️ |
| CONST-10 | 符合 P-03（禁止微服务）：单体 FastAPI 应用 | 架构审查 | ⏸️ |

---

## 6. 总体验收结论

| 项目 | 状态 | 备注 |
|------|------|------|
| 文档完整性 | ⏸️ | spec.md / tasks.md / checklist.md |
| API 契约 | ⏸️ | @redocly/cli lint 零 error |
| 数据模型 | ⏸️ | 迁移脚本可正向/反向执行 |
| 认证体系 | ⏸️ | admin 登录 + 权限校验 |
| 功能实现 | ⏸️ | P0 三模块功能完整 |
| 代码质量 | ⏸️ | ruff check 零 error |
| 安全合规 | ⏸️ | 敏感数据保护 + 操作审计 |
| 宪法合规 | ⏸️ | 10 项合规检查 |
| **总体结论** | ⏸️ | **通过 / 不通过** |

---

## 7. Bug / 问题记录

| 编号 | 问题描述 | 严重程度 | 状态 |
|------|----------|----------|------|
| - | - | - | - |
