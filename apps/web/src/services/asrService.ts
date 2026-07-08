/**
 * ASR 语音识别服务（与 openapi.yaml interview 标签 /api/interview/asr 端点对应）
 *
 * 契约对齐：
 *  - POST /api/interview/asr → AsrResponse（multipart/form-data，字段名 audio）
 *
 * 职责：
 *  - 使用 FormData 封装音频 Blob，POST 至 ASR 端点
 *  - 复用 services/api.ts 的 axios 实例（JWT 自动注入 + 错误归一化为 ApiError）
 *  - 超时 10s（ASR 链路可能较慢，显式覆盖默认值以自文档化）
 *
 * 隐私约束（宪法 P-08）：音频 Blob 仅在内存中传输，服务层不持久化；
 *  调用方在拿到识别文本后应释放 Blob 引用，避免内存驻留。
 *
 * 错误处理：错误由 api.ts 响应拦截器归一化为 ApiError 抛出，调用方 catch 消费：
 *  - status=0 且 message=TIMEOUT_ERROR_MESSAGE → 请求超时
 *  - status=0（其他）→ 网络异常
 *  - 400 → 参数错误（音频格式不支持/文件过大/无 audio 字段）
 *  - 401 → 未认证（由全局拦截器处理跳转登录）
 *  - 500 → ASR 服务内部异常
 *  - 503 → ASR 服务不可用（额度耗尽/服务不可用）
 */
import { api } from './api'
import type { AsrResponse } from '@/types/asr'

/** ASR 请求超时时间（毫秒），ASR 链路可能较慢，显式 15s */
const ASR_TIMEOUT_MS = 15000

/**
 * 上传音频片段至 ASR 端点，返回识别文本。
 *
 * @param audioBlob 音频 Blob（webm/ogg，由 useAudioRecorder 产出）
 * @returns 识别文本与置信度
 * @throws ApiError 400（参数错误）/ 401（未认证）/ 500（服务异常）/ 503（服务不可用）/ status=0（网络/超时）
 */
export async function transcribeAudio(audioBlob: Blob): Promise<AsrResponse> {
  const formData = new FormData()
  // 字段名 audio 与 openapi.yaml requestBody.multipart schema.required 一致
  formData.append('audio', audioBlob, 'recording.webm')

  // 注：FormData 由 axios 自动设置 multipart/form-data + boundary，
  // 勿手动设置 Content-Type（手动设置会丢失 boundary 导致后端解析失败）
  const { data } = await api.post<AsrResponse>('/interview/asr', formData, {
    timeout: ASR_TIMEOUT_MS,
  })
  return data
}
