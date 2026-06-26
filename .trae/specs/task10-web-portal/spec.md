# Task 10: 用户门户 Web 端 Spec

## Why

后端 Task 1-8 已完成，需要提供 Web 端用户界面以完成 MVP 端到端闭环。用户通过 Web 门户完成注册登录、简历录入、模拟面试、查看面试记录等核心流程，验证后端 API 契约的完整性和可用性。

## What Changes

- 新增 `apps/web/` 目录，搭建 React 18 + TypeScript + Vite 项目
- 集成 shadcn/ui 组件库（基于 Radix UI + Tailwind CSS）
- 实现 5 个核心页面：登录/注册、简历录入、岗位选择、模拟面试、面试记录
- 实现全局状态管理（JWT Token 存储与自动刷新）
- 实现数字人面试官动画（AnalyserNode 频谱驱动唇部缩放）
- 集成 React Router v6 路由系统
- 配置 ESLint + Prettier 代码规范

## Impact

- **Affected specs**: Task 1-8 后端 API 契约（需严格遵循 `docs/openapi.yaml`）
- **Affected code**: 
  - 新增 `apps/web/` 整个前端项目
  - 不影响后端代码（前后端完全解耦）
  - 可能需要微调 `docs/openapi.yaml`（如发现契约缺陷）

## ADDED Requirements

### Requirement: 项目骨架与路由系统

系统 SHALL 提供基于 React 18 + TypeScript + Vite 的项目骨架，包含完整的路由系统和全局布局。

#### Scenario: 用户访问首页未登录

- **GIVEN** 用户首次访问 Web 门户，本地无 JWT Token
- **WHEN** 用户访问任意受保护页面（如 `/resume`、`/interview`）
- **THEN** 系统自动重定向到 `/login` 页面
- **AND** 登录成功后跳转回原目标页面

#### Scenario: 用户访问首页已登录

- **GIVEN** 用户已登录，本地存储有效 JWT Token
- **WHEN** 用户访问根路径 `/`
- **THEN** 系统重定向到 `/positions`（岗位选择页面）

---

### Requirement: 用户名密码注册登录

系统 SHALL 提供用户名+密码注册和登录功能，严格遵循 `docs/openapi.yaml` 中 `/api/auth/register` 和 `/api/auth/login` 契约。

#### Scenario: 用户注册成功

- **GIVEN** 用户在注册页面
- **WHEN** 用户输入用户名（3-20 字符）、密码（≥6 位）、昵称（可选），点击注册
- **THEN** 系统调用 `POST /api/auth/register`
- **AND** 注册成功后自动登录，跳转至 `/positions`
- **AND** 本地存储 JWT Token（localStorage）

#### Scenario: 用户名已存在

- **GIVEN** 用户在注册页面
- **WHEN** 用户输入已存在的用户名，点击注册
- **THEN** 系统返回 400 + `PARAM_004` 错误码
- **AND** 页面显示"用户名已存在"提示

#### Scenario: 用户登录成功

- **GIVEN** 用户在登录页面
- **WHEN** 用户输入正确的用户名和密码，点击登录
- **THEN** 系统调用 `POST /api/auth/login`
- **AND** 登录成功后跳转至 `/positions`
- **AND** 本地存储 JWT Token

#### Scenario: 登录失败（密码错误）

- **GIVEN** 用户在登录页面
- **WHEN** 用户输入错误的密码，点击登录
- **THEN** 系统返回 401 + `AUTH_004` 错误码
- **AND** 页面显示"用户名或密码错误"提示

#### Scenario: JWT Token 自动续期

- **GIVEN** 用户已登录，JWT Token 剩余有效期 < 3 天
- **WHEN** 用户发起任意 API 请求
- **THEN** 后端响应头包含 `X-New-Token`
- **AND** 前端自动更新本地存储的 Token
- **AND** 用户无感知，不中断当前操作

---

### Requirement: 简历手动录入

