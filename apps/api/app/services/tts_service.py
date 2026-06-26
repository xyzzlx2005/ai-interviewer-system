"""Edge TTS 服务封装

设计依据（backend-design.md §3.4 / §9）：
- 文本转语音（Edge TTS，免费、需联网）
- 音频文件本地存储到 ./temp/audio/，返回相对 URL
- 降级策略：edge-tts 不可用 / TTS_MOCK_FAILURE=true / 文本超长 → 返回空字符串
- 文件名使用 SHA256 哈希前 16 位（缓存命中、防路径穿越）

宪法合规：
- P-05：不引入外部中间件（OSS/Redis），音频存本地
- P-07：日志不输出文本内容（仅输出长度和 URL）
- P-08：不存储用户原始录音（仅生成面试官语音）
"""

import hashlib
from pathlib import Path

import edge_tts

from app.core.config import settings
from app.core.logging import logger

# 文本长度上限（防止超长文本阻塞）
_MAX_TEXT_LENGTH = 500
# URL 前缀（与 main.py 中 StaticFiles 挂载路径一致）
_URL_PREFIX = "/temp/audio/"


class TTSService:
    """TTS 语音合成服务"""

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
            return ""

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

        # 5. 调用 edge-tts 生成音频
        try:
            communicate = edge_tts.Communicate(text, settings.TTS_VOICE)
            await communicate.save(str(file_path))

            # 校验文件生成成功（非空）
            if not file_path.exists() or file_path.stat().st_size == 0:
                logger.warning("TTS 生成文件为空，降级")
                return ""

            url = f"{_URL_PREFIX}{filename}"
            logger.info(f"TTS 生成成功: {url}, size={file_path.stat().st_size}")
            return url
        except Exception as e:
            # 降级：返回空字符串，不影响主流程
            logger.error(
                f"TTS 生成失败，降级: error_type={type(e).__name__}, "
                f"text_length={len(text)}"
            )
            # 清理可能损坏的文件
            if file_path.exists():
                try:
                    file_path.unlink()
                except Exception:
                    pass
            return ""


def _generate_filename(text: str) -> str:
    """根据文本生成文件名（SHA256 前 16 位 + .mp3）

    优点：
    - 相同文本生成相同文件名（缓存命中）
    - 无用户输入，避免路径穿越
    - 长度固定（16 + 4 = 20 字符）
    """
    hash_value = hashlib.sha256(text.encode("utf-8")).hexdigest()[:16]
    return f"{hash_value}.mp3"
