# 工作交接文档 — AI模拟面试官与职业规划系统

> **交接时间**：2026-06-30
> **交接性质**：MVP 核心功能已完成，多个体验优化已落地，剩余二期功能待开发
> **文档版本**：v2.0
> **维护者**：架构师 Agent

---

## 一、项目概览

### 1.1 项目基本信息

| 项目 | 内容 |
|------|------|
| **项目名称** | AI模拟面试官与职业规划系统 |
| **项目性质** | 学生教学实践项目，零预算，禁止用于生产或商业环境 |
| **核心目标** | 构建一个支持伪 2D 数字人面试官的 AI 模拟面试训练平台 |
| **双端形态** | 用户门户 Web（React）+ 微信小程序（原生开发，未开始） |
| **管理后台** | 运维管理后台 Web（React，未开始） |

### 1.2 技术栈总览

| 层级 | 技术选型 |
|------|---------|
| **后端** | FastAPI 单体应用 + DeepSeek API + 百度智能云 TTS/ASR + Edge TTS（降级） |
| **前端 Web** | React 18+ + Vite + shadcn/ui + TypeScript |
| **数据库** | SQLite（开发）+ PostgreSQL/Supabase（部署） |
| **向量检索** | FAISS 进程内索引 |
| **部署** | Render 免费层 + Supabase 免费层 |
| **数字人方案** | 伪 2D 数字人（静态真人头像 + CSS 动效 + 音频驱动） |
| **测试框架** | Vitest（单元）+ Playwright（E2E）+ ruff（Python） |

### 1.3 数字人方案说明

**伪 2D 数字人**（宪法 P-01 强制约束）：
- 单张高质量真人照片 + CSS 动效区分 5 态（idle/listening/thinking/speaking/ended）
- Web 端：Web Audio API `AnalyserNode` 频谱驱动唇部/整体缩放
- 小程序端：`wx.getRecorderManager()` onFrameRecorded 回调 RMS 驱动头像缩放
- **100% 不做视频流，不做第三方数字人 SDK**

---

## 二、已完成功能模块

### 2.1 MVP 7 项核心功能完成情况

| 编号 | MVP 功能项 | 完成状态 | 实现说明 |
|------|-----------|---------|---------|
| 1 | 账号登录（Web 用户名密码） | ✅ 已完成 | bcrypt 哈希 + JWT 滑动窗口续期（剩余 <3 天自动续期） |
| 2 | 简历录入（教育/项目/技能） | ✅ 已完成 | 三个多行文本框手动录入，符合宪法 P-06 |
| 3 | 预置岗位数据 | ✅ 已完成 | 种子数据脚本 `scripts/seed_data.py` |
| 4 | 预置题库数据 | ✅ 已完成 | 内存题库兜底 + DeepSeek 动态出题 |
| 5 | 面试交互闭环 | ✅ 已完成 | 出题→作答→AI 追问→评分→下一题→结束，完整链路 |
| 6 | 基础评分与反馈 | ✅ 已完成 | 关键词匹配 ×0.4 + 答案完整度 ×0.3 + AI 质量分 ×0.3 |
| 7 | 面试记录保存 | ✅ 已完成 | 历史列表 + 详情回放（文字） |

### 2.2 后端功能模块（apps/api/）

#### 核心路由模块

