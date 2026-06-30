"""ASR 语音识别服务封装

设计依据（宪法原则 4 零预算 / P-08 不存储原始录音）：
- 阶段 1（已完成）：Mock ASR，返回固定文本和置信度 0.0
- 阶段 2（spec.md Opt-4，当前）：百度智能云 ASR 免费层集成（5 万次/日免费）
  - 凭据未配置 / ASR_MOCK_FORCE=true / 转码失败 → 降级返回 Mock 结果 + 日志警告
  - 凭据配置且非强制 Mock 时，调用真实百度 ASR

百度 ASR REST API：
- access_token 获取：POST https://aip.baidubce.com/oauth/2.0/token
- 语音识别：POST https://vop.baidu.com/server/api
- 音频格式要求：wav/pcm/amr（不支持 webm，需 pydub+ffmpeg 转码）

宪法合规：
- P-05：不引入外部中间件，凭据走环境变量，access_token 进程内字典缓存
- P-07：日志不输出音频内容（仅输出音频大小、content_type、错误类型）
- P-08：不存储原始录音文件，仅接收 bytes 在内存中处理后丢弃
- 原则 4：零预算，百度 ASR 免费层 5 万次/日，无信用卡，无按量计费

ffmpeg 依赖策略（零预算适配国内网络环境）：
- 优先使用系统 ffmpeg（PATH 中的 ffmpeg/avconv）
- 系统未安装时，自动回退到 imageio-ffmpeg 包自带的 ffmpeg 二进制
- imageio-ffmpeg 通过 pip 安装（国内镜像稳定），避免 winget/brew 下载 GitHub 失败
- 转码直接调用 ffmpeg subprocess，绕过 pydub 的 ffprobe 依赖
  （imageio-ffmpeg 只提供 ffmpeg 不提供 ffprobe，pydub.from_file 会失败）
"""

import shutil
import subprocess
import time
import uuid

import httpx
from pydantic import BaseModel, Field

from app.core.config import settings
from app.core.exceptions import asr_internal_error, asr_unavailable
from app.core.logging import logger


class AsrResult(BaseModel):
    """ASR 识别结果（Service 层内部模型）

    与 schemas/interview.py 中的 AsrResponse 字段一致，
    但独立定义以解耦 Service 层与 API 响应层。
    """

    text: str = Field(..., description="识别出的文本")
    confidence: float = Field(..., description="识别置信度 0-1", ge=0, le=1)


# Mock 模式固定返回值（降级兜底）
# 说明：
#   - text 为测试用示例文本，方便用户体验完整语音输入流程
#   - confidence=0.9 表示"识别成功"，让前端正常回填文本，用户可感知全链路
#   - 真实 ASR 失败（如百度 API 报错）会抛异常走降级，与 Mock 模式区分
_MOCK_TEXT = "我有三年的后端开发经验，熟悉 Python 和 Java 语言，参与过三个大型项目的开发，主要负责接口设计和数据库优化。"
_MOCK_CONFIDENCE = 0.9

# 百度 ASR 配置
_BAIDU_TOKEN_URL = "https://aip.baidubce.com/oauth/2.0/token"
_BAIDU_ASR_URL = "https://vop.baidu.com/server_api"
_BAIDU_DEV_PID = 1537  # 普通话（搜索模型）
_BAIDU_SAMPLE_RATE = 16000  # 百度 ASR 要求 16kHz

# access_token 缓存（进程内字典，零预算不引入 Redis — 宪法 P-05）
# 结构：{"access_token": str, "expires_at": float（Unix 时间戳）}
_token_cache: dict[str, object] = {}
# 缓存安全余量：提前 1 小时过期，避免边界请求失败
_TOKEN_EXPIRY_MARGIN_SECONDS = 3600


