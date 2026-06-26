"""中间件配置"""

import time

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from starlette.middleware.base import BaseHTTPMiddleware
from starlette.requests import Request
from starlette.responses import Response

from app.core.config import settings
from app.core.logging import logger


def add_middlewares(app: FastAPI):
    """添加中间件"""

    # CORS 中间件
    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.CORS_ORIGINS,
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    # 限流中间件（简单内存实现）
    app.add_middleware(RateLimitMiddleware)

    # 日志中间件
    app.add_middleware(RequestLoggingMiddleware)


class RateLimitMiddleware(BaseHTTPMiddleware):
    """简单限流中间件（基于内存，无 Redis）"""

    def __init__(self, app):
        super().__init__(app)
        self.request_counts = {}

    async def dispatch(self, request: Request, call_next):
        # 简单实现：每分钟限制 60 次请求
        client_ip = request.client.host if request.client else "unknown"
        current_time = int(time.time() / 60)  # 按分钟分组

        key = f"{client_ip}:{current_time}"
        count = self.request_counts.get(key, 0)

        if count >= settings.RATE_LIMIT_PER_MINUTE:
            return Response(
                content='{"error_code": "RATE_LIMIT_001", "message": "接口调用频率超限，请稍后再试"}',
                status_code=429,
                media_type="application/json",
            )

        self.request_counts[key] = count + 1

        # 清理过期数据
        if len(self.request_counts) > 1000:
            self.request_counts.clear()

        response = await call_next(request)
        return response


class RequestLoggingMiddleware(BaseHTTPMiddleware):
    """请求日志中间件（脱敏）"""

    async def dispatch(self, request: Request, call_next):
        start_time = time.time()

        # 记录请求信息（脱敏）
        logger.info(f"请求开始: {request.method} {request.url.path}")

        response = await call_next(request)

        process_time = time.time() - start_time
        logger.info(f"请求完成: {request.method} {request.url.path} - {response.status_code} - {process_time:.3f}s")

        return response
