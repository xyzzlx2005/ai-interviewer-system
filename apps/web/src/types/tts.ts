/**
 * TTS 语音合成相关类型（与 openapi.yaml tts 标签下的 schema 对齐）
 *
 * 契约对齐：
 * - TTSRequest  ↔ openapi TTSRequest
 * - TTSResponse ↔ openapi TTSResponse
 *
 * 降级策略（契约约定）：Edge TTS 不可用时，audio_url 返回空字符串，
 * 前端仅展示文本不播放语音（用户无感，不报错）。
 */

/** TTS 生成请求体 */
export interface TTSRequest {
  /** 待转换的文本（最大 500 字符） */
  text: string
  /** 语音角色（可选，默认 zh-CN-XiaoxiaoNeural） */
  voice?: string
}

/** TTS 生成响应体 */
export interface TTSResponse {
  /** 音频文件 URL（降级时为空字符串） */
  audio_url: string
  /** 原始文本 */
  text: string
  /** 音频时长（秒，可选） */
  duration?: number
}