系统 SHALL 提供简历手动录入页面，包含三个多行文本框（教育背景、项目经历、技能特长），严格遵循 `docs/openapi.yaml` 中 `/api/resume` 契约。

#### Scenario: 首次录入简历

- **GIVEN** 用户已登录，未录入过简历
- **WHEN** 用户访问 `/resume` 页面
- **THEN** 系统调用 `GET /api/resume`，返回 404 + `NOT_FOUND_002`
- **AND** 页面显示空表单，引导用户录入

#### Scenario: 提交简历成功

- **GIVEN** 用户在简历录入页面
- **WHEN** 用户填写教育背景、项目经历、技能特长（必填），获奖情况（可选），点击保存
- **THEN** 系统调用 `PUT /api/resume`
- **AND** 保存成功后显示"保存成功"提示
- **AND** 后端异步触发 FAISS 向量索引更新

#### Scenario: 更新已有简历

- **GIVEN** 用户已登录，已录入过简历
- **WHEN** 用户访问 `/resume` 页面
- **THEN** 系统调用 `GET /api/resume`，返回简历数据
- **AND** 页面回显已有简历内容
- **AND** 用户修改后点击保存，调用 `PUT /api/resume`（upsert 语义）

#### Scenario: 必填字段为空

- **GIVEN** 用户在简历录入页面
- **WHEN** 用户未填写教育背景/项目经历/技能特长，点击保存
- **THEN** 前端表单校验失败，显示"此字段为必填项"提示
- **AND** 不发起 API 请求

---

### Requirement: 岗位选择与面试创建

系统 SHALL 提供岗位列表浏览和面试创建功能，严格遵循 `docs/openapi.yaml` 中 `/api/positions` 和 `/api/interview/sessions` 契约。

#### Scenario: 浏览岗位列表

- **GIVEN** 用户已登录，已录入简历
- **WHEN** 用户访问 `/positions` 页面
- **THEN** 系统调用 `GET /api/positions`
- **AND** 页面显示岗位卡片列表（技术/产品/运营/市场/设计等）
- **AND** 每个卡片显示岗位名称、分类、图标

#### Scenario: 按分类筛选岗位

- **GIVEN** 用户在岗位列表页面
- **WHEN** 用户点击分类标签（如"技术"）
- **THEN** 系统调用 `GET /api/positions?category=技术`
- **AND** 页面仅显示技术类岗位

#### Scenario: 创建面试会话

- **GIVEN** 用户在岗位列表页面
- **WHEN** 用户点击某个岗位的"开始面试"按钮
- **THEN** 系统调用 `POST /api/interview/sessions`（传入 `position_id`）
- **AND** 创建成功后跳转至 `/interview/{session_id}`
- **AND** 页面显示第一道题目 + 数字人面试官动画

---

### Requirement: 模拟面试交互

系统 SHALL 提供模拟面试交互页面，包含题目展示、文字回答、数字人动画、评分反馈，严格遵循 `docs/openapi.yaml` 中 `/api/interview/next_question` 和 `/api/interview/sessions/{id}/end` 契约。

#### Scenario: 展示第一道题目

- **GIVEN** 用户刚创建面试会话
- **WHEN** 用户进入面试页面
- **THEN** 页面显示题目文本 + 数字人头像
- **AND** 自动调用 `POST /api/tts/generate` 生成语音
- **AND** 播放语音时数字人头像唇部缩放动画（AnalyserNode 频谱驱动）
- **AND** 语音播放完毕数字人恢复静止状态

#### Scenario: 提交回答并获取下一题

- **GIVEN** 用户在面试页面，当前题目已展示
- **WHEN** 用户在文本框输入回答，点击"提交"
- **THEN** 系统调用 `POST /api/interview/next_question`
- **AND** 页面显示当前得分 + 下一道题目
- **AND** 自动播放下一题语音 + 数字人动画

#### Scenario: DeepSeek 降级（内存题库兜底）

- **GIVEN** 用户在面试页面
- **WHEN** DeepSeek API 超时（>5s）或不可用
- **THEN** 后端从内存题库随机抽题，返回 `source: "fallback"`
- **AND** 前端正常展示题目，无追问
- **AND** 页面不显示错误提示（降级对用户透明）

