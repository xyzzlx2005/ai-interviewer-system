/**
 * TTS 语音合成服务（与 openapi.yaml tts 标签端点一一对应）
 *
 * 契约对齐：
 *  - POST /api/tts/generate → TTSResponse
 *
 * 降级策略（契约约定）：Edge TTS 不可用时，后端返回 audio_url 为空字符串，
 * 前端仅展示文字不播放语音（用户无感，不报错）。
 */
import { api } from './api'
import type { TTSRequest, TTSResponse } from '@/types/tts'

/** TTS 合成超时时间（30s），覆盖全局 10s 默认值。
 *
 * 原因：Edge TTS 首次调用需建立 WebSocket 连接，百度 TTS 需获取 access_token，
 * 加上网络波动，合成耗时可能超过 10s。
 */
const TTS_TIMEOUT_MS = 30_000

/** 生成 TTS 音频并返回可播放 URL（降级时 audio_url 为空字符串） */
export async function generateTTS(payload: TTSRequest): Promise<TTSResponse> {
  const { data } = await api.post<TTSResponse>('/tts/generate', payload, {
    timeout: TTS_TIMEOUT_MS,
  })
  return data
}
