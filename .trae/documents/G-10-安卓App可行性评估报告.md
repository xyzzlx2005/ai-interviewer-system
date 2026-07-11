# 安卓 App 可行性评估报告

> **报告编号**：G-10  
> **对应任务**：Task 20（安卓 App 可行性评估，P3 优先级，仅评估不写代码）  
> **验收标准**：S-07 — 报告含技术选型、架构设计、工作量估算、风险分析 4 部分  
> **报告日期**：2026-07-11  
> **编制者**：架构师 Agent  
> **项目阶段**：二期完整版 v1.2（用户门户 Web 基本完成，运营管理后台准备中）  

---

## 目录

1. [评估背景与范围](#1-评估背景与范围)
2. [技术选型评估](#2-技术选型评估)
3. [架构设计](#3-架构设计)
4. [工作量估算](#4-工作量估算)
5. [风险分析](#5-风险分析)
6. [结论与建议](#6-结论与建议)

---

## 1. 评估背景与范围

### 1.1 评估目的

本报告评估在现有 `AI模拟面试官与职业规划系统` 基础上，新增安卓原生 App 端的技术可行性、架构方案、工作量投入与潜在风险，为项目后续决策提供数据支撑。

### 1.2 现有系统现状（评估基线）

基于对项目代码库的全面调研，当前系统状态如下：

| 维度 | 数值 | 数据来源 |
|------|------|----------|
| **后端 API 端点总数** | 100 个 | `docs/openapi.yaml`（Grep 统计） |
| **用户端端点**（/api/ 前缀） | 53 个 | 7 个 Router 模块 |
| **管理后台端点**（/api/admin/ 前缀） | 47 个 | 10 个 Admin Router 模块 |
| **后端 Service 文件** | 24 个 | `apps/api/app/services/` |
| **数据库 Model** | 12 个 | `apps/api/app/models/` |
| **Web 前端页面** | 22 个 | `apps/web/src/pages/` |
| **Web 前端组件** | 55+ 个 | `apps/web/src/components/`（含 UI 库） |
| **Web 前端 Service** | 13 个 | `apps/web/src/services/` |
| **数据库表** | 12+ 个 | 含 users/resumes/positions/question_bank 等 |

**用户端 53 个 API 端点分布**（安卓 App 需复用的接口）：

| Router 模块 | 端点数 | 核心功能 |
|------------|--------|----------|
| auth | 4 | 注册/登录/微信登录/用户信息 |
| resume | 9 | 简历录入/解析/优化/求职信/自我介绍 |
| content（positions+questions+articles） | 10 | 岗位/题库/文章分类标签 |
| interview | 8 | 面试会话/答题/ASR/报告 |
| tts | 1 | 语音合成 |
| industry | 8 | 行业数据/薪资/趋势/对比 |
| career | 13 | 职业测评/职业路径/技能路线 |
| **合计** | **53** | — |

### 1.3 关键技术约束（宪法合规）

本评估严格遵循以下宪法约束：

| 约束编号 | 约束内容 | 对安卓 App 的影响 |
|---------|---------|------------------|
| P-01 | 禁止视频流数字人 | 安卓端必须采用伪 2D 方案（静态头像 + TTS 音频驱动动效） |
| P-02 | 禁止短信验证码 | 安卓端登录方式：用户名密码 / 微信授权（如集成微信 SDK） |
| P-03 | 禁止微服务拆分 | 安卓 App 作为纯前端客户端，复用现有 FastAPI 单体后端 |
| P-04 | 零预算硬约束 | 技术选型必须使用免费开源方案，禁止付费 SDK/服务 |
| P-05 | 禁止外部中间件 | 不引入 Redis/OSS，音频文件走后端本地存储 |
| P-08 | 禁止存储原始录音 | ASR 识别后仅传文本，安卓端不持久化音频文件 |
| 原则 7 | 最小可行闭环 | 安卓 App 若启动，必须端到端可演示，不交付半成品 |

### 1.4 评估范围

- **在范围内**：技术选型对比、架构设计、工作量估算、风险分析
- **不在范围内**：编写安卓 App 代码（Task 20 明确为"仅评估"）、iOS 端评估、微信小程序评估（已有独立 Task 9）

---

## 2. 技术选型评估

### 2.1 候选方案

本次评估对比三种主流安卓开发方案：

| 方案 | 语言 | 框架 | 许可证 | 跨平台能力 |
|------|------|------|--------|-----------|
| **方案 A**：React Native (Expo) | JavaScript/TypeScript | React Native + Expo SDK | MIT（免费） | Android + iOS |
| **方案 B**：Flutter | Dart | Flutter SDK | BSD-3（免费） | Android + iOS |
| **方案 C**：原生 Kotlin | Kotlin | Android SDK + Jetpack Compose | Apache 2.0（免费） | Android 仅 |

### 2.2 评估维度与权重

| 维度 | 权重 | 说明 |
|------|------|------|
| 与现有技术栈复用度 | 25% | 团队已有 React + TypeScript 经验，代码/类型/逻辑可复用程度 |
| 数字人实现可行性 | 20% | 伪 2D 数字人（音频驱动动效）在方案中的实现难度 |
| 开发效率 | 20% | 学生项目周期有限，快速构建能力 |
| 性能表现 | 15% | 音频处理、动画流畅度、内存占用 |
| 生态与社区 | 10% | 第三方库丰富度、文档质量、问题解决速度 |
| 学习成本 | 10% | 团队掌握新技术的难度 |

### 2.3 详细对比

#### 2.3.1 与现有技术栈复用度

| 对比项 | React Native (Expo) | Flutter | 原生 Kotlin |
|--------|--------------------|---------|----|
| 团队现有技能 | React + TypeScript（已验证） | 无 Dart 经验 | 无 Kotlin 经验 |
| 类型定义复用 | **高**：TypeScript interface/type 可直接共享 | 无：需用 Dart 重写 | 无：需用 Kotlin data class 重写 |
| API Service 逻辑复用 | **高**：axios 请求逻辑、拦截器模式可移植 | 低：需用 dio/http 重写 | 低：需用 Retrofit/OkHttp 重写 |
| 业务逻辑复用 | **中高**：评分公式、状态机逻辑可移植 | 低：需完全重写 | 低：需完全重写 |
| UI 组件复用 | **低**：React Native 组件 ≠ Web React 组件 | 无 | 无 |
| API 契约复用 | **高**：可引用 openapi.yaml 定义 | 中：可生成 Dart 模型 | 中：可生成 Kotlin data class |
| **复用率估算** | **40%-50%** | **5%-10%** | **0%-5%** |

**关键发现**：React Native 可直接复用 13 个 Web Service 文件中的 TypeScript 类型定义与核心业务逻辑（如 JWT 拦截器、错误处理、滑动续期逻辑），这是其他方案无法企及的优势。

#### 2.3.2 数字人实现可行性（关键决策点）

现有 Web 端数字人实现方案（`apps/web/src/components/interview/DigitalHuman.tsx`）：

- **动画驱动**：Web Audio API 的 `AnalyserNode` 获取频谱数据，驱动唇部精细缩放
- **状态机**：5 态（idle/listening/thinking/speaking/ended），CSS 动效实现
- **音频播放**：HTML5 `<audio>` 元素播放后端返回的 TTS 音频 URL

各方案实现对比：

| 实现层 | React Native (Expo) | Flutter | 原生 Kotlin |
|--------|--------------------|---------|----|
| 音频播放 | expo-av / react-native-track-player | just_audio / audioplayers | MediaPlayer / ExoPlayer（原生支持） |
| 频谱分析 | **需原生模块**：无 Web Audio API 等价物；可用 expo-av 的 waveform 数据或写原生桥接 | **需平台通道**：通过 MethodChannel 调用 Android Visualizer API | **原生支持**：Android Visualizer API 直接获取频谱 |
| 动画引擎 | Animated API / Reanimated 3（60fps） | AnimationController + CustomPainter（60fps） | Jetpack Compose Animation（60fps） |
| 状态机实现 | useState + useEffect（与 Web 端一致） | StatefulWidget + setState | Compose State + ViewModel |
| **降级方案** | 可采用小程序端 RMS 音量回调方案（项目已有先例） | 需自行实现音量回调 | Visualizer API 原生支持，无需降级 |

**关键发现**：
- 现有微信小程序端已采用简化方案——`wx.getRecorderManager()` 的 `onFrameRecorded` 回调计算 RMS 音量值（0-100），按阈值缩放头像 1.0~1.08 倍。React Native 可复用此简化方案，避免实现复杂的频谱分析。
- 原生 Kotlin 在音频处理上具有天然优势（Visualizer API），但开发成本最高。
- Flutter 需通过平台通道桥接原生 API，增加了复杂度。

#### 2.3.3 开发效率

| 对比项 | React Native (Expo) | Flutter | 原生 Kotlin |
|--------|--------------------|---------|----|
| 热重载 | Fast Refresh（秒级） | Hot Reload（秒级） | Apply Changes（秒级，有限） |
| UI 搭建速度 | 快（组件库丰富，如 NativeBase/Paper） | 快（Material/Cupertino 内置） | 中（Compose 较快，但 XML 较慢） |
| 构建/部署 | Expo Build / EAS Build（云端构建，免费层可用） | flutter build apk（本地构建） | Gradle assemble（本地构建） |
| 调试工具 | Flipper / React Native Debugger | Flutter DevTools | Android Studio Profiler |
| 端到端开发周期估算 | **30-45 人天** | **45-60 人天** | **60-80 人天** |

#### 2.3.4 性能表现

| 对比项 | React Native (Expo) | Flutter | 原生 Kotlin |
|--------|--------------------|---------|----|
| 启动速度 | 中（JS Bridge 初始化） | 快（AOT 编译） | 最快（原生） |
| 动画流畅度 | 60fps（Reanimated 3 在 UI 线程） | 60fps（Skia 渲染） | 60fps（原生渲染） |
| 内存占用 | 中（~80-120MB） | 低（~50-80MB） | 最低（~40-60MB） |
| 音频处理延迟 | 中（JS Bridge 有少量延迟） | 低 | 最低 |
| 包体积 | 中（~20-30MB，Expo Go 模式更小） | 中（~15-25MB） | 小（~5-15MB） |

#### 2.3.5 生态与社区

| 对比项 | React Native (Expo) | Flutter | 原生 Kotlin |
|--------|--------------------|---------|----|
| GitHub Stars | 115k+（React Native） | 162k+（Flutter） | - |
| npm/pub 包数量 | 100k+（npm） | 50k+（pub.dev） | Maven 中央仓库海量 |
| 中文社区活跃度 | 高 | 高 | 高 |
| 音频相关库 | expo-av, react-native-audio-recorder-player | audioplayers, flutter_sound | 原生 MediaRecorder/MediaPlayer |
| HTTP 客户端 | axios / fetch（与 Web 端一致） | dio / http | Retrofit / OkHttp |
| 文件上传（FormData） | 原生支持（与 Web 端一致） | 原生支持 | 需 OkHttp multipart |

#### 2.3.6 学习成本

| 对比项 | React Native (Expo) | Flutter | 原生 Kotlin |
|--------|--------------------|---------|----|
| 语言学习 | 无（团队已会 TypeScript） | Dart（新语言，但语法接近 JS/Java） | Kotlin（新语言，但语法接近 Swift/Scala） |
| 框架学习 | 低（React 知识可迁移） | 中（Widget 树概念需适应） | 中高（Android 生命周期、Jetpack 架构组件） |
| 工具链 | Expo CLI（简化，一条命令开发构建） | Flutter CLI | Android Studio + Gradle + SDK Manager |
| 预计上手时间 | **3-5 天** | **7-10 天** | **10-15 天** |

### 2.4 综合评分

采用加权评分法（满分 100 分）：

| 维度 | 权重 | React Native (Expo) | Flutter | 原生 Kotlin |
|------|------|--------------------|---------|----|
| 技术栈复用度 | 25% | 95 分 | 30 分 | 15 分 |
| 数字人可行性 | 20% | 75 分 | 70 分 | 95 分 |
| 开发效率 | 20% | 85 分 | 80 分 | 60 分 |
| 性能表现 | 15% | 70 分 | 85 分 | 95 分 |
| 生态与社区 | 10% | 85 分 | 85 分 | 90 分 |
| 学习成本（反向） | 10% | 90 分 | 70 分 | 60 分 |
| **加权总分** | 100% | **84.0 分** | **69.5 分** | **64.0 分** |

### 2.5 推荐方案

**推荐方案：React Native (Expo)**

**推荐理由**：

1. **技术栈复用度最高（40%-50%）**：团队已有 React + TypeScript 经验（22 个页面、55+ 组件、13 个 Service 文件已验证），TypeScript 类型定义、API 拦截器逻辑、JWT 滑动续期机制、错误处理模式可直接移植，大幅缩短开发周期。

2. **数字人方案有先例可循**：项目微信小程序端已采用 RMS 音量回调简化方案（`wx.getRecorderManager` onFrameRecorded），React Native 可复用相同的简化策略（音量驱动头像缩放），无需实现复杂的频谱分析。

3. **开发效率最优**：Expo SDK 提供云端构建（EAS Build 免费层）、OTA 热更新、丰富内置模块（expo-av/expo-file-system/expo-secure-store），省去原生模块配置成本，端到端开发周期估算 30-45 人天，是三个方案中最短的。

4. **零预算合规**：React Native + Expo SDK 均为 MIT 开源协议，Expo EAS Build 免费层每月 30 次构建，满足学生项目需求。

5. **跨平台扩展性**：若未来需要 iOS 端，React Native 可复用 95%+ 代码，Flutter 同样可以但需重写全部逻辑，原生 Kotlin 则无法跨平台。

**备选方案**：若数字人动画效果要求极高（需要精细频谱驱动），可考虑原生 Kotlin 方案，利用 Android Visualizer API 直接获取音频频谱数据。但需承担 60-80 人天的开发成本与全新技术栈学习风险。

**不推荐方案**：Flutter。虽然性能优秀，但与现有技术栈零复用、需学习 Dart 语言、数字人需平台通道桥接，综合性价比最低。

---

## 3. 架构设计

### 3.1 整体架构

安卓 App 作为纯前端客户端，接入现有 FastAPI 单体后端，不新增任何后端代码（遵循宪法 P-03 单体架构约束）。

```
┌──────────────────────────────────────────────────────────────────┐
│                         客户端层                                  │
│                                                                   │
│  ┌─────────────┐  ┌─────────────┐  ┌──────────┐  ┌────────────┐ │
│  │ React Web   │  │  Android    │  │ 微信小程序 │  │ React Admin │ │
│  │ 门户（已有） │  │ App（新增） │  │ （暂缓）  │  │ 后台（已有） │ │
│  └──────┬──────┘  └──────┬──────┘  └────┬─────┘  └─────┬──────┘ │
│         │                │              │              │        │
└─────────┼────────────────┼──────────────┼──────────────┼────────┘
          │                │              │              │
          │     HTTPS + JWT Bearer Token  │              │
          │                │              │              │
┌─────────▼────────────────▼──────────────▼──────────────▼────────┐
│                   FastAPI 单体后端（已有，零改动）                 │
│                                                                  │
│  ┌──────────────────────────────────────────────────────────┐   │
│  │  中间件层：CORS / 限流(300/min) / 日志 / JWT鉴权          │   │
│  └──────────────────────────────────────────────────────────┘   │
│  ┌──────────────────────────────────────────────────────────┐   │
│  │  Router 层（7 个用户端模块 + 10 个管理端模块）             │   │
│  │  auth │ resume │ content │ interview │ tts │ industry │   │   │
│  │  career │ + admin/*                                        │   │
│  └──────────────────────────────────────────────────────────┘   │
│  ┌──────────────────────────────────────────────────────────┐   │
│  │  Service 层（24 个服务，含 AI/TTS/ASR/向量/评分等）       │   │
│  └──────────────────────────────────────────────────────────┘   │
│  ┌──────────────────────────────────────────────────────────┐   │
│  │  Data 层：PostgreSQL(Supabase) / FAISS / 本地文件(temp/)  │   │
│  └──────────────────────────────────────────────────────────┘   │
└──────────────────────────────────────────────────────────────────┘
```

### 3.2 后端复用关系

**核心结论：后端 API 零改动即可支持安卓 App。**

经逐项核对，53 个用户端 API 端点全部可被安卓 App 直接复用：

| 复用项 | 复用方式 | 改动需求 |
|--------|---------|---------|
| **API 端点** | 安卓 App 直接调用 53 个 /api/ 端点 | **零改动** |
| **认证机制** | JWT Bearer Token + X-New-Token 滑动续期 | **零改动** |
| **TTS 服务** | 后端返回音频 URL，安卓端播放 | **零改动** |
| **ASR 服务** | 安卓端录音 → multipart/form-data 上传 → 返回文本 | **零改动**（后端已支持 audio/webm/wav/ogg/mp3/aac 多种格式） |
| **面试引擎** | 会话创建/答题/追问/评分/报告 全链路复用 | **零改动** |
| **职业测评** | 霍兰德/MBTI 量表与评分逻辑复用 | **零改动** |
| **简历优化** | 优化/求职信/自我介绍生成复用 | **零改动** |
| **行业数据** | 薪资/趋势/对比/推荐 复用 | **零改动** |

**唯一需要的后端配置调整**：

| 配置项 | 当前值 | 需调整为 | 原因 |
|--------|--------|---------|------|
| `CORS_ORIGINS` | 仅 localhost:5173/5174/5175 | 增加 `capacitor://localhost`、`http://localhost`（Expo Dev Client）或使用通配符 `*` | React Native 的 HTTP 请求在某些场景（如 Expo Web 调试模式）会受 CORS 约束 |

> **注**：原生 Android 应用通过 OkHttp/RN 的 fetch 发起的请求**不受浏览器同源策略限制**（CORS 仅约束 Web 浏览器）。但在 Expo Go 调试模式下可能涉及 Web 容器，建议配置宽松 CORS 以简化开发。

### 3.3 安卓 App 分层架构

采用与 Web 端一致的三层架构，最大化复用设计模式：

```
┌─────────────────────────────────────────────────────────┐
│                    Presentation 层                      │
│  ┌──────────┐  ┌──────────┐  ┌──────────┐  ┌────────┐ │
│  │  Pages   │  │Components │  │  Hooks   │  │  Store │ │
│  │ (Screens)│  │ (UI Kit) │  │(React Hk)│  │(Zustand)│ │
│  └────┬─────┘  └────┬─────┘  └────┬─────┘  └───┬────┘ │
└───────┼─────────────┼─────────────┼─────────────┼──────┘
        │             │             │             │
┌───────▼─────────────▼─────────────▼─────────────▼──────┐
│                    Service 层                          │
│  ┌──────────────────────────────────────────────────┐  │
│  │  api.ts（Axios 实例 + 拦截器 + JWT 滑动续期）     │  │
│  └──────────────────────────────────────────────────┘  │
│  ┌────────┐ ┌────────┐ ┌─────────┐ ┌──────────────┐  │
│  │authSrv │ │resumeSrv│ │interview│ │ careerSrv    │  │
│  │        │ │        │ │  Srv    │ │              │  │
│  └────────┘ └────────┘ └─────────┘ └──────────────┘  │
│  ┌────────┐ ┌────────┐ ┌─────────┐ ┌──────────────┐  │
│  │ttsSrv  │ │asrSrv  │ │articleSrv│ │ industrySrv │  │
│  └────────┘ └────────┘ └─────────┘ └──────────────┘  │
└───────────────────────┬───────────────────────────────┘
                        │ HTTPS
┌───────────────────────▼───────────────────────────────┐
│                    Data 层                             │
│  ┌──────────────┐  ┌───────────────┐  ┌────────────┐ │
│  │ SecureStore   │  │ AsyncStorage  │  │ FileSystem │ │
│  │ (JWT Token)   │  │ (用户偏好/缓存)│  │ (音频临时) │ │
│  └──────────────┘  └───────────────┘  └────────────┘ │
└────────────────────────────────────────────────────────┘
```

### 3.4 模块设计（按功能域划分）

#### 3.4.1 认证模块

| 项 | 说明 |
|----|------|
| **对应 API** | POST /api/auth/register, POST /api/auth/login, GET /api/auth/me |
| **复用 Web 端** | authService.ts 逻辑可移植 90%（仅替换 axios 为 RN fetch/axios） |
| **Token 存储** | expo-secure-store（加密存储，优于 Web 端 localStorage） |
| **滑动续期** | 响应拦截器检测 `X-New-Token` 头，与 Web 端 api.ts 逻辑一致 |
| **登录方式** | 用户名密码（Web 端方式）。微信登录需集成微信安卓 SDK，列为可选 |

#### 3.4.2 简历模块

| 项 | 说明 |
|----|------|
| **对应 API** | GET/POST /api/resume, POST /api/resume/parse, POST /api/resume/optimize 等 9 个端点 |
| **复用 Web 端** | resumeService.ts 类型定义与请求逻辑可移植 85% |
| **文件解析** | 安卓端文件选择器（expo-document-picker）选取 PDF/Word → multipart 上传至 /api/resume/parse |
| **优化结果展示** | Markdown 渲染（react-native-markdown-display） |

#### 3.4.3 面试模块（核心）

| 项 | 说明 |
|----|------|
| **对应 API** | POST /api/interview/sessions, POST /api/interview/next_question, POST /api/interview/asr 等 8 个端点 |
| **复用 Web 端** | interviewService.ts 逻辑可移植 80% |
| **数字人** | 复用小程序端 RMS 方案：expo-av 录制音频 → onAudioSampleReceived 计算音量 → 驱动头像缩放 |
| **TTS 播放** | expo-av Audio.Sound 播放后端返回的音频 URL |
| **语音输入（ASR）** | expo-av 录音 → blob → multipart/form-data 上传至 /api/interview/asr |
| **状态机** | 5 态（idle/listening/thinking/speaking/ended），与 Web 端状态定义一致 |

#### 3.4.4 职业规划模块

| 项 | 说明 |
|----|------|
| **对应 API** | /api/career/assessments/* （6 个）+ /api/career/pathways/* （7 个）= 13 个端点 |
| **复用 Web 端** | assessmentService.ts + pathwayService.ts 类型与逻辑可移植 85% |
| **测评交互** | 霍兰德 60 题 / MBTI 93 题问卷播放器，单题渲染 + 进度保存 |
| **路径图可视化** | react-native-skia 或 react-native-svg 绘制可交互路径图（Web 端用 SVG，可复用路径数据） |

#### 3.4.5 内容浏览模块

| 项 | 说明 |
|----|------|
| **对应 API** | /api/positions, /api/questions, /api/articles/* 共 10 个端点 |
| **复用 Web 端** | positionService.ts + articleService.ts 可移植 85% |
| **文章渲染** | Markdown 渲染 + 标签筛选 + 分类树（react-native-markdown-display） |

#### 3.4.6 行业数据模块

| 项 | 说明 |
|----|------|
| **对应 API** | /api/industry/* 共 8 个端点 |
| **复用 Web 端** | industryService.ts 可移植 85% |
| **图表** | react-native-chart-kit 或 victory-native 绘制薪资趋势/需求趋势图 |

### 3.5 关键技术方案

#### 3.5.1 伪 2D 数字人实现（安卓端）

复用微信小程序端的简化方案，保持与 Web 端视觉一致性：

```
┌─────────────────────────────────────────────────┐
│              数字人组件数据流                      │
│                                                   │
│  后端 TTS 音频 URL                                │
│       │                                           │
│       ▼                                           │
│  expo-av Audio.Sound.loadAsync()                  │
│       │                                           │
│       ├──→ 播放状态回调 → 状态机（5 态切换）        │
│       │                                           │
│       └──→ 音频电平回调（onAudioSampleReceived）   │
│               │                                   │
│               ▼                                   │
│          计算 RMS 音量值（0-100）                   │
│               │                                   │
│               ▼                                   │
│          驱动头像缩放（1.0~1.08 倍）+ 光晕透明度    │
│                                                   │
│  降级策略：音频 URL 为空 → 静态头像 + 仅文字展示    │
└─────────────────────────────────────────────────┘
```

与 Web 端对比：

| 特性 | Web 端 | 安卓端（React Native） | 小程序端（已有先例） |
|------|--------|----------------------|---------------------|
| 频谱分析 | AnalyserNode（精细） | expo-av 音量回调（简化） | onFrameRecorded RMS（简化） |
| 动画驱动 | 唇部精细缩放 | 头像整体缩放 1.0~1.08 | 头像整体缩放 1.0~1.08 |
| 状态机 | 5 态 CSS 动效 | 5 态 Animated 动效 | 5 态 CSS 动效 |
| 降级 | audioUrl 空则静止 | 同左 | 同左 |

#### 3.5.2 JWT 认证与滑动续期

与 Web 端完全一致的机制，复用 api.ts 拦截器逻辑：

```
请求拦截器：
  - 从 expo-secure-store 读取 JWT Token
  - 附加 Authorization: Bearer <token>

响应拦截器：
  - 检测 X-New-Token 响应头
  - 若存在 → 写入 expo-secure-store（滑动续期）
  - 401 状态 → 清除 Token → 跳转登录页
```

#### 3.5.3 离线与网络降级

复用 Web 端降级策略（`withRetry` + `OfflineError`），适配移动端：

| 策略 | Web 端实现 | 安卓端实现 |
|------|-----------|-----------|
| 请求重试 | withRetry（GET 重试 3 次，指数退避） | 同（复用 TS 逻辑） |
| 离线检测 | navigator.onLine | NetInfo（@react-native-community/netinfo） |
| 离线拦截 | OfflineError 抛出 | 同（复用 TS 逻辑） |
| 队列重放 | enqueueFailedRequest | 同（复用 TS 逻辑） |

### 3.6 与现有系统的集成点

| 集成点 | 方式 | 影响 |
|--------|------|------|
| **后端 API** | HTTPS 调用 53 个 /api/ 端点 | 零改动（仅 CORS 配置调整） |
| **JWT 认证** | 共用同一套用户体系（users 表） | 安卓 App 与 Web 端账号互通 |
| **TTS 音频** | 后端生成音频文件存 ./temp/audio/，返回 URL | 安卓端直接播放 URL |
| **ASR 音频** | 安卓端录音上传至 /api/interview/asr | 后端已支持 audio/webm/wav 等格式 |
| **数据库** | 不直接访问，全部通过 API | 零改动 |
| **FAISS 索引** | 不直接访问，简历向量化通过 /api/resume | 零改动 |

---

## 4. 工作量估算

### 4.1 估算方法

- **单位**：人天（1 人天 = 8 小时有效工作时间）
- **基准**：参考现有 Web 端实际开发量（22 页面 + 55 组件 + 13 Service，约 40-50 人天）
- **复用系数**：React Native 方案复用率 40%-50%，估算总工作量约为 Web 端的 75%-90%
- **不含**：后端开发（零改动）、测试部署（单独估算）

### 4.2 按模块估算

#### 4.2.1 基础设施层

| 子任务 | 工作量（人天） | 说明 |
|--------|--------------|------|
| 项目初始化（Expo + TypeScript + 导航） | 1.0 | Expo CLI 初始化、React Navigation 配置、目录结构 |
| API 客户端层（api.ts + 拦截器 + JWT） | 2.0 | 复用 Web 端逻辑，适配 expo-secure-store |
| 状态管理（Zustand stores） | 1.0 | 认证状态 + 用户偏好 |
| UI 基础组件库（Button/Input/Card 等） | 3.0 | 适配 Material Design，参考 Web 端 shadcn/ui |
| 主题与设计 Token | 1.0 | 复用 docs/design-tokens.json |
| 网络降级（withRetry + NetInfo） | 1.5 | 复用 Web 端 TS 逻辑，适配 NetInfo |
| **小计** | **9.5** | — |

#### 4.2.2 认证模块

| 子任务 | 工作量（人天） | 说明 |
|--------|--------------|------|
| 登录页 | 1.5 | 用户名密码登录 + 表单校验 |
| 注册页 | 1.0 | 用户名密码注册 |
| 个人中心页 | 1.0 | 用户信息展示 + 修改密码 |
| 路由守卫 | 0.5 | 未登录跳转 + Token 过期处理 |
| **小计** | **4.0** | — |

#### 4.2.3 简历模块

| 子任务 | 工作量（人天） | 说明 |
|--------|--------------|------|
| 简历录入/编辑页 | 2.0 | 三个文本框（教育/项目/技能），复用 Web 端表单逻辑 |
| 简历文件解析页 | 2.0 | expo-document-picker 选文件 + 上传 + 解析结果审阅 |
| 简历优化页 | 2.5 | 优化前后对比 + Markdown 渲染 |
| 求职信生成页 | 1.5 | 生成 + 历史列表 |
| 自我介绍生成页 | 1.0 | 生成 + 编辑 |
| **小计** | **9.0** | — |

#### 4.2.4 面试模块（核心，工作量最大）

| 子任务 | 工作量（人天） | 说明 |
|--------|--------------|------|
| 岗位选择页 | 1.5 | 岗位列表 + 筛选 + 难度选择 |
| 面试舱页面（核心） | 5.0 | 数字人 + 题目展示 + 答题输入 + 状态机 |
| 数字人组件 | 3.0 | 静态头像 + 5 态动画 + expo-av 音量驱动 |
| 语音输入组件 | 2.0 | expo-av 录音 + 上传 ASR + 结果回填 |
| 文字输入组件 | 1.0 | 文本框 + 提交 |
| 面试结果页 | 2.0 | 评分展示 + 逐题回放 |
| 面试历史列表页 | 1.5 | 列表 + 筛选 |
| 面试详情页 | 2.0 | 对话日志回放 + 报告展示 |
| 候选人提问 | 1.0 | 反向提问功能 |
| **小计** | **19.0** | — |

#### 4.2.5 职业规划模块

| 子任务 | 工作量（人天） | 说明 |
|--------|--------------|------|
| 测评首页 | 1.0 | 测评类型选择（霍兰德/MBTI） |
| 测评答题页 | 2.5 | 60/93 题播放器 + 进度保存 |
| 测评结果页 | 2.0 | 得分展示 + 雷达图 |
| 测评报告页 | 2.0 | AI 分析报告 + Markdown 渲染 |
| 职业路径图页 | 3.0 | SVG/Skia 绘制可交互路径图（最复杂） |
| 技能路线图 | 2.0 | 技能树展示 + 进度追踪 |
| **小计** | **12.5** | — |

#### 4.2.6 内容浏览模块

| 子任务 | 工作量（人天） | 说明 |
|--------|--------------|------|
| 面试技巧库首页 | 1.0 | 分类入口 + 推荐 |
| 文章列表页 | 1.5 | 列表 + 标签筛选 + 搜索 |
| 文章详情页 | 2.0 | Markdown 渲染 + 目录 + 相关推荐 |
| 文章搜索页 | 1.0 | 关键词搜索 + 结果列表 |
| **小计** | **5.5** | — |

#### 4.2.7 行业数据模块

| 子任务 | 工作量（人天） | 说明 |
|--------|--------------|------|
| 行业概览页 | 1.5 | 概览卡片 + 图表 |
| 薪资趋势页 | 1.5 | 折线图 + 岗位对比 |
| 行业对比页 | 2.0 | 多行业对比图表 |
| **小计** | **5.0** | — |

#### 4.2.8 测试与部署

| 子任务 | 工作量（人天） | 说明 |
|--------|--------------|------|
| 单元测试（Jest + RNTL） | 3.0 | 覆盖率目标 80%（宪法 F-02 对标） |
| E2E 测试（Detox） | 2.0 | 核心流程覆盖 |
| 真机适配测试 | 1.5 | 至少 3 台设备（宪法 M-02 对标） |
| EAS Build 配置与 APK 打包 | 1.5 | Expo 云端构建 + 签名 |
| **小计** | **8.0** | — |

### 4.3 工作量汇总

| 模块 | 人天 | 占比 |
|------|------|------|
| 基础设施层 | 9.5 | 16% |
| 认证模块 | 4.0 | 7% |
| 简历模块 | 9.0 | 15% |
| **面试模块（核心）** | **19.0** | **32%** |
| 职业规划模块 | 12.5 | 21% |
| 内容浏览模块 | 5.5 | 9% |
| 行业数据模块 | 5.0 | 8% |
| 测试与部署 | 8.0 | 13% |
| **合计** | **72.5 人天** | **100%** |

### 4.4 估算区间与风险缓冲

| 估算类型 | 人天 | 说明 |
|---------|------|------|
| 乐观估算 | 55 人天 | 一切顺利，复用率高，无重大技术障碍 |
| **最可能估算** | **72.5 人天** | 正常开发节奏，含常规调试 |
| 悲观估算 | 95 人天 | 遇到原生模块兼容性问题、数字人性能调优困难 |
| 风险缓冲（20%） | 14.5 人天 | 建议预留 |
| **建议总预算** | **87 人天** | 最可能 + 风险缓冲 |

### 4.5 人力配置建议

| 方案 | 人员 | 周期 | 适用场景 |
|------|------|------|---------|
| 单人开发 | 1 名全栈 | 87 天（约 17 周） | 学生个人项目，时间充裕 |
| 双人协作 | 2 名开发 | 44 天（约 9 周） | 推荐方案，模块并行 |
| 三人团队 | 3 名开发 | 30 天（约 6 周） | 紧急交付，需良好协调 |

### 4.6 与 Web 端工作量对比

| 维度 | Web 端（实际） | 安卓 App（估算） | 比值 |
|------|--------------|----------------|------|
| 页面/屏幕数 | 22 页 | 22 屏 | 1:1 |
| 组件数 | 55+ | ~40（复用模式） | 0.7:1 |
| Service 文件 | 13 | 9（合并部分模块） | 0.7:1 |
| 工作量 | ~45 人天（估） | 72.5 人天 | 1.6:1 |

> 安卓端工作量高于 Web 端的原因：UI 无法直接复用（React Native ≠ Web React）、数字人需重新实现、原生模块适配、真机测试成本。

---

## 5. 风险分析

### 5.1 技术风险

| 风险编号 | 风险描述 | 概率 | 影响 | 风险等级 | 缓解措施 |
|---------|---------|------|------|---------|---------|
| TR-01 | **数字人音频驱动动效性能不足**：expo-av 的音量回调频率可能低于 Web 端 AnalyserNode（60fps），导致动画卡顿 | 中 | 中 | 🟡 中 | 1) 采用 Reanimated 3 在 UI 线程运行动画；2) 降级为定时器驱动的呼吸动效（不依赖音频）；3) 参考小程序端 RMS 方案先验证可行性 |
| TR-02 | **expo-av 录音格式与后端 ASR 兼容性**：Expo 默认录制 .m4a/aac，后端 ASR_ALLOWED_CONTENT_TYPES 已包含 audio/aac，但需验证实际编码 | 低 | 高 | 🟡 中 | 1) 开发初期优先验证录音→上传→ASR 全链路；2) 如不兼容，使用 expo-av 指定 audioMode 编码为 wav/webm |
| TR-03 | **React Native 第三方库维护中断**：生态中部分库可能停止维护（如音频分析相关） | 中 | 中 | 🟡 中 | 1) 优先使用 Expo 官方维护的模块（expo-av/expo-file-system）；2) 核心功能避免依赖单一第三方库；3) 预留原生模块桥接方案 |
| TR-04 | **Expo EAS Build 免费层限制**：免费层每月 30 次构建，多人协作可能不够 | 低 | 低 | 🟢 低 | 1) 开发阶段使用 Expo Go 调试（不消耗构建次数）；2) 仅发布版使用 EAS Build；3) 必要时切换至本地构建（react-native build） |
| TR-05 | **职业路径图可视化性能**：复杂 SVG 路径图在 React Native 中渲染可能较慢 | 中 | 中 | 🟡 中 | 1) 使用 react-native-skia（Skia 引擎，性能优于 SVG）；2) 简化路径图复杂度；3) 分阶段加载 |
| TR-06 | **JWT Token 在安卓端的安全存储**：expo-secure-store 依赖 Android Keystore，部分旧设备可能不兼容 | 低 | 高 | 🟡 中 | 1) 最低支持 Android 8.0（API 26，覆盖 95%+ 设备）；2) 降级方案：AsyncStorage + 加密（expo-crypto） |
| TR-07 | **后端 CORS 配置调整影响 Web 端**：放宽 CORS 可能引入安全风险 | 低 | 中 | 🟢 低 | 1) 仅添加 Expo 开发服务器地址，不使用通配符 `*`；2) 生产环境后端 CORS 限制为已知域名列表；3) 原生 App 请求本身不受 CORS 限制 |

### 5.2 资源风险

| 风险编号 | 风险描述 | 概率 | 影响 | 风险等级 | 缓解措施 |
|---------|---------|------|------|---------|---------|
| RR-01 | **开发人力不足**：学生项目，团队成员可能同时兼顾学业、Web 端二期、运营后台开发 | 高 | 高 | 🔴 高 | 1) 安卓 App 排期为 P3 优先级，在 Web 端二期 + 运营后台完成后再启动；2) 分阶段交付：MVP（仅面试闭环）→ 完整版；3) 考虑作为独立学期项目 |
| RR-02 | **React Native 学习曲线**：团队虽会 React，但 React Native 的导航、原生模块、构建流程需学习 | 中 | 中 | 🟡 中 | 1) 预留 3-5 天学习期；2) 利用 Expo 官方教程（expo.dev/learn）；3) 从 Web 端已有的 Service 层逻辑入手，逐步构建 UI |
| RR-03 | **真机测试设备不足**：宪法 M-02 要求至少 2 台设备真机测试 | 中 | 低 | 🟢 低 | 1) 使用 Android 模拟器开发；2) 团队成员手机测试；3) 借用实验室设备 |
| RR-04 | **后端 Render 免费层休眠**：Render 免费层 15 分钟无请求会休眠，安卓 App 冷启动首请求可能超时 | 高 | 中 | 🟡 中 | 1) App 启动时增加预热请求（ping 唤醒）；2) 友好的加载提示"正在准备面试环境..."；3) 长期方案：升级 Render 付费层（$7/月，超出零预算） |
| RR-05 | **Expo 账号与构建服务可用性**：Expo EAS 是云端服务，可能存在服务中断 | 低 | 中 | 🟢 低 | 1) 本地保留构建能力（eject 至裸工作流）；2) 关键版本提前构建并存档 APK |

### 5.3 时间风险

| 风险编号 | 风险描述 | 概率 | 影响 | 风险等级 | 缓解措施 |
|---------|---------|------|------|---------|---------|
| TR-08 | **与 Web 端二期/运营后台并行导致工期冲突**：当前阶段 Web 端 Task 16 待收尾、运营后台待启动，安卓 App 资源被挤占 | 高 | 高 | 🔴 高 | 1) 严格排序：运营后台 > 安卓 App（P3）；2) 安卓 App 不早于运营后台 MVP 完成启动；3) 若时间不足，仅交付本评估报告（Task 20 本即为"仅评估"） |
| TR-09 | **数字人调优耗时超预期**：音频驱动动效是技术难点，可能反复调试 | 中 | 中 | 🟡 中 | 1) 设置时间盒（最多 5 人天调优）；2) 超时则降级为定时器呼吸动效；3) 先实现静态头像 + 文字模式，再逐步增加动效 |
| TR-10 | **MVP 范围蔓延**：22 个页面全量开发周期长，可能超出学期时间 | 高 | 高 | 🔴 高 | 1) 定义安卓 MVP 子集（仅含面试闭环 + 认证 + 简历 = ~25 人天）；2) 其余模块列为 V2 增量；3) 每个模块独立可演示（宪法原则 7） |

### 5.4 风险等级汇总

| 风险等级 | 数量 | 风险编号 |
|---------|------|---------|
| 🔴 高风险 | 3 | RR-01（人力不足）、TR-08（工期冲突）、TR-10（范围蔓延） |
| 🟡 中风险 | 7 | TR-01~TR-03、TR-05~TR-06、RR-02、RR-04、TR-09 |
| 🟢 低风险 | 5 | TR-04、TR-07、RR-03、RR-05 |

### 5.5 关键风险应对策略

**策略一：分阶段交付（应对 RR-01 / TR-08 / TR-10）**

```
阶段 0：本评估报告（已完成）
  ↓
阶段 1：安卓 MVP（认证 + 面试闭环 + 数字人）
  - 工作量：~25 人天
  - 可演示：用户登录 → 选择岗位 → 面试答题 → 语音输入 → 数字人反馈 → 评分报告
  ↓
阶段 2：简历模块（录入 + 优化）
  - 工作量：~9 人天
  ↓
阶段 3：职业规划模块（测评 + 路径图）
  - 工作量：~12.5 人天
  ↓
阶段 4：内容浏览 + 行业数据
  - 工作量：~10.5 人天
```

**策略二：技术验证先行（应对 TR-01 / TR-02）**

在正式启动前，用 2-3 人天完成技术验证（Spike）：
1. 验证 expo-av 录音 → 上传 ASR → 返回文本全链路
2. 验证 expo-av 音量回调驱动头像缩放动效
3. 验证 expo-secure-store 存取 JWT Token

**策略三：降级预案（应对 TR-01 / TR-09）**

| 功能 | 正常方案 | 降级方案 | 用户感知 |
|------|---------|---------|---------|
| 数字人动画 | 音频驱动缩放 | 定时器呼吸动效（不依赖音频） | 动效简化，功能不受影响 |
| 语音输入 | ASR 识别 | 手动文字输入 | 提示"语音识别暂不可用" |
| TTS 播放 | 音频播放 + 数字人动效 | 仅文字展示 | 提示"语音播报暂不可用" |
| 路径图 | 可交互 SVG | 静态图片 + 文字列表 | 不可缩放但信息完整 |

---

## 6. 结论与建议

### 6.1 评估结论

| 评估维度 | 结论 |
|---------|------|
| **技术可行性** | ✅ **可行**。后端 53 个用户端 API 端点零改动可直接复用，React Native 方案与现有技术栈复用率 40%-50% |
| **架构合理性** | ✅ **合理**。安卓 App 作为纯前端客户端接入现有单体后端，不违反宪法 P-03（微服务禁止） |
| **预算合规性** | ✅ **合规**。React Native + Expo + 所有推荐库均为开源免费，EAS Build 免费层满足需求 |
| **工作量可控性** | ⚠️ **有挑战**。最可能估算 72.5 人天，建议预算 87 人天（含 20% 缓冲） |
| **风险可控性** | ⚠️ **需关注**。3 项高风险（人力/工期/范围），通过分阶段交付策略可控 |

### 6.2 核心建议

**建议一：当前阶段不启动安卓 App 开发**

理由：
- 项目当前优先级为运营管理后台（宪法 v1.2 已明确）
- Task 20 定义为"仅评估，不写代码"
- 3 项高风险均与资源/时间相关，当前阶段并行开发风险过大

**建议二：若未来启动，采用 React Native (Expo) 方案**

理由：
- 综合评分 84 分（最高），技术栈复用度优势显著
- 团队已有 React + TypeScript 经验，学习成本最低（3-5 天）
- 后端零改动，53 个 API 直接复用

**建议三：采用分阶段交付策略**

| 阶段 | 内容 | 工作量 | 前置条件 |
|------|------|--------|---------|
| 阶段 0 | 本评估报告 | 已完成 | — |
| 技术验证 | Spike（3 项关键链路验证） | 2-3 人天 | 决定启动 |
| MVP | 认证 + 面试闭环 + 数字人 | 25 人天 | 技术验证通过 |
| V2 | 简历 + 职业规划 | 22 人天 | MVP 验收 |
| V3 | 内容浏览 + 行业数据 | 11 人天 | V2 验收 |

**建议四：启动前完成技术验证（Spike）**

以下 3 项必须在正式启动前用 2-3 人天验证：

1. **录音→ASR 链路**：expo-av 录制音频 → multipart 上传 /api/interview/asr → 返回文本（验证音频格式兼容性）
2. **数字人动效**：expo-av 音量回调 → 驱动头像缩放（验证动画性能）
3. **Token 安全存储**：expo-secure-store 存取 JWT（验证 Android Keystore 兼容性）

### 6.3 决策矩阵

| 场景 | 推荐行动 | 理由 |
|------|---------|------|
| 运营后台未完成 | 不启动安卓开发 | 资源优先级在运营后台 |
| 运营后台完成 + 时间充裕（>10 周） | 启动 MVP（阶段 1） | 有足够时间完成核心闭环 |
| 运营后台完成 + 时间紧张（<6 周） | 仅完成技术验证 Spike | 验证可行性，为下学期储备 |
| 仅需演示 | 使用 Web 端（已有 22 页面） | Web 端已覆盖全部功能，浏览器移动端适配即可 |

### 6.4 最终评估

**安卓 App 在技术上完全可行，后端零改动即可支撑。推荐 React Native (Expo) 方案，最可能工作量 72.5 人天。但考虑到当前项目阶段（运营后台优先）与学生项目资源限制，建议当前阶段仅完成本评估报告，将开发工作排期至运营后台完成后启动，并采用分阶段交付策略控制风险。**

---

## 附录 A：API 端点复用清单

> 以下 53 个用户端 API 端点可被安卓 App 直接复用，无需后端改动。

| 模块 | 端点 | 方法 | 安卓用途 |
|------|------|------|---------|
| auth | /api/auth/register | POST | 用户注册 |
| auth | /api/auth/login | POST | 用户登录 |
| auth | /api/auth/wx-login | POST | 微信登录（可选） |
| auth | /api/auth/me | GET | 获取用户信息 |
| resume | /api/resume | GET/POST | 简历获取/录入 |
| resume | /api/resume/parse | POST | 简历文件解析 |
| resume | /api/resume/optimize | POST | 简历优化 |
| resume | /api/resume/optimize/history | GET | 优化历史 |
| resume | /api/resume/optimize/{id} | GET | 优化详情 |
| resume | /api/resume/optimize/{id}/apply | POST | 应用优化 |
| resume | /api/resume/cover-letter | POST | 求职信生成 |
| resume | /api/resume/self-intro | POST | 自我介绍生成 |
| resume | /api/resume/cover-letter/history | GET | 求职信历史 |
| content | /api/positions | GET | 岗位列表 |
| content | /api/positions/{id} | GET | 岗位详情 |
| content | /api/questions | GET | 题库查询 |
| content | /api/articles/categories | GET | 文章分类 |
| content | /api/articles/tags | GET | 文章标签 |
| content | /api/articles | GET | 文章列表 |
| content | /api/articles/search | GET | 文章搜索 |
| content | /api/articles/{id} | GET | 文章详情 |
| content | /api/articles/{id}/related | GET | 相关文章 |
| content | /api/articles/{id}/view | POST | 浏览计数 |
| interview | /api/interview/sessions | GET/POST | 面试会话列表/创建 |
| interview | /api/interview/sessions/{id} | GET | 面试详情 |
| interview | /api/interview/next_question | POST | 获取下一题 |
| interview | /api/interview/sessions/{id}/end | POST | 结束面试 |
| interview | /api/interview/asr | POST | 语音识别 |
| interview | /api/interview/candidate_question | POST | 候选人提问 |
| interview | /api/interview/sessions/{id}/report | GET | 面试报告 |
| interview | /api/interview/sessions/{id}/report/regenerate | POST | 重新生成报告 |
| tts | /api/tts/generate | POST | 语音合成 |
| industry | /api/industry/overview | GET | 行业概览 |
| industry | /api/industry/salary-trend | GET | 薪资趋势 |
| industry | /api/industry/demand-trend | GET | 需求趋势 |
| industry | /api/industry/skill-ranking | GET | 技能排行 |
| industry | /api/industry/positions | GET | 行业岗位 |
| industry | /api/industry/compare | GET | 行业对比 |
| industry | /api/industry/recommendations | GET | 行业推荐 |
| industry | /api/industry/{code}/analysis | GET | 行业分析 |
| career | /api/career/assessments | GET | 测评列表 |
| career | /api/career/assessments/start | POST | 开始测评 |
| career | /api/career/assessments/{id} | GET | 测评详情 |
| career | /api/career/assessments/{id}/progress | PUT | 保存进度 |
| career | /api/career/assessments/{id}/submit | POST | 提交测评 |
| career | /api/career/assessments/{id}/report/regenerate | POST | 重新生成报告 |
| career | /api/career/pathways | GET | 路径列表 |
| career | /api/career/pathways/{id} | GET | 路径详情 |
| career | /api/career/pathways/{id}/skills | GET | 技能路线 |
| career | /api/career/pathways/{id}/personalize | POST | 个性化路径 |
| career | /api/career/pathways/{id}/advice | GET | 路径建议 |
| career | /api/career/pathways/{id}/skill-progress | GET | 技能进度 |
| career | /api/career/pathways/{id}/progress | GET/POST | 路径进度 |

## 附录 B：Web 端可复用文件清单

| Web 端文件 | 复用内容 | 复用率 |
|-----------|---------|--------|
| `apps/web/src/services/api.ts` | Axios 拦截器、JWT 滑动续期、错误归一化 | 80% |
| `apps/web/src/services/authService.ts` | 认证请求逻辑 | 90% |
| `apps/web/src/services/interviewService.ts` | 面试会话管理逻辑 | 80% |
| `apps/web/src/services/resumeService.ts` | 简历管理逻辑 | 85% |
| `apps/web/src/services/resumeOptimizeService.ts` | 优化请求逻辑 | 85% |
| `apps/web/src/services/asrService.ts` | FormData 上传逻辑 | 75%（Blob→File 适配） |
| `apps/web/src/services/ttsService.ts` | TTS 请求逻辑 | 90% |
| `apps/web/src/services/assessmentService.ts` | 测评逻辑 | 85% |
| `apps/web/src/services/pathwayService.ts` | 路径查询逻辑 | 85% |
| `apps/web/src/services/articleService.ts` | 文章查询逻辑 | 85% |
| `apps/web/src/services/positionService.ts` | 岗位查询逻辑 | 85% |
| `apps/web/src/types/*.ts` | TypeScript 类型定义 | 95%（直接复用） |
| `apps/web/src/components/interview/digital-human-config.ts` | 数字人配置（状态色/动效参数） | 100%（配置复用） |

## 附录 C：宪法合规性检查

| 宪法条款 | 合规状态 | 说明 |
|---------|---------|------|
| P-01 禁止视频流数字人 | ✅ 合规 | 采用伪 2D 方案（静态头像 + TTS 音频驱动动效） |
| P-02 禁止短信验证码 | ✅ 合规 | 登录方式：用户名密码（+ 可选微信授权） |
| P-03 禁止微服务拆分 | ✅ 合规 | 安卓 App 为纯前端，复用现有单体后端 |
| P-04 零预算硬约束 | ✅ 合规 | React Native + Expo + 所有推荐库均免费开源 |
| P-05 禁止外部中间件 | ✅ 合规 | 不引入 Redis/OSS，复用后端本地存储 |
| P-07 日志脱敏 | ✅ 合规 | 前端不打印敏感数据，复用 Web 端脱敏策略 |
| P-08 禁止存储原始录音 | ✅ 合规 | ASR 识别后仅传文本，安卓端不持久化音频 |
| 原则 7 最小可行闭环 | ✅ 合规 | 分阶段交付，每阶段可端到端演示 |

---

> **报告结束**  
> 本报告对应 Task 20，满足验收标准 S-07（含技术选型、架构设计、工作量估算、风险分析 4 部分）。  
> 报告基于 2026-07-11 项目代码库现状编写，如后端 API 或前端页面有重大变更，需重新评估。
