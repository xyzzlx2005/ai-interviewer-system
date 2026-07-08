# 系统设置模块 - 详细设计文档

> **模块**: 系统设置 (admin-settings)  
> **优先级**: P2  
> **依赖模块**: admin-auth, admin-logs  
> **对应表**: system_settings (新增)

---

## 1. 模块概述

### 1.1 功能目标

提供系统级参数配置和管理能力，包括基本设置、通知配置、安全设置、权限管理等，支持平台运营的灵活调整。

### 1.2 设计原则

| 原则 | 说明 |
|------|------|
| **Key-Value 存储** | 系统设置采用通用 key-value 结构，便于扩展 |
| **类型安全** | 每个配置项有明确的类型（string/number/boolean/json） |
| **变更审计** | 所有设置变更记录操作日志，可追溯 |
| **默认值机制** | 配置项有合理的默认值，缺失时自动使用默认值 |
| **缓存优化** | 频繁读取的设置使用内存缓存，减少数据库查询 |

---

## 2. 功能清单

### 2.1 基本设置

| 功能 | 说明 | 优先级 |
|------|------|--------|
| 站点名称 | 设置平台名称，显示在登录页、标题等位置 | P2 |
| 站点描述 | 平台简介描述 | P2 |
| Logo 设置 | 上传/修改站点 Logo | P2 |
| 备案信息 | ICP 备案号等 | P2 |
| 联系邮箱 | 官方联系邮箱 | P2 |
| 用户注册开关 | 开启/关闭新用户注册 | P2 |
| 默认用户角色 | 新注册用户的默认角色 | P2 |

### 2.2 面试设置

| 功能 | 说明 | 优先级 |
|------|------|--------|
| 默认题目数量 | 每场面试默认题目数（默认 8） | P2 |
| 面试时长上限 | 单场面试最长时间（默认 30 分钟） | P2 |
| 追问次数上限 | 每道题最多追问次数（默认 2 次） | P2 |
| AI 模型选择 | DeepSeek 模型选择 | P2 |
| 降级策略配置 | AI 超时时的降级行为 | P2 |
| TTS 语音开关 | 是否启用语音播报 | P2 |

### 2.3 通知设置

| 功能 | 说明 | 优先级 |
|------|------|--------|
| 邮件通知开关 | 是否启用邮件通知 | P2 |
| SMTP 配置 | 邮件服务器配置 | P2 |
| 通知模板 | 各类通知邮件内容模板 | P3 |
| 系统公告 | 首页顶部公告栏内容 | P2 |

### 2.4 安全设置

| 功能 | 说明 | 优先级 |
|------|------|--------|
| 密码强度要求 | 最小长度、是否需要特殊字符等 | P2 |
| 登录失败锁定 | 连续失败 N 次锁定账号 | P2 |
| Token 有效期 | JWT Token 有效期配置 | P2 |
| 操作日志保留 | 操作日志保留天数 | P2 |
| IP 白名单 | 允许访问后台的 IP 白名单 | P3 |

### 2.5 权限管理（P2 基础版）

| 功能 | 说明 | 优先级 |
|------|------|--------|
| 管理员列表 | 查看所有管理员账号 | P2 |
| 新增管理员 | 创建新的管理员账号 | P2 |
| 角色管理 | 查看角色列表（P2 只有 super_admin / admin 两级） | P2 |
| 修改角色 | 修改管理员的角色 | P2 |
| 禁用管理员 | 启用/禁用管理员账号 | P2 |
| 重置密码 | 重置管理员密码 | P2 |

> **P2 简化方案**: 仅支持两级角色（超级管理员/普通管理员），细粒度 RBAC 放入 P3。

---

## 3. 数据模型设计

### 3.1 system_settings 表

| 字段 | 类型 | 说明 |
|------|------|------|
| id | Integer PK | 自增 ID |
| key | String(100) unique | 设置项键名，使用 snake_case |
| value | Text | 设置值（字符串存储，按 type 解析） |
| type | String(20) | 类型：string / number / boolean / json |
| group | String(50) | 分组：basic / interview / notification / security |
| description | String(200) | 描述说明 |
| is_system | Boolean | 是否为系统内置（不可删除） |
| updated_by | Integer | 最后修改人（管理员 ID） |
| created_at | DateTime | 创建时间 |
| updated_at | DateTime | 更新时间 |

### 3.2 设置项示例数据

| key | value | type | group | description |
|-----|-------|------|-------|-------------|
| site_name | AI模拟面试系统 | string | basic | 站点名称 |
| site_description | AI驱动的模拟面试平台 | string | basic | 站点描述 |
| enable_register | true | boolean | basic | 是否开放用户注册 |
| default_user_role | user | string | basic | 新用户默认角色 |
| interview_default_questions | 8 | number | interview | 默认题目数量 |
| interview_max_duration | 30 | number | interview | 面试最长时间（分钟） |
| interview_max_followups | 2 | number | interview | 每题最多追问次数 |
| tts_enabled | true | boolean | interview | 是否启用 TTS 语音 |
| ai_model | deepseek-chat | string | interview | AI 模型名称 |
| ai_timeout | 30 | number | interview | AI 调用超时（秒） |
| password_min_length | 8 | number | security | 密码最小长度 |
| login_max_attempts | 5 | number | security | 最大登录失败次数 |
| token_expiry_days | 7 | number | security | Token 有效期（天） |
| log_retention_days | 90 | number | security | 操作日志保留天数 |
| system_notice | | string | notification | 系统公告内容 |
| email_enabled | false | boolean | notification | 邮件通知开关 |

### 3.3 管理员角色

