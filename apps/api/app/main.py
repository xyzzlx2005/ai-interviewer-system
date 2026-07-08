"""FastAPI 应用入口"""

import shutil
from contextlib import asynccontextmanager
from pathlib import Path

from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from fastapi.staticfiles import StaticFiles

from app.core.config import settings
from app.core.database import async_session, close_db, init_db
from app.core.exceptions import ERROR_MESSAGES, AppException, ErrorCode
from app.core.logging import logger, setup_logger
from app.core.middleware import add_middlewares
from app.routers import auth, career, content, industry, interview, resume, tts
from app.routers.admin import (
    admin_admins_router,
    admin_auth_router,
    admin_content_router,
    admin_dashboard_router,
    admin_interviews_router,
    admin_logs_router,
    admin_profile_router,
    admin_question_bank_router,
    admin_settings_router,
    admin_user_logs_router,
    admin_users_router,
)
from app.seed.admin_seed import seed_admin
from app.services.content_service import QuestionBankCache
from app.services.vector_service import VectorService


@asynccontextmanager
async def lifespan(app: FastAPI):
    """应用生命周期管理"""
    # 启动时
    setup_logger()
    logger.info(f"正在启动 {settings.APP_NAME} v{settings.APP_VERSION}")

    # 1. 初始化数据库（建表）
    await init_db()
    logger.info("数据库初始化完成")

    # 1.5 初始化管理员账号（幂等：已存在则跳过）
    async with async_session() as db:
        admin = await seed_admin(db)
        if admin:
            logger.info(f"管理员账号就绪: {admin.username}")

    # 2. 加载题库到内存（降级兜底缓存）
    async with async_session() as db:
        await QuestionBankCache.load_from_db(db)

    # 3. 构建 FAISS 向量索引（RAG 简历上下文检索）
    async with async_session() as db:
        await VectorService.build_index_from_db(db)

    # 4. 清空 temp/audio/ 目录（TTS 音频文件，运行时重新生成）
    audio_dir = Path(settings.TTS_OUTPUT_DIR)
    if audio_dir.exists():
        shutil.rmtree(audio_dir)
    audio_dir.mkdir(parents=True, exist_ok=True)
    logger.info(f"已清空 TTS 音频目录: {audio_dir}")

    yield

    # 关闭时
    logger.info("正在关闭应用...")
    await close_db()
    logger.info("数据库连接已关闭")


def create_app() -> FastAPI:
    """创建 FastAPI 应用"""
    app = FastAPI(
        title=settings.APP_NAME,
        version=settings.APP_VERSION,
        description="零预算学生实践项目 - AI 模拟面试训练平台",
        lifespan=lifespan,
    )

    # 添加中间件
    add_middlewares(app)

    # 注册全局异常处理器
    _register_exception_handlers(app)

    # 注册路由
    app.include_router(auth.router)
    app.include_router(content.router)
    app.include_router(resume.router)
    app.include_router(interview.router)
    app.include_router(tts.router)
    app.include_router(career.router)
    app.include_router(industry.router)

    # 运营后台路由
    app.include_router(admin_auth_router)
    app.include_router(admin_dashboard_router)
    app.include_router(admin_users_router)
    app.include_router(admin_logs_router)
    app.include_router(admin_user_logs_router)
    app.include_router(admin_content_router)
    app.include_router(admin_interviews_router)
    app.include_router(admin_question_bank_router)
    app.include_router(admin_settings_router)
    app.include_router(admin_admins_router)
    app.include_router(admin_profile_router)

    # 挂载静态文件目录（TTS 音频文件访问）
    # 路径：/temp/audio/{filename}.mp3
    audio_dir = Path(settings.TTS_OUTPUT_DIR).parent  # ./temp
    audio_dir.mkdir(parents=True, exist_ok=True)
    app.mount("/temp", StaticFiles(directory=str(audio_dir)), name="temp")

    # 健康检查
    @app.get("/health")
    async def health_check():
        return {"status": "ok", "version": settings.APP_VERSION}

    return app


def _register_exception_handlers(app: FastAPI):
    """注册全局异常处理器

    统一错误响应格式：{"error_code": "...", "message": "...", "details": {...}}
    """

    @app.exception_handler(AppException)
    async def handle_app_exception(request: Request, exc: AppException):
        """处理业务异常（Service 层抛出的 AppException）"""
        logger.warning(
            f"业务异常: {exc.error_code.value} - {exc.message} | "
            f"path={request.url.path}"
        )
        return JSONResponse(
            status_code=exc.http_status,
            content=exc.to_dict(),
        )

    @app.exception_handler(RequestValidationError)
    async def handle_validation_error(request: Request, exc: RequestValidationError):
        """处理 Pydantic 请求参数校验错误

        将 FastAPI 默认的 422 转换为 400 + PARAM_002 错误码
        """
        errors = exc.errors()
        # 提取第一个错误的字段名
        field = None
        if errors:
            loc = errors[0].get("loc", [])
            if len(loc) > 1:
                field = str(loc[-1])

        details = {"field": field, "errors": errors} if field else {"errors": errors}
        return JSONResponse(
            status_code=400,
            content={
                "error_code": ErrorCode.PARAM_002.value,
                "message": ERROR_MESSAGES[ErrorCode.PARAM_002],
                "details": details,
            },
        )

    @app.exception_handler(Exception)
    async def handle_unexpected_exception(request: Request, exc: Exception):
        """处理未捕获的异常（兜底）"""
        logger.error(
            f"未捕获异常: {type(exc).__name__} - {exc} | path={request.url.path}",
            exc_info=True,
        )
        return JSONResponse(
            status_code=500,
            content={
                "error_code": ErrorCode.SERVER_001.value,
                "message": ERROR_MESSAGES[ErrorCode.SERVER_001],
            },
        )


app = create_app()
