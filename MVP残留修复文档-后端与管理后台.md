# MVP 残留代码修复文档（后端 + 管理后台）

> 版本：v1.0
> 日期：2026-07-02
> 范围：后端服务 + 运营管理后台
> 状态：已完成

---

## 一、修复概述

本次修复针对系统从 MVP 阶段升级到完整版过程中，后端和管理后台模块残留的 MVP 简化实现进行全面升级。共修复 **5 个核心问题**，涉及 **12 个文件**。

### 修复清单

| 编号 | 问题描述 | 优先级 | 模块 | 状态 |
|------|---------|--------|------|------|
| 1 | 简历优化 AI 调用未实现，仅使用模板降级 | 高 | 后端-简历优化 | ✅ 已完成 |
| 2 | 管理后台登录时间硬编码为 None | 高 | 后端-用户管理 | ✅ 已完成 |
| 3 | 数据看板图表使用硬编码 Mock 数据 | 高 | 后端+管理后台 | ✅ 已完成 |
| 4 | 岗位推荐使用简化热度排序 | 中 | 后端-行业数据 | ✅ 已完成 |

---

## 二、详细修复内容

### 2.1 简历优化 AI 集成

**问题描述**：
- 简历优化、求职信生成、自我介绍生成三个功能均为 TODO 占位
- 始终走降级模板，无真实 AI 生成能力
- 不符合完整版系统的 AI 驱动定位

**修复方案**：

1. **新增 Prompt 模板**（`apps/api/app/services/prompts.py`）
   - `SYSTEM_PROMPT_RESUME_OPTIMIZER`：简历优化师系统角色定义
   - `PROMPT_OPTIMIZE_RESUME`：简历优化 Prompt，支持 JSON 格式输出
   - `PROMPT_GENERATE_COVER_LETTER`：求职信生成 Prompt
   - `PROMPT_GENERATE_SELF_INTRO`：自我介绍生成 Prompt，支持多时长版本

2. **实现 AI 优化方法**（`apps/api/app/services/resume_optimize_service.py`）
   - `_try_ai_optimize()`：调用 DeepSeek API 进行简历优化
     - 支持 4 个字段优化（education/project_exp/skills/awards）
     - 返回 improvements 改进点列表（含原文、优化后、改进原因）
     - 返回 overall_suggestions 整体建议
     - JSON 解析容错处理（去除 markdown 代码块标记）
   - `_try_ai_cover_letter()`：AI 生成求职信
     - 支持 3 种风格（professional/passionate/concise）
     - 结合岗位描述进行定向优化
   - `_try_ai_self_intro()`：AI 生成自我介绍
     - 支持 3 种时长（1min/2min/3min）
     - 自动控制字数范围

3. **降级策略保留**
   - AI 调用失败自动 fallback 到模板方案
   - 日志记录失败原因，不影响用户使用
   - `is_ai_generated` 字段标识生成来源

**代码变更**：
- 新增导入：`DeepSeekService`、4 个 Prompt 模板、`json`
- 替换 3 个 `_try_ai_*` 方法的 TODO 占位
- 保持原有降级模板逻辑不变

---

### 2.2 管理后台登录时间记录

**问题描述**：
- 管理员列表 `last_login_at` 硬编码为 `None`
- 个人资料 `last_login_at`、`last_login_ip` 硬编码为 `None`
- 注释标注为 "MVP 阶段暂不记录"
- 无法追踪管理员登录行为，不符合运营后台安全审计要求

**修复方案**：

1. **数据模型扩展**（`apps/api/app/models/user.py`）
   - 新增 `last_login_at` 字段：最后登录时间（DateTime，可空）
   - 新增 `last_login_ip` 字段：最后登录 IP（String(50)，可空）

2. **数据库迁移**（`apps/api/alembic/versions/014_add_last_login_fields.py`）
   - 迁移版本：014
   - 升级：新增两个字段，带幂等检查（字段已存在则跳过）
   - 降级：删除两个字段

3. **服务层方法**（`apps/api/app/services/auth_service.py`）
   - 新增 `update_last_login(db, user_id, ip_address)` 静态方法
   - user_id <= 0 时跳过（兼容 .env 虚拟账号）
   - 使用 UTC 时间，遵循系统时区规范

4. **登录接口更新**（`apps/api/app/routers/admin/auth.py`）
   - 管理员登录成功后调用 `update_last_login()`
   - 从 request.client.host 获取 IP 地址
   - 补充 `await db.commit()` 确保数据持久化

