"""应用配置"""


from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    """应用配置"""

    # 应用基础配置
    APP_NAME: str = "AI模拟面试官与职业规划系统"
    APP_VERSION: str = "0.1.0"
    DEBUG: bool = False
    API_PREFIX: str = "/api"

    # 服务器配置
    HOST: str = "0.0.0.0"
    PORT: int = 8000

    # 数据库配置
    DATABASE_URL: str = "sqlite+aiosqlite:///./dev.db"
    DATABASE_POOL_SIZE: int = 5
    DATABASE_MAX_OVERFLOW: int = 10

    # JWT 配置
    SECRET_KEY: str = "your-secret-key-change-in-production"
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_DAYS: int = 7
    # 滑动窗口续期阈值：剩余有效期 < 此天数时自动续期
    TOKEN_RENEW_THRESHOLD_DAYS: int = 3

    # 微信小程序配置
    WECHAT_APPID: str | None = None
    WECHAT_SECRET: str | None = None

    # DeepSeek 配置
    DEEPSEEK_API_KEY: str | None = None
    DEEPSEEK_BASE_URL: str = "https://api.deepseek.com"
    DEEPSEEK_TIMEOUT: int = 5
    # 降级测试开关：设为 true 时模拟 DeepSeek 失败
    DEEPSEEK_MOCK_FAILURE: bool = False

    # Edge TTS 配置
    TTS_VOICE: str = "zh-CN-XiaoxiaoNeural"
    TTS_OUTPUT_DIR: str = "./temp/audio"
    # 降级测试开关：设为 true 时模拟 TTS 失败
    TTS_MOCK_FAILURE: bool = False

    # 运维后台固定账号（不存数据库，走 .env 配置）
    ADMIN_USERNAME: str | None = None
    ADMIN_PASSWORD_HASH: str | None = None

    # CORS 配置
    CORS_ORIGINS: list[str] = [
        "http://localhost:5173",  # Web 开发环境
        "http://localhost:5174",  # Admin 开发环境
    ]

    # 限流配置
    RATE_LIMIT_PER_MINUTE: int = 60

    class Config:
        env_file = ".env"
        case_sensitive = True


settings = Settings()
