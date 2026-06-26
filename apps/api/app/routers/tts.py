"""TTS 路由

对应 openapi.yaml 中的 1 个端点：
- POST /api/tts/generate — 生成 TTS 音频并返回 URL

分层规范：
- Router 层只做参数解析、调用 Service、返回响应
- 不直接操作 edge-tts（通过 TTSService）
- 需要 JWT 认证（防止匿名滥用）
"""

from fastapi import APIRouter, Depends

from app.core.dependencies import CurrentUser, get_current_user
from app.schemas.tts import TTSRequest, TTSResponse
from app.services.tts_service import TTSService

router = APIRouter(prefix="/api/tts", tags=["tts"])


@router.post("/generate", response_model=TTSResponse)
async def generate_tts(
    request: TTSRequest,
    current_user: CurrentUser = Depends(get_current_user),
):
    """生成 TTS 音频并返回 URL

    - 需要 JWT 认证
    - 文本长度限制：1-500 字符
    - **降级策略**：Edge TTS 不可用时，audio_url 返回空字符串，前端展示文字不播放语音
    - 相同文本不重复生成（基于 SHA256 文件名缓存）
    """
    audio_url = await TTSService.generate_audio(request.text)
    return TTSResponse(audio_url=audio_url, text=request.text)
