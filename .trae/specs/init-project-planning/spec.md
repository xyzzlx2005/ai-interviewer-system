# AI模拟面试官与职业规划系统 - 核心面试训练 MVP Spec

## Why

本项目为零预算学生实践项目，旨在验证 AI 驱动的模拟面试核心交互能力。通过构建一个支持伪 2D 数字人面试官（静态头像 + Edge TTS + 前端频谱动画）、语音/文字回答、基础评分与面试记录的系统，帮助学生求职者进行面试训练，同时为后续职业规划、简历优化等高级功能奠定基础。

## What Changes

- 新增用户门户 Web 端：用户注册/登录（邮箱密码）、简历手动录入、岗位选择、模拟面试（文字回答）、面试记录查看。
- 新增微信小程序端（原生开发）：与用户门户对齐的核心面试流程，支持微信授权登录与语音输入。
- 新增运维管理后台 Web 端：岗位库/题库管理、用户管理、数据看板。
- 新增 FastAPI 后端（单体应用）：用户/岗位/题目/会话/评分等核心 API，集成 DeepSeek API 与 Edge TTS 服务。
- 新增伪 2D 数字人面试官：静态头像 + Edge TTS 音频 + 前端音频频谱驱动头像动效，参考 ChatGPT 流动式数字人风格。
- 新增 RAG 简历检索：FAISS 进程内索引，使 AI 面试题能参考用户简历内容。
- 新增行业数据展示：静态 JSON 数据底座 + DeepSeek 动态分析 + ECharts 图表。
- 新增 `docs/openapi.yaml`：OpenAPI 3.0+ 契约文档，作为前后端协作唯一契约。

## Impact

- Affected specs: 后续职业规划、简历优化、深度评估等二期功能。
- Affected code:
  - `apps/web/`：用户门户 Web 端（新增）
  - `apps/admin/`：运维管理后台（新增）
  - `apps/wechat/`：微信小程序原生（新增）
  - `apps/api/`：FastAPI 后端单体应用（扩展）
  - `apps/ai/`：AI 服务/RAG/数据处理（扩展）
  - `docs/openapi.yaml`：API 契约文档（新增）

## ADDED Requirements

### Requirement: 用户管理

The system SHALL provide user registration and login via email/password (Web) or WeChat OAuth (mini-program). No SMS verification.

#### Scenario: Web 端邮箱注册

- **WHEN** 用户提交有效邮箱和密码
- **THEN** 系统创建用户账号（bcrypt 哈希存储密码）并返回 JWT

#### Scenario: 小程序微信授权登录

- **WHEN** 小程序调用 wx.login() 获取 code 并提交后端
- **THEN** 后端调用 code2session 换取 openid，创建或关联用户，返回 JWT

#### Scenario: 运维后台登录

- **WHEN** 管理员提交固定账号密码（配置在 .env）
- **THEN** 系统校验后返回 JWT

### Requirement: 简历手动录入

The system SHALL allow users to manually input education background, project experience, and skills via three text areas. No file parsing.

#### Scenario: 保存简历信息

- **WHEN** 用户填写并提交简历表单（教育/项目/技能三个多行文本框）
- **THEN** 系统将简历信息持久化至 resumes 表，并作为 RAG 上下文用于后续面试

### Requirement: 岗位库管理

The system SHALL support pre-seeded job positions with title, category, description, and icon. MVP uses seed data, no admin UI required.

#### Scenario: 查看岗位列表

- **WHEN** 用户进入岗位选择页面
- **THEN** 系统返回预置岗位列表（技术/产品/运营/市场等分类）

### Requirement: 面试题库管理

The system SHALL maintain a question bank with pre-seeded questions categorized by job type, question type (technical/behavioral/situational), difficulty, and keywords (JSON array).

#### Scenario: 按岗位抽题

- **WHEN** 用户选择岗位并开始面试
- **THEN** 系统按岗位和难度从 question_bank 随机抽取题目

### Requirement: 模拟面试会话

The system SHALL create an interview session where a pseudo-2D avatar asks questions and the user answers via text or voice.

#### Scenario: 开始面试

- **WHEN** 用户选择岗位并点击开始面试
- **THEN** 系统创建 interview_session，返回第一道题目文本、Edge TTS 音频 URL 和 avatar 动作状态

#### Scenario: 回答问题

- **WHEN** 用户提交文字或语音回答（语音经 ASR 转文本）
- **THEN** 系统记录回答至 dialogue_logs（JSON 数组），调用 DeepSeek 生成下一题或追问，返回新的音频与文本

