## 1. 系统概述
本项目采用**分层配置策略**，针对不同端（后端 API、Web 前端、管理后台、微信小程序）使用不同的配置管理模式。核心原则是：**敏感信息与环境变量隔离在后端，前端通过构建时代理或运行时全局对象获取基础连接信息。**

## 2. 后端配置体系 (FastAPI + Pydantic Settings)
后端是配置管理的核心，负责加载所有环境变量并对外提供服务。

- **核心工具**: `pydantic-settings` (`BaseSettings`)。
- **配置文件**: 
  - `apps/api/.env.example`: 定义了所有必需的环境变量模板，包括数据库、JWT、AI 服务（DeepSeek, TTS, ASR）、CORS 等。
  - `apps/api/app/core/config.py`: 定义 `Settings` 类，自动从 `.env` 文件或系统环境变量中读取配置。支持默认值回退。
- **关键配置项**:
  - **数据库**: `DATABASE_URL` (默认 SQLite `dev.db`，生产可切换 PostgreSQL)。
  - **AI 服务**: `DEEPSEEK_API_KEY`, `TTS_PROVIDER` (edge/baidu), `BAIDU_ASR_API_KEY` 等。
  - **安全**: `SECRET_KEY` (JWT 签名), `ADMIN_PASSWORD_HASH` (运维后台固定账号)。
  - **功能开关**: `DEEPSEEK_MOCK_FAILURE`, `TTS_MOCK_FAILURE` 用于降级测试。
- **加载时机**: 应用启动时 (`app/main.py`) 实例化 `settings` 单例，并在生命周期 `lifespan` 中执行依赖配置的初始化任务（如清空 TTS 音频目录、构建向量索引）。

## 3. 前端配置体系 (Vite + 代理)
前端（Web 和管理后台）不直接管理敏感配置，而是通过构建工具和运行时存储进行轻量级配置。

- **开发环境**: 
  - `apps/web/vite.config.ts` 和 `apps/admin/vite.config.ts`: 通过 `server.proxy` 将 `/api` 请求代理到本地后端 (`http://127.0.0.1:8000`)，解决跨域问题并隐藏后端真实地址。
- **运行时配置**:
  - **认证状态**: 使用 `localStorage` 持久化 Token 和用户信息 (`apps/web/src/lib/auth.ts`, `apps/admin/src/lib/auth.ts`)。
  - **API 地址**: 在开发环境下通过相对路径 `/api` 访问；在生产环境中通常由 Nginx 或部署平台处理反向代理。

## 4. 微信小程序配置
小程序端采用全局对象 `globalData` 结合本地存储进行管理。

- **配置文件**: `apps/wechat/app.js`。
- **机制**: 
  - `globalData.baseURL`: 硬编码或动态设置的后端 API 地址（开发环境为 `http://localhost:8000/api`）。
  - `storageManager`: 封装 `wx.getStorageSync/setStorageSync`，用于持久化 Token 和用户信息。

## 5. 基础设施与编排配置
- **Monorepo 管理**: `pnpm-workspace.yaml` 定义 `apps/*` 为工作区包，统一依赖管理。
- **容器化**: `docker-compose.yml` 仅定义了 PostgreSQL 数据库服务，后端 API 目前主要通过本地 `uvicorn` 启动，未完全容器化编排。
- **依赖管理**: 
  - 后端: `apps/api/pyproject.toml` (Poetry/uv 风格)。
  - 前端: `package.json` + `pnpm-lock.yaml`。

## 6. 开发者规范
1. **环境变量管理**: 新增后端配置必须在 `apps/api/.env.example` 中添加示例，并在 `apps/api/app/core/config.py` 的 `Settings` 类中定义字段。
2. **敏感信息**: 严禁将 `.env` 文件提交至版本控制系统。生产环境必须修改 `SECRET_KEY` 和 `ADMIN_PASSWORD_HASH`。
3. **前端代理**: 若后端端口变更，需同步更新 `vite.config.ts` 中的 `proxy.target`。
4. **配置校验**: 利用 Pydantic 的类型校验能力，确保启动时配置格式正确（如 `CORS_ORIGINS` 需为合法 JSON 数组字符串或列表）。
