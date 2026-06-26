# AI 模拟面试官 · 用户门户 Web 端

AI 模拟面试官与职业规划系统的用户门户 Web 端，提供岗位选择、简历录入、模拟面试、面试记录复盘等核心功能。

> 项目性质：学生教学实践项目，零预算，禁止用于生产或商业环境
> 技术决策真源：`AGENTS.md` §7 技术决策记录

---

## 1. 技术栈

| 类别   | 技术                  | 版本 | 说明                              |
| ------ | --------------------- | ---- | --------------------------------- |
| 框架   | React                 | 19   | 函数组件 + Hooks                  |
| 语言   | TypeScript            | 6    | 严格模式（`strict: true`）        |
| 构建   | Vite                  | 8    | 开发服务器 + 生产构建             |
| 样式   | Tailwind CSS          | 4    | 原子化 CSS + 设计 Token           |
| 组件库 | shadcn/ui             | -    | 基于 Radix / Base UI 的可定制组件 |
| 路由   | React Router          | 6    | 嵌套路由 + 路由守卫               |
| HTTP   | axios                 | 1    | 拦截器 + 统一错误处理             |
| 表单   | react-hook-form + zod | -    | 类型安全的表单校验                |
| Toast  | sonner                | 2    | 轻量 Toast 通知                   |
| 图标   | lucide-react          | -    | SVG 图标库                        |

---

## 2. 快速启动

### 2.1 环境要求

- Node.js ≥ 18
- pnpm ≥ 8（包管理器统一使用 pnpm）
- 后端服务运行在 `http://127.0.0.1:8000`（FastAPI，用于 API 代理）

### 2.2 安装依赖

```bash
pnpm install
```

### 2.3 启动开发服务器

```bash
pnpm dev
```

启动后访问 `http://localhost:5173`。开发服务器自动将 `/api` 请求代理到 `http://127.0.0.1:8000`（见 `vite.config.ts`）。

### 2.4 生产构建

```bash
pnpm build
```

构建产物输出到 `dist/`，类型检查（`tsc -b`）通过后执行 `vite build`。

### 2.5 预览构建产物

```bash
pnpm preview
```

### 2.6 代码规范

```bash
pnpm lint          # ESLint 检查（零 error）
pnpm lint:fix      # ESLint 自动修复
pnpm format        # Prettier 格式化
pnpm format:check  # Prettier 格式检查
```

---

## 3. 目录结构

```text
apps/web/
├── public/
│   └── avatar/
│       └── interviewer.svg        数字人面试官静态头像
├── src/
│   ├── main.tsx                   应用入口
│   ├── App.tsx                    根组件（AuthProvider + Router + AuthEventListener）
│   ├── index.css                  全局样式（Tailwind + 设计 Token）
│   ├── components/                业务组件
│   │   ├── auth/                  认证事件监听器
│   │   ├── history/               面试记录列表 / 详情
│   │   ├── interview/             数字人 / 面试房间 / 结果
│   │   ├── positions/             岗位卡片 / 列表
│   │   ├── resume/                简历表单
│   │   └── ui/                    shadcn/ui 组件 + 自定义状态组件
│   ├── hooks/                     自定义 Hook（use-audio-analyser）
│   ├── layouts/                   全局布局（RootLayout / SiteHeader / SiteFooter）
│   ├── lib/                       工具函数（auth / format / scores / errorCodes / utils）
│   ├── pages/                     页面组件（7 个业务页面 + 404）
│   ├── routes/                    路由配置 + 路由守卫
│   ├── services/                  API 服务层（axios 封装 + 各业务服务）
│   ├── stores/                    全局状态（AuthContext）
│   └── types/                     TypeScript 类型定义（与 openapi.yaml 对齐）
├── vite.config.ts                 Vite 配置（代理 / 别名 / 分包）
├── tsconfig.json                  TypeScript 配置（项目引用）
├── tsconfig.app.json              应用 TS 配置（严格模式）
├── eslint.config.js               ESLint 9 Flat Config
├── .prettierrc                    Prettier 配置
└── package.json
```