#### Scenario: 结束面试

- **WHEN** 用户点击结束或题目用完
- **THEN** 系统计算总分，生成反馈，更新 session 状态为已结束

### Requirement: 伪 2D 数字人面试官

The system SHALL render a pseudo-2D avatar using a static image + Edge TTS audio + frontend audio-driven animation. Web端使用 AnalyserNode 获取频谱，小程序端使用录音音量回调驱动头像缩放。No video stream, no third-party digital human SDK.

#### Scenario: 数字人说话

- **WHEN** 后端返回 question_text 和 audio_url
- **THEN** 前端播放音频，同时通过音频驱动头像动效：Web端使用 Web Audio API 的 AnalyserNode 获取频谱数据驱动头像唇部区域精细缩放；小程序端使用 wx.getRecorderManager() 的 onFrameRecorded 回调计算 RMS 音量值（0-100），驱动头像整体缩放 1.0~1.08 倍，形成"说话时轻微晃动"的视觉反馈。两端动画效果保持视觉一致性。

#### Scenario: 数字人静止

- **WHEN** 音频播放结束或未在说话
- **THEN** 头像保持静止状态

### Requirement: 基础评分

The system SHALL score user answers based on keyword matching (keywords JSON array) and answer completeness (length/structure).

#### Scenario: 评分计算

- **WHEN** 用户完成一道题目回答
- **THEN** 系统根据预设关键词命中数和回答长度/完整度给出 0-100 分，存入 dialogue_logs

### Requirement: 面试记录与回放

The system SHALL store interview history and allow users to review questions, answers, and score trends.

#### Scenario: 查看历史记录

- **WHEN** 用户进入面试记录页面
- **THEN** 系统展示历史会话列表、总分、各题得分及对话回放（文字）

### Requirement: 行业数据展示

The system SHALL display industry salary, demand, and trend charts based on static JSON data and DeepSeek-generated analysis.

#### Scenario: 查看行业数据

- **WHEN** 用户进入行业数据页面
- **THEN** 系统展示 ECharts 图表（静态 JSON 数据）和 DeepSeek 生成的分析文本

### Requirement: 降级策略

The system SHALL implement degradation strategies for service failures.

#### Scenario: DeepSeek API 超时

- **WHEN** DeepSeek API 调用超过 5 秒或返回 5xx
- **THEN** 系统从内存缓存题库随机抽取一道关联题目返回，不加追问

#### Scenario: Edge TTS 不可用

- **WHEN** Edge TTS 服务不可用
- **THEN** 系统仅返回文本内容，前端展示文字，不播放语音

### Requirement: API 契约文档

The system SHALL maintain an OpenAPI 3.0+ specification at `docs/openapi.yaml` as the single source of truth for all API endpoints.

#### Scenario: 契约校验

- **WHEN** 架构师 Agent 更新 openapi.yaml
- **THEN** 文件通过 `swagger-cli validate` 校验，所有端点与后端实现一一对应

## MODIFIED Requirements

None.

## REMOVED Requirements

### Requirement: 真实实时视频流数字人

**Reason**: 零预算约束，实时 2D/3D 数字人 API 成本过高，微信小程序类目审核必卡。
**Migration**: 使用伪 2D 数字人方案（静态头像 + Edge TTS + 频谱动画）替代。

### Requirement: PDF/图片简历解析

**Reason**: OCR 与文档清洗复杂度高，调试成本超过核心面试逻辑。
**Migration**: MVP 采用手动录入；文件解析降为 P2 `[二期]`，预留接口未来可挂载文档解析微服务。

### Requirement: 手机号+短信验证码登录

**Reason**: 零预算无法承担短信费用。
**Migration**: 小程序用微信授权登录，Web 用邮箱密码登录，后台用固定账号。

### Requirement: 原生安卓 App

**Reason**: 开发周期长，微信小程序可更快覆盖移动端。
**Migration**: 二期评估是否需要原生 App。

### Requirement: 独立网关层

**Reason**: 学生项目单体应用无需独立网关。
**Migration**: 鉴权/限流/CORS 由 FastAPI 中间件承担。

### Requirement: 微服务架构

**Reason**: 学生项目无需微服务治理复杂度。
**Migration**: FastAPI 单体应用 + 路由模块划分。

### Requirement: Redis / Milvus / OSS

**Reason**: 零预算约束，减少外部依赖。
**Migration**: 向量检索用 FAISS 进程内索引，TTS 音频存本地 `./temp/audio/`，不引入 Redis（可选本地缓存）。
