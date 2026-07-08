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
    # 单次调用超时（秒）：spec.md Opt-1 要求 10s，覆盖正常响应 3-5s + 网络抖动余量
    # 前端 InterviewPage.tsx THINKING_TIMEOUT_MS=15s 是第二层保护，本层超时后走题库降级
    DEEPSEEK_TIMEOUT: int = 10
    # 降级测试开关：设为 true 时模拟 DeepSeek 失败
    DEEPSEEK_MOCK_FAILURE: bool = False

    # TTS 语音合成配置
    # 主选：Edge TTS（微软神经网络语音，真人效果，免费）
    # 备选：百度智能云 TTS（Edge不可用时自动降级）
    TTS_PROVIDER: str = "edge"  # edge / baidu
    TTS_OUTPUT_DIR: str = "./temp/audio"
    # 降级测试开关：设为 true 时模拟 TTS 失败
    TTS_MOCK_FAILURE: bool = False

    # 百度 TTS 配置（与 ASR 共用 API Key / Secret Key）
    # 音色：0=度小美(女,清晰自然,推荐), 1=度小宇(男,沉稳), 3=度逍遥(男,磁性), 4=度丫丫(女,活泼)
    BAIDU_TTS_VOICE: int = 0  # 度小美，适合面试官角色
    # 语速：0-15，默认 5，中等语速
    BAIDU_TTS_SPEED: int = 5
    # 音调：0-15，默认 5，中等音调
    BAIDU_TTS_PITCH: int = 5
    # 音量：0-15，默认 5
    BAIDU_TTS_VOLUME: int = 6
    # 端点：默认 0（标准 mp3）
    BAIDU_TTS_AUE: int = 3  # 3=mp3, 4=pcm-16k, 5=pcm-8k, 6=wav

    # Edge TTS 配置（微软神经网络语音，真人效果）
    # 推荐中文语音：
    #   zh-CN-XiaoxiaoNeural  晓晓（女声，自然亲切）
    #   zh-CN-YunxiNeural     云希（男声，沉稳磁性）
    #   zh-CN-YunjianNeural   云健（男声，专业稳重，适合面试官）
    #   zh-CN-XiaoyiNeural    晓伊（女声，活泼灵动）
    #   zh-CN-YunyangNeural   云扬（男声，新闻播报风格）
    EDGE_TTS_VOICE: str = "zh-CN-YunjianNeural"

    # ASR 配置（spec.md Opt-4：百度智能云免费层 5 万次/日）
    # 音频上传上限（字节，默认 5MB）
    ASR_MAX_AUDIO_SIZE: int = 5 * 1024 * 1024
    # 允许的音频 content_type 白名单
    ASR_ALLOWED_CONTENT_TYPES: list[str] = [
        "audio/webm",
        "audio/webm;codecs=opus",
        "audio/wav",
        "audio/x-wav",
        "audio/ogg",
        "audio/ogg;codecs=opus",
        "video/webm",
        "video/webm;codecs=opus",
        "audio/mpeg",
        "audio/mp4",
        "audio/aac",
    ]
    # 百度智能云 ASR 凭据（未配置时降级为 Mock）
    BAIDU_ASR_API_KEY: str | None = None
    BAIDU_ASR_SECRET_KEY: str | None = None
    # 强制 Mock 开关：设为 true 时即使配置了百度凭据也走 Mock（降级测试用）
    # Opt-4 后默认 false，让真实 ASR 启用；未配置凭据时仍自动降级 Mock
    ASR_MOCK_FORCE: bool = False

    # 运维后台固定账号（不存数据库，走 .env 配置）
    ADMIN_USERNAME: str | None = None
    ADMIN_PASSWORD_HASH: str | None = None

    # CORS 配置
    CORS_ORIGINS: list[str] = [
        "http://localhost:5173",  # Web 开发环境
        "http://localhost:5174",  # Admin 开发环境
        "http://localhost:5175",  # Admin 开发环境（备用端口）
        "http://127.0.0.1:5173",
        "http://127.0.0.1:5174",
        "http://127.0.0.1:5175",
    ]

    # 限流配置
    RATE_LIMIT_PER_MINUTE: int = 300

    class Config:
        env_file = ".env"
        case_sensitive = True


settings = Settings()
