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

/** 生成 TTS 音频并返回可播放 URL（降级时 audio_url 为空字符串） */
export async function generateTTS(payload: TTSRequest): Promise<TTSResponse> {
  const { data } = await api.post<TTSResponse>('/tts/generate', payload)
  return data
}
