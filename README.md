# AI模拟面试官与职业规划系统

零预算学生实践项目 - AI 模拟面试训练平台

## 技术栈

- **后端**: FastAPI + SQLAlchemy + Alembic
- **前端**: React (用户门户 + 运维后台) + 微信小程序原生
- **AI**: DeepSeek API + Edge TTS + FAISS
- **数据库**: SQLite (开发) / PostgreSQL (生产)
- **部署**: Render 免费层 + Supabase

## 项目结构

```
AI模拟面试官与职业规划系统/
├── apps/
│   ├── api/          # FastAPI 后端（单体应用）
│   ├── web/          # 用户门户 Web（React）
│   ├── admin/        # 运维管理后台（React）
│   ├── wechat/       # 微信小程序（原生）
│   └── ai/           # AI 服务脚本
├── docs/             # 设计文档与 API 契约
│   └── openapi.yaml  # OpenAPI 3.0+ 契约
└── AGENTS.md         # 智能体协作指南
```

## 快速开始

### 后端启动

```bash
cd apps/api
pip install -e .
uvicorn app.main:app --reload
```

### Web端启动

```bash
cd apps/web ;
 pnpm dev
```

### 管理员界面启动

```bash
cd apps/admin
pnpm install   # 第一次运行需要安装依赖
pnpm dev
```

访问 http://localhost:8000/docs 查看 API 文档

### 数据库迁移

```bash
cd apps/api
alembic upgrade head
```

## 核心文档

- [AGENTS.md](./AGENTS.md) - 智能体角色职责与协作规范
- [立项规划与功能清单.md](./立项规划与功能清单.md) - 项目规划基线
- [docs/openapi.yaml](./docs/openapi.yaml) - API 契约文档
- [.trae/rules/constitution.md](./.trae/rules/constitution.md) - Agent 宪法

## 开发规范

- 遵循 Agent 宪法（契约优先、设计优先、架构优先）
- 后端代码使用 `ruff` 格式化
- 前端代码使用 `pnpm lint` 检查
- Git 分支策略：main + feature/xxx

## 禁止事项

- ❌ 视频流数字人（使用伪 2D 方案）
- ❌ 短信验证码（使用微信授权/邮箱密码）
- ❌ 微服务拆分（使用 FastAPI 单体应用）
- ❌ Redis/Milvus/OSS（使用进程内缓存/FAISS/本地文件）
- ❌ 文件解析（使用手动录入）
