# 新窗口工作交接提示词

> **交接时间**：2026-06-26  
> **交接人**：UI/UX Agent  
> **接收人**：Web 端开发 Agent

---

## 一、项目基本信息

- **项目名称**：AI 模拟面试官与职业规划系统
- **项目性质**：学生教学实践项目，零预算，禁止用于生产或商业环境
- **技术栈**：FastAPI（单体应用）+ DeepSeek API + Edge TTS + React 18 + TypeScript + Tailwind CSS v4 + shadcn/ui + PostgreSQL(Supabase)
- **部署方案**：Render（免费层）+ Supabase（免费 500MB PostgreSQL）
- **数字人方案**：伪 2D 数字人（静态头像 + Edge TTS 语音合成 + 音频驱动头像动效），**100% 不做视频流，不做第三方数字人 SDK**

---

## 二、项目目标

构建一个支持伪 2D 数字人面试官的 AI 模拟面试训练平台，包含：

- **用户门户 Web**（React）：面试舱核心体验，暗蓝调深空科技风
- **运维管理后台 Web**（React）：后台管理功能
- **微信小程序**（原生开发）：移动端面试体验
- **后端 API**（FastAPI）：面试流程控制、AI 对话、TTS 合成

**核心特性**：

- 状态机驱动 UI（idle / listening / thinking / speaking / ended 5 种状态）
- 全双工打断机制（用户可随时打断数字人播报）
- AI 原生界面协议（data-\* 语义属性 + JSON-LD 元数据）
- Desktop-First 响应式策略（面试舱为桌面端核心体验）

---

## 三、当前进度

### 3.1 已完成工作

| 阶段 | 任务 | 状态 | 产出物 |
|------|------|------|--------|
| **Web 端基础开发** | Task 10：Web 端功能实现 | ✅ 已完成 | Vite + React 18 + TS 项目骨架、22 个 shadcn/ui 组件、7 个路由、AuthContext、API 服务层、7 个业务页面、数字人动画、4 个 Playwright 测试规格（34 个用例 100% 通过）、8 个组件 README |
| **设计规范文档** | UI/UX 完整设计系统 | ✅ 已完成 | `spec.md`（设计规范）、`tasks.md`（19 个任务清单）、`checklist.md`（验收清单） |
| **AI 原生界面协议** | 机器可解析 UI 设计 | ✅ 已完成 | `ai-native-ui-protocol.md`（AI 原生界面协议实施指南） |

### 3.2 未完成工作

**代码实现阶段**（尚未开始）：

- 阶段 1：重构 index.css 设计 Token 系统（Task 1）
- 阶段 2：全局布局与导航适配（Task 2/3/4）
- 阶段 3：面试舱核心重构（Task 5/6/7/8）— **最高优先级**
- 阶段 4：其他页面暗蓝主题适配（Task 9-14）
- 阶段 5：AI 原生语义层（Task 15/16）
- 阶段 6：响应式与可访问性（Task 17/18）
- 阶段 7：最终验证（Task 19）

---

## 四、正在处理的文件与模块

### 4.1 设计规范文档（已完成，作为开发真源）

```
.trae/specs/ui-ux-complete-design-system/
├── spec.md                      # 设计规范（What）— 暗蓝调设计 Token、品牌视觉、页面界面模型、AI 原生协议
├── tasks.md                     # 任务清单（When）— 19 个任务，分 7 个阶段
├── checklist.md                 # 验收清单（Check）— 13 大类验收项
└── ai-native-ui-protocol.md     # AI 原生界面协议（How AI reads it）— data-* 属性、JSON-LD、状态机联动
```

### 4.2 核心代码文件（待重构）

**设计 Token 重构**：

- `apps/web/src/index.css` — 替换浅色 Token 为暗蓝调色彩系统

**全局布局重构**：

- `apps/web/src/layouts/RootLayout.tsx` — 暗蓝调全局背景
- `apps/web/src/layouts/SiteHeader.tsx` — 暗蓝调导航栏
- `apps/web/src/layouts/SiteFooter.tsx` — 暗蓝调页脚

**面试舱核心重构**（最高优先级）：

- `apps/web/src/pages/InterviewPage.tsx` — 状态机控制器
- `apps/web/src/components/interview/InterviewRoom.tsx` — 三层分区布局
- `apps/web/src/components/interview/DigitalHuman.tsx` — 状态机绑定（5 种状态）
- `apps/web/src/components/interview/digital-human-config.ts` — 状态动效参数

**其他页面适配**：

- `apps/web/src/pages/LoginPage.tsx` / `RegisterPage.tsx`
- `apps/web/src/pages/PositionsPage.tsx`
- `apps/web/src/pages/ResumePage.tsx`
- `apps/web/src/pages/HistoryPage.tsx` / `HistoryDetailPage.tsx`
- `apps/web/src/pages/NotFoundPage.tsx`

### 4.3 参考文档

