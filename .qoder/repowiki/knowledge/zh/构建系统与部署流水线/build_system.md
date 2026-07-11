## 1. 系统概览
本项目采用 **Monorepo** 架构，通过 `pnpm workspaces` 统一管理前端（Web、Admin）与后端（API）的依赖与脚本。构建体系结合了现代前端工具链（Vite, TypeScript）与 Python 生态（FastAPI, Alembic），并通过 Docker 和 CI/CD 实现自动化交付。

## 2. 核心构建工具
- **包管理器**: `pnpm` (v8+)。根目录 `package.json` 定义了跨应用的快捷指令，如 `dev:web` 和 `dev:api`。
- **前端构建**: 
  - **Web/Admin**: 使用 `Vite` + `TypeScript`。构建流程为 `tsc -b && vite build`。
  - **代码质量**: 集成 `ESLint` (linting), `Prettier` (formatting) 和 `Husky` (pre-commit hooks)。
- **后端构建**: 
  - **依赖管理**: 使用 `pyproject.toml` 定义 Python 依赖，通过 `pip install -e .` 进行可编辑安装。
  - **数据库迁移**: 使用 `Alembic` 管理数据库 schema 变更。
  - **代码规范**: 使用 `Ruff` 进行极速 Linting 和格式化。

## 3. 容器化与部署
- **Docker**: 
  - `apps/api/Dockerfile` 基于 `python:3.11-slim`，包含系统级依赖（gcc）和应用级依赖的安装。
  - `entrypoint.sh` 负责在容器启动时自动执行种子数据导入（幂等操作）并启动 Uvicorn 服务。
- **基础设施编排**: 
  - `docker-compose.yml` 用于本地开发环境，主要提供 PostgreSQL 16 数据库服务。
- **云平台部署**: 
  - `render.yaml` 定义了 Render 平台的部署配置，将 `apps/api` 作为 Docker 服务发布，并管理环境变量（如 `DATABASE_URL`, `SECRET_KEY`）。

## 4. CI/CD 流水线
- **GitHub Actions**: `.github/workflows/ci.yml` 定义了基础的持续集成流程：
  - **Backend Lint**: 在 Ubuntu 环境下安装 Python 3.11 和 Ruff，对 `apps/api/` 进行静态检查。
  - **Frontend Lint**: 安装 pnpm 和依赖，分别对 `web` 和 `admin` 应用执行 lint 检查。

## 5. 开发者规范
- **本地开发**: 
  - 前端：运行 `pnpm dev:web` 或 `pnpm dev:admin`。
  - 后端：进入 `apps/api` 目录，建议创建虚拟环境后运行 `uvicorn app.main:app --reload`。
- **提交前检查**: 项目启用了 `husky` 和 `lint-staged`，提交代码时会自动对暂存区文件执行 Prettier 格式化。
- **测试**: 
  - 前端使用 `Vitest` (单元测试) 和 `Playwright` (E2E 测试)。
  - 后端使用 `pytest` 进行单元测试。