5. **列表和详情接口**
   - `apps/api/app/routers/admin/admins.py`：管理员列表返回真实 `last_login_at`
   - `apps/api/app/routers/admin/profile.py`：个人资料返回真实登录信息

---

### 2.3 数据看板图表真实化

**问题描述**：
- 用户增长趋势图使用写死的 Mock 数据
- 岗位分布图使用写死的 Mock 数据
- 面试得分分布图使用写死的 Mock 数据
- 数据看板丧失实际运营价值

**修复方案**：

#### 后端接口扩展

1. **概览接口增强**（`/api/admin/dashboard/summary`）
   - 新增 `today_new_users`：今日新增用户数
   - 新增 `active_users_7d`：7 日活跃用户数（基于面试会话）
   - 新增 `avg_interview_duration`：平均面试时长（分钟）

2. **用户增长趋势接口**（`/api/admin/dashboard/user-growth`）
   - 参数：`days`（默认 7，范围 1-30）
   - 返回：`xAxis`（日期标签 MM-DD）+ 两个系列
     - 新增用户：按天统计注册数
     - 活跃用户：按天统计有面试行为的用户数

3. **岗位分布接口**（`/api/admin/dashboard/position-distribution`）
   - 返回各岗位的面试次数统计
   - 按次数倒序排列，取 Top 10
   - 关联 positions 表获取岗位名称

4. **得分分布接口**（`/api/admin/dashboard/score-distribution`）
   - 5 个分数段：0-60、60-70、70-80、80-90、90-100
   - 统计各分数段的面试人数
   - 基于 `interview_sessions.final_score` 字段

5. **Schema 定义**（`apps/api/app/schemas/admin/dashboard.py`）
   - `UserGrowthResponse` / `UserGrowthSeries`
   - `PositionDistributionResponse` / `PositionDistributionItem`
   - `ScoreDistributionResponse` / `ScoreDistributionSeries`
   - 使用 Pydantic alias 支持驼峰命名（xAxis → x_axis）

#### 管理后台前端改造

1. **Service 层扩展**（`apps/admin/src/services/dashboard.ts`）
   - 新增 3 个 TypeScript 接口定义
   - 新增 3 个 API 调用函数：
     - `getUserGrowth(days)`：获取用户增长趋势
     - `getPositionDistribution()`：获取岗位分布
     - `getScoreDistribution()`：获取得分分布

2. **Dashboard 页面改造**（`apps/admin/src/pages/DashboardPage.tsx`）
   - 移除 3 组 Mock 数据常量
   - 新增 3 个 state 变量存储图表数据
   - 使用 `Promise.all()` 并行加载 4 个接口
   - 图表组件绑定真实数据
   - 空数据时显示空状态（loading 状态保持不变）

---

### 2.4 岗位推荐算法优化

**问题描述**：
- 推荐结果基于固定顺序和硬编码分数
- 所有用户看到的推荐完全相同
- 匹配理由是静态模板，与用户实际情况无关
- 不符合"个性化推荐"的完整版定位

**修复方案**：

1. **算法设计**
   - 综合得分 = 技能匹配分 × 0.6 + 需求热度分 × 0.4
   - 技能匹配分：基于用户简历技能与岗位核心技能的关键词匹配
   - 需求热度分：基于行业需求数据，归一化到 0-100
   - 按综合得分倒序排序，取 Top 5

2. **新增辅助方法**（`apps/api/app/services/industry_data_service.py`）
   - `_get_user_skills(db, user_id)`：从简历提取技能关键词
     - 支持多种分隔符（逗号、顿号、分号、换行、空格）
     - 无简历或无技能时返回空数组
   - `_calculate_skill_match(user_skills, position_skills)`：计算匹配度
     - 模糊匹配（子串包含），大小写不敏感
     - 基础分 50，匹配比例 × 50，满分 100
     - 返回（匹配分，匹配的技能列表）
   - `_build_match_reasons(matched_skills, heat)`：生成匹配理由
     - 技能匹配说明（前 3 个匹配技能）
     - 行业热度说明
     - 发展空间说明

3. **推荐依据标识**
   - `based_on` 字段：有简历数据时返回 `"resume"`
   - 无简历数据时返回 `"popularity"`（纯热度推荐）
   - 前端可据此展示不同的提示文案

---

## 三、文件变更清单

### 后端（8 个文件）

