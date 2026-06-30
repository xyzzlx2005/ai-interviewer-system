# Tasks

> 标注 `[二期]` 的任务在 MVP 完成后启动。
>
> **完成状态汇总**（2026-06-29 同步）：
> - Task 1-8（后端 + 数字人）：✅ 已完成（详见 `docs/Task1-8任务完成汇报.md`，2026-06-26）
> - Task 10（用户门户 Web 端）：✅ 已完成（详见 `.trae/specs/task10-web-portal/tasks.md`，2026-06-26，34/34 E2E 通过）
> - Task 9（微信小程序端）：⏳ 待启动（优先级 1，3-5 天）
> - Task 11（运维管理后台）：⏳ 待启动（优先级 2，2-3 天）
> - Task 12-13（行业数据 + 测试）：⏳ 待启动（优先级 3，3-5 天）
> - Task 14-20：`[二期]` MVP 完成后启动
>
> **真源文档**：`docs/unfinished-frontend-tasks-report.md`（2026-06-29 生成，未完成前端任务清单）

- [ ] Task 1: 项目初始化与 Monorepo 结构搭建
  - [ ] SubTask 1.1: 创建目录结构（apps/web, apps/admin, apps/wechat, apps/api, apps/ai, docs/）
  - [ ] SubTask 1.2: 确认 AGENTS.md 已为最新版本
  - [ ] SubTask 1.3: 配置根目录 pnpm-workspace.yaml 与基础 CI
  - [ ] SubTask 1.4: 创建 apps/api/pyproject.toml（ruff + 依赖声明）

- [ ] Task 2: API 契约文档（架构师 Agent 产出）
  - [ ] SubTask 2.1: 编写 `docs/openapi.yaml`，覆盖 MVP 全部 P0 接口（15 个 P0 端点）
  - [ ] SubTask 2.2: 通过 `swagger-cli validate` 校验
  - [ ] SubTask 2.3: 定义统一错误码与响应格式
  - [ ] SubTask 2.4: 定义数据模型 Schema（6 张核心表对应的 DTO）

- [ ] Task 3: 后端基础架构搭建
  - [ ] SubTask 3.1: 配置 FastAPI 项目骨架、路由分层（auth/content/interview/career/ai）、异常处理与日志
  - [ ] SubTask 3.2: 配置 SQLAlchemy 模型与 Alembic 迁移（SQLite 本地开发）
  - [ ] SubTask 3.3: 配置环境变量、CORS、JWT 认证中间件、限流中间件
  - [ ] SubTask 3.4: 编写 Render 部署配置（render.yaml 或 Dockerfile）

- [ ] Task 4: 用户与认证模块
  - [ ] SubTask 4.1: 设计 users 表模型（id, openid, email, hashed_password, nickname, avatar_url, created_at）
  - [ ] SubTask 4.2: 实现 Web 端邮箱注册/登录 API（bcrypt 哈希，salt rounds=12）
  - [ ] SubTask 4.3: 实现小程序微信授权登录 API（wx.login + code2session）
  - [ ] SubTask 4.4: 实现运维后台固定账号登录（.env 配置 ADMIN_ACCOUNT / ADMIN_PASSWORD_HASH）
  - [ ] SubTask 4.5: 实现 JWT 签发与校验（有效期 7 天）

- [ ] Task 5: 简历手动录入模块
  - [ ] SubTask 5.1: 设计 resumes 表模型（education, project_exp, skills, awards 均为 TEXT）
  - [ ] SubTask 5.2: 实现简历 GET/PUT API
  - [ ] SubTask 5.3: 将简历文本向量化并写入 FAISS 进程内索引（RAG 基础）

- [ ] Task 6: 岗位库与题库（预置种子数据）
  - [ ] SubTask 6.1: 设计 positions 表与 question_bank 表模型
  - [ ] SubTask 6.2: 编写种子数据脚本（预置 10+ 岗位、100+ 题目）
  - [ ] SubTask 6.3: 实现岗位列表/详情查询 API
  - [ ] SubTask 6.4: 实现题目按岗位/难度筛选 API
  - [ ] SubTask 6.5: 应用启动时将题库加载到内存（list[dict]）作为降级缓存

- [ ] Task 7: AI 面试核心引擎
  - [ ] SubTask 7.1: 设计 interview_sessions 表模型（dialogue_logs 存 JSON 数组）
  - [ ] SubTask 7.2: 集成 DeepSeek API 实现题目生成与多轮追问
  - [ ] SubTask 7.3: 实现 RAG 检索用户简历上下文并注入 Prompt
  - [ ] SubTask 7.4: 实现基础评分逻辑（关键词匹配 + 完整度，0-100 分）
  - [ ] SubTask 7.5: 实现 `POST /api/interview/next_question` 接口
  - [ ] SubTask 7.6: 实现 `POST /api/interview/sessions/{id}/end` 接口（计算总分 + 生成反馈）
  - [ ] SubTask 7.7: 实现降级策略（DeepSeek 超时 → 内存题库随机抽题兜底）

