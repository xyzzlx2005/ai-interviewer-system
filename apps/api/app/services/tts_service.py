"""TTS 语音合成服务封装

设计依据（backend-design.md §3.4 / §9）：
- 主选：百度智能云 TTS（自然语调、支持语速/音调/音量调节，面试官场景更专业）
- 备选：Edge TTS（免费 Neural 语音，百度不可用时自动降级）
- 音频文件本地存储到 ./temp/audio/，返回相对 URL
- 降级策略：TTS 不可用 / Mock 失败 / 文本超长 → 返回空字符串
- 文件名使用 SHA256 哈希前 16 位（缓存命中、防路径穿越）

百度 TTS API：
- access_token 获取：与 ASR 共用（同一套 API Key / Secret Key）
- 合成接口：POST https://tsn.baidu.com/text2audio
- 支持参数：tex(文本), per(音色), spd(语速), pit(音调), vol(音量), aue(格式)

宪法合规：
- P-05：不引入外部中间件（OSS/Redis），音频存本地
- P-07：日志不输出文本内容（仅输出长度和 URL）
- P-08：不存储用户原始录音（仅生成面试官语音）
- 原则 4：零预算，百度 TTS 免费层 200 次/日（基础版），超出自动降级 Edge TTS
"""

import hashlib
import time
from pathlib import Path

import edge_tts
import httpx

from app.core.config import settings
from app.core.logging import logger

# 文本长度上限（百度 TTS 单次限制约 2000 字，留安全余量）
_MAX_TEXT_LENGTH = 500
# URL 前缀（与 main.py 中 StaticFiles 挂载路径一致）
_URL_PREFIX = "/temp/audio/"

# 百度 TTS 配置
_BAIDU_TTS_URL = "https://tsn.baidu.com/text2audio"
_BAIDU_TOKEN_URL = "https://aip.baidubce.com/oauth/2.0/token"

# access_token 缓存（进程内字典，零预算不引入 Redis — 宪法 P-05）
_token_cache: dict[str, object] = {}
# 缓存安全余量：提前 1 小时过期，避免边界请求失败
_TOKEN_EXPIRY_MARGIN_SECONDS = 3600