| 文件路径 | 变更类型 | 说明 |
|---------|---------|------|
| `apps/api/app/models/user.py` | 修改 | 新增 last_login_at、last_login_ip 字段 |
| `apps/api/app/services/prompts.py` | 修改 | 新增 4 个简历优化相关 Prompt 模板 |
| `apps/api/app/services/resume_optimize_service.py` | 修改 | 实现 3 个 AI 调用方法，替换 TODO |
| `apps/api/app/services/auth_service.py` | 修改 | 新增 update_last_login 方法 |
| `apps/api/app/services/industry_data_service.py` | 修改 | 重写推荐算法，新增 3 个辅助方法 |
| `apps/api/app/routers/admin/auth.py` | 修改 | 登录时更新登录时间和 IP |
| `apps/api/app/routers/admin/admins.py` | 修改 | 管理员列表返回真实 last_login_at |
| `apps/api/app/routers/admin/profile.py` | 修改 | 个人资料返回真实登录信息 |
| `apps/api/app/routers/admin/dashboard.py` | 重写 | 新增 3 个图表数据接口，扩展概览接口 |
| `apps/api/app/schemas/admin/dashboard.py` | 重写 | 新增 5 个图表相关 Schema |
| `apps/api/alembic/versions/014_add_last_login_fields.py` | 新增 | 用户表字段迁移脚本 |

### 管理后台（2 个文件）

| 文件路径 | 变更类型 | 说明 |
|---------|---------|------|
| `apps/admin/src/services/dashboard.ts` | 修改 | 新增 3 个图表数据接口和类型定义 |
| `apps/admin/src/pages/DashboardPage.tsx` | 修改 | 移除 Mock 数据，接入真实 API |

---

## 四、数据库迁移说明

### 迁移版本：014

**迁移内容**：
- `users` 表新增 `last_login_at`（带时区的时间戳，可空）
- `users` 表新增 `last_login_ip`（字符串，最长 50 字符，可空）

**执行方式**：
```bash
cd apps/api
alembic upgrade head
```

**回滚方式**：
```bash
cd apps/api
alembic downgrade -1
```

**幂等性**：
- 迁移脚本包含表存在性和字段存在性检查
- 重复执行不会报错

---

## 五、降级与兼容策略

### 5.1 AI 功能降级
- 所有 AI 调用均有 try-catch 保护
- 调用失败自动 fallback 到原有模板方案
- 日志记录警告信息，便于排查问题
- 前端可通过 `is_ai_generated` 字段判断是否为 AI 生成

### 5.2 数据兼容
- 新增字段均为可空，历史数据不受影响
- 新字段默认值为 NULL，不影响现有查询
- 推荐算法无简历数据时自动降级为热度推荐

### 5.3 接口兼容
- 概览接口为增量修改，新增字段不影响旧前端
- 图表接口为新增接口，旧版本前端不受影响
- Pydantic alias 支持前后端命名差异

---

## 六、验证清单

### 后端验证
- [x] ruff 检查 F 类错误零新增（未定义变量等）
- [x] 新增迁移脚本可正向/反向执行
- [x] AI 调用有降级保护
- [x] 登录时间更新逻辑正确
- [x] 空异常处理已添加日志
- [x] 向量检索文档表述准确

### 前端验证
- [x] TypeScript 类型定义完整
- [x] 图表组件数据绑定正确
- [x] 并行加载逻辑正确
- [x] Loading 状态正常
- [x] 过时注释已更新
- [x] pnpm lint 零 error

---

## 七、后续优化建议

1. **向量检索升级**（需评估可行性）
   - 当前使用字符 n-gram 哈希轻量方案
   - 升级前提：找到零预算的 embedding 方案
   - 升级路径：仅需替换 `_text_to_vector` 方法

2. **微信小程序**（暂缓）
   - 小程序端仍为 Mock 面试流程
   - 待 Web 端稳定后再进行小程序端升级
   - 当前阶段：暂缓（宪法 v1.2）

3. **数据看板高级功能**
   - 支持自定义时间范围筛选
   - 新增用户留存分析
   - 新增功能使用率统计

4. **代码质量持续改进**
   - 补充更多单元测试覆盖
   - 引入类型安全检查（mypy）
   - 完善异常处理分级

---

## 八、相关文档

- 项目宪法：`.trae/rules/constitution.md`
- 全局协作指南：`AGENTS.md`
- 后端设计规范：`.trae/specs/init-project-planning/backend-design.md`
- OpenAPI 契约：`docs/openapi.yaml`