- [ ] Task 8: 伪 2D 数字人面试官
  - [ ] SubTask 8.1: 准备静态 2D 面试官头像素材（PNG，半身像）
  - [ ] SubTask 8.2: 集成 Edge TTS 生成音频文件，存于 `./temp/audio/`
  - [ ] SubTask 8.3: 实现 `POST /api/tts/generate` 接口（返回 audio_url + text）
  - [ ] SubTask 8.4: 实现 TTS 降级策略（不可用时仅返回文本）
  - [ ] SubTask 8.5: 在小程序端实现音频频谱驱动头像动画（AnalyserNode）
  - [ ] SubTask 8.6: 实现头像动作状态切换（说话/思考/静止）

- [ ] Task 9: 微信小程序端（原生开发）
  - [ ] SubTask 9.1: 搭建小程序项目骨架与页面路由
  - [ ] SubTask 9.2: 实现微信授权登录页面（wx.login + 后端 code2session）
  - [ ] SubTask 9.3: 实现简历录入页面（三个多行文本框）
  - [ ] SubTask 9.4: 实现岗位选择页面
  - [ ] SubTask 9.5: 实现数字人面试舱页面（含语音输入 + 频谱动画）
  - [ ] SubTask 9.6: 实现面试记录与结果页面

- [x] Task 10: 用户门户 Web 端 ✅ 2026-06-26（34/34 E2E 通过）
  - [ ] SubTask 10.1: 搭建 React 项目骨架与路由
  - [ ] SubTask 10.2: 实现邮箱注册/登录页面
  - [ ] SubTask 10.3: 实现简历录入页面
  - [ ] SubTask 10.4: 实现模拟面试页面（文字回答 + 数字人动画）
  - [ ] SubTask 10.5: 实现面试记录与行业数据页面

- [ ] Task 11: 运维管理后台
  - [ ] SubTask 11.1: 搭建 React 管理后台骨架
  - [ ] SubTask 11.2: 实现固定账号登录
  - [ ] SubTask 11.3: 实现用户管理列表
  - [ ] SubTask 11.4: 实现岗位库管理（CRUD）`[二期]`
- [ ] SubTask 11.5: 实现题库管理（CRUD）`[二期]`
  - [ ] SubTask 11.6: 实现数据看板（简单统计）

- [ ] Task 12: 行业数据展示
  - [ ] SubTask 12.1: 制作静态 `industry_data.json` 数据底座
  - [ ] SubTask 12.2: 集成 DeepSeek 生成动态分析文本
  - [ ] SubTask 12.3: 在 Web/小程序端使用 ECharts 渲染图表

- [ ] Task 13: 部署与测试
  - [ ] SubTask 13.1: 配置 Render 部署与 Supabase PostgreSQL
  - [ ] SubTask 13.2: 迁移 SQLite 逻辑到 PostgreSQL 兼容层
  - [ ] SubTask 13.3: 基于 openapi.yaml 编写核心 API 接口测试（覆盖率 ≥ 80%）
  - [ ] SubTask 13.4: 进行小程序端真机测试（至少 2 设备）
  - [ ] SubTask 13.5: 进行 Web 端核心流程测试
  - [ ] SubTask 13.6: 验证降级策略（DeepSeek 超时、TTS 不可用、数据库断连）

# Task Dependencies

- Task 2 depends on Task 1
- Task 3 depends on Task 1
- Task 4 depends on Task 3
- Task 5 depends on Task 4
- Task 6 depends on Task 3
- Task 7 depends on Task 5, Task 6
- Task 8 depends on Task 7
- Task 9 depends on Task 4, Task 8
- Task 10 depends on Task 4, Task 7
- Task 11 depends on Task 4, Task 6
- Task 12 depends on Task 3
- Task 13 depends on Task 7, Task 9, Task 10, Task 11, Task 12

# 二期任务（MVP 完成后启动）

- [ ] Task 14: 简历文件解析（PDF/Word） `[二期]`
- [ ] Task 15: 霍兰德/MBTI 职业测评问卷 `[二期]`
- [ ] Task 16: 职业发展路径图与技能学习路线图 `[二期]`
- [ ] Task 17: 简历措辞优化与求职信生成 `[二期]`
- [ ] Task 18: 面试技巧库分类浏览 `[二期]`
- [ ] Task 19: 多维度 AI 评估报告与改进建议 `[二期]`
- [ ] Task 20: 原生安卓 App 评估 `[二期]`