#### Scenario: 用户主动结束面试

- **GIVEN** 用户在面试页面
- **WHEN** 用户点击"结束面试"按钮
- **THEN** 系统弹出确认对话框
- **AND** 用户确认后调用 `POST /api/interview/sessions/{id}/end`
- **AND** 页面显示最终得分 + 维度评分 + AI 反馈
- **AND** 提供"查看对话回放"按钮

#### Scenario: 题目用完自动结束

- **GIVEN** 用户在面试页面
- **WHEN** 达到最大题数上限（默认 8 题，含追问）
- **THEN** 后端返回 `is_finished: true`
- **AND** 前端自动调用 `POST /api/interview/sessions/{id}/end`
- **AND** 页面显示最终评分与反馈

---

### Requirement: 面试记录与回放

系统 SHALL 提供面试记录列表和详情回放功能，严格遵循 `docs/openapi.yaml` 中 `/api/interview/sessions` 和 `/api/interview/sessions/{id}` 契约。

#### Scenario: 查看面试记录列表

- **GIVEN** 用户已登录
- **WHEN** 用户访问 `/history` 页面
- **THEN** 系统调用 `GET /api/interview/sessions`
- **AND** 页面显示面试记录列表（岗位名称、状态、得分、时间）
- **AND** 支持按状态筛选（进行中/已结束）

#### Scenario: 查看面试详情与对话回放

- **GIVEN** 用户在面试记录列表页面
- **WHEN** 用户点击某条记录
- **THEN** 系统调用 `GET /api/interview/sessions/{id}`
- **AND** 页面显示面试详情（岗位、得分、反馈、维度评分）
- **AND** 显示完整对话日志（题目 + 回答 + 单题得分）

---

### Requirement: 数字人面试官动画

系统 SHALL 提供伪 2D 数字人面试官动画，使用静态头像 + Edge TTS + Web AnalyserNode 频谱驱动唇部缩放。

#### Scenario: 语音播放时唇部动画

- **GIVEN** 用户在面试页面，数字人头像已加载
- **WHEN** TTS 语音开始播放
- **THEN** 系统使用 Web Audio API 的 AnalyserNode 分析音频频谱
- **AND** 根据 RMS 音量值动态缩放头像唇部区域（scaleY: 1.0 → 1.2）
- **AND** 动画流畅，无明显卡顿

#### Scenario: 语音播放完毕恢复静止

- **GIVEN** 数字人头像正在播放语音动画
- **WHEN** 语音播放完毕
- **THEN** 数字人头像唇部恢复静止状态（scaleY: 1.0）
- **AND** 头像显示"思考"状态（可选：轻微晃动或眨眼）

#### Scenario: TTS 降级（无语音）

- **GIVEN** 用户在面试页面
- **WHEN** Edge TTS 不可用，后端返回 `audio_url: ""`
- **THEN** 前端仅显示题目文本，不播放语音
- **AND** 数字人头像保持静止状态
- **AND** 页面不显示错误提示（降级对用户透明）

---

### Requirement: 全局状态管理与错误处理

系统 SHALL 提供全局状态管理（JWT Token、用户信息）和统一错误处理机制。

#### Scenario: JWT Token 存储与读取

- **GIVEN** 用户登录成功
- **WHEN** 系统将 JWT Token 存储到 localStorage
- **THEN** 后续所有 API 请求自动在 `Authorization` 头携带 `Bearer <token>`
- **AND** Token 过期时自动清除本地存储，重定向到 `/login`

#### Scenario: API 请求统一错误处理

- **GIVEN** 用户发起 API 请求
- **WHEN** 后端返回 4xx/5xx 错误
- **THEN** 前端统一拦截错误
- **AND** 根据 `error_code` 显示对应中文提示（如 `AUTH_004` → "用户名或密码错误"）
- **AND** 401 错误自动重定向到 `/login`
- **AND** 500 错误显示"服务器繁忙，请稍后重试"