class TTSService:
    """TTS 语音合成服务

    模块边界（回答 A-02 五问）：
    1. 职责：将文本转换为语音音频文件，返回可播放 URL，单一职责
    2. 输入：text(str)，来自 Service 层
    3. 输出：音频 URL(str)，降级时返回空字符串
    4. 依赖：app.core.config.settings、app.core.logging.logger、httpx、edge-tts
    5. 失败模式：
       - 百度 TTS 失败 → 自动降级 Edge TTS
       - Edge TTS 也失败 → 返回空字符串（前端纯文本展示）
       - 文本超长 → 截断后合成
    """

    @staticmethod
    async def generate_audio(text: str) -> str:
        """生成 TTS 音频，返回可播放 URL

        降级语义：返回空字符串表示 TTS 不可用，前端仅显示文字。

        Args:
            text: 待合成文本

        Returns:
            音频 URL（如 /temp/audio/abc123.mp3），降级时返回空字符串
        """
        # 1. 降级开关：Mock 失败模式
        if settings.TTS_MOCK_FAILURE:
            logger.debug(f"TTS 降级（Mock 开关）: text_length={len(text) if text else 0}")
            return ""

        # 2. 文本校验：空或超长均降级
        if not text or not text.strip():
            return ""
        if len(text) > _MAX_TEXT_LENGTH:
            logger.warning(f"TTS 降级（文本超长）: length={len(text)}")
            text = text[:_MAX_TEXT_LENGTH]

        # 3. 生成文件名（SHA256 前 16 位，缓存命中 + 防路径穿越）
        filename = _generate_filename(text)
        output_dir = Path(settings.TTS_OUTPUT_DIR)
        output_dir.mkdir(parents=True, exist_ok=True)
        file_path = output_dir / filename

        # 4. 缓存命中：文件已存在直接返回
        if file_path.exists() and file_path.stat().st_size > 0:
            url = f"{_URL_PREFIX}{filename}"
            logger.debug(f"TTS 缓存命中: {url}")
            return url

        # 5. 按配置的 provider 生成，失败自动降级
        providers = []
        if settings.TTS_PROVIDER == "edge":
            providers = ["edge", "baidu"]
        elif settings.TTS_PROVIDER == "baidu":
            providers = ["baidu", "edge"]
        else:
            providers = ["edge", "baidu"]

        for provider in providers:
            try:
                if provider == "baidu":
                    success = await TTSService._baidu_tts(text, file_path)
                else:
                    success = await TTSService._edge_tts(text, file_path)

                if success and file_path.exists() and file_path.stat().st_size > 0:
                    url = f"{_URL_PREFIX}{filename}"
                    logger.info(
                        f"TTS 生成成功 (provider={provider}): "
                        f"{url}, size={file_path.stat().st_size}"
                    )
                    return url
            except Exception as e:
                logger.warning(
                    f"TTS provider={provider} 失败，尝试下一个: "
                    f"error_type={type(e).__name__}, text_length={len(text)}"
                )
                # 清理可能损坏的文件
                if file_path.exists():
                    try:
                        file_path.unlink()
                    except Exception:
                        pass
                continue

        # 所有 provider 都失败 → 降级返回空字符串
        logger.error(
            f"所有 TTS provider 均失败，降级: text_length={len(text)}, "
            f"providers={providers}"
        )
        return ""

    @staticmethod
    async def _baidu_tts(text: str, file_path: Path) -> bool:
        """百度智能云 TTS 合成

        流程：
        1. 获取 access_token（缓存 30 天，与 ASR 共用）
        2. 调用 text2audio API
        3. 保存音频文件

        Returns:
            True 表示成功，False 表示失败（调用方自动降级）
        """
        # 检查百度凭据（与 ASR 共用 API Key / Secret Key）
        if not settings.BAIDU_ASR_API_KEY or not settings.BAIDU_ASR_SECRET_KEY:
            logger.warning("百度 TTS 跳过：未配置 BAIDU_ASR_API_KEY/SECRET_KEY")
            return False

        # 1. 获取 access_token
        try:
            access_token = await TTSService._get_access_token()
        except Exception as e:
            logger.warning(f"百度 TTS 获取 access_token 失败: {type(e).__name__}")
            return False

        # 2. 调用百度 TTS API
        params = {
            "tok": access_token,
            "tex": text,
            "per": settings.BAIDU_TTS_VOICE,  # 音色
            "spd": settings.BAIDU_TTS_SPEED,  # 语速
            "pit": settings.BAIDU_TTS_PITCH,  # 音调
            "vol": settings.BAIDU_TTS_VOLUME,  # 音量
            "aue": settings.BAIDU_TTS_AUE,  # 音频格式
            "cuid": "ai-interviewer-system",
            "lan": "zh",  # 中文
            "ctp": "1",  # 客户端类型，web端=1
        }

        try:
            async with httpx.AsyncClient(timeout=30.0) as client:
                response = await client.post(_BAIDU_TTS_URL, data=params)
        except httpx.HTTPError as e:
            logger.warning(f"百度 TTS API 网络异常: error_type={type(e).__name__}")
            return False

        # 3. 检查响应：成功返回二进制音频，失败返回 JSON 错误
        content_type = response.headers.get("Content-Type", "")
        if "audio" in content_type or "octet-stream" in content_type:
            # 成功：保存音频文件
            with open(file_path, "wb") as f:
                f.write(response.content)
            return True
        else:
            # 失败：解析错误信息
            try:
                err_data = response.json()
                err_msg = err_data.get("err_msg", "unknown")
                err_no = err_data.get("err_no", -1)
                logger.warning(
                    f"百度 TTS API 业务错误: err_no={err_no}, err_msg={err_msg}"
                )
            except ValueError:
                logger.warning(
                    f"百度 TTS API 返回非音频且非 JSON: status={response.status_code}, "
                    f"content_type={content_type}"
                )
            return False

    @staticmethod
    async def _edge_tts(text: str, file_path: Path) -> bool:
        """Edge TTS 合成（降级备选）

        超时保护：15s（asyncio.wait_for），防止 WebSocket 连接微软服务时无限期挂起。
        百度 TTS 已有 30s httpx 超时，Edge TTS 作为备选需独立超时控制。

        Returns:
            True 表示成功，False 表示失败
        """
        import asyncio

        _edge_tts_timeout = 15.0  # Edge TTS 合成超时（秒）

        async def _do_save() -> None:
            voice = settings.EDGE_TTS_VOICE
            communicate = edge_tts.Communicate(text, voice)
            await communicate.save(str(file_path))

        try:
            await asyncio.wait_for(_do_save(), timeout=_edge_tts_timeout)
            return True
        except TimeoutError:
            logger.warning(f"Edge TTS 超时（>{_edge_tts_timeout}s），清理可能损坏的文件")
            if file_path.exists():
                try:
                    file_path.unlink()
                except Exception:
                    pass
            return False
        except Exception as e:
            logger.warning(f"Edge TTS 失败: error_type={type(e).__name__}")
            return False

    @staticmethod
    async def _get_access_token() -> str:
        """获取百度 access_token（带缓存，与 ASR 共用）

        缓存策略（零预算，进程内字典 — 宪法 P-05）：
        - access_token 有效期 30 天，提前 1 小时过期（边界安全）
        - 进程重启后重新获取

        Raises:
            RuntimeError: access_token 获取失败
        """
        # 检查缓存
        cached = _token_cache.get("access_token")
        cached_expires = _token_cache.get("expires_at", 0)
        if cached and isinstance(cached, str) and time.time() < cached_expires:
            return cached

        # 获取新 token
        params = {
            "grant_type": "client_credentials",
            "client_id": settings.BAIDU_ASR_API_KEY,
            "client_secret": settings.BAIDU_ASR_SECRET_KEY,
        }
        try:
            async with httpx.AsyncClient(timeout=10.0) as client:
                response = await client.post(_BAIDU_TOKEN_URL, params=params)
        except httpx.HTTPError as e:
            raise RuntimeError(f"access_token 获取网络异常: {type(e).__name__}") from e

        if response.status_code != 200:
            raise RuntimeError(f"access_token 获取 HTTP 错误: status={response.status_code}")

        try:
            token_data = response.json()
        except ValueError as e:
            raise RuntimeError(f"access_token 响应解析失败: {type(e).__name__}") from e

        access_token = token_data.get("access_token")
        expires_in = token_data.get("expires_in", 0)
        if not access_token or not expires_in:
            raise RuntimeError(
                f"access_token 响应缺少字段: has_token={bool(access_token)}, "
                f"expires_in={expires_in}"
            )

        # 缓存（提前 1 小时过期，避免边界请求失败）
        _token_cache["access_token"] = access_token
        _token_cache["expires_at"] = time.time() + expires_in - _TOKEN_EXPIRY_MARGIN_SECONDS
        logger.info("TTS access_token 获取成功，缓存 %d 秒", expires_in)
        return access_token


def _generate_filename(text: str) -> str:
    """根据文本生成文件名（SHA256 前 16 位 + .mp3）

    优点：
    - 相同文本生成相同文件名（缓存命中）
    - 无用户输入，避免路径穿越
    - 长度固定（16 + 4 = 20 字符）
    """
    hash_value = hashlib.sha256(text.encode("utf-8")).hexdigest()[:16]
    return f"{hash_value}.mp3"


__all__ = ["TTSService"]
