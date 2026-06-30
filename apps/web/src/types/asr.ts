/**
 * ASR 语音识别相关类型（与 openapi.yaml interview 标签下 AsrResponse schema 对齐）
 *
 * 契约对齐：
 * - AsrResponse ↔ openapi AsrResponse（required: text, confidence）
 *
 * 隐私约束（宪法 P-08）：不存储原始录音文件，仅传输音频片段并返回识别文本。
 */

/** ASR 识别响应体（openapi AsrResponse） */
export interface AsrResponse {
  /** ASR 识别出的文本（不可为 null，识别失败时走错误响应） */
  text: string
  /** 识别置信度（0-1） */
  confidence: number
}