| 角色 | 角色标识 | 权限说明 |
|------|---------|---------|
| 超级管理员 | super_admin | 全部权限，包括管理员管理、系统设置 |
| 普通管理员 | admin | 内容管理、题库管理、用户管理、数据查看，无系统设置和管理员管理权限 |

> users 表 role 字段扩展：user / admin / super_admin

---

## 4. API 接口设计

### 4.1 系统设置接口

| 方法 | 路径 | 说明 |
|------|------|------|
| GET | `/api/admin/settings` | 获取所有设置项（按分组） |
| GET | `/api/admin/settings/:group` | 获取指定分组的设置 |
| PUT | `/api/admin/settings` | 批量更新设置 |
| PUT | `/api/admin/settings/:key` | 更新单个设置项 |
| POST | `/api/admin/settings` | 新增设置项（super_admin） |
| DELETE | `/api/admin/settings/:key` | 删除设置项（super_admin，非系统项） |

### 4.2 权限管理接口

| 方法 | 路径 | 说明 |
|------|------|------|
| GET | `/api/admin/admins` | 管理员列表 |
| POST | `/api/admin/admins` | 新增管理员 |
| PATCH | `/api/admin/admins/:id/role` | 修改角色 |
| PATCH | `/api/admin/admins/:id/status` | 启用/禁用 |
| POST | `/api/admin/admins/:id/reset-password` | 重置密码 |
| GET | `/api/admin/roles` | 角色列表 |

### 4.3 响应示例

**GET /api/admin/settings**:
```json
{
  "basic": {
    "site_name": "AI模拟面试系统",
    "site_description": "AI驱动的模拟面试平台",
    "enable_register": true
  },
  "interview": {
    "interview_default_questions": 8,
    "interview_max_duration": 30
  },
  "security": {
    "password_min_length": 8,
    "login_max_attempts": 5
  }
}
```

---

## 5. 前端页面设计

### 5.1 系统设置页（Tab 切换）

```
┌─────────────────────────────────────────────────────────────┐
│  系统设置                                                    │
├─────────────────────────────────────────────────────────────┤
│  [基本设置] [面试设置] [通知设置] [安全设置] [权限管理]       │
│                                                             │
│  ┌─ 基本设置 ───────────────────────────────────────────┐   │
│  │                                                        │   │
│  │  站点名称:  [AI模拟面试系统____________]                │   │
│  │  站点描述:  [________________________________]        │   │
│  │                                                        │   │
│  │  用户注册:  [● 开启  ○ 关闭]                           │   │
│  │  默认角色:  [普通用户 ▼]                               │   │
│  │                                                        │   │
│  │  备案信息:  [________________________]                  │   │
│  │  联系邮箱:  [________________________]                  │   │
│  │                                                        │   │
│  │                              [重置]  [保存设置]         │   │
│  └────────────────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────────────┘
```

### 5.2 权限管理页

```
┌─────────────────────────────────────────────────────────────┐
│  权限管理                                     [新增管理员]   │
├─────────────────────────────────────────────────────────────┤
│  搜索: [________________] [搜索]                             │
│                                                             │
│  ID  用户名   角色          状态    最后登录      操作       │
│  1   admin   超级管理员     启用    2026-07-01   编辑/重置 │
│  2   editor  普通管理员     启用    2026-06-30   编辑/重置 │
│  ...                                                         │
├─────────────────────────────────────────────────────────────┤
│  共 5 位管理员                   [上一页] 1 2 ... [下一页]  │
└─────────────────────────────────────────────────────────────┘
```

### 5.3 新增管理员弹窗

```
┌─────────────────────────────────┐
│  新增管理员                    × │
├─────────────────────────────────┤
│  用户名:  [___________]          │
│  密码:    [___________]          │
│  确认密码:[___________]          │
│  昵称:    [___________]          │
│  角色:    [普通管理员 ▼]         │
│                                 │
│              [取消]  [确认新增]  │
└─────────────────────────────────┘
```

---

## 6. 关键业务逻辑

### 6.1 设置项缓存机制

```
读取设置项请求
    │
    ▼
检查内存缓存
    │
    ├── 缓存命中 → 直接返回
    │
    └── 缓存未命中 → 查询数据库
              │
              ▼
         加载所有设置项
              │
              ▼
         写入内存缓存
              │
              ▼
            返回

更新设置项
    │
    ▼
更新数据库
    │
    ▼
失效/更新内存缓存
    │
    ▼
记录操作日志
```

### 6.2 配置变更审计

所有系统设置变更记录操作日志：
- **operation_type**: `update`
- **target_type**: `setting`
- **target_id**: 0（无具体 ID，key 记录在 detail 中）
- **detail**: `{ key: "site_name", old_value: "...", new_value: "..." }`

### 6.3 密码强度校验

用户（含管理员）修改密码时，根据系统设置的密码规则校验：

| 规则 | 配置项 | 默认值 |
|------|--------|--------|
| 最小长度 | password_min_length | 8 |
| 包含字母 | password_require_letter | true |
| 包含数字 | password_require_number | true |
| 包含特殊字符 | password_require_special | false |

---

## 7. 开发任务分解

### 后端任务

1. 新增 system_settings 表 + 模型 + 迁移
2. users 表 role 字段扩展（super_admin）
3. 新增 SystemSettingsService（CRUD + 缓存）
4. 新增 /api/admin/settings 路由（6 个接口）
5. 新增 /api/admin/admins 路由（管理员管理）
6. 内存缓存实现（LRU 或简单字典）
7. 操作日志埋点
8. 单元测试

### 前端任务

1. 系统设置页面（5 个 Tab）
2. 表单组件封装（开关、输入框、数字输入等）
3. 权限管理页面
4. 新增/编辑管理员弹窗
5. API 服务层封装
6. 路由配置
7. 权限指令（仅 super_admin 可见的按钮/菜单）
