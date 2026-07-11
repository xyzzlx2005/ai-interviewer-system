### 1. 核心系统与框架
该项目的日志系统主要存在于 **Python 后端服务** (`apps/api`) 中，采用 Python 标准库 `logging` 模块实现。前端应用（Web、Admin、Miniapp）目前未发现统一的日志采集或上报框架，主要依赖浏览器控制台或简单的错误边界处理。

- **框架**: Python `logging`
- **模式**: 集中式配置 + 中间件自动记录 + 业务层手动打点
- **输出目标**: 标准输出 (`sys.stdout`)，适配容器化环境（如 Docker/K8s）的日志收集器。

### 2. 关键文件与职责
- **`apps/api/app/core/logging.py`**: 日志系统的核心配置文件。定义了 `setup_logger()` 函数，负责初始化全局日志格式、级别以及抑制第三方库噪音。
- **`apps/api/app/core/middleware.py`**: 包含 `RequestLoggingMiddleware`，自动拦截所有 HTTP 请求，记录请求路径、方法、状态码及处理耗时。
- **`apps/api/app/main.py`**: 应用入口，在生命周期启动时调用 `setup_logger()`，并在异常处理器中使用 `logger` 记录业务警告和未捕获错误。
- **`apps/api/app/services/ai_service.py`**: 在 AI 服务（DeepSeek 调用）中广泛使用日志记录熔断器状态、API 调用成功/失败及降级逻辑。

### 3. 架构约定与设计决策
- **日志格式**: 统一采用 `%(asctime)s | %(levelname)s | %(name)s | %(message)s` 格式，便于通过正则解析时间、级别、模块名和消息。
- **动态日志级别**: 根据 `settings.DEBUG` 环境变量自动切换：
  - `DEBUG=True`: 开启 `DEBUG` 级别，用于开发调试。
  - `DEBUG=False`: 仅开启 `INFO` 及以上级别，减少生产环境噪音。
- **第三方库降噪**: 显式将 `uvicorn`, `sqlalchemy`, `httpx` 等高频输出库的级别设为 `WARNING`，避免底层框架日志淹没业务日志。
- **请求链路追踪**: 通过中间件实现“请求开始”与“请求完成”的成对日志，并附带 `process_time`（秒），为性能监控提供基础数据。

### 4. 开发者规范
- **获取 Logger**: 在各模块顶部使用 `logger = logging.getLogger(__name__)` 获取实例，确保日志来源可追溯至具体模块。
- **异常记录**: 
  - 业务预期内的异常（如参数校验失败）使用 `logger.warning`。
  - 未预期的系统级错误使用 `logger.error` 并携带 `exc_info=True` 以打印堆栈跟踪。
- **敏感信息脱敏**: 中间件日志仅记录 `request.url.path` 和 `method`，严禁在日志中直接打印请求体（Body）或包含用户隐私的 Header。
- **AI 服务观测**: 在调用外部 AI 接口时，必须记录熔断器状态变化（OPEN/CLOSED/HALF_OPEN）及 API 响应耗时，以便评估服务稳定性。