#### Scenario: 网络异常处理

- **GIVEN** 用户发起 API 请求
- **WHEN** 网络断开或后端不可达
- **THEN** 前端显示"网络连接失败，请检查网络"提示
- **AND** 提供"重试"按钮

---

## MODIFIED Requirements

无（Task 10 为新增功能，不修改已有需求）

## REMOVED Requirements

无（Task 10 为新增功能，不删除已有需求）

---

## 前端局部设计

### 1. 整体布局结构

系统采用经典的三区域布局：

```
┌─────────────────────────────────────┐
│  Header (固定顶部导航栏)             │
│  - Logo + 项目名称                   │
│  - 导航菜单（岗位/简历/面试/记录）    │
│  - 用户信息 + 登出按钮               │
├─────────────────────────────────────┤
│                                     │
│  Main (主内容区)                     │
│  - 根据路由渲染对应页面组件           │
│  - 响应式宽度（max-width: 1280px）   │
│                                     │
├─────────────────────────────────────┤
│  Footer (页脚)                       │
│  - 版权信息                          │
│  - 项目链接                          │
└─────────────────────────────────────┘
```

**布局组件**：
- `Header`: 使用 shadcn/ui 的 `NavigationMenu` + `Avatar` + `DropdownMenu`
- `Main`: 使用 `Container` 容器（自定义组件，max-width: 1280px）
- `Footer`: 简单的 `footer` 标签 + Tailwind 样式

---

### 2. 色彩系统

基于 shadcn/ui 默认主题，使用 CSS 变量实现主题切换能力：

```css
:root {
  /* 主色调 - 蓝色系 */
  --primary: 222.2 47.4% 11.2%;        /* 深蓝 #1e293b */
  --primary-foreground: 210 40% 98%;   /* 白色文字 */
  
  /* 次色调 - 浅灰 */
  --secondary: 210 40% 96.1%;          /* 浅灰 #f1f5f9 */
  --secondary-foreground: 222.2 47.4% 11.2%;
  
  /* 强调色 - 紫色 */
  --accent: 262 83% 58%;               /* 紫色 #7c3aed */
  --accent-foreground: 210 40% 98%;
  
  /* 破坏色 - 红色 */
  --destructive: 0 84.2% 60.2%;        /* 红色 #ef4444 */
  --destructive-foreground: 210 40% 98%;
  
  /* 中性色 */
  --background: 0 0% 100%;             /* 白色背景 */
  --foreground: 222.2 84% 4.9%;        /* 深色文字 */
  --muted: 210 40% 96.1%;              /* 浅灰背景 */
  --muted-foreground: 215.4 16.3% 46.9%;
  
  /* 边框 */
  --border: 214.3 31.8% 91.4%;
  --input: 214.3 31.8% 91.4%;
  
  /* 卡片 */
  --card: 0 0% 100%;
  --card-foreground: 222.2 84% 4.9%;
  
  /* 圆角 */
  --radius: 0.5rem;
}
```

**色彩使用规范**：
- 主按钮、链接：`primary`
- 次要按钮、背景：`secondary`
- 强调元素（数字人动画高亮）：`accent`
- 错误提示、删除按钮：`destructive`
- 卡片背景：`card`
- 边框分隔线：`border`

---

### 3. 排版规范

**字体系统**：
```css
font-family:
  "Inter",
  -apple-system,
  BlinkMacSystemFont,
  "Segoe UI",
  Roboto,
  "Helvetica Neue",
  Arial,
  sans-serif;
```

**字号层级**（Tailwind 默认）：
- 页面标题：`text-3xl` (30px) / `font-bold`
- 卡片标题：`text-xl` (20px) / `font-semibold`
- 正文：`text-base` (16px) / `font-normal`
- 辅助文字：`text-sm` (14px) / `text-muted-foreground`
- 标签：`text-xs` (12px) / `uppercase` / `tracking-wide`

