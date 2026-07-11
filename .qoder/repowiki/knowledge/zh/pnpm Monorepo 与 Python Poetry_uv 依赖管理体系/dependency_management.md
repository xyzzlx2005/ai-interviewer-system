## 1. 核心体系概述
本项目采用 **Monorepo（单体仓库）** 架构，通过 **pnpm Workspaces** 统一管理前端多端应用（Web、Admin、Miniapp），后端 API 服务则独立使用 **Python `pyproject.toml`** 进行依赖管理。这种混合管理模式确保了前后端技术栈的解耦，同时在前端内部实现了高效的依赖共享与版本一致性。

## 2. 前端依赖管理 (pnpm)
### 2.1 Workspace 编排
- **根目录配置**：`package.json` 定义了全局脚本（如 `dev:web`, `dev:api`）和开发工具链（Husky, Prettier）。
- **工作区定义**：`pnpm-workspace.yaml` 将 `apps/*` 下的所有子项目纳入统一工作区。
- **依赖提升与隔离**：利用 pnpm 的硬链接机制，避免 `node_modules` 冗余，同时通过 `overrides` 字段在根目录强制统一关键依赖版本（如 `webpack: 5.82.0`），防止依赖冲突。

### 2.2 子应用依赖策略
- **Web 端 (`apps/web`)**：基于 React 19 + Vite 8，引入 `tailwindcss`、`echarts`、`zod` 等现代化 UI 与状态管理库。
- **管理后台 (`apps/admin`)**：与 Web 端共享大部分 UI 基础库（如 `lucide-react`, `sonner`），但精简了测试与 E2E 相关依赖。
- **微信小程序 (`apps/wechat`)**：采用原生小程序开发模式，不通过 npm 管理核心逻辑，依赖微信开发者工具进行构建，无 `package.json`。

## 3. 后端依赖管理 (Python)
### 3.1 声明式配置
- **配置文件**：`apps/api/pyproject.toml` 是后端唯一的依赖声明源。
- **核心框架**：采用 `FastAPI` 作为 Web 框架，配合 `Uvicorn` 运行。
- **数据与 AI**：集成 `SQLAlchemy` (ORM)、`Alembic` (迁移)、`OpenAI` (LLM)、`Faiss-cpu` (向量检索) 以及 `Edge-TTS`。
- **环境隔离**：要求 Python >= 3.11，建议通过虚拟环境（venv/conda）或现代工具（如 uv/poetry）安装 `pyproject.toml` 中定义的依赖。

## 4. 锁文件与版本控制
- **前端锁文件**：根目录 `pnpm-lock.yaml` (lockfileVersion: '9.0') 记录了所有前端子项目的精确依赖树，确保 CI/CD 与本地开发环境的一致性。
- **后端锁文件**：当前仓库未提交 `requirements.txt` 或 `poetry.lock`，依赖版本以 `pyproject.toml` 中的语义化版本范围（如 `>=0.109.0`）为准，部署时需根据实际安装结果固化版本。

## 5. 开发者规范
1. **前端新增依赖**：必须在对应的子应用目录下执行 `pnpm add <pkg>`，严禁手动修改 `package.json`。
2. **后端新增依赖**：在 `apps/api/pyproject.toml` 的 `dependencies` 列表中声明，并同步更新开发环境。
3. **版本对齐**：若多个前端应用需要共享同一库（如 `axios`），应确保其主版本号一致，利用 pnpm 的 deduplication 特性优化存储。
4. **小程序依赖**：微信小程序端不使用 npm 包管理业务逻辑，第三方组件需通过微信开发者工具的“构建 npm”功能处理。