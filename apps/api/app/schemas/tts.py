"""TTS 模块 Pydantic 请求/响应模型

对应 openapi.yaml 中的：
- TTSRequest
- TTSResponse
"""

from pydantic import BaseModel, Field


class TTSRequest(BaseModel):
    """TTS 生成请求"""

    text: str = Field(
        ...,
        description="待合成文本（1-500 字符）",
        min_length=1,
        max_length=500,
    )


class TTSResponse(BaseModel):
    """TTS 生成响应

    降级语义：audio_url 为空字符串表示 TTS 不可用，前端仅显示文字。
    """

    audio_url: str = Field(..., description="音频 URL（降级时为空字符串）")
    text: str = Field(..., description="原始文本")