---

## 4. 环境变量配置

本项目**无必需环境变量**。API 请求通过 Vite 开发代理转发，前端代码统一使用相对路径 `/api`，与后端部署地址解耦（契约优先：前后端解耦）。

### 4.1 API 代理配置（开发环境）

`vite.config.ts` 中配置代理，将 `/api` 转发到本地 FastAPI 服务：

```ts
server: {
  proxy: {
    '/api': {
      target: 'http://127.0.0.1:8000',
      changeOrigin: true,
    },
  },
}
```

如需修改后端地址，编辑 `vite.config.ts` 的 `proxy.target`。

### 4.2 生产部署

生产环境通过反向代理（如 Render 的静态站点 + 后端服务）将 `/api` 路由到 FastAPI 服务，前端无需感知后端实际地址。

> 宪法原则 A-03：前端不得假设服务端部署在特定 URL，必须通过环境变量 / 代理注入。

---

## 5. 路由结构

| 路径             | 页面         | 布局           | 守卫                  |
| ---------------- | ------------ | -------------- | --------------------- |
| `/login`         | 登录         | 无（全屏表单） | 公开                  |
| `/register`      | 注册         | 无（全屏表单） | 公开                  |
| `/`              | -            | -              | 重定向到 `/positions` |
| `/positions`     | 岗位选择     | RootLayout     | 受保护                |
| `/resume`        | 我的简历     | RootLayout     | 受保护                |
| `/interview/:id` | 模拟面试     | RootLayout     | 受保护                |
| `/history`       | 面试记录列表 | RootLayout     | 受保护                |
| `/history/:id`   | 面试记录详情 | RootLayout     | 受保护                |
| `*`              | 404          | 无             | 公开                  |

未登录用户访问受保护路由，自动重定向到 `/login` 并记录来源路径，登录成功后回跳。

---

## 6. API 契约

所有前端 API 调用严格遵循 `docs/openapi.yaml` 契约（宪法原则 1：契约优先）。服务层位于 `src/services/`：

| 服务模块              | 对应 openapi 标签 | 主要端点                         |
| --------------------- | ----------------- | -------------------------------- |
| `authService.ts`      | auth              | register / login / wx-login / me |
| `resumeService.ts`    | resume            | GET / PUT /api/resume            |
| `positionService.ts`  | content           | positions / questions            |
| `interviewService.ts` | interview         | sessions / next_question / end   |
| `ttsService.ts`       | tts               | generate                         |
| `api.ts`              | -                 | axios 实例 + 拦截器 + 错误归一化 |

---

## 7. 组件文档

每个组件目录包含 README.md（宪法 F-03 验收项）：

| 目录                        | 文档内容                                                    |
| --------------------------- | ----------------------------------------------------------- |
| `src/components/auth/`      | AuthEventListener 认证事件监听器                            |
| `src/components/history/`   | SessionList / SessionDetail 面试记录组件                    |
| `src/components/interview/` | DigitalHuman / InterviewRoom / InterviewResult 面试核心组件 |
| `src/components/positions/` | PositionCard / PositionList 岗位选择组件                    |
| `src/components/resume/`    | ResumeForm 简历录入表单                                     |
| `src/components/ui/`        | EmptyState / ErrorState 自定义状态组件                      |
| `src/layouts/`              | RootLayout / SiteHeader / SiteFooter 布局组件               |
| `src/hooks/`                | useAudioAnalyser 音频频谱分析 Hook                          |

---

## 8. 验收标准（宪法 §2.2.2）

| 编号 | 验收项         | 通过标准                                     |
| ---- | -------------- | -------------------------------------------- |
| F-01 | 代码规范       | `pnpm lint` 零 error                         |
| F-02 | 核心流程       | E2E 测试覆盖核心业务流程且通过               |
| F-03 | 组件文档       | 每个组件目录含 README（使用示例 + API 说明） |
| F-04 | API 调用一致性 | 所有前端请求与 `docs/openapi.yaml` 定义一致  |