```
项目根目录/
├── AGENTS.md                    # 全局协作指南（技术决策记录、目录结构、角色职责）
├── 数字人参考.md                 # 伪 2D 数字人面试官原型设计参考（全双工打断、界面布局、状态机）
└── .trae/rules/constitution.md  # Agent 宪法（7 条基本原则、10 条禁止性原则、验收标准）
```

---

## 五、下一步任务

按 `tasks.md` 顺序执行：

### 阶段 1：设计 Token 与主题重构（串行）

- **Task 1**：重构 `index.css` 设计 Token 系统
  - 替换浅色 Token 为暗蓝调（`--bg-deep: #0A192F`, `--bg-surface: #112240` 等）
  - 新增 5 种状态语义色（idle-cyan / listening-green / thinking-amber / speaking-pink / ended-gray）
  - 新增 3 种压力等级色（low-green / mid-amber / high-red）
  - 更新 Tailwind v4 主题映射
  - **验收**：`pnpm build` 成功，所有新 Token 可用

### 阶段 2：全局布局与导航适配（可并行）

- **Task 2**：重构 RootLayout 暗蓝调全局布局
- **Task 3**：重构 SiteHeader 暗蓝调导航
- **Task 4**：重构 SiteFooter 暗蓝调页脚

### 阶段 3：面试舱核心重构（最高优先级，内部有依赖）

- **Task 8**：新增面试舱控制面板组件（先执行）
- **Task 5**：重构 InterviewRoom 三层分区布局（依赖 Task 8）
- **Task 6/7**：重构 DigitalHuman 状态机绑定 + InterviewPage 状态机控制器（可并行，依赖 Task 5）

### 阶段 4-7：其他页面适配、AI 语义层、响应式、验证

详见 `tasks.md`

**执行顺序**：Task 1 → Task 2/3/4（并行）→ Task 8 → Task 5 → Task 6/7（并行）→ Task 9-14（并行）→ Task 15/16（并行）→ Task 17/18（并行）→ Task 19

---

## 六、必须遵守的 Agent 宪法与真源文档

### 6.1 Agent 宪法（constitution.md）— 最高行为准则

**7 条基本原则**：

1. **契约优先**：先定义 `docs/openapi.yaml`，再编写实现
2. **设计优先**：先完成 spec.md 的 Requirement 和 Scenario，再开发
3. **架构优先**：技术决策必须在 AGENTS.md 登记，不得与已有决策冲突
4. **零预算硬约束**：禁止引入任何需付费的第三方服务
5. **可验证交付**：所有产出物必须有可量化的验收标准
6. **文档即代码**：文档与代码同步版本管理，保持一致性
7. **最小可行闭环**：MVP 必须聚焦可端到端演示的完整功能闭环

**10 条禁止性原则**：

| 编号 | 禁止行为 |
|------|---------|
| P-01 | 禁止引入视频流数字人方案（HeyGen/D-ID/WebRTC） |
| P-02 | 禁止引入短信验证码服务 |
| P-03 | 禁止将后端拆分为微服务 |
| P-04 | 禁止引入独立网关层（API Gateway/Nginx） |
| P-05 | 禁止引入 Redis/Milvus/OSS 等外部中间件 |
| P-06 | 禁止引入 PDF/Word 简历文件解析（MVP 手动录入） |
| P-07 | 禁止在代码中打印用户敏感数据 |
| P-08 | 禁止存储用户原始录音文件（仅存储 ASR 文本） |
| P-09 | 禁止直接提交到 main 分支（通过 feature 分支 + PR） |
| P-10 | 禁止在未定义 API 契约的情况下编写前后端代码 |

### 6.2 真源文档（开发依据）

| 文档 | 路径 | 用途 |
|------|------|------|
| **Agent 宪法** | `.trae/rules/constitution.md` | 最高行为准则，不可违反 |
| **全局协作指南** | `AGENTS.md` | 技术决策记录、目录结构、角色职责 |
| **设计规范** | `.trae/specs/ui-ux-complete-design-system/spec.md` | UI 设计真源（What） |
| **AI 原生协议** | `.trae/specs/ui-ux-complete-design-system/ai-native-ui-protocol.md` | 机器可解析协议（How AI reads it） |
| **任务清单** | `.trae/specs/ui-ux-complete-design-system/tasks.md` | 开发任务（When） |
| **验收清单** | `.trae/specs/ui-ux-complete-design-system/checklist.md` | 验收标准（Check） |
| **数字人参考** | `数字人参考.md` | 伪 2D 数字人原型设计参考 |
| **API 契约** | `docs/openapi.yaml` | 前后端接口契约（唯一事实来源） |

---

## 七、验收标准

### 7.1 前端 Agent 验收标准（constitution.md §2.2.2）

| 编号 | 验收项 | 通过标准 | 验证方式 |
|------|--------|---------|---------|
| F-01 | 代码规范 | `pnpm lint` 零 error | 自动化检查 |
| F-02 | 核心流程 | E2E 测试覆盖核心业务流程且通过 | 自动化测试 |
| F-03 | 组件文档 | 每个组件目录含 README（使用示例 + API 说明） | 手动审查 |
| F-04 | API 调用一致性 | 所有前端请求与 `docs/openapi.yaml` 定义一致 | 契约测试 |