**行高与间距**：
- 标题行高：`leading-tight` (1.25)
- 正文行高：`leading-relaxed` (1.625)
- 段落间距：`mb-4` (16px)
- 卡片内边距：`p-6` (24px)

---

### 4. 主要交互组件

#### 4.1 表单组件

**登录/注册表单**：
```tsx
<Card>
  <CardHeader>
    <CardTitle>登录</CardTitle>
  </CardHeader>
  <CardContent>
    <form>
      <div className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="username">用户名</Label>
          <Input id="username" type="text" placeholder="请输入用户名" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="password">密码</Label>
          <Input id="password" type="password" />
        </div>
        <Button type="submit" className="w-full">登录</Button>
      </div>
    </form>
  </CardContent>
</Card>
```

**简历录入表单**：
```tsx
<form className="space-y-6">
  <div className="space-y-2">
    <Label>教育背景</Label>
    <Textarea 
      placeholder="请输入教育经历..." 
      rows={6}
    />
  </div>
  <div className="space-y-2">
    <Label>项目经历</Label>
    <Textarea 
      placeholder="请输入项目经历..." 
      rows={6}
    />
  </div>
  <div className="space-y-2">
    <Label>技能特长</Label>
    <Textarea 
      placeholder="请输入技能特长..." 
      rows={6}
    />
  </div>
  <Button type="submit">保存简历</Button>
</form>
```

#### 4.2 岗位卡片组件

```tsx
<Card className="hover:shadow-lg transition-shadow">
  <CardContent className="pt-6">
    <div className="flex items-center gap-4">
      <Avatar className="h-12 w-12">
        <AvatarImage src="/icons/tech.svg" />
        <AvatarFallback>技</AvatarFallback>
      </Avatar>
      <div className="flex-1">
        <h3 className="font-semibold">前端开发工程师</h3>
        <p className="text-sm text-muted-foreground">技术类</p>
      </div>
    </div>
    <Button className="w-full mt-4" variant="outline">
      开始面试
    </Button>
  </CardContent>
</Card>
```

#### 4.3 面试房间组件

```tsx
<div className="grid grid-cols-2 gap-8">
  {/* 左侧：数字人面试官 */}
  <div className="flex flex-col items-center">
    <DigitalHuman 
      audioUrl={currentQuestion.audio_url}
      status={interviewStatus}
    />
    <div className="mt-4 text-center">
      <h3 className="font-semibold">面试官</h3>
      <p className="text-sm text-muted-foreground">
        {interviewStatus === 'speaking' ? '正在提问...' : '等待回答'}
      </p>
    </div>
  </div>

  {/* 右侧：题目与回答 */}
  <div className="space-y-6">
    <Card>
      <CardContent className="pt-6">
        <div className="space-y-4">
          <div className="flex items-center gap-2">
            <Badge variant="outline">第 {questionIndex + 1} 题</Badge>
            {isFollowUp && <Badge variant="secondary">追问</Badge>}
          </div>
          <p className="text-lg">{currentQuestion.question_text}</p>
        </div>
      </CardContent>
    </Card>

    <div className="space-y-2">
      <Label>你的回答</Label>
      <Textarea 
        placeholder="请输入你的回答..." 
        rows={8}
        value={answer}
        onChange={(e) => setAnswer(e.target.value)}
      />
      <div className="flex gap-2">
        <Button onClick={handleSubmit}>提交回答</Button>
        <Button variant="outline" onClick={handleEndInterview}>
          结束面试
        </Button>
      </div>
    </div>
  </div>
</div>
```

#### 4.4 面试记录列表