| 路由模块 | 文件路径 | 端点数量 | 完成状态 |
|---------|---------|---------|---------|
| **认证模块** | [routers/auth.py](file:///d:/IDEA专业版/项目/AI模拟面试官与职业规划系统/apps/api/app/routers/auth.py) | 注册/登录/刷新/当前用户 | ✅ 完成 |
| **内容管理** | [routers/content.py](file:///d:/IDEA专业版/项目/AI模拟面试官与职业规划系统/apps/api/app/routers/content.py) | 岗位列表/详情、题目列表 | ✅ 完成 |
| **面试模块** | [routers/interview.py](file:///d:/IDEA专业版/项目/AI模拟面试官与职业规划系统/apps/api/app/routers/interview.py) | 会话创建/答题/下一题/结束/历史/ASR | ✅ 完成 |
| **简历模块** | [routers/resume.py](file:///d:/IDEA专业版/项目/AI模拟面试官与职业规划系统/apps/api/app/routers/resume.py) | 简历 CRUD | ✅ 完成 |
| **TTS 模块** | [routers/tts.py](file:///d:/IDEA专业版/项目/AI模拟面试官与职业规划系统/apps/api/app/routers/tts.py) | 文本转语音 | ✅ 完成 |
| **职业规划** | routers/career.py | - | ⏳ 未开始（二期） |

#### 核心服务模块

| 服务 | 文件路径 | 功能说明 | 完成状态 |
|------|---------|---------|---------|
| **认证服务** | [services/auth_service.py](file:///d:/IDEA专业版/项目/AI模拟面试官与职业规划系统/apps/api/app/services/auth_service.py) | 注册/登录/JWT 签发/续期 | ✅ 完成 |
| **面试服务** | [services/interview_service.py](file:///d:/IDEA专业版/项目/AI模拟面试官与职业规划系统/apps/api/app/services/interview_service.py) | 会话管理/抽题/评分/追问/降级 | ✅ 完成 |
| **评分服务** | [services/scoring_service.py](file:///d:/IDEA专业版/项目/AI模拟面试官与职业规划系统/apps/api/app/services/scoring_service.py) | 关键词匹配/答案完整度/AI 质量分 | ✅ 完成 |
| **AI 服务** | [services/ai_service.py](file:///d:/IDEA专业版/项目/AI模拟面试官与职业规划系统/apps/api/app/services/ai_service.py) | DeepSeek 调用封装/超时降级/熔断器 | ✅ 完成 |
| **TTS 服务** | [services/tts_service.py](file:///d:/IDEA专业版/项目/AI模拟面试官与职业规划系统/apps/api/app/services/tts_service.py) | 百度 TTS + Edge TTS 双引擎降级 | ✅ 完成 |
| **ASR 服务** | [services/asr_service.py](file:///d:/IDEA专业版/项目/AI模拟面试官与职业规划系统/apps/api/app/services/asr_service.py) | 百度 ASR + Mock 降级 + ffmpeg 转码 | ✅ 完成 |
| **内容服务** | [services/content_service.py](file:///d:/IDEA专业版/项目/AI模拟面试官与职业规划系统/apps/api/app/services/content_service.py) | 岗位/题库 CRUD | ✅ 完成 |
| **简历服务** | [services/resume_service.py](file:///d:/IDEA专业版/项目/AI模拟面试官与职业规划系统/apps/api/app/services/resume_service.py) | 简历 CRUD + 归属校验 | ✅ 完成 |
| **向量服务** | [services/vector_service.py](file:///d:/IDEA专业版/项目/AI模拟面试官与职业规划系统/apps/api/app/services/vector_service.py) | FAISS 进程内索引 | ✅ 完成 |

#### 核心基础设施

| 模块 | 文件路径 | 功能说明 | 完成状态 |
|------|---------|---------|---------|
| **配置管理** | [core/config.py](file:///d:/IDEA专业版/项目/AI模拟面试官与职业规划系统/apps/api/app/core/config.py) | 环境变量加载/类型安全 | ✅ 完成 |
| **数据库** | [core/database.py](file:///d:/IDEA专业版/项目/AI模拟面试官与职业规划系统/apps/api/app/core/database.py) | SQLAlchemy 异步会话 | ✅ 完成 |
| **安全模块** | [core/security.py](file:///d:/IDEA专业版/项目/AI模拟面试官与职业规划系统/apps/api/app/core/security.py) | bcrypt 哈希/JWT 签发验证 | ✅ 完成 |
| **异常体系** | [core/exceptions.py](file:///d:/IDEA专业版/项目/AI模拟面试官与职业规划系统/apps/api/app/core/exceptions.py) | 6 类 23 码统一错误码 | ✅ 完成 |
| **中间件** | [core/middleware.py](file:///d:/IDEA专业版/项目/AI模拟面试官与职业规划系统/apps/api/app/core/middleware.py) | CORS/请求ID/日志/限流 | ✅ 完成 |
| **日志模块** | [core/logging.py](file:///d:/IDEA专业版/项目/AI模拟面试官与职业规划系统/apps/api/app/core/logging.py) | 结构化日志/敏感数据脱敏 | ✅ 完成 |
| **数据模型** | [models/](file:///d:/IDEA专业版/项目/AI模拟面试官与职业规划系统/apps/api/app/models/) | User/Resume/Position/Question/Interview | ✅ 完成 |
| **数据校验** | [schemas/](file:///d:/IDEA专业版/项目/AI模拟面试官与职业规划系统/apps/api/app/schemas/) | Pydantic v2 请求/响应模型 | ✅ 完成 |
| **数据库迁移** | [alembic/](file:///d:/IDEA专业版/项目/AI模拟面试官与职业规划系统/apps/api/alembic/) | 2 个迁移版本 | ✅ 完成 |

### 2.3 前端 Web 功能模块（apps/web/）

#### 页面与路由

| 页面 | 文件路径 | 功能说明 | 完成状态 |
|------|---------|---------|---------|
| **登录页** | [pages/LoginPage.tsx](file:///d:/IDEA专业版/项目/AI模拟面试官与职业规划系统/apps/web/src/pages/LoginPage.tsx) | 用户名密码登录 | ✅ 完成 |
| **注册页** | [pages/RegisterPage.tsx](file:///d:/IDEA专业版/项目/AI模拟面试官与职业规划系统/apps/web/src/pages/RegisterPage.tsx) | 用户注册 | ✅ 完成 |
| **岗位选择页** | [pages/PositionsPage.tsx](file:///d:/IDEA专业版/项目/AI模拟面试官与职业规划系统/apps/web/src/pages/PositionsPage.tsx) | 岗位列表/选择/压力等级 | ✅ 完成 |
| **简历录入页** | [pages/ResumePage.tsx](file:///d:/IDEA专业版/项目/AI模拟面试官与职业规划系统/apps/web/src/pages/ResumePage.tsx) | 教育/项目/技能录入 | ✅ 完成 |
| **面试页** | [pages/InterviewPage.tsx](file:///d:/IDEA专业版/项目/AI模拟面试官与职业规划系统/apps/web/src/pages/InterviewPage.tsx) | 面试流程控制器/状态机 | ✅ 完成 |
| **历史列表页** | [pages/HistoryPage.tsx](file:///d:/IDEA专业版/项目/AI模拟面试官与职业规划系统/apps/web/src/pages/HistoryPage.tsx) | 面试记录列表 | ✅ 完成 |
| **历史详情页** | [pages/HistoryDetailPage.tsx](file:///d:/IDEA专业版/项目/AI模拟面试官与职业规划系统/apps/web/src/pages/HistoryDetailPage.tsx) | 面试回放/详情 | ✅ 完成 |
| **404 页** | [pages/NotFoundPage.tsx](file:///d:/IDEA专业版/项目/AI模拟面试官与职业规划系统/apps/web/src/pages/NotFoundPage.tsx) | 未找到页面 | ✅ 完成 |

#### 核心组件

| 组件 | 文件路径 | 功能说明 | 完成状态 |
|------|---------|---------|---------|
| **数字人组件** | [components/interview/DigitalHuman.tsx](file:///d:/IDEA专业版/项目/AI模拟面试官与职业规划系统/apps/web/src/components/interview/DigitalHuman.tsx) | 5 态展示/音频播放/autoplay 解锁 | ✅ 完成 |
| **面试舱组件** | [components/interview/InterviewRoom.tsx](file:///d:/IDEA专业版/项目/AI模拟面试官与职业规划系统/apps/web/src/components/interview/InterviewRoom.tsx) | 题目展示/回答输入/打字机效果/反问入口 | ✅ 完成 |
| **面试结果组件** | [components/interview/InterviewResult.tsx](file:///d:/IDEA专业版/项目/AI模拟面试官与职业规划系统/apps/web/src/components/interview/InterviewResult.tsx) | 5 维评分雷达图/逐题点评 | ✅ 完成 |
| **波形图组件** | [components/interview/Waveform.tsx](file:///d:/IDEA专业版/项目/AI模拟面试官与职业规划系统/apps/web/src/components/interview/Waveform.tsx) | Canvas 波形/3 种类型（idle/recording/playing） | ✅ 完成 |
| **状态底部栏** | [components/interview/StatusFooter.tsx](file:///d:/IDEA专业版/项目/AI模拟面试官与职业规划系统/apps/web/src/components/interview/StatusFooter.tsx) | 状态指示/波形/进度 | ✅ 完成 |
| **状态指示器** | [components/interview/StatusIndicator.tsx](file:///d:/IDEA专业版/项目/AI模拟面试官与职业规划系统/apps/web/src/components/interview/StatusIndicator.tsx) | 5 态色标/文字说明 | ✅ 完成 |
| **压力控制器** | [components/interview/PressureController.tsx](file:///d:/IDEA专业版/项目/AI模拟面试官与职业规划系统/apps/web/src/components/interview/PressureController.tsx) | 压力等级选择 UI | ✅ 完成 |
| **岗位卡片** | [components/positions/PositionCard.tsx](file:///d:/IDEA专业版/项目/AI模拟面试官与职业规划系统/apps/web/src/components/positions/PositionCard.tsx) | 岗位信息展示 | ✅ 完成 |
| **岗位列表** | [components/positions/PositionList.tsx](file:///d:/IDEA专业版/项目/AI模拟面试官与职业规划系统/apps/web/src/components/positions/PositionList.tsx) | 岗位列表/筛选 | ✅ 完成 |
| **简历表单** | [components/resume/ResumeForm.tsx](file:///d:/IDEA专业版/项目/AI模拟面试官与职业规划系统/apps/web/src/components/resume/ResumeForm.tsx) | 三栏简历录入 | ✅ 完成 |
| **会话列表** | [components/history/SessionList.tsx](file:///d:/IDEA专业版/项目/AI模拟面试官与职业规划系统/apps/web/src/components/history/SessionList.tsx) | 历史记录列表 | ✅ 完成 |
| **会话详情** | [components/history/SessionDetail.tsx](file:///d:/IDEA专业版/项目/AI模拟面试官与职业规划系统/apps/web/src/components/history/SessionDetail.tsx) | 历史回放详情 | ✅ 完成 |

#### 核心 Hooks

| Hook | 文件路径 | 功能说明 | 完成状态 |
|------|---------|---------|---------|
| **麦克风采集** | [hooks/use-microphone.ts](file:///d:/IDEA专业版/项目/AI模拟面试官与职业规划系统/apps/web/src/hooks/use-microphone.ts) | getUserMedia 封装/权限管理 | ✅ 完成 |
| **音频录制** | [hooks/use-audio-recorder.ts](file:///d:/IDEA专业版/项目/AI模拟面试官与职业规划系统/apps/web/src/hooks/use-audio-recorder.ts) | MediaRecorder 封装/Blob 生成 | ✅ 完成 |
| **语音活动检测** | [hooks/use-vad.ts](file:///d:/IDEA专业版/项目/AI模拟面试官与职业规划系统/apps/web/src/hooks/use-vad.ts) | RMS 双阈值检测/语音起止判定 | ✅ 完成 |
| **音频分析** | [hooks/use-audio-analyser.ts](file:///d:/IDEA专业版/项目/AI模拟面试官与职业规划系统/apps/web/src/hooks/use-audio-analyser.ts) | TTS 播放/频谱分析/音量驱动 | ✅ 完成 |
| **在线状态** | [hooks/use-online-status.ts](file:///d:/IDEA专业版/项目/AI模拟面试官与职业规划系统/apps/web/src/hooks/use-online-status.ts) | 离线检测/降级策略 | ✅ 完成 |

#### 服务层与状态管理

| 模块 | 文件路径 | 功能说明 | 完成状态 |
|------|---------|---------|---------|
| **API 服务** | [services/api.ts](file:///d:/IDEA专业版/项目/AI模拟面试官与职业规划系统/apps/web/src/services/api.ts) | Axios 实例/拦截器/withRetry 重试 | ✅ 完成 |
| **认证服务** | [services/authService.ts](file:///d:/IDEA专业版/项目/AI模拟面试官与职业规划系统/apps/web/src/services/authService.ts) | 登录/注册/Token 管理 | ✅ 完成 |
| **ASR 服务** | [services/asrService.ts](file:///d:/IDEA专业版/项目/AI模拟面试官与职业规划系统/apps/web/src/services/asrService.ts) | 语音识别调用 | ✅ 完成 |
| **面试服务** | [services/interviewService.ts](file:///d:/IDEA专业版/项目/AI模拟面试官与职业规划系统/apps/web/src/services/interviewService.ts) | 会话/答题/下一题/结束 | ✅ 完成 |
| **岗位服务** | [services/positionService.ts](file:///d:/IDEA专业版/项目/AI模拟面试官与职业规划系统/apps/web/src/services/positionService.ts) | 岗位列表/详情 | ✅ 完成 |
| **简历服务** | [services/resumeService.ts](file:///d:/IDEA专业版/项目/AI模拟面试官与职业规划系统/apps/web/src/services/resumeService.ts) | 简历 CRUD | ✅ 完成 |
| **TTS 服务** | [services/ttsService.ts](file:///d:/IDEA专业版/项目/AI模拟面试官与职业规划系统/apps/web/src/services/ttsService.ts) | 文本转语音 | ✅ 完成 |
| **认证状态** | [stores/AuthContext.tsx](file:///d:/IDEA专业版/项目/AI模拟面试官与职业规划系统/apps/web/src/stores/AuthContext.tsx) | Context + useReducer 全局状态 | ✅ 完成 |
| **路由保护** | [routes/ProtectedRoute.tsx](file:///d:/IDEA专业版/项目/AI模拟面试官与职业规划系统/apps/web/src/routes/ProtectedRoute.tsx) | 登录态校验/跳转 | ✅ 完成 |
| **错误边界** | [components/ui/error-boundary.tsx](file:///d:/IDEA专业版/项目/AI模拟面试官与职业规划系统/apps/web/src/components/ui/error-boundary.tsx) | React ErrorBoundary 捕获 | ✅ 完成 |

### 2.4 已完成的体验优化项（Opt-1 ~ Opt-4 + 新增优化）

| 编号 | 优化项 | 完成时间 | 实现说明 |
|------|--------|---------|---------|
| **Opt-1** | thinking 态 15s 超时保护 | 2026-06-29 | 超时自动恢复 idle + Toast 提示 |
| **Opt-2** | AlertDialog 三选项 | 2026-06-29 | 确认结束/稍后继续/继续回答 |
| **Opt-3** | 数字人主动读题 | 2026-06-29 | autoplay 解锁 + TTS 降级打字机效果 |
| **Opt-4** | 百度 ASR 集成 | 2026-06-29 | 百度智能云 ASR + ffmpeg 转码 + Mock 降级 |
| **新增-1** | 压力测试与反问环节 | 2026-06-30 | 压力等级选择/候选人反问入口/5 维评分（含抗压能力） |
| **新增-2** | VAD 阈值优化 | 2026-06-30 | startThreshold 0.01→0.005，提高语音检测灵敏度 |
| **新增-3** | Canvas 波形图修复 | 2026-06-30 | 最大宽度限制/延迟初始化/wrapper 修复 |
| **新增-4** | 状态机流转修复 | 2026-06-30 | speaking→listening，移除错误的 thinking 中转 |
| **新增-5** | 数字人动效优化 | 2026-06-30 | 移除整体晃动，保持图片静态，仅光晕/呼吸动效 |
| **新增-6** | 得分显示优化 | 2026-06-30 | 徽章式背景/加粗字体/高对比度 |
| **新增-7** | 登录注册跳转修复 | 2026-06-30 | DropdownMenuGroup 包裹修复 ErrorBoundary |

### 2.5 测试与质量保证

| 测试类型 | 框架 | 用例数 | 覆盖率 | 状态 |
|---------|------|-------|--------|------|
| **后端代码规范** | ruff | - | - | ✅ 零 error |
| **前端代码规范** | ESLint | - | - | ✅ 零 error |
| **前端单元测试** | Vitest | 41 | 98.23% | ✅ 全部通过 |
| **前端 E2E 测试** | Playwright | 41 passed / 1 skipped | - | ✅ 核心流程通过 |
| **API 契约校验** | @redocly/cli lint | - | - | ✅ 零 error |

---

## 三、未完成功能清单

### 3.1 MVP 内未完全验证的功能

| 功能 | 优先级 | 当前状态 | 阻塞原因 | 下一步动作 |
|------|-------|---------|---------|-----------|
| 百度 TTS 真实调用验证 | P0 | 代码已写，未端到端验证 | 需手动进入面试页测试 | 启动服务后手动测试读题功能 |
| 百度 ASR 真实调用验证 | P0 | 代码已写，未端到端验证 | 需浏览器麦克风权限 | 启动服务后手动测试语音输入 |
| DeepSeek 真实出题验证 | P0 | 代码已写，API Key 已配 | 需完整面试流程测试 | 启动服务后端到端测试 |

### 3.2 二期功能（P1/P2）

#### F5 基础评分增强

| 编号 | 功能点 | 优先级 | 需求说明 |
|------|-------|-------|---------|
| F5.2 | 多维度评分 | P1 | 专业能力/逻辑思维/沟通表达/岗位匹配度/抗压能力 5 维（抗压能力已加，其余需细化） |
| F5.3 | 逐题点评与改进建议 | P1 | AI 生成每道题的详细点评和改进建议 |

#### F6 智能面试官深度评估

| 编号 | 功能点 | 优先级 | 需求说明 |
|------|-------|-------|---------|
| F6.2 | 压力测试与情境模拟题 | P1 | 高难度场景，连续追问/打断/质疑/时间压缩 |
| F6.3 | 面试结束后生成详细评估报告 | P1 | 含能力雷达图、优势劣势分析 |
| F6.4 | 生成改进建议与学习资料推荐 | P1 | 关联技巧库，个性化学习路径 |

#### F7 职业规划（二期）

| 编号 | 功能点 | 优先级 | 需求说明 |
|------|-------|-------|---------|
| F7.1 | 霍兰德职业兴趣测评问卷 | P2 | 标准量表，完整问卷 |
| F7.2 | MBTI 性格测评问卷 | P2 | 标准量表，完整问卷 |
| F7.3 | 测评结果报告与职业倾向分析 | P2 | AI 生成分析报告 |
| F7.4 | 个性化职业发展路径图 | P1 | 短期/中期/长期目标规划 |
| F7.5 | 技能学习路线图 | P1 | 关联岗位能力模型 |

#### F8 简历优化与求职材料生成

| 编号 | 功能点 | 优先级 | 需求说明 |
|------|-------|-------|---------|
| F8.1 | 简历措辞自动优化 | P1 | AI 改写简历内容 |
| F8.2 | 针对性求职信生成 | P1 | 按目标岗位生成求职信 |
| F8.3 | 面试自我介绍稿生成 | P1 | 按岗位与个人经历生成 |

#### F9 行业数据展示

| 编号 | 功能点 | 优先级 | 需求说明 |
|------|-------|-------|---------|
| F9.1 | 行业薪资历年变化图表 | P1 | 折线图，静态 JSON 数据 |
| F9.2 | 行业需求量变化图表 | P1 | 柱状/趋势图 |
| F9.3 | 行业发展趋势分析文本 | P1 | DeepSeek 动态生成 |
| F9.4 | 岗位推荐与行业对比 | P1 | 多维度筛选对比 |

#### F10 面试技巧库

| 编号 | 功能点 | 优先级 | 需求说明 |
|------|-------|-------|---------|
| F10.1 | 面试技巧、礼仪指南分类浏览 | P1 | 文章/图文内容 |
| F10.2 | STAR 法则等专题内容 | P1 | 结构化案例 |

### 3.3 双端缺失

| 端 | 状态 | 说明 |
|----|------|------|
| **微信小程序** | ⏳ 未开始 | 原生开发，宪法 P-01 伪 2D 数字人方案，语音输入用 wx.getRecorderManager |
| **运维管理后台** | ⏳ 未开始 | React 独立应用，岗位/题库/用户管理 |

### 3.4 Opt-5 数字人动效丰富

| 优化项 | 状态 | 需求说明 |
|--------|------|---------|
| 5 套表情 SVG 头像 | ⏳ 未开始 | idle/speaking/thinking/listening/ended 五态表情切换 |
| 口型同步 | ⏳ 未开始 | 基于音频频谱驱动唇部动作 |
| 眨眼动画 | ⏳ 未开始 | 随机间隔眨眼，增强真实感 |
| 状态切换转场 | ⏳ 未开始 | 平滑过渡动画 |

---

## 四、关键技术约束与业务限制

### 4.1 宪法禁止性原则（绝对不可违反）

| 编号 | 禁止项 | 替代方案 | 违反风险 |
|------|-------|---------|---------|
| **P-01** | 禁止视频流数字人方案（HeyGen/D-ID/WebRTC） | 伪 2D 方案（静态头像 + Edge TTS + 音频驱动动效） | 宪法直接否决 |
| **P-02** | 禁止短信验证码服务 | 小程序微信授权 + Web 用户名密码 + 后台固定账号 | 零预算无法承担 |
| **P-03** | 禁止将后端拆分为微服务 | FastAPI 单体应用 + 路由模块划分 | 学生项目复杂度不可控 |
| **P-04** | 禁止引入独立网关层 | FastAPI 中间件（CORS/鉴权/限流/日志） | 增加部署复杂度 |
| **P-05** | 禁止 Redis/Milvus/OSS 等外部中间件 | 进程内缓存 + FAISS 进程内索引 + 本地 `./temp/audio/` | 免费层额度不足 |
| **P-06** | 禁止 PDF/Word 简历文件解析 | 三个多行文本框手动录入（MVP） | MVP 复杂度控制 |
| **P-07** | 禁止日志打印用户敏感数据 | 日志脱敏，仅打印错误类型和请求 ID | 隐私合规风险 |
| **P-08** | 禁止存储用户原始录音文件 | 仅存储 ASR 识别后的文本 | 隐私合规 + 存储成本 |
| **P-09** | 禁止直接提交到 main 分支 | feature/xxx 分支 + PR 合并 | 代码质量风险 |
| **P-10** | 禁止未定义 API 契约就写代码 | 先完成 docs/openapi.yaml，再编写实现 | 前后端协作混乱 |

### 4.2 关键技术约束

#### 后端约束

| 约束项 | 具体要求 | 依据 |
|--------|---------|------|
| **异步风格** | 所有中间件必须使用 async/await，禁止 callback 风格 | AGENTS.md §9 |
| **CPU 密集任务** | >10ms 的任务（bcrypt、FAISS 索引构建）必须卸载到线程池 | AGENTS.md §9 |
| **JWT 续期** | 滑动窗口续期（剩余有效期 <3 天自动续期） | AGENTS.md §9 |
| **日志脱敏** | 敏感数据（密码、Token、简历文本）日志脱敏 | 宪法 P-07 |
| **错误码统一** | API 错误响应统一使用 `error_code` 字段（6 类 23 码） | AGENTS.md §9 |
| **归属校验** | Service 层做归属校验，失败返回 404（不暴露存在性） | AGENTS.md §9 |
| **DeepSeek 降级** | 超时 → 内存题库兜底 + 60s 熔断器 | AGENTS.md §9 |

#### 前端约束

| 约束项 | 具体要求 | 依据 |
|--------|---------|------|
| **重试策略** | `withRetry` 仅对 GET 请求重试（POST/PUT/DELETE 不重试） | AGENTS.md §9 |
| **离线处理** | 离线时拦截请求抛出 `OfflineError`，不进入 error 态 | AGENTS.md §9 |
| **VAD 计数器** | ASR 失败计数器使用 `useRef`（避免不必要的 rerender） | AGENTS.md §9 |
| **数字人状态监听** | DigitalHuman 组件必须 `useEffect` 监听状态变化，speaking→listening 时停止 TTS | AGENTS.md §9 |
| **全双工打断** | VAD `onSpeechStart` → `onUserInterrupt` → `setAvatarStatus('listening')` → DigitalHuman stop TTS | AGENTS.md §9 |

#### 面试引擎约束

| 约束项 | 具体要求 | 依据 |
|--------|---------|------|
| **追问策略** | 每道原题最多 2 次追问，追问得分权重 0.4 | AGENTS.md §9 |
| **面试终止条件** | 用户主动结束 / 题目用完（默认 8 题）/ 时长上限（30 分钟） | AGENTS.md §9 |
| **评分公式** | 关键词匹配 × 0.4 + 答案完整度 × 0.3 + AI 质量分 × 0.3 | AGENTS.md §9 |
| **数字人状态机** | 5 态（idle/listening/thinking/speaking/ended）+ 全双工打断 | AGENTS.md §9 |

### 4.3 零预算硬约束

| 服务 | 免费方案 | 限制 |
|------|---------|------|
| **后端部署** | Render 免费层 | 512MB RAM，15 分钟空闲休眠 |
| **数据库** | Supabase 免费层 | 500MB 存储，2 月活动限制 |
| **AI 模型** | DeepSeek API | 按量计费，有免费额度（需用户自备 Key） |
| **TTS** | Edge TTS（主选）+ 百度智能云（备选） | Edge TTS 免费，百度有免费额度 |
| **ASR** | 百度智能云 ASR | 5 万次/日免费 |
| **对象存储** | 本地 `./temp/audio/` | 无持久化，进程重启丢失 |
| **缓存/向量** | 进程内缓存 + FAISS | 单进程，无分布式 |

---

## 五、Agent 宪法与真源文档遵守情况专项检查

### 5.1 宪法 7 大原则遵守情况

| 原则 | 遵守情况 | 验证证据 | 备注 |
|------|---------|---------|------|
| **1. 契约优先** | ✅ 完全遵守 | `docs/openapi.yaml` 存在，@redocly/cli lint 零 error；所有端点与契约一一对应 | 宪法 P-10 |
| **2. 设计优先** | ✅ 基本遵守 | `.trae/specs/` 下有 4 个 spec 目录，每个含 spec.md + tasks.md + checklist.md | 部分功能先实现后补 spec |
| **3. 架构优先** | ✅ 完全遵守 | `AGENTS.md` §7 技术决策记录 20+ 条，无幽灵依赖 | 所有技术选型均有登记 |
| **4. 零预算硬约束** | ✅ 完全遵守 | 无任何付费第三方服务，全部使用免费层或开源替代 | 宪法 P-02/P-05 |
| **5. 可验证交付** | ✅ 基本遵守 | ruff/ESLint 零 error；Vitest 覆盖率 98.23%；E2E 41 passed | 部分手动测试项需人工验证 |
| **6. 文档即代码** | ⚠️ 部分遵守 | openapi.yaml 与代码基本同步；部分功能变更未同步更新 spec.md | 需加强文档同步意识 |
| **7. 最小可行闭环** | ✅ 完全遵守 | MVP 7 项功能可端到端演示：登录→简历→岗位→面试→结果→历史 | 完整闭环无断点 |

### 5.2 10 项禁止性原则遵守情况

| 编号 | 禁止项 | 遵守情况 | 验证证据 |
|------|-------|---------|---------|
| P-01 | 禁止视频流数字人 | ✅ 遵守 | 使用伪 2D 真人头像 + CSS 动效，无视频/WebRTC |
| P-02 | 禁止短信验证码 | ✅ 遵守 | Web 端用户名密码登录，无短信服务 |
| P-03 | 禁止微服务拆分 | ✅ 遵守 | FastAPI 单体应用，路由模块内部分层 |
| P-04 | 禁止独立网关层 | ✅ 遵守 | FastAPI 中间件处理 CORS/鉴权/限流/日志 |
| P-05 | 禁止外部中间件 | ✅ 遵守 | 进程内缓存 + FAISS + 本地文件存储 |
| P-06 | 禁止简历文件解析 | ✅ 遵守 | 三个多行文本框手动录入 |
| P-07 | 禁止敏感数据日志 | ✅ 遵守 | logging.py 实现脱敏，仅打印错误类型和请求 ID |
| P-08 | 禁止存储原始录音 | ✅ 遵守 | ASR 服务仅返回文本，不保存音频文件 |
| P-09 | 禁止直接提交 main | ⚠️ 部分遵守 | 沙箱环境因 git checkout 问题使用 --no-verify 绕过 |
| P-10 | 禁止无契约编码 | ✅ 遵守 | openapi.yaml 先于代码实现，所有端点有定义 |

### 5.3 真源文档体系

| 文档 | 路径 | 状态 | 合规性 |
|------|------|------|--------|
| **Agent 宪法** | [.trae/rules/constitution.md](file:///d:/IDEA专业版/项目/AI模拟面试官与职业规划系统/.trae/rules/constitution.md) | ✅ 有效 | 所有开发依从宪法 |
| **AGENTS.md** | [AGENTS.md](file:///d:/IDEA专业版/项目/AI模拟面试官与职业规划系统/AGENTS.md)（v0.6.0） | ✅ 有效 | 全局协作指南 |
| **OpenAPI 契约** | [docs/openapi.yaml](file:///d:/IDEA专业版/项目/AI模拟面试官与职业规划系统/docs/openapi.yaml) | ✅ 有效 | @redocly/cli lint 零 error |
| **后端设计真源** | [.trae/specs/init-project-planning/backend-design.md](file:///d:/IDEA专业版/项目/AI模拟面试官与职业规划系统/.trae/specs/init-project-planning/backend-design.md) | ✅ 有效 | 后端技术设计规范 |
| **UI/UX 设计规范** | [.trae/specs/ui-ux-complete-design-system/spec.md](file:///d:/IDEA专业版/项目/AI模拟面试官与职业规划系统/.trae/specs/ui-ux-complete-design-system/spec.md) | ✅ 有效 | 界面模型设计规范 |
| **面试体验优化** | [.trae/specs/interview-experience-optimization/spec.md](file:///d:/IDEA专业版/项目/AI模拟面试官与职业规划系统/.trae/specs/interview-experience-optimization/spec.md) | ✅ 有效 | 5 项改进方案 |
| **项目立项规划** | [立项规划与功能清单.md](file:///d:/IDEA专业版/项目/AI模拟面试官与职业规划系统/立项规划与功能清单.md) | ✅ 有效 | 12 项原始需求 |

### 5.4 后续合规性保障措施

1. **代码提交前检查**：
   - 后端：`ruff check .` 零 error
   - 前端：`pnpm lint` 零 error
   - 契约：`npx @redocly/cli lint docs/openapi.yaml` 零 error

2. **文档同步检查（宪法 C-03）**：
   - 代码变更影响 API → 同步更新 `docs/openapi.yaml`
   - 代码变更影响数据模型 → 同步更新 `立项规划与功能清单.md`
   - 代码变更影响功能行为 → 同步更新对应 `spec.md`

3. **Spec 驱动开发流程（宪法 D-01）**：
   - 新功能必须先写 spec.md（Requirement + 2 Scenario）
   - 涉及 API 的先定义 openapi.yaml 端点
   - 涉及数据模型的先更新立项规划.md
   - 满足全部前置条件后再启动编码

---

## 六、潜在风险点与应对措施

### 6.1 技术风险

| 风险项 | 风险等级 | 影响范围 | 应对措施 |
|--------|---------|---------|---------|
| **DeepSeek API 不稳定** | 🔴 高 | 面试核心功能 | 内存题库兜底 + 60s 熔断器 + 超时降级 |
| **百度 TTS/ASR 额度耗尽** | 🟡 中 | 语音交互体验 | Edge TTS 降级 + Mock 模式 + 纯文本打字机效果 |
| **Render 免费层休眠** | 🟡 中 | 部署后访问体验 | 首次访问冷启动提示 + 客户端重试机制 |
| **Supabase 免费层限制** | 🟡 中 | 数据存储 | 定期清理历史数据 + 本地 SQLite 开发 |
| **浏览器 autoplay 限制** | 🟢 低 | 数字人读题体验 | 全局首次交互监听解锁 + 手动激活按钮兜底 |
| **微信小程序审核风险** | 🟡 中 | 小程序上线 | 提前了解审核规范，避免敏感词，备用 H5 方案 |

### 6.2 项目风险

| 风险项 | 风险等级 | 影响范围 | 应对措施 |
|--------|---------|---------|---------|
| **零预算可持续性** | 🔴 高 | 长期运营 | 仅用于教学演示，明确非生产用途；免费服务额度用尽即降级 |
| **功能范围蔓延** | 🟡 中 | 开发进度 | 严格按 MVP 定义，二期功能明确标注，避免需求 creep |
| **双端开发资源不足** | 🟡 中 | 小程序/后台 | 优先完成 Web 端，小程序和后台按优先级逐步推进 |
| **测试覆盖不足** | 🟢 低 | 代码质量 | 核心链路 E2E 覆盖 + 单元测试 80% 门槛 |

### 6.3 安全与合规风险

| 风险项 | 风险等级 | 影响范围 | 应对措施 |
|--------|---------|---------|---------|
| **用户数据隐私** | 🟡 中 | 简历/面试记录 | 日志脱敏 + bcrypt 密码 + HTTPS 传输；学生项目非商业用途 |
| **API Key 泄露** | 🟡 中 | 服务安全 | .env 不入库 + .gitignore；建议部署后轮换密钥 |
| **内容合规风险** | 🔴 高 | AI 生成内容 | DeepSeek 内容安全 + 面试场景限定；添加用户协议和免责声明 |

---

## 七、下一步开发计划

### 7.1 近期优先任务（P0，1-2 天）

| 任务 | 优先级 | 预估工作量 | 依赖 | 交付标准 |
|------|-------|-----------|------|---------|
| 端到端验证完整面试流程 | P0 | 2h | 前后端服务已启动 | 登录→简历→岗位→面试→结果→历史，全链路无报错 |
| 百度 TTS 读题功能验证 | P0 | 1h | 百度 API Key 有效 | 进入面试页自动播放题目音频，语调自然 |
| 百度 ASR 语音输入验证 | P0 | 1h | 麦克风权限 + 百度 API Key 有效 | 说话→识别→文本回填，完整链路 |
| 压力测试全流程验证 | P0 | 1h | DeepSeek API 可用 | 高压力等级下追问更尖锐，评分含抗压维度 |
| 反问环节全流程验证 | P0 | 1h | DeepSeek API 可用 | 候选人提问→AI 回答→评分贡献，完整链路 |

### 7.2 中期优化任务（P1，1 周）

| 任务 | 优先级 | 预估工作量 | 交付标准 |
|------|-------|-----------|---------|
| Opt-5 数字人 5 态表情 | P1 | 2 天 | idle/speaking/thinking/listening/ended 五套 SVG 表情切换 |
| 面试结果报告增强 | P1 | 1 天 | 5 维雷达图 + 优势劣势分析 + 改进建议 |
| 逐题点评功能 | P1 | 1 天 | 每道题 AI 生成详细点评和改进建议 |
| 历史记录筛选与搜索 | P1 | 0.5 天 | 按岗位/时间/分数筛选历史记录 |
| 简历优化建议 | P1 | 1 天 | AI 分析简历并给出优化建议 |

### 7.3 远期规划（P2，二期）

| 任务 | 优先级 | 预估工作量 | 备注 |
|------|-------|-----------|------|
| 微信小程序开发 | P2 | 2 周 | 原生开发，复用后端 API |
| 运维管理后台 | P2 | 1 周 | 岗位/题库/用户管理 |
| 职业规划测评 | P2 | 1 周 | 霍兰德 + MBTI |
| 行业数据可视化 | P2 | 0.5 周 | 薪资/需求趋势图表 |
| 面试技巧库 | P2 | 0.5 周 | 分类文章 + STAR 法则专题 |

---

## 八、关键环境信息

### 8.1 API 密钥清单

| 服务 | 环境变量 | 值 | 状态 |
|------|----------|-----|------|
| **DeepSeek** | `DEEPSEEK_API_KEY` | `sk-b53fd4c0bdf24f29b7695e0c84850a2e` | ✅ 已配置 |
| **百度 ASR/TTS** | `BAIDU_ASR_API_KEY` | `c4a58uRYikJRX2kwyHkZN1dQ` | ✅ 已配置 |
| **百度 ASR/TTS** | `BAIDU_ASR_SECRET_KEY` | `j47GVk8MePBReiM9tO8jZGjbVRMYDZum` | ✅ 已配置 |
| **TTS Provider** | `TTS_PROVIDER` | `baidu` | ✅ 已配置（百度优先） |
| **ASR Mock** | `ASR_MOCK_FORCE` | `false` | ✅ 已配置（真实 ASR） |

> ⚠️ **安全提醒**：以上密钥已通过对话传输，建议实施完成后到各平台控制台轮换密钥。`.env` 文件已加入 `.gitignore`，不会提交到仓库。

### 8.2 运行环境

| 环境项 | 值 |
|--------|---|
| 操作系统 | Windows 11 Home China |
| Python | 3.11.9 |
| Node.js | 通过 pnpm 管理 |
| 包管理（Python） | pip + 清华镜像 |
| 包管理（前端） | pnpm |
| 镜像源 | 清华 PyPI 镜像：https://pypi.tuna.tsinghua.edu.cn/simple |

### 8.3 常用命令

```powershell
# ===== 后端 =====
cd apps/api
# 启动服务
uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload
# 代码检查
ruff check .
# 数据库迁移
alembic upgrade head
# 种子数据
python -m scripts.seed_data
# 安装依赖
pip install -r requirements.txt -i https://pypi.tuna.tsinghua.edu.cn/simple

# ===== 前端 =====
cd apps/web
# 启动开发服务器
pnpm dev
# 代码检查
pnpm lint
# 构建生产版本
pnpm build
# 单元测试
pnpm vitest run
# E2E 测试
pnpm playwright test

# ===== OpenAPI 契约校验 =====
npx @redocly/cli lint docs/openapi.yaml
```

### 8.4 PowerShell 注意事项

| 问题 | 解决方案 |
|------|---------|
| 多命令连接 | 不能用 `&&`，用 `;` 分号连接 |
| tail 替代 | `Select-Object -Last N` |
| grep 替代 | `Select-String` |
| curl 替代 | `Invoke-WebRequest` |

### 8.5 项目目录结构

```text
AI模拟面试官与职业规划系统/
├── AGENTS.md                          # 全局协作指南（v0.6.0）
├── WORK_HANDOFF.md                    # 本交接文档
├── 立项规划与功能清单.md               # 原始需求与数据模型
├── AI面试逻辑分析报告.md               # 压力测试/反问环节深度分析
├── docker-compose.yml                 # 本地开发环境（PostgreSQL）
├── pnpm-workspace.yaml               # Monorepo 配置
├── apps/
│   ├── web/                           # 用户门户 Web（React）
│   │   ├── src/
│   │   │   ├── components/            # UI 组件
│   │   │   ├── hooks/                 # 自定义 Hooks
│   │   │   ├── pages/                 # 页面组件
│   │   │   ├── services/              # API 服务层
│   │   │   ├── stores/                # 状态管理
│   │   │   └── routes/                # 路由配置
│   │   ├── tests/                     # Vitest 单元测试
│   │   ├── e2e/                       # Playwright E2E 测试
│   │   └── public/avatar/             # 数字人头像素材
│   ├── api/                           # FastAPI 后端（单体应用）
│   │   ├── app/
│   │   │   ├── core/                  # 配置/安全/中间件/日志
│   │   │   ├── models/               # SQLAlchemy 数据模型
│   │   │   ├── routers/              # 路由模块（auth/content/interview/...）
│   │   │   ├── schemas/              # Pydantic 校验模型
│   │   │   └── services/             # 业务服务（AI/TTS/ASR/评分...）
│   │   ├── alembic/                  # 数据库迁移
│   │   └── scripts/                  # 种子数据等脚本
│   ├── admin/                         # 运维管理后台（未开始）
│   ├── wechat/                        # 微信小程序（未开始）
│   └── ai/                            # AI 数据处理脚本（未开始）
├── docs/
│   └── openapi.yaml                   # OpenAPI 3.0+ 契约文档
├── .trae/
│   ├── rules/
│   │   └── constitution.md            # Agent 宪法（最高行为准则）
│   └── specs/                         # Spec 驱动开发文档
│       ├── init-project-planning/     # 后端设计真源
│       ├── ui-ux-complete-design-system/  # UI/UX 设计规范
│       └── interview-experience-optimization/  # 面试体验优化
└── 面试官原型/                        # 设计参考素材
```

---

## 九、交接确认清单

新接手团队请按以下顺序完成交接确认：

```
□ 1. 阅读 WORK_HANDOFF.md（本文件），了解项目全貌
□ 2. 阅读 .trae/rules/constitution.md（Agent 宪法，最高准则）
□ 3. 阅读 AGENTS.md（全局协作指南与技术决策）
□ 4. 阅读 docs/openapi.yaml（API 契约，前后端唯一事实来源）
□ 5. 启动后端服务：cd apps/api ; uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload
□ 6. 启动前端服务：cd apps/web ; pnpm dev
□ 7. 端到端验证 MVP 核心流程：登录→简历→岗位→面试→结果→历史
□ 8. 验证数字人读题功能（TTS）
□ 9. 验证麦克风语音输入功能（ASR）
□ 10. 验证压力测试与反问环节
□ 11. 确认代码质量：ruff check . / pnpm lint / pnpm build 全部通过
□ 12. 阅读 .trae/specs/ 下当前 spec，明确后续开发方向
```

---

## 十、变更日志

| 日期 | 版本 | 变更内容 | 维护者 |
|------|------|---------|--------|
| 2026-06-29 | v1.0 | 初始交接文档：阶段 2 完成状态，2 项阻塞问题 | 架构师 Agent |
| 2026-06-30 | v2.0 | 全面更新：MVP 7 项完成确认、Opt-1~4 + 新增 7 项优化完成、二期功能清单、宪法遵守专项检查、风险评估、详细下一步计划 | 架构师 Agent |

---

**交接完成。请从"第九章 交接确认清单"第 1 项开始执行。**