### 7.2 设计 Token 系统验收（checklist.md §一）

- [ ] 主背景色 `--bg-deep: #0A192F` 已定义
- [ ] 5 种状态语义色 Token 已定义（idle / listening / thinking / speaking / ended）
- [ ] 3 种压力等级色 Token 已定义（low / mid / high）
- [ ] 所有 CSS 变量已映射到 Tailwind v4 主题
- [ ] `pnpm build` 编译成功，无 Token 相关错误

### 7.3 面试舱页面验收（checklist.md §3.1-3.3）

- [ ] 采用三层分区布局：顶部控制栏 + 左右主体 + 底部信息栏
- [ ] 左侧主视觉区：9:16 数字人容器 + 状态指示器（颜色 + 文字 + 图标三重标识）
- [ ] 右侧控制面板：岗位切换矩阵 + 压力等级三档 + 当前题目显示 + 回答输入区
- [ ] 底部信息栏：轮次 / 总轮次 + 考核维度 + 答题速率 + 波形动画
- [ ] 5 种状态视觉区分清晰，切换过渡时长 200ms
- [ ] 状态切换时 UI 联动正确（控制面板灰度、底部栏内容、波形动画）
- [ ] 全双工打断逻辑正确

### 7.4 AI 原生界面协议验收（checklist.md §四）

- [ ] 面试舱页面关键元素已添加 `data-role` 属性
- [ ] 面试舱页面已添加 `data-state` 属性
- [ ] `index.html` 中已注入 JSON-LD `<script type="application/ld+json">`
- [ ] JSON-LD 包含布局类型、色彩方案、状态机定义

### 7.5 响应式与可访问性验收（checklist.md §七-八）

- [ ] desktop（>=1024px）：面试舱三层分区完整展示（37.5:62.5）
- [ ] tablet（768-1023px）：面试舱上下堆叠
- [ ] mobile（<768px）：面试舱简化单栏（隐藏波形 / 压力滑块）
- [ ] WCAG 2.1 AA 合规：暗蓝背景上浅灰白文本对比度 >= 7:1
- [ ] 状态指示器 = 颜色 + 文字 + 图标三重标识
- [ ] 键盘导航正常，ARIA 标签完整

### 7.6 最终验收（checklist.md §十二）

- [ ] `pnpm lint` 零 error
- [ ] `pnpm build` 编译成功
- [ ] `npx playwright test` E2E 测试全部通过
- [ ] 浏览器手动验证所有页面暗蓝调视觉一致性

---

## 八、关键设计决策

| 决策项 | 选择 | 原因 |
|--------|------|------|
| 主色调 | 暗蓝 `#0A192F` | 参考 InterviewGo 高科技舱体风格，营造沉浸感 |
| 强调色 | 天蓝 `#38BDF8` + 靛蓝 `#818CF8` | 与暗蓝底形成高对比，科技感强 |
| 布局比例 | 37.5:62.5 | 参考 InterviewGo 9:16 数字人 + 控制面板 |
| 响应式策略 | Desktop-First | 面试舱核心体验在桌面端 |
| AI 语义层 | data-\* + JSON-LD | 为后续 AI 自动化测试 / 视觉理解铺路 |
| 压力滑块 | 三档选择（温和 / 普通 / 高压） | 降低 UI 复杂度 |

---

## 九、工作启动指令

在新窗口中，使用以下指令启动工作：

```text
请阅读以下真源文档，开始执行 UI 设计重构任务：

1. 真源文档（必读）：
   - .trae/rules/constitution.md（Agent 宪法）
   - AGENTS.md（全局协作指南）
   - .trae/specs/ui-ux-complete-design-system/spec.md（设计规范）
   - .trae/specs/ui-ux-complete-design-system/ai-native-ui-protocol.md（AI 原生协议）
   - .trae/specs/ui-ux-complete-design-system/tasks.md（任务清单）
   - .trae/specs/ui-ux-complete-design-system/checklist.md（验收清单）
   - 数字人参考.md（原型设计参考）

2. 执行顺序：
   - 从 Task 1 开始（重构 index.css 设计 Token 系统）
   - 严格按 tasks.md 的阶段顺序和依赖关系执行
   - 每完成一个 Task，立即更新 checklist.md 对应验收项

3. 验收标准：
   - 每个 Task 完成后必须通过对应验收标准
   - 最终验收：pnpm lint 零 error、pnpm build 成功、E2E 测试通过

4. 禁止行为：
   - 不得违反 constitution.md 的 10 条禁止性原则
   - 不得跳过设计文档直接编码
   - 不得引入付费第三方服务

请确认已阅读所有真源文档，然后开始执行 Task 1。
```

---

## 十、备注

- 本项目为学生教学实践项目，零预算
- 优先使用开源 / 本地替代方案
- 所有技术决策必须满足免费层额度要求
- 禁止用于生产或商业环境