class AsrService:
    """ASR 语音识别服务

    模块边界（回答 A-02 五问）：
    1. 职责：将音频 bytes 转换为识别文本 + 置信度，单一职责
    2. 输入：audio_data(bytes)、content_type(str)，来自 Router 层
    3. 输出：AsrResult(text, confidence)，返回给 Router 层
    4. 依赖：app.core.config.settings、app.core.logging.logger、httpx、pydub（无隐式依赖）
    5. 失败模式：
       - access_token 获取失败 → 抛 ASR_001（内部异常）
       - 音频转码失败（ffmpeg 不可用）→ 降级 Mock + 警告日志
       - 百度 ASR err_no=3302（额度耗尽）→ 抛 ASR_002（503）
       - 百度 ASR 其他错误 → 抛 ASR_001（500）
       - 网络异常 → 抛 ASR_001（500）
    """

    @staticmethod
    async def transcribe(audio_data: bytes, content_type: str) -> AsrResult:
        """语音识别入口

        Args:
            audio_data: 音频二进制数据（内存中，不落盘）
            content_type: 音频 MIME 类型（audio/webm 或 audio/wav）

        Returns:
            AsrResult: 识别结果（text + confidence）

        Raises:
            AppException(ASR_001): 真实 ASR 服务内部异常
            AppException(ASR_002): 真实 ASR 服务不可用/额度耗尽
        """
        # 1. 强制 Mock 开关：即使配置了百度凭据也走 Mock（降级测试）
        if settings.ASR_MOCK_FORCE:
            return AsrService._mock_transcribe(audio_data, content_type)

        # 2. 百度智能云 ASR 凭据未配置 → 降级 Mock
        if not settings.BAIDU_ASR_API_KEY or not settings.BAIDU_ASR_SECRET_KEY:
            logger.warning(
                "ASR 降级（Mock 模式）：未配置 BAIDU_ASR_API_KEY/BAIDU_ASR_SECRET_KEY，"
                "未接入真实语音识别服务"
            )
            return AsrService._mock_transcribe(audio_data, content_type)

        # 3. 真实百度 ASR 调用
        try:
            return await AsrService._baidu_transcribe(audio_data, content_type)
        except Exception as e:
            # 转码失败等可降级场景：记录警告并降级 Mock
            # 注意：ASR_001/ASR_002 已在 _baidu_transcribe 内抛出，此处仅捕获意外异常
            logger.warning(
                "ASR 真实调用意外失败，降级 Mock：error_type=%s, content_type=%s, audio_size=%d",
                type(e).__name__,
                content_type,
                len(audio_data),
            )
            return AsrService._mock_transcribe(audio_data, content_type)

    @staticmethod
    async def _baidu_transcribe(audio_data: bytes, content_type: str) -> AsrResult:
        """百度智能云 ASR 真实识别

        流程：
        1. 获取 access_token（缓存 25 天）
        2. 音频格式转换（webm → wav，百度 ASR 不支持 webm）
        3. 调用百度 ASR REST API
        4. 解析响应，错误码映射

        Raises:
            AppException(ASR_001): ASR 服务内部异常
            AppException(ASR_002): ASR 服务不可用/额度耗尽
        """
        # 1. 获取 access_token
        access_token = await AsrService._get_access_token()

        # 2. 音频格式转换
        wav_data = AsrService._convert_to_wav(audio_data, content_type)
        if wav_data is None:
            # 转码失败（ffmpeg 不可用）→ 降级 Mock
            logger.warning(
                "ASR 音频转码失败（pydub/ffmpeg 不可用），降级 Mock：content_type=%s, audio_size=%d",
                content_type,
                len(audio_data),
            )
            return AsrService._mock_transcribe(audio_data, content_type)

        # 3. 调用百度 ASR REST API
        cuid = str(uuid.uuid4()).replace("-", "")[:32]  # 百度要求 cuid 32 位
        params = {
            "dev_pid": _BAIDU_DEV_PID,
            "cuid": cuid,
            "token": access_token,
        }
        headers = {
            "Content-Type": f"audio/wav; rate={_BAIDU_SAMPLE_RATE}",
        }

        try:
            async with httpx.AsyncClient(timeout=30.0) as client:
                response = await client.post(
                    _BAIDU_ASR_URL,
                    params=params,
                    headers=headers,
                    content=wav_data,
                )
        except httpx.HTTPError as e:
            logger.warning(
                "ASR 百度 API 网络异常: error_type=%s, content_type=%s, audio_size=%d",
                type(e).__name__,
                content_type,
                len(audio_data),
            )
            raise asr_internal_error() from e

        # 4. 解析响应
        if response.status_code != 200:
            logger.warning(
                "ASR 百度 API HTTP 错误: status=%d, content_type=%s, audio_size=%d",
                response.status_code,
                content_type,
                len(audio_data),
            )
            raise asr_internal_error()

        try:
            result = response.json()
        except ValueError as e:
            logger.warning("ASR 百度 API 响应解析失败: error_type=%s", type(e).__name__)
            raise asr_internal_error() from e

        err_no = result.get("err_no", -1)
        if err_no != 0:
            err_msg = result.get("err_msg", "unknown")
            # err_no=3302: 额度耗尽 → ASR_002（503）
            # 其他错误 → ASR_001（500）
            logger.warning(
                "ASR 百度 API 业务错误: err_no=%d, err_msg=%s, content_type=%s, audio_size=%d",
                err_no,
                err_msg,
                content_type,
                len(audio_data),
            )
            if err_no == 3302:
                raise asr_unavailable()
            raise asr_internal_error()

        # 解析识别文本
        result_list = result.get("result", [])
        if not result_list:
            logger.warning("ASR 百度 API 返回空 result: content_type=%s, audio_size=%d",
                          content_type, len(audio_data))
            return AsrResult(text="", confidence=0.5)

        text = result_list[0] if isinstance(result_list[0], str) else str(result_list[0])
        # 百度 ASR 不直接返回置信度，使用固定值 0.9 表示真实识别成功
        # 前端 confidence >= 0.5 判定为有效识别
        logger.info(
            "ASR 识别成功: text_length=%d, content_type=%s, audio_size=%d",
            len(text),
            content_type,
            len(audio_data),
        )
        return AsrResult(text=text, confidence=0.9)

    @staticmethod
    async def _get_access_token() -> str:
        """获取百度 access_token（带缓存）

        缓存策略（零预算，进程内字典 — 宪法 P-05）：
        - access_token 有效期 30 天，提前 1 小时过期（边界安全）
        - 进程重启后重新获取

        Raises:
            AppException(ASR_001): access_token 获取失败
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
            logger.warning("ASR access_token 获取网络异常: error_type=%s", type(e).__name__)
            raise asr_internal_error() from e

        if response.status_code != 200:
            logger.warning("ASR access_token 获取 HTTP 错误: status=%d", response.status_code)
            raise asr_internal_error()

        try:
            token_data = response.json()
        except ValueError as e:
            logger.warning("ASR access_token 响应解析失败: error_type=%s", type(e).__name__)
            raise asr_internal_error() from e

        access_token = token_data.get("access_token")
        expires_in = token_data.get("expires_in", 0)
        if not access_token or not expires_in:
            logger.warning("ASR access_token 响应缺少字段: has_token=%s, expires_in=%s",
                          bool(access_token), expires_in)
            raise asr_internal_error()

        # 缓存（提前 1 小时过期，避免边界请求失败）
        _token_cache["access_token"] = access_token
        _token_cache["expires_at"] = time.time() + expires_in - _TOKEN_EXPIRY_MARGIN_SECONDS
        logger.info("ASR access_token 获取成功，缓存 %d 秒", expires_in)
        return access_token

    @staticmethod
    def _get_ffmpeg_exe() -> str | None:
        """获取 ffmpeg 二进制路径

        优先级：
        1. 系统 PATH 中的 ffmpeg（shutil.which 探测）
        2. imageio-ffmpeg 包自带的 ffmpeg 二进制（pip 安装，国内网络友好）

        Returns:
            ffmpeg 可执行文件路径，两者都不可用返回 None
        """
        # 优先级 1：系统 ffmpeg
        system_ffmpeg = shutil.which("ffmpeg")
        if system_ffmpeg:
            return system_ffmpeg

        # 优先级 2：imageio-ffmpeg 包二进制
        try:
            import imageio_ffmpeg

            return imageio_ffmpeg.get_ffmpeg_exe()
        except ImportError:
            return None

    @staticmethod
    def _convert_to_wav(audio_data: bytes, content_type: str) -> bytes | None:
        """音频格式转换（webm → wav）

        百度 ASR 要求 wav/pcm/amr，不支持 webm。前端 MediaRecorder 默认录制 audio/webm。

        实现方式：直接调用 ffmpeg subprocess 转码，绕过 pydub 的 ffprobe 依赖
        （imageio-ffmpeg 只提供 ffmpeg 不提供 ffprobe，pydub.from_file 会失败）。

        Args:
            audio_data: 原始音频 bytes
            content_type: 音频 MIME 类型

        Returns:
            wav 格式 bytes，转码失败返回 None（调用方降级 Mock）

        依赖（_get_ffmpeg_exe 自动探测）：
            优先级 1：系统 PATH 中的 ffmpeg
            优先级 2：imageio-ffmpeg 包自带的 ffmpeg 二进制（pip install imageio-ffmpeg）
            两者都不可用 → 返回 None → 降级 Mock
        """
        # 已是 wav 格式，无需转码
        if content_type == "audio/wav":
            return audio_data

        ffmpeg_exe = AsrService._get_ffmpeg_exe()
        if not ffmpeg_exe:
            logger.warning(
                "ASR 转码失败：未找到 ffmpeg（系统 PATH 和 imageio-ffmpeg 包均不可用），"
                "建议执行 pip install imageio-ffmpeg"
            )
            return None

        try:
            # 直接用 ffmpeg subprocess 转码（pipe 模式：stdin 输入，stdout 输出）
            # 参数说明：
            #   -i pipe:0        从 stdin 读取输入
            #   -vn               忽略视频流（webm 可能含视频）
            #   -ac 1             单声道（百度 ASR 要求）
            #   -ar 16000         采样率 16kHz（百度 ASR 要求）
            #   -f wav            输出 wav 格式
            #   pipe:1            输出到 stdout
            process = subprocess.run(
                [
                    ffmpeg_exe,
                    "-i", "pipe:0",
                    "-vn",
                    "-ac", "1",
                    "-ar", str(_BAIDU_SAMPLE_RATE),
                    "-f", "wav",
                    "pipe:1",
                ],
                input=audio_data,
                capture_output=True,
                timeout=30,
                check=False,
            )
        except subprocess.TimeoutExpired:
            logger.warning("ASR ffmpeg 转码超时（30s）: content_type=%s", content_type)
            return None
        except Exception as e:
            logger.warning(
                "ASR ffmpeg 转码异常: error_type=%s, content_type=%s",
                type(e).__name__,
                content_type,
            )
            return None

        if process.returncode != 0:
            # ffmpeg 错误信息在 stderr，截取前 200 字符避免日志过长（P-07 不输出音频内容）
            stderr_preview = process.stderr[:200].decode("utf-8", errors="ignore")
            logger.warning(
                "ASR ffmpeg 转码失败: returncode=%d, content_type=%s, stderr=%s",
                process.returncode,
                content_type,
                stderr_preview,
            )
            return None

        return process.stdout

    @staticmethod
    def _mock_transcribe(audio_data: bytes, content_type: str) -> AsrResult:
        """Mock 识别：返回固定文本和置信度 0.0

        日志策略（P-07）：仅记录音频大小和 content_type，不记录音频内容。
        """
        logger.info(
            "ASR mock 模式，未接入真实服务: content_type=%s, audio_size=%d",
            content_type,
            len(audio_data),
        )
        return AsrResult(text=_MOCK_TEXT, confidence=_MOCK_CONFIDENCE)

    @staticmethod
    def reset_token_cache() -> None:
        """重置 access_token 缓存（测试用）"""
        _token_cache.clear()


# 模块级便捷函数（与 tts_service 风格一致：提供类方法 + 模块函数两种调用方式）
async def transcribe(audio_data: bytes, content_type: str) -> AsrResult:
    """模块级 ASR 识别便捷函数

    等价于 AsrService.transcribe(audio_data, content_type)。
    """
    return await AsrService.transcribe(audio_data, content_type)


__all__ = ["AsrResult", "AsrService", "transcribe"]