```tsx
<div className="space-y-4">
  <Tabs defaultValue="all">
    <TabsList>
      <TabsTrigger value="all">全部</TabsTrigger>
      <TabsTrigger value="ongoing">进行中</TabsTrigger>
      <TabsTrigger value="finished">已结束</TabsTrigger>
    </TabsList>
  </Tabs>

  <div className="space-y-3">
    {sessions.map(session => (
      <Card key={session.id} className="hover:shadow-md transition-shadow">
        <CardContent className="pt-6">
          <div className="flex items-center justify-between">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <h3 className="font-semibold">{session.position_name}</h3>
                <Badge variant={session.status === 'finished' ? 'default' : 'secondary'}>
                  {session.status === 'finished' ? '已结束' : '进行中'}
                </Badge>
              </div>
              <p className="text-sm text-muted-foreground">
                {formatDate(session.created_at)}
              </p>
            </div>
            <div className="text-right">
              {session.status === 'finished' && (
                <>
                  <p className="text-2xl font-bold text-primary">
                    {session.total_score}
                  </p>
                  <p className="text-xs text-muted-foreground">总分</p>
                </>
              )}
            </div>
          </div>
          <div className="mt-4">
            <Button variant="outline" asChild>
              <Link to={`/history/${session.id}`}>查看详情</Link>
            </Button>
          </div>
        </CardContent>
      </Card>
    ))}
  </div>
</div>
```

---

### 5. 响应式设计表现

**断点策略**（Tailwind 默认）：
- `sm`: 640px（手机横屏）
- `md`: 768px（平板）
- `lg`: 1024px（小屏笔记本）
- `xl`: 1280px（桌面显示器）

**各页面响应式布局**：

**登录/注册页面**：
```tsx
<div className="min-h-screen flex items-center justify-center px-4">
  <Card className="w-full max-w-md">
    {/* 表单内容 */}
  </Card>
</div>
```
- 移动端：卡片宽度 100%，最大 448px
- 桌面端：居中显示，左右留白

**岗位选择页面**：
```tsx
<div className="container mx-auto px-4 py-8">
  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
    {/* 岗位卡片 */}
  </div>
</div>
```
- 移动端：单列布局
- 平板（md）：双列布局
- 桌面（lg）：三列布局

**面试房间页面**：
```tsx
<div className="container mx-auto px-4 py-8">
  <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
    {/* 左侧：数字人 */}
    {/* 右侧：题目与回答 */}
  </div>
</div>
```
- 移动端：上下堆叠（数字人在上，题目在下）
- 桌面（lg）：左右并排

**面试记录页面**：
```tsx
<div className="container mx-auto px-4 py-8">
  <div className="max-w-4xl mx-auto">
    {/* 记录列表 */}
  </div>
</div>
```
- 移动端：全宽显示
- 桌面端：最大宽度 896px，居中

---

### 6. 动画效果实现方式

#### 6.1 CSS Transitions（简单交互）

**按钮悬停**：
```css
.button {
  transition: all 0.2s ease;
}
.button:hover {
  transform: translateY(-2px);
  box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);
}
```

**卡片悬停**：
```css
.card {
  transition: box-shadow 0.3s ease;
}
.card:hover {
  box-shadow: 0 10px 15px rgba(0, 0, 0, 0.1);
}
```

**页面切换**：
```tsx
<div className="animate-in fade-in duration-300">
  {/* 页面内容 */}
</div>
```

#### 6.2 Web Audio API（数字人动画）

**音频频谱分析**：
```typescript
const audioContext = new AudioContext();
const analyser = audioContext.createAnalyser();
analyser.fftSize = 256;

const audio = new Audio(audioUrl);
const source = audioContext.createMediaElementSource(audio);
source.connect(analyser);
analyser.connect(audioContext.destination);

const dataArray = new Uint8Array(analyser.frequencyBinCount);

function animate() {
  analyser.getByteFrequencyData(dataArray);
  
  // 计算 RMS 音量
  let sum = 0;
  for (let i = 0; i < dataArray.length; i++) {
    sum += dataArray[i] * dataArray[i];
  }
  const rms = Math.sqrt(sum / dataArray.length);
  
  // 映射到缩放比例 (0.8 - 1.2)
  const scale = 0.8 + (rms / 255) * 0.4;
  
  // 应用到数字人头像
  setMouthScale(scale);
  
  if (audio.paused) {
    setMouthScale(1.0); // 恢复静止
  } else {
    requestAnimationFrame(animate);
  }
}

audio.play();
animate();
```

