### 1. 核心系统与架构
本系统采用**契约优先（Contract-First）**的错误处理体系，通过 `openapi.yaml` 定义统一的错误码规范，并在后端（FastAPI）、Web端（React）和微信小程序端实现高度一致的异常捕获、归一化与展示逻辑。

*   **后端（Python/FastAPI）**：基于自定义 `AppException` 和全局异常处理器，实现业务逻辑与 HTTP 响应解耦。Service 层仅抛出领域异常，由中间件/处理器统一转换为标准 JSON 响应。
*   **前端（TypeScript/React）**：通过 Axios 拦截器将 HTTP 错误归一化为 `ApiError` 对象，并利用 `errorCodes.ts` 映射表将技术错误码翻译为用户友好的中文提示。
*   **小程序（JavaScript）**：采用拦截器模式（Interceptor Pattern）在 `request.js` 中集中处理 Token 续期、401 自动登出及通用错误弹窗。

### 2. 关键文件与职责

| 模块 | 关键文件 | 职责描述 |
| :--- | :--- | :--- |
| **后端核心** | `apps/api/app/core/exceptions.py` | 定义 `ErrorCode` 枚举（6大类23个）、`AppException` 基类及便捷工厂函数。 |
| **后端入口** | `apps/api/app/main.py` | 注册全局异常处理器（`handle_app_exception`, `handle_validation_error`）。 |
| **后端中间件** | `apps/api/app/core/middleware.py` | 实现限流中间件（返回 `RATE_LIMIT_001`）及请求日志脱敏记录。 |
| **Web API层** | `apps/web/src/services/api.ts` | Axios 实例配置、滑动 Token 续期检测、错误归一化（`normalizeError`）及离线重试逻辑。 |
| **Web 类型定义** | `apps/web/src/types/errors.ts` | 定义 `ErrorResponse` 接口及 `ERROR_CODES` 常量数组，确保前后端契约一致。 |
| **Web 映射逻辑** | `apps/web/src/lib/errorCodes.ts` | 维护 `ERROR_CODE_MESSAGES` 映射表，提供 `getErrorMessage` 兜底策略。 |
| **Web UI边界** | `apps/web/src/components/ui/error-boundary.tsx` | React 全局错误边界，捕获渲染期异常并显示降级 UI。 |
| **小程序封装** | `apps/wechat/utils/request.js` | 封装 `wx.request`，实现请求/响应拦截器、自动重试及 401/500 统一处理。 |

### 3. 架构约定与设计决策

#### 3.1 错误码规范（Backend-Design §8.6）
*   **格式**：`{CATEGORY}_{3位数字}`，例如 `AUTH_004`。
*   **分类**：
    *   `PARAM_0xx`: 参数错误 (400)
    *   `AUTH_0xx`: 认证/授权错误 (401/403)
    *   `NOT_FOUND_0xx`: 资源不存在 (404)
    *   `BUSINESS_0xx`: 业务逻辑冲突 (400/409)
    *   `RATE_LIMIT_001`: 限流 (429)
    *   `SERVER_0xx` / `ASR_0xx`: 服务端/第三方服务故障 (500/503)
*   **响应结构**：所有错误响应必须遵循 `{"error_code": "...", "message": "...", "details": {...}}` 格式。

#### 3.2 分层异常传播（后端）
*   **Service 层**：禁止直接操作 `HTTPException` 或 `Response`。应通过 `raise AppException(ErrorCode.XXX)` 抛出业务异常。
*   **Router 层**：正常处理成功响应，无需编写 `try-except` 块捕获 `AppException`。
*   **全局处理器**：在 `main.py` 中统一捕获 `AppException`，根据 `ERROR_HTTP_STATUS` 映射表设置 HTTP 状态码并返回 JSON。

#### 3.3 前端错误归一化与脱敏
*   **ApiError 类**：Web 端所有 API 调用失败均抛出 `ApiError`，包含 `status`、`code`、`message` 和 `isUnauthorized` 标志。
*   **滑动续期**：响应拦截器检测 `x-new-token` 头，自动更新本地存储并触发 `auth:token-refresh` 事件，实现无感登录续期。
*   **日志脱敏**：拦截器仅记录错误码和状态码，严禁打印 Token、密码或完整请求体（符合宪法 P-07）。

### 4. 开发者规则与最佳实践

1.  **新增错误码**：必须同时在 `apps/api/app/core/exceptions.py`（后端定义）和 `apps/web/src/lib/errorCodes.ts`（前端映射）中注册，保持 `openapi.yaml` 契约同步。
2.  **业务异常抛出**：在 Service 层使用工厂函数（如 `not_found_user()`）代替直接构造 `AppException`，提高代码可读性。
3.  **前端错误提示**：UI 层应调用 `getErrorMessage(error.code, error.message)` 获取提示文案，避免硬编码中文提示。
4.  **离线与重试**：Web 端 GET 请求默认启用指数退避重试（1s/2s/4s），非幂等请求（POST/PUT）不自动重试。离线时请求会进入 `failedQueue` 等待网络恢复。
5.  **小程序 401 处理**：小程序拦截器在收到 401 时会清除本地 `token` 并跳转登录页，业务层无需重复处理会话失效逻辑。