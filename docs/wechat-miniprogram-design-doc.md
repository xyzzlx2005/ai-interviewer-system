# AI模拟面试官与职业规划系统 · 微信小程序设计开发文档

> **文档版本**：v1.0
> **创建日期**：2026-07-01
> **维护者**：架构师 Agent
> **项目阶段**：二期完整版
> **依从文档**：AGENTS.md / .trae/rules/constitution.md

---

## 目录

1. [项目概述](#1-项目概述)
2. [功能需求分析](#2-功能需求分析)
3. [UI/UX 设计规范](#3-uiux-设计规范)
4. [技术架构设计](#4-技术架构设计)
5. [数据库设计](#5-数据库设计)
6. [API 接口设计](#6-api-接口设计)
7. [开发环境配置](#7-开发环境配置)
8. [核心功能模块实现方案](#8-核心功能模块实现方案)
9. [测试策略](#9-测试策略)
10. [部署流程](#10-部署流程)
11. [项目进度计划](#11-项目进度计划)

---

## 1. 项目概述

### 1.1 项目背景

本项目是一个支持伪 2D 数字人面试官的 AI 模拟面试训练平台，旨在为求职者提供一站式的面试训练、职业规划、简历优化与行业数据洞察服务。微信小程序作为移动端入口，提供便捷的碎片化学习与训练体验。

### 1.2 项目目标

- **核心目标**：基于 Web 端已实现的完整功能，开发微信小程序版本，实现移动端全功能覆盖
- **用户体验**：适配小屏设备交互，优化触控操作体验，保证与 Web 端功能一致性
- **性能目标**：首屏加载 ≤ 2s，页面切换 ≤ 300ms，语音输入响应 ≤ 500ms
- **质量目标**：微信开发者工具预览零警告，至少 2 台真机测试无崩溃

### 1.3 关键约束（依从宪法）

| 约束项 | 具体要求 | 依据 |
|--------|---------|------|
| 数字人方案 | 伪 2D（静态头像 + Edge TTS + 音量驱动动效），**严禁视频流方案** | 宪法 P-01 |
| 登录方式 | 微信授权登录（wx.login + code2session），**严禁短信验证码** | 宪法 P-02 |
| 后端架构 | FastAPI 单体应用，**严禁微服务拆分** | 宪法 P-03 |
| 外部依赖 | 不引入 Redis/Milvus/OSS，**进程内缓存 + FAISS + 本地存储** | 宪法 P-05 |
| 语音存储 | 仅存 ASR 识别文本，**严禁存储原始录音文件** | 宪法 P-08 |
| 预算约束 | 零预算，全部使用免费服务 | 宪法 P-04 |

### 1.4 与 Web 端功能映射

| 功能模块 | Web 端状态 | 小程序优先级 | 说明 |
|---------|-----------|-------------|------|
| 用户认证 | ✅ 完成 | P0 | 微信授权登录替代用户名密码 |
| 简历管理 | ✅ 完成 | P0 | 手动录入 + 文件解析 |
| 岗位库 | ✅ 完成 | P0 | 列表 + 详情 + 筛选 |
| 模拟面试 | ✅ 完成 | P0 | 核心功能，数字人 + 语音输入 |
| 面试记录 | ✅ 完成 | P0 | 列表 + 详情 + 报告 |
| 职业测评 | ✅ 完成 | P1 | 霍兰德 + MBTI |
| 职业路径 | ✅ 完成 | P1 | 路径图 + 技能树 |
| 简历优化 | ✅ 完成 | P1 | AI 改写 + 对比 |
| 技巧库 | ✅ 完成 | P1 | 分类浏览 + 搜索 |
| 行业数据 | ✅ 完成 | P2 | 数据可视化 |

---

## 2. 功能需求分析

### 2.1 用户角色

| 角色 | 描述 | 核心权限 |
|------|------|---------|
| 游客 | 未登录用户 | 浏览岗位、技巧库、行业数据 |
| 普通用户 | 微信授权登录用户 | 全部功能（面试、简历、测评等） |

### 2.2 功能模块总览

```
微信小程序
├── 🔐 用户认证模块
│   ├── 微信授权登录
│   ├── 用户信息获取
│   └── 退出登录
├── 📄 简历管理模块
│   ├── 简历手动录入
│   ├── 简历文件解析
│   ├── 简历查看与编辑
│   └── 简历优化
├── 💼 岗位探索模块
│   ├── 岗位列表
│   ├── 岗位筛选
│   ├── 岗位详情
│   └── 热门推荐
├── 🎯 模拟面试模块
│   ├── 岗位选择
│   ├── 数字人面试舱
│   ├── 文字/语音双输入
│   ├── 面试过程控制
│   ├── 实时评分反馈
│   └── 面试结束报告
├── 📊 面试记录模块
│   ├── 历史记录列表
│   ├── 面试详情回看
│   ├── 评估报告查看
│   └── 成绩趋势统计
├── 🧪 职业测评模块
│   ├── 测评列表
│   ├── 答题流程
│   ├── 结果报告
│   └── 历史记录
├── 🗺️ 职业路径模块
│   ├── 职业路径图
│   ├── 技能树
│   ├── 阶段详情
│   └── AI 职业建议
├── 📚 面试技巧模块
│   ├── 分类浏览
│   ├── 文章搜索
│   ├── 标签筛选
│   └── 文章详情
├── 📈 行业数据模块
│   ├── 薪资趋势
│   ├── 需求变化
│   └── 行业对比
└── 👤 个人中心模块
    ├── 个人信息
    ├── 我的收藏
    ├── 设置
    └── 关于
```

### 2.3 核心功能需求详述

#### 2.3.1 用户认证模块

**需求描述**：用户通过微信授权快速登录，获取用户基本信息（昵称、头像），后端通过 code2session 换取 openid 并关联用户账号。

**场景说明**：

```
Scenario: 微信授权登录成功
- GIVEN 用户首次打开小程序或 Token 已过期
- WHEN 用户点击"微信一键登录"按钮
- THEN 调用 wx.login() 获取 code，发送至后端 /api/auth/wx-login
- AND 后端调用微信 code2session 换取 openid 和 session_key
- AND 后端查找或创建用户，签发 JWT Token
- AND 小程序存储 Token 并跳转至首页

Scenario: 登录失败降级
- GIVEN 微信授权失败或网络异常
- WHEN 用户尝试登录
- THEN 显示友好的错误提示
- AND 提供"重试"和"以游客身份浏览"选项
```

#### 2.3.2 模拟面试模块

**需求描述**：核心功能模块。用户选择目标岗位后进入数字人面试舱，支持文字和语音两种输入方式，AI 面试官进行多轮问答、追问和评分。

**关键特性**：
- 伪 2D 数字人面试官（静态头像 + TTS 语音 + 音量驱动动效）
- 文字/语音双输入模式切换
- 全双工打断（用户说话时自动停止 TTS）
- 5 态状态机：idle → listening → thinking → speaking → ended
- 实时评分与反馈
- 面试过程可随时结束

**状态流转图**：

```
                    ┌─────────┐
                    │  idle   │ 待机/准备
                    └────┬────┘
                         │ 开始面试
                         ▼
                    ┌─────────┐
              ┌────▶│speaking │ 面试官读题
              │     └────┬────┘
              │          │ 读完题
              │          ▼
              │     ┌─────────┐
              │     │listening│ 倾听用户回答
              │     └────┬────┘
              │          │ 用户说完/VAD检测
   TTS被打断  │          ▼
              │     ┌─────────┐
              └─────│thinking │ AI评分/出题
                    └────┬────┘
                         │ 生成完成
                         ▼
                    回到 speaking
                    （或 ended 结束）
```

#### 2.3.3 简历管理模块

**需求描述**：支持手动录入和文件解析两种方式建立个人简历，作为 AI 面试和评估的基础数据。

**功能点**：
- 教育背景、项目经历、技能特长三个核心字段（手动录入）
- PDF/Word 文件上传解析（本地开源库解析）
- 解析结果人工审核与修正
- 简历信息与面试关联

#### 2.3.4 职业测评模块

**需求描述**：提供霍兰德职业兴趣测评（60题）和 MBTI 性格测评（93题），生成专业测评报告与职业建议。

**功能点**：
- 标准化量表答题流程
- 答题进度保存与恢复
- 得分计算与维度分析
- AI 深度分析与职业建议
- 测评历史记录

### 2.4 非功能需求

| 类别 | 指标 | 目标值 |
|------|------|--------|
| 性能 | 首屏加载时间 | ≤ 2s |
| 性能 | 页面切换时间 | ≤ 300ms |
| 性能 | TTS 首字延迟 | ≤ 500ms |
| 性能 | ASR 识别响应 | ≤ 1s |
| 兼容性 | 微信版本 | ≥ 8.0.0 |
| 兼容性 | 基础库 | ≥ 2.30.0 |
| 兼容性 | iOS 版本 | ≥ 12.0 |
| 兼容性 | Android 版本 | ≥ 7.0 |
| 安全 | 数据传输 | HTTPS 加密 |
| 安全 | 敏感数据 | 本地存储加密 |
| 可用性 | 离线能力 | 缓存已加载内容，可离线浏览 |

---

## 3. UI/UX 设计规范

### 3.1 设计原则

1. **移动端优先**：所有设计以小屏触控体验为核心，按钮尺寸 ≥ 44×44pt
2. **一致性**：与 Web 端视觉风格保持统一（色彩、字体、间距体系）
3. **轻量化**：避免复杂动效和大图，确保加载速度
4. **可访问性**：遵循 WCAG 2.1 AA 标准，文字对比度 ≥ 4.5:1
5. **反馈及时**：所有用户操作均有视觉/触觉反馈

### 3.2 设计 Token 体系

#### 3.2.1 色彩系统

| 类别 | Token 名 | 色值 | 用途 |
|------|---------|------|------|
| 主色 | --color-primary | #6366F1 | 主按钮、选中态、强调文字 |
| 主色浅 | --color-primary-light | #EEF2FF | 主色背景、选中背景 |
| 辅助色 | --color-secondary | #10B981 | 成功状态、正向反馈 |
| 警告色 | --color-warning | #F59E0B | 警告提示、中级风险 |
| 危险色 | --color-danger | #EF4444 | 错误状态、删除操作 |
| 信息色 | --color-info | #3B82F6 | 信息提示、链接 |
| 文字主色 | --color-text-primary | #1F2937 | 标题、正文 |
| 文字次色 | --color-text-secondary | #6B7280 | 辅助文字、说明 |
| 文字禁用 | --color-text-disabled | #9CA3AF | 禁用态文字 |
| 背景主色 | --color-bg-primary | #FFFFFF | 页面背景 |
| 背景次色 | --color-bg-secondary | #F9FAFB | 卡片、模块背景 |
| 分割线 | --color-border | #E5E7EB | 分割线、边框 |

#### 3.2.2 字体系统

| 层级 | Token 名 | 字号 | 字重 | 行高 |
|------|---------|------|------|------|
| 大标题 | --font-size-h1 | 24rpx | 700 | 32rpx |
| 标题 | --font-size-h2 | 20rpx | 600 | 28rpx |
| 副标题 | --font-size-h3 | 18rpx | 600 | 26rpx |
| 正文 | --font-size-body | 16rpx | 400 | 24rpx |
| 小字 | --font-size-small | 14rpx | 400 | 20rpx |
| 辅助文字 | --font-size-caption | 12rpx | 400 | 18rpx |

> 注：小程序使用 rpx 单位，1rpx = 0.5px（750rpx 设计稿基准）

#### 3.2.3 间距系统

| Token 名 | 数值 | 典型用途 |
|---------|------|---------|
| --space-xs | 8rpx | 图标与文字间距 |
| --space-sm | 16rpx | 卡片内边距、列表项间距 |
| --space-md | 24rpx | 模块间距、页面左右边距 |
| --space-lg | 32rpx | 大模块间距 |
| --space-xl | 48rpx | 页面顶部/底部间距 |

### 3.3 页面结构规范

#### 3.3.1 底部 TabBar

| Tab 索引 | 页面 | 图标 | 说明 |
|---------|------|------|------|
| 0 | 首页 | 首页图标 | 功能入口聚合 |
| 1 | 面试 | 面试图标 | 模拟面试入口 |
| 2 | 记录 | 记录图标 | 面试/测评历史 |
| 3 | 我的 | 个人图标 | 个人中心 |

#### 3.3.2 导航栏规范

- 高度：默认导航栏（含状态栏）
- 标题：居中显示，不超过 12 个汉字
- 左侧：返回按钮（非首页），右侧：操作按钮（最多 2 个）
- 背景色：默认白色，支持自定义主题色

### 3.4 核心页面设计

#### 3.4.1 首页

```
┌─────────────────────────────┐
│  [状态栏]                    │
├─────────────────────────────┤
│  👋 你好，[昵称]             │
│  今天来练习一场面试吧！       │
├─────────────────────────────┤
│  ┌───────────────────────┐  │
│  │  [数字人头像]          │  │
│  │  开始模拟面试          │  │  快捷入口卡片
│  │  选择岗位，立即开始 →  │  │
│  └───────────────────────┘  │
├─────────────────────────────┤
│  常用功能                    │
│  ┌────┐ ┌────┐ ┌────┐ ┌────┐│
│  │简历│ │测评│ │路径│ │技巧││  功能宫格
│  └────┘ └────┘ └────┘ └────┘│
├─────────────────────────────┤
│  热门岗位           更多 →   │
│  ┌───────────────────────┐  │
│  │ [岗位卡] [岗位卡]      │  │  横向滚动
│  └───────────────────────┘  │
├─────────────────────────────┤
│  推荐技巧           更多 →   │
│  ┌───────────────────────┐  │
│  │ [文章卡]               │  │  列表
│  └───────────────────────┘  │
└─────────────────────────────┘
```

#### 3.4.2 面试页面

```
┌─────────────────────────────┐
│  <  模拟面试      [更多]     │
├─────────────────────────────┤
│                             │
│      ┌─────────────┐        │
│      │             │        │
│      │  [数字人头]  │        │  数字人展示区
│      │             │        │  (含状态动效)
│      └─────────────┘        │
│         [状态指示灯]         │
│      "面试官正在思考..."     │
│                             │
├─────────────────────────────┤
│  ┌───────────────────────┐  │
│  │ 面试官：请做一下自我介绍 │  │  对话气泡区
│  │  (题目内容)            │  │
│  └───────────────────────┘  │
│                             │
│  ┌───────────────────────┐  │
│  │ 我：...                │  │  用户回答区
│  └───────────────────────┘  │
├─────────────────────────────┤
│  [按住说话]  [键盘输入]      │  输入切换
│  ┌───────────────────────┐  │
│  │ [输入框]       [发送]  │  │  文字输入区
│  └───────────────────────┘  │
│           [结束面试]         │
└─────────────────────────────┘
```

#### 3.4.3 个人中心

```
┌─────────────────────────────┐
│       [背景图/渐变]          │
│  ┌───┐                      │
│  │头像│  [昵称]              │
│  └───┘  [简介/标签]         │
├─────────────────────────────┤
│  我的简历                    │
│  我的收藏                    │
│  面试设置                    │  功能列表
│  关于我们                    │
│  ...                        │
└─────────────────────────────┘
```

### 3.5 交互规范

#### 3.5.1 手势操作

| 手势 | 触发场景 | 反馈 |
|------|---------|------|
| 点击 | 按钮、列表项、链接 | 缩放反馈 + 导航/操作 |
| 长按 | 消息、列表项 | 弹出操作菜单 |
| 下拉 | 列表页面 | 触发刷新 |
| 左滑 | 列表项 | 显示删除/更多操作 |
| 双指缩放 | 图片、路径图 | 缩放内容 |

#### 3.5.2 加载与空状态

- **加载中**：骨架屏 + 加载动画，避免空白页
- **空状态**：插画 + 文字说明 + 操作引导
- **错误态**：错误图标 + 错误信息 + 重试按钮

---

## 4. 技术架构设计

### 4.1 整体架构

```
┌──────────────────────────────────────────────────────────┐
│                    微信小程序前端                         │
│  ┌──────────┐  ┌──────────┐  ┌──────────┐               │
│  │ 页面层    │  │ 组件层    │  │ 工具层    │               │
│  │ (pages)  │  │(components)││  (utils)  │               │
│  └──────────┘  └──────────┘  └──────────┘               │
│  ┌──────────┐  ┌──────────┐  ┌──────────┐               │
│  │ 状态管理  │  │ API 服务  │  │ 本地缓存  │               │
│  │ (Store)  │  │(services)│  │ (Storage) │               │
│  └──────────┘  └──────────┘  └──────────┘               │
└─────────────────────────────┬────────────────────────────┘
                              │ HTTPS (RESTful API)
┌─────────────────────────────▼────────────────────────────┐
│                FastAPI 后端（单体应用）                    │
│  详见后端设计文档 / apps/api/                             │
└──────────────────────────────────────────────────────────┘
```

### 4.2 小程序技术选型

| 选型项 | 方案 | 说明 |
|--------|------|------|
| 开发框架 | 微信小程序原生开发 | 依从宪法/AGENTS.md 决策，不用 Taro |
| 语言 | JavaScript (ES6+) | 小程序原生支持 |
| 状态管理 | 小程序全局数据 + 页面 data | 轻量级，不引入额外框架 |
| UI 组件 | 小程序原生组件 + 自定义组件 | 保持原生体验 |
| 请求封装 | 自定义 request 封装 | 支持拦截器、重试、Token 注入 |
| 语音识别 | 微信同声传译插件（免费）+ Mock 降级 | 零预算方案 |
| 语音播放 | InnerAudioContext | 小程序原生音频 API |

### 4.3 目录结构

```
apps/wechat/
├── app.js                    # 小程序入口
├── app.json                  # 全局配置
├── app.wxss                  # 全局样式
├── sitemap.json              # 站点地图配置
├── project.config.json       # 项目配置
├── config/
│   ├── env.js                # 环境配置
│   └── constants.js          # 常量定义
├── utils/
│   ├── request.js            # 请求封装
│   ├── auth.js               # 认证工具
│   ├── storage.js            # 本地存储封装
│   ├── format.js             # 格式化工具
│   ├── validator.js          # 表单校验
│   └── event-bus.js          # 事件总线
├── services/
│   ├── api.js                # API 基类
│   ├── authService.js        # 认证服务
│   ├── interviewService.js   # 面试服务
│   ├── resumeService.js      # 简历服务
│   ├── positionService.js    # 岗位服务
│   ├── assessmentService.js  # 测评服务
│   ├── pathwayService.js     # 路径服务
│   ├── articleService.js     # 文章服务
│   └── ttsService.js         # TTS 服务
├── components/
│   ├── digital-human/        # 数字人组件
│   │   ├── index.js
│   │   ├── index.json
│   │   ├── index.wxml
│   │   └── index.wxss
│   ├── voice-input/          # 语音输入组件
│   ├── question-card/        # 题目卡片
│   ├── position-card/        # 岗位卡片
│   ├── article-card/         # 文章卡片
│   ├── empty-state/          # 空状态
│   ├── loading/              # 加载态
│   ├── status-bar/           # 自定义状态栏
│   └── nav-bar/              # 自定义导航栏
├── pages/
│   ├── index/                # 首页
│   ├── interview/            # 面试页（核心）
│   │   ├── select/           # 岗位选择
│   │   └── room/             # 面试舱
│   ├── resume/               # 简历
│   │   ├── index/            # 简历首页
│   │   ├── edit/             # 编辑简历
│   │   ├── upload/           # 文件上传解析
│   │   └── optimize/         # 简历优化
│   ├── positions/            # 岗位
│   │   ├── list/             # 岗位列表
│   │   └── detail/           # 岗位详情
│   ├── records/              # 记录
│   │   ├── interview/        # 面试记录
│   │   ├── assessment/       # 测评记录
│   │   └── detail/           # 记录详情
│   ├── assessment/           # 测评
│   │   ├── home/             # 测评首页
│   │   ├── play/             # 答题页
│   │   └── result/           # 结果页
│   ├── pathway/              # 职业路径
│   │   ├── index/            # 路径首页
│   │   └── detail/           # 路径详情
│   ├── tips/                 # 技巧库
│   │   ├── home/             # 技巧首页
│   │   ├── list/             # 文章列表
│   │   └── detail/           # 文章详情
│   ├── industry/             # 行业数据
│   └── profile/              # 个人中心
│       ├── index/            # 个人主页
│       ├── favorites/        # 我的收藏
│       └── settings/         # 设置
├── assets/
│   ├── images/               # 图片资源
│   ├── icons/                # 图标资源
│   └── avatar/               # 数字人头像
└── styles/
    ├── variables.wxss        # 样式变量
    ├── mixins.wxss           # 样式混入
    └── common.wxss           # 公共样式
```

### 4.4 核心技术方案

#### 4.4.1 请求封装

**设计要点**：
- 统一基础 URL（从环境配置读取）
- 请求拦截器：自动注入 JWT Token
- 响应拦截器：统一错误处理、Token 续期
- 自动重试：GET 请求失败自动重试 2 次（指数退避）
- 离线检测：网络异常时抛出 OfflineError

**伪代码结构**：

```javascript
// utils/request.js
class HttpRequest {
  constructor(baseURL) {
    this.baseURL = baseURL
    this.interceptors = { request: [], response: [] }
  }

  request(options) {
    // 1. 执行请求拦截器
    // 2. 调用 wx.request
    // 3. 执行响应拦截器
    // 4. 返回 Promise
  }

  get(url, params) { /* ... */ }
  post(url, data) { /* ... */ }
  put(url, data) { /* ... */ }
  delete(url) { /* ... */ }
}
```

#### 4.4.2 认证机制

**流程**：
1. 启动时检查本地 Token 有效性
2. Token 有效 → 直接进入首页
3. Token 无效/不存在 → 显示登录页
4. 用户点击微信授权 → wx.login() → 后端 code2session → 获取 JWT
5. 存储 Token（wx.setStorageSync）

**Token 续期策略**：
- 滑动窗口续期：剩余有效期 < 3 天时，下次请求自动续期
- 续期方式：响应拦截器检测 `X-Token-Renewed` 头，更新本地 Token

#### 4.4.3 状态管理

**方案**：小程序原生全局数据 + EventBus

- `app.globalData`：存储全局状态（用户信息、Token 等）
- 页面 `data`：页面级状态
- `EventBus`：跨页面/组件事件通信

**不引入额外状态管理框架的原因**：
- 小程序页面间通信场景有限
- 减少包体积，提升启动速度
- 降低学习成本，符合原生开发理念

#### 4.4.4 离线缓存策略

| 数据类型 | 缓存策略 | 有效期 | 存储位置 |
|---------|---------|--------|---------|
| 用户信息 | 写入即缓存 | 7 天 | Storage |
| 岗位列表 | 先缓存后更新 | 1 小时 | Storage |
| 岗位详情 | 写入即缓存 | 24 小时 | Storage |
| 技巧文章 | 写入即缓存 | 24 小时 | Storage |
| 面试记录 | 仅本地元数据 | 永久 | Storage |
| 图片资源 | 小程序自动缓存 | - | 小程序缓存 |

---

## 5. 数据库设计

> **说明**：小程序端不直接操作数据库，所有数据通过后端 API 交互。本节列出与小程序相关的核心数据表，完整数据库设计见后端文档。

### 5.1 用户表（users）

| 字段 | 类型 | 说明 | 关联小程序 |
|------|------|------|-----------|
| id | INTEGER | 用户ID | 全局 |
| openid | VARCHAR | 微信 openid | 微信登录 |
| username | VARCHAR | 用户名 | - |
| nickname | VARCHAR | 昵称 | 个人中心 |
| avatar_url | VARCHAR | 头像URL | 个人中心 |
| password_hash | VARCHAR | 密码哈希 | - |
| role | VARCHAR | 角色(user/admin) | 权限 |
| is_active | BOOLEAN | 是否启用 | - |
| created_at | DATETIME | 创建时间 | - |
| updated_at | DATETIME | 更新时间 | - |

### 5.2 简历表（resumes）

| 字段 | 类型 | 说明 |
|------|------|------|
| id | INTEGER | 简历ID |
| user_id | INTEGER | 用户ID（外键） |
| education | TEXT | 教育背景 |
| projects | TEXT | 项目经历 |
| skills | TEXT | 技能特长 |
| parsed_data | JSON | 解析的结构化数据 |
| created_at | DATETIME | 创建时间 |
| updated_at | DATETIME | 更新时间 |

### 5.3 面试会话表（interview_sessions）

| 字段 | 类型 | 说明 |
|------|------|------|
| id | INTEGER | 会话ID |
| user_id | INTEGER | 用户ID |
| position_id | INTEGER | 岗位ID |
| status | VARCHAR | 状态(in_progress/completed) |
| total_score | DECIMAL | 总分 |
| duration | INTEGER | 时长（秒） |
| started_at | DATETIME | 开始时间 |
| ended_at | DATETIME | 结束时间 |

### 5.4 对话记录表（dialogue_logs）

| 字段 | 类型 | 说明 |
|------|------|------|
| id | INTEGER | 记录ID |
| session_id | INTEGER | 会话ID |
| role | VARCHAR | 角色(interviewer/candidate) |
| content | TEXT | 对话内容 |
| question_id | INTEGER | 题目ID |
| score | DECIMAL | 得分 |
| feedback | TEXT | 反馈 |
| is_followup | BOOLEAN | 是否追问 |
| timestamp | DATETIME | 时间戳 |

---

## 6. API 接口设计

> **说明**：完整 API 契约见 `docs/openapi.yaml`。本节列出小程序端核心接口。

### 6.1 接口总览

| 模块 | 接口 | 方法 | 认证 | 说明 |
|------|------|------|------|------|
| 认证 | /api/auth/wx-login | POST | 否 | 微信授权登录 |
| 认证 | /api/auth/me | GET | 是 | 获取当前用户信息 |
| 简历 | /api/resume | GET | 是 | 获取简历 |
| 简历 | /api/resume | PUT | 是 | 更新简历 |
| 简历 | /api/resume/parse | POST | 是 | 解析简历文件 |
| 岗位 | /api/positions | GET | 否 | 岗位列表 |
| 岗位 | /api/positions/{id} | GET | 否 | 岗位详情 |
| 面试 | /api/interview/sessions | POST | 是 | 创建面试会话 |
| 面试 | /api/interview/sessions/{id} | GET | 是 | 获取会话详情 |
| 面试 | /api/interview/sessions/{id}/next-question | POST | 是 | 获取下一题 |
| 面试 | /api/interview/sessions/{id}/answer | POST | 是 | 提交答案 |
| 面试 | /api/interview/sessions/{id}/end | POST | 是 | 结束面试 |
| 面试 | /api/interview/sessions/{id}/report | GET | 是 | 获取评估报告 |
| 面试 | /api/interview/history | GET | 是 | 历史记录列表 |
| TTS | /api/tts/generate | POST | 是 | 生成语音 |
| ASR | /api/interview/asr | POST | 是 | 语音转文字 |
| 测评 | /api/career/assessments | GET | 是 | 测评列表 |
| 测评 | /api/career/assessments/{id}/questions | GET | 是 | 获取题目 |
| 测评 | /api/career/assessments/{id}/submit | POST | 是 | 提交答案 |
| 测评 | /api/career/assessments/{id}/result | GET | 是 | 获取结果 |
| 路径 | /api/career/positions | GET | 否 | 职业列表 |
| 路径 | /api/career/positions/{id}/roadmap | GET | 是 | 职业路径图 |
| 技巧 | /api/content/articles | GET | 否 | 文章列表 |
| 技巧 | /api/content/articles/{id} | GET | 否 | 文章详情 |
| 技巧 | /api/content/categories | GET | 否 | 分类列表 |
| 行业 | /api/industry/salary | GET | 否 | 薪资数据 |
| 行业 | /api/industry/demand | GET | 否 | 需求数据 |

### 6.2 统一响应格式

**成功响应**：
```json
{
  "code": 0,
  "message": "success",
  "data": { ... }
}
```

**错误响应**：
```json
{
  "error_code": "AUTH_001",
  "message": "Token 无效或已过期",
  "detail": "..."
}
```

### 6.3 错误码体系（6 类 23 码）

| 类别 | 前缀 | 示例码 | 说明 |
|------|------|--------|------|
| 认证错误 | AUTH_ | AUTH_001 | Token 无效/过期 |
| 参数错误 | VALID_ | VALID_001 | 参数缺失/格式错误 |
| 业务错误 | BIZ_ | BIZ_001 | 业务逻辑错误 |
| 资源错误 | NOTFOUND_ | NOTFOUND_001 | 资源不存在 |
| 服务错误 | SERVER_ | SERVER_001 | 服务器内部错误 |
| AI 错误 | AI_ | AI_001 | AI 服务调用失败 |

---

## 7. 开发环境配置

### 7.1 环境要求

| 工具 | 版本要求 | 说明 |
|------|---------|------|
| 微信开发者工具 | 最新稳定版 | 官方 IDE |
| Node.js | ≥ 18.0.0 | 用于构建工具（如有） |
| 微信基础库 | ≥ 2.30.0 | 小程序运行时 |

### 7.2 环境配置

```javascript
// config/env.js
const ENV = {
  development: {
    baseURL: 'http://localhost:8000/api',
    debug: true
  },
  production: {
    baseURL: 'https://ai-interview.onrender.com/api',
    debug: false
  }
}

// 根据环境切换
const currentEnv = 'development'
module.exports = ENV[currentEnv]
```

### 7.3 项目配置（project.config.json）

```json
{
  "description": "AI模拟面试官小程序",
  "packOptions": {
    "ignore": [],
    "include": []
  },
  "setting": {
    "bundle": false,
    "userConfirmedBundleSwitch": false,
    "urlCheck": false,
    "scopeDataCheck": false,
    "coverView": true,
    "es6": true,
    "postcss": true,
    "compileHotReLoad": false,
    "lazyloadPlaceholderEnable": false,
    "preloadBackgroundData": false,
    "minified": true,
    "autoAudits": false,
    "newFeature": false,
    "uglifyFileName": false,
    "uploadWithSourceMap": true,
    "useIsolateContext": true,
    "nodeModules": false,
    "enhance": true,
    "useMultiFrameRuntime": true,
    "useApiHook": true,
    "useApiHostProcess": true,
    "showShadowRootInWxmlPanel": true,
    "packNpmManually": false,
    "enableEngineNative": false,
    "packNpmRelationList": [],
    "minifyWXSS": true,
    "showES6CompileOption": false,
    "minifyWXML": true,
    "babelSetting": {
      "ignore": [],
      "disablePlugins": [],
      "outputPath": ""
    }
  },
  "compileType": "miniprogram",
  "libVersion": "2.30.0",
  "appid": "your-appid-here",
  "projectname": "ai-interview-miniprogram",
  "condition": {},
  "editorSetting": {
    "tabIndent": "insertSpaces",
    "tabSize": 2
  }
}
```

### 7.4 全局配置（app.json）

```json
{
  "pages": [
    "pages/index/index",
    "pages/interview/select/index",
    "pages/interview/room/index",
    "pages/resume/index/index",
    "pages/resume/edit/index",
    "pages/resume/upload/index",
    "pages/resume/optimize/index",
    "pages/positions/list/index",
    "pages/positions/detail/index",
    "pages/records/interview/index",
    "pages/records/assessment/index",
    "pages/records/detail/index",
    "pages/assessment/home/index",
    "pages/assessment/play/index",
    "pages/assessment/result/index",
    "pages/pathway/index/index",
    "pages/pathway/detail/index",
    "pages/tips/home/index",
    "pages/tips/list/index",
    "pages/tips/detail/index",
    "pages/industry/index/index",
    "pages/profile/index/index",
    "pages/profile/favorites/index",
    "pages/profile/settings/index"
  ],
  "window": {
    "backgroundTextStyle": "light",
    "navigationBarBackgroundColor": "#ffffff",
    "navigationBarTitleText": "AI模拟面试",
    "navigationBarTextStyle": "black",
    "backgroundColor": "#f9fafb"
  },
  "tabBar": {
    "color": "#6B7280",
    "selectedColor": "#6366F1",
    "backgroundColor": "#ffffff",
    "borderStyle": "white",
    "list": [
      {
        "pagePath": "pages/index/index",
        "text": "首页",
        "iconPath": "assets/icons/home.png",
        "selectedIconPath": "assets/icons/home-active.png"
      },
      {
        "pagePath": "pages/interview/select/index",
        "text": "面试",
        "iconPath": "assets/icons/interview.png",
        "selectedIconPath": "assets/icons/interview-active.png"
      },
      {
        "pagePath": "pages/records/interview/index",
        "text": "记录",
        "iconPath": "assets/icons/record.png",
        "selectedIconPath": "assets/icons/record-active.png"
      },
      {
        "pagePath": "pages/profile/index/index",
        "text": "我的",
        "iconPath": "assets/icons/profile.png",
        "selectedIconPath": "assets/icons/profile-active.png"
      }
    ]
  },
  "style": "v2",
  "sitemapLocation": "sitemap.json",
  "lazyCodeLoading": "requiredComponents"
}
```

---

## 8. 核心功能模块实现方案

### 8.1 用户认证模块

#### 8.1.1 微信授权登录

**实现流程**：

```
用户点击登录按钮
    ↓
wx.login() 获取 code
    ↓
调用 POST /api/auth/wx-login { code }
    ↓
后端调用微信 code2session
    ↓
返回 { token, userInfo }
    ↓
存储 Token (wx.setStorageSync('token', token))
    ↓
存储用户信息 (wx.setStorageSync('userInfo', userInfo))
    ↓
更新全局数据 app.globalData
    ↓
跳转至首页
```

**关键代码结构**：

```javascript
// services/authService.js
class AuthService {
  // 微信登录
  async wxLogin() {
    const { code } = await wx.login()
    const res = await request.post('/auth/wx-login', { code })
    this.saveToken(res.data.token)
    this.saveUserInfo(res.data.user)
    return res.data
  }

  // 检查登录状态
  checkAuth() {
    const token = wx.getStorageSync('token')
    return !!token
  }

  // 退出登录
  logout() {
    wx.removeStorageSync('token')
    wx.removeStorageSync('userInfo')
    app.globalData.userInfo = null
  }
}
```

#### 8.1.2 请求拦截器 Token 注入

```javascript
// utils/request.js
// 请求拦截器
request.interceptors.request.push((config) => {
  const token = wx.getStorageSync('token')
  if (token) {
    config.header.Authorization = `Bearer ${token}`
  }
  return config
})

// 响应拦截器 - Token 续期
request.interceptors.response.push((response) => {
  const newToken = response.header['X-Token-Renewed']
  if (newToken) {
    wx.setStorageSync('token', newToken)
  }
  return response
})
```

### 8.2 数字人面试模块

#### 8.2.1 数字人组件设计

**5 态状态机**：

| 状态 | 说明 | 视觉表现 |
|------|------|---------|
| idle | 待机 | 静态头像，无动画 |
| listening | 倾听 | 头像轻微缩放（音量驱动） |
| thinking | 思考 | 头像呼吸动画 + 思考指示器 |
| speaking | 说话 | 头像缩放（TTS 音量驱动） |
| ended | 结束 | 静态头像 + 结束提示 |

**音量驱动动效实现**：

```
TTS 音频播放
    ↓
onFrameRecorded 回调（或进度估算）
    ↓
计算 RMS 音量值 (0-100)
    ↓
映射为头像缩放比例 (1.0 ~ 1.08)
    ↓
更新 CSS transform: scale()
```

#### 8.2.2 语音输入实现

**方案**：微信录音 API + 后端 ASR

```
按住录音按钮
    ↓
wx.getRecorderManager().start()
    ↓
onFrameRecorded 实时计算音量
    ↓
驱动数字人"倾听"动效
    ↓
松开录音按钮
    ↓
wx.getRecorderManager().stop()
    ↓
onStop 回调获取临时文件路径
    ↓
上传音频文件至 /api/interview/asr
    ↓
返回识别文本
    ↓
填入输入框 / 自动发送
```

**关键代码结构**：

```javascript
// components/voice-input/index.js
Component({
  data: {
    isRecording: false,
    volume: 0,
    duration: 0
  },

  methods: {
    // 开始录音
    startRecord() {
      const recorderManager = wx.getRecorderManager()
      recorderManager.start({
        duration: 60000,
        sampleRate: 16000,
        numberOfChannels: 1,
        encodeBitRate: 48000,
        format: 'mp3',
        frameSize: 2
      })

      // 音量回调
      recorderManager.onFrameRecorded(({ frameBuffer }) => {
        const volume = this.calculateRMS(frameBuffer)
        this.setData({ volume })
        this.triggerEvent('volumechange', { volume })
      })

      // 录音结束
      recorderManager.onStop(async ({ tempFilePath }) => {
        this.setData({ isRecording: false })
        const text = await this.uploadAndRecognize(tempFilePath)
        this.triggerEvent('recognized', { text })
      })
    },

    // 计算 RMS 音量
    calculateRMS(buffer) {
      // RMS 计算逻辑
      // 返回 0-100 的音量值
    }
  }
})
```

#### 8.2.3 TTS 语音播放

**方案**：后端生成 MP3 → 小程序 InnerAudioContext 播放

```
获取面试题目文本
    ↓
调用 POST /api/tts/generate { text }
    ↓
返回音频 URL / base64
    ↓
InnerAudioContext.play()
    ↓
播放进度更新 → 驱动数字人动效
    ↓
onEnded → 切换至 listening 状态
```

#### 8.2.4 全双工打断机制

**流程**：

```
TTS 播放中 (speaking 状态)
    ↓
用户开始说话 (VAD 检测)
    ↓
onUserInterrupt 触发
    ↓
停止 TTS 播放 (audio.stop())
    ↓
切换状态至 listening
    ↓
开始录音 / 等待用户输入
```

#### 8.2.5 面试状态管理

**面试状态机**：

```javascript
// utils/interview-state-machine.js
class InterviewStateMachine {
  constructor() {
    this.state = 'idle'
    this.sessionId = null
    this.currentQuestion = null
  }

  // 状态转换
  transition(targetState) {
    const validTransitions = {
      idle: ['speaking'],
      speaking: ['listening', 'ended'],
      listening: ['thinking'],
      thinking: ['speaking', 'ended'],
      ended: ['idle']
    }

    if (!validTransitions[this.state].includes(targetState)) {
      console.warn(`Invalid transition: ${this.state} -> ${targetState}`)
      return false
    }

    this.state = targetState
    this.notifyListeners(targetState)
    return true
  }
}
```

### 8.3 简历解析模块

**实现方案**：
1. 小程序端选择文件（PDF/Word）
2. 上传文件至后端 `/api/resume/parse`
3. 后端使用 PyPDF2/python-docx 本地解析
4. 返回结构化数据 + 置信度
5. 小程序端展示解析结果，支持人工编辑修正

**依从宪法 P-06.1**：使用 Python 开源库本地解析，不引入第三方付费 OCR/简历解析 API。

### 8.4 职业测评模块

**答题流程**：

```
进入测评首页
    ↓
选择测评类型（霍兰德/MBTI）
    ↓
获取题目列表
    ↓
逐题作答（支持上下题切换）
    ↓
实时保存答题进度
    ↓
最后一题 → 提交答案
    ↓
后端计算得分 + AI 分析
    ↓
展示测评报告
```

### 8.5 离线缓存实现

```javascript
// utils/storage.js
class StorageManager {
  // 获取缓存（带过期检查）
  get(key) {
    const data = wx.getStorageSync(key)
    if (!data) return null

    const { value, expireAt } = data
    if (expireAt && Date.now() > expireAt) {
      wx.removeStorageSync(key)
      return null
    }
    return value
  }

  // 设置缓存（带过期时间）
  set(key, value, ttlSeconds = null) {
    const data = {
      value,
      expireAt: ttlSeconds ? Date.now() + ttlSeconds * 1000 : null
    }
    wx.setStorageSync(key, data)
  }
}
```

---

## 9. 测试策略

### 9.1 测试层级

| 测试层级 | 测试内容 | 工具/方法 | 覆盖率目标 |
|---------|---------|-----------|-----------|
| 单元测试 | 工具函数、服务层逻辑 | 手动验证 + Mock | ≥ 70% |
| 组件测试 | 自定义组件功能 | 微信开发者工具调试 | - |
| 集成测试 | 页面流程、API 对接 | 手动测试 | - |
| E2E 测试 | 核心业务流程 | 真机测试 | - |
| 性能测试 | 启动速度、内存占用 | 微信开发者工具性能面板 | - |
| 兼容性测试 | 多机型/多系统 | 云测 + 真机测试 | 覆盖 Top 10 机型 |

### 9.2 核心测试场景

#### 9.2.1 登录流程测试

| 测试项 | 预期结果 | 优先级 |
|--------|---------|--------|
| 首次微信授权登录 | 成功获取用户信息并跳转首页 | P0 |
| 已有账号微信登录 | 直接登录成功 | P0 |
| 登录失败提示 | 显示友好错误信息 | P1 |
| Token 过期自动处理 | 跳转登录页 | P0 |

#### 9.2.2 面试流程测试

| 测试项 | 预期结果 | 优先级 |
|--------|---------|--------|
| 选择岗位开始面试 | 正常进入面试舱，第一题正常播放 | P0 |
| 文字输入回答 | 答案提交成功，AI 正常追问/评分 | P0 |
| 语音输入回答 | 录音正常，ASR 识别准确 | P0 |
| 数字人状态切换 | idle/listening/thinking/speaking 正确流转 | P0 |
| 全双工打断 | TTS 播放时说话，自动停止并进入倾听 | P1 |
| 结束面试 | 生成评估报告，记录入库 | P0 |
| 网络异常降级 | 显示错误提示，可重试 | P1 |

#### 9.2.3 兼容性测试

| 测试项 | 测试设备 | 优先级 |
|--------|---------|--------|
| iOS 最新版 | iPhone 14 / iPhone 15 | P0 |
| iOS 低版本 | iPhone 8 (iOS 12) | P1 |
| Android 旗舰 | 小米 13 / 华为 Mate 60 | P0 |
| Android 中低端 | 红米 Note / OPPO A 系列 | P1 |
| 小屏设备 | iPhone SE (4.7寸) | P1 |
| 大屏设备 | 6.7寸以上安卓机型 | P1 |

### 9.3 性能测试指标

| 指标 | 目标值 | 测试工具 |
|------|--------|---------|
| 冷启动时间 | ≤ 2s | 微信开发者工具 |
| 热启动时间 | ≤ 500ms | 手动测试 |
| 首屏渲染 | ≤ 1.5s | 性能面板 |
| 页面切换 | ≤ 300ms | 手动测试 |
| 内存使用 | ≤ 150MB | 性能面板 |
| 包体积 | ≤ 2MB（主包） | 详情页 |

### 9.4 验收标准（依从宪法 2.2.3）

| 编号 | 验收项 | 通过标准 | 验证方式 |
|------|--------|---------|---------|
| M-01 | 开发工具检验 | 微信开发者工具预览无报错 | 手动验证 |
| M-02 | 真机测试 | 至少 2 台设备真机测试无崩溃 | 手动测试 |
| M-03 | 数字人动画 | 音频播放时头像可见缩放/动效（RMS 音量回调） | 人工观察 |
| M-04 | 语音输入 | 录音 → ASR 转文本 → 提交回答 完整链路可用 | 手动测试 |

---

## 10. 部署流程

### 10.1 环境准备

| 环境 | 用途 | 后端地址 |
|------|------|---------|
| 开发环境 | 本地开发调试 | http://localhost:8000 |
| 测试环境 | 测试验证 | （可选，同开发环境） |
| 生产环境 | 正式发布 | https://ai-interview.onrender.com |

### 10.2 小程序发布流程

```
代码开发完成
    ↓
本地测试通过（开发者工具 + 真机）
    ↓
修改版本号 + 更新环境配置（production）
    ↓
微信开发者工具 → 上传
    ↓
填写版本号 + 项目备注
    ↓
登录微信公众平台 → 版本管理
    ↓
提交审核
    ↓
审核通过 → 发布上线
    ↓
灰度发布（可选）
    ↓
全量发布
```

### 10.3 版本号规范

采用语义化版本：`主版本.次版本.修订号`

- **主版本**：重大功能迭代、架构变更
- **次版本**：新增功能模块、重要优化
- **修订号**：Bug 修复、小功能优化

### 10.4 后端部署

> 后端部署详见后端部署文档，此处仅列小程序相关配置。

**关键配置项**：
- `WECHAT_APPID`：小程序 AppID
- `WECHAT_APP_SECRET`：小程序 AppSecret（用于 code2session）
- 域名白名单：小程序后台配置 request 合法域名

---

## 11. 项目进度计划

### 11.1 开发阶段划分

| 阶段 | 内容 | 工期 | 交付物 |
|------|------|------|--------|
| 第一阶段 | 项目初始化 + 基础框架 | 2 天 | 项目骨架、基础组件、请求封装 |
| 第二阶段 | 用户认证 + 简历模块 | 3 天 | 登录、简历录入、文件解析 |
| 第三阶段 | 核心面试模块 | 7 天 | 数字人、语音输入、面试流程 |
| 第四阶段 | 记录 + 岗位 + 个人中心 | 4 天 | 历史记录、岗位浏览、个人中心 |
| 第五阶段 | 职业规划 + 技巧库 | 5 天 | 测评、路径图、技巧库 |
| 第六阶段 | 行业数据 + 优化打磨 | 3 天 | 行业数据、性能优化、UI 调优 |
| 第七阶段 | 测试 + 修复 + 发布准备 | 3 天 | 测试报告、Bug 修复、上线准备 |
| **合计** | | **27 天** | |

### 11.2 详细任务分解（甘特图）

```
Week 1 (Day 1-5)
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
Day 1-2: 项目初始化
  ├─ 创建小程序项目结构
  ├─ 配置 app.json / project.config.json
  ├─ 封装 request / storage / auth 工具
  └─ 开发基础 UI 组件 (loading/empty/nav-bar)

Day 3-5: 用户认证 + 简历
  ├─ 微信授权登录页面
  ├─ 首页框架 + 底部 TabBar
  ├─ 简历录入页面
  ├─ 简历文件上传解析
  └─ 个人中心页面

Week 2 (Day 6-10)
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
Day 6-8: 数字人面试核心
  ├─ 数字人组件（5态状态机）
  ├─ TTS 语音播放
  ├─ 语音录音 + 音量动效
  └─ 面试舱页面框架

Day 9-10: 面试流程
  ├─ 岗位选择页面
  ├─ 对话气泡 + 文字输入
  ├─ 答题提交 + AI 追问
  └─ 结束面试 + 报告展示

Week 3 (Day 11-15)
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
Day 11-12: 记录 + 岗位
  ├─ 面试记录列表
  ├─ 面试详情回看
  ├─ 岗位列表 + 筛选
  └─ 岗位详情

Day 13-15: 职业测评
  ├─ 测评首页
  ├─ 答题流程（霍兰德/MBTI）
  ├─ 结果报告页
  └─ 测评历史记录

Week 4 (Day 16-20)
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
Day 16-17: 职业路径
  ├─ 职业路径图（SVG/Canvas）
  ├─ 技能树组件
  ├─ 阶段详情
  └─ AI 职业建议

Day 18-20: 技巧库
  ├─ 分类浏览
  ├─ 文章搜索
  ├─ 标签筛选
  └─ 文章详情（Markdown 渲染）

Week 5 (Day 21-27)
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
Day 21-22: 行业数据 + 优化
  ├─ 薪资趋势图表
  ├─ 需求变化图表
  └─ 性能优化 + 体验打磨

Day 23-25: 全面测试
  ├─ 功能测试
  ├─ 兼容性测试（2台真机）
  ├─ 性能测试
  └─ Bug 修复

Day 26-27: 发布准备
  ├─ 代码审查
  ├─ 版本号更新
  ├─ 上传代码
  ├─ 提交审核
  └─ 发布文档编写
```

### 11.3 里程碑节点

| 里程碑 | 时间点 | 交付标准 |
|--------|--------|---------|
| M1：基础框架完成 | Day 2 | 项目可运行，基础组件完备 |
| M2：核心闭环完成 | Day 10 | 登录 → 简历 → 面试 → 报告 全流程可用 |
| M3：职业规划完成 | Day 17 | 测评 + 路径图 功能完整 |
| M4：功能全部完成 | Day 22 | 所有功能模块开发完毕 |
| M5：测试完成 | Day 25 | 测试通过，Bug 修复完毕 |
| M6：上线发布 | Day 27 | 提交审核，等待发布 |

### 11.4 风险与应对

| 风险 | 可能性 | 影响 | 应对措施 |
|------|--------|------|---------|
| 微信审核不通过 | 中 | 高 | 提前了解审核规范，避免敏感词，准备申诉材料 |
| ASR 服务不稳定 | 高 | 中 | 实现 Mock 降级，提供文字输入备选 |
| 数字人动效不流畅 | 中 | 中 | 简化动画效果，使用 CSS transform 硬件加速 |
| 包体积超限 | 中 | 中 | 图片资源压缩，按需分包，代码精简 |
| 真机兼容性问题 | 高 | 中 | 尽早启动真机测试，建立问题跟踪表 |
| 后端接口延期 | 中 | 高 | 使用 Mock 数据先行开发，接口联调预留缓冲 |

---

## 附录

### 附录 A：参考文档

- [微信小程序官方文档](https://developers.weixin.qq.com/miniprogram/dev/framework/)
- [微信小程序设计指南](https://developers.weixin.qq.com/miniprogram/design/)
- 项目 AGENTS.md
- 项目宪法 .trae/rules/constitution.md
- API 契约 docs/openapi.yaml

### 附录 B：相关文件路径

| 文档/目录 | 路径 |
|----------|------|
| 小程序源码 | `apps/wechat/` |
| 后端源码 | `apps/api/` |
| Web 端源码 | `apps/web/` |
| API 契约 | `docs/openapi.yaml` |
| 宪法 | `.trae/rules/constitution.md` |
| AGENTS 指南 | `AGENTS.md` |
| 项目规划 | `立项规划与功能清单.md` |

### 附录 C：变更日志

| 日期 | 版本 | 变更内容 | 维护者 |
|------|------|---------|--------|
| 2026-07-01 | v1.0 | 初始版本，基于 Web 端完整功能的小程序设计开发文档 | 架构师 Agent |

---

**文档结束**