**数字人头像动画**：
```tsx
<div 
  className="relative w-64 h-64"
  style={{
    transform: `scaleY(${mouthScale})`,
    transition: 'transform 0.05s ease-out'
  }}
>
  <img src="/avatar/interviewer.png" alt="面试官" />
</div>
```

#### 6.3 Framer Motion（复杂动画，可选）

如需更复杂的动画（如页面过渡、列表项进出），可引入 Framer Motion：

```tsx
import { motion } from 'framer-motion';

<motion.div
  initial={{ opacity: 0, y: 20 }}
  animate={{ opacity: 1, y: 0 }}
  exit={{ opacity: 0, y: -20 }}
  transition={{ duration: 0.3 }}
>
  {/* 内容 */}
</motion.div>
```

**注意**：MVP 阶段优先使用 CSS Transitions，Framer Motion 作为可选增强。

---

### 7. 特殊 UI 元素

#### 7.1 数字人面试官头像

**素材要求**：
- 格式：PNG（透明背景）
- 尺寸：512x512px 或更大
- 内容：半身像，正面或 3/4 侧面
- 风格：专业、友好、现代

**状态切换**：
```typescript
type InterviewStatus = 'idle' | 'speaking' | 'thinking';

const statusConfig = {
  idle: {
    scale: 1.0,
    opacity: 1.0,
    filter: 'none'
  },
  speaking: {
    scale: mouthScale, // 动态计算
    opacity: 1.0,
    filter: 'none'
  },
  thinking: {
    scale: 1.0,
    opacity: 0.8,
    filter: 'grayscale(20%)'
  }
};
```

#### 7.2 加载骨架屏

**岗位列表骨架屏**：
```tsx
<div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
  {[1, 2, 3, 4, 5, 6].map(i => (
    <Card key={i}>
      <CardContent className="pt-6">
        <div className="flex items-center gap-4">
          <Skeleton className="h-12 w-12 rounded-full" />
          <div className="space-y-2">
            <Skeleton className="h-4 w-[200px]" />
            <Skeleton className="h-3 w-[150px]" />
          </div>
        </div>
        <Skeleton className="h-10 w-full mt-4" />
      </CardContent>
    </Card>
  ))}
</div>
```

#### 7.3 Toast 提示

**成功提示**：
```tsx
import { toast } from 'sonner';

toast.success('简历保存成功');
```

**错误提示**：
```tsx
toast.error('用户名或密码错误');
```

**加载提示**：
```tsx
const toastId = toast.loading('正在提交...');
await submitAnswer();
toast.success('提交成功', { id: toastId });
```

#### 7.4 确认对话框

**结束面试确认**：
```tsx
<AlertDialog>
  <AlertDialogTrigger asChild>
    <Button variant="outline">结束面试</Button>
  </AlertDialogTrigger>
  <AlertDialogContent>
    <AlertDialogHeader>
      <AlertDialogTitle>确认结束面试？</AlertDialogTitle>
      <AlertDialogDescription>
        结束后将无法继续答题，系统将生成最终评分。
      </AlertDialogDescription>
    </AlertDialogHeader>
    <AlertDialogFooter>
      <AlertDialogCancel>取消</AlertDialogCancel>
      <AlertDialogAction onClick={handleEndInterview}>
        确认结束
      </AlertDialogAction>
    </AlertDialogFooter>
  </AlertDialogContent>
</AlertDialog>
```

---

### 8. 功能模块划分

| 模块 | 页面 | 核心组件 | shadcn/ui 组件 |
|------|------|---------|---------------|
| 认证模块 | /login, /register | LoginForm, RegisterForm | Card, Input, Button, Label |
| 简历模块 | /resume | ResumeForm | Card, Textarea, Button, Label |
| 岗位模块 | /positions | PositionList, PositionCard | Card, Avatar, Button, Badge |
| 面试模块 | /interview/:id | InterviewRoom, DigitalHuman | Card, Textarea, Button, Badge, AlertDialog |
| 记录模块 | /history, /history/:id | SessionList, SessionDetail | Card, Badge, Button, Tabs, Separator |
| 布局模块 | 全局 | Header, Footer | NavigationMenu, Avatar, DropdownMenu |

---

## 技术约束与取舍

### 技术栈选择

| 技术 | 版本 | 选择理由 |
|------|------|---------|
| React | 18+ | 生态成熟，组件库丰富 |
| TypeScript | 5+ | 类型安全，减少低级 bug |
| Vite | 5+ | 开发体验好，构建速度快 |
| shadcn/ui | latest | 基于 Radix UI + Tailwind，可定制性强 |
| React Router | v6 | 声明式路由，嵌套路由支持好 |
| Tailwind CSS | 3+ | 原子化 CSS，开发效率高 |
| ESLint + Prettier | latest | 代码规范统一 |

### 不做的事项（MVP 简化）

- ❌ 不做服务端渲染（SSR）— 学生项目无需 SEO
- ❌ 不做国际化（i18n）— MVP 仅中文
- ❌ 不做主题切换（暗色/亮色）— MVP 单一主题
- ❌ 不做复杂状态管理（Redux/Zustand）— React Context 足够
- ❌ 不做单元测试覆盖率要求 — MVP 聚焦 E2E 测试

### 关键取舍

| 取舍项 | 选择 | 放弃 | 理由 |
|--------|------|------|------|
| UI 组件库 | shadcn/ui（Radix + Tailwind） | Ant Design / Material UI | shadcn 可定制性强，代码可控 |
| 状态管理 | React Context + localStorage | Redux / Zustand | MVP 状态简单，无需复杂方案 |
| 路由 | React Router v6 | Next.js / Remix | 学生项目无需 SSR |
| HTTP 客户端 | axios | fetch / ky | axios 拦截器方便处理 Token 续期 |
| 表单校验 | react-hook-form + zod | Formik | react-hook-form 性能更好 |

---

## 依赖关系

- Task 10 depends on Task 4（认证模块）
- Task 10 depends on Task 7（面试核心引擎）
- Task 10 depends on Task 8（TTS 集成）

---

## 验收标准（宪法 §2.2.2）

| 编号 | 验收项 | 通过标准 | 验证方式 |
|------|--------|---------|---------|
| F-01 | 代码规范 | `pnpm lint` 零 error | 自动化检查 |
| F-02 | 核心流程 | E2E 测试覆盖核心业务流程且通过 | 自动化测试 |
| F-03 | 组件文档 | 每个组件目录含 README（使用示例 + API 说明） | 手动审查 |
| F-04 | API 调用一致性 | 所有前端请求与 `docs/openapi.yaml` 定义一致 | 契约测试 |

---

## 附录：页面路由设计

```
/login              # 登录页面
/register           # 注册页面
/positions          # 岗位选择页面
/resume             # 简历录入页面
/interview/:id      # 模拟面试页面
/history            # 面试记录列表
/history/:id        # 面试详情与回放
```

---

## 附录：组件目录结构

```
apps/web/
├── src/
│   ├── components/
│   │   ├── ui/              # shadcn/ui 基础组件
│   │   ├── layout/          # 布局组件（Header、Sidebar）
│   │   ├── auth/            # 认证相关组件（LoginForm、RegisterForm）
│   │   ├── resume/          # 简历相关组件（ResumeForm）
│   │   ├── interview/       # 面试相关组件（InterviewRoom、DigitalHuman）
│   │   └── history/         # 历史记录组件（SessionList、SessionDetail）
│   ├── pages/               # 页面组件（对应路由）
│   ├── hooks/               # 自定义 Hooks（useAuth、useInterview）
│   ├── services/            # API 服务层（axios 封装）
│   ├── stores/              # 状态管理（React Context）
│   ├── utils/               # 工具函数（Token 处理、错误码映射）
│   └── types/               # TypeScript 类型定义
├── public/                  # 静态资源（数字人头像图片）
└── README.md                # 项目说明
```
