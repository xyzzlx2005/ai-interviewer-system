/**
 * asrService 单元测试（services/asrService.ts 的 ASR 降级路径）
 *
 * 覆盖范围（宪法 A-03 降级策略 + ASR 端点契约）：
 *  - 成功路径：FormData 封装 + 返回 text/confidence + timeout 配置
 *  - 超时降级：ApiError(status=0) 抛出且不重试（POST 不重试）
 *  - 5xx 服务不可用：ApiError(status=503) 抛出
 *  - 400 音频格式错误：ApiError(status=400, INVALID_AUDIO_001) 抛出
 *  - 空响应兜底：post 返回空对象不崩溃
 *
 * Mock 策略：
 *  - vi.mock('@/services/api', importOriginal)：partial mock，仅替换 api.post，
 *    保留 ApiError / withRetry / OfflineError 等原始导出（测试需构造真实 ApiError）
 *  - 不实际发 HTTP 请求
 *
 * 契约对齐（openapi.yaml /api/interview/asr）：
 *  - POST multipart/form-data，字段名 audio
 *  - 响应 AsrResponse { text, confidence }
 *  - 错误码：400 INVALID_AUDIO_001 / 503 ASR_002 / 500 SERVER_001
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import type { AxiosResponse } from 'axios'
import type { AsrResponse } from '@/types/asr'

// Partial mock：仅替换 api.post，保留 ApiError 等原始导出
// importOriginal 确保 asrService 拿到的 api 对象其他方法（如拦截器）不受影响
vi.mock('@/services/api', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/services/api')>()
  return {
    ...actual,
    api: {
      ...actual.api,
      post: vi.fn(),
    },
  }
})

import { transcribeAudio } from '@/services/asrService'
import { api, ApiError } from '@/services/api'

const mockedPost = vi.mocked(api.post)

/** 构造 axios 成功响应的辅助函数 */
function makeResponse(data: unknown): AxiosResponse<AsrResponse> {
  return { data: data as AsrResponse } as AxiosResponse<AsrResponse>
}

describe('transcribeAudio', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('成功路径：返回 text + confidence，验证 FormData 封装与 timeout 配置', async () => {
    mockedPost.mockResolvedValueOnce(makeResponse({ text: '你好', confidence: 0.95 }))

    const blob = new Blob(['audio-data'], { type: 'audio/webm' })
    const result = await transcribeAudio(blob)

    expect(result).toEqual({ text: '你好', confidence: 0.95 })
    expect(mockedPost).toHaveBeenCalledTimes(1)

    // 验证 URL 与 openapi.yaml 端点一致
    const [url, formData, config] = mockedPost.mock.calls[0] as [
      string,
      FormData,
      { timeout: number },
    ]
    expect(url).toBe('/interview/asr')

    // 验证 FormData 字段名为 audio，且包含传入的 Blob
    expect(formData).toBeInstanceOf(FormData)
    const appendedBlob = formData.get('audio')
    expect(appendedBlob).toBeInstanceOf(Blob)

    // 验证 ASR 显式超时 10s（自文档化，ASR 链路可能较慢）
    expect(config.timeout).toBe(10000)
  })

  it('超时降级：mock post 抛 ApiError(status=0)，验证抛出且不重试（POST 不重试）', async () => {
    const err = new ApiError({ status: 0, message: '请求超时，请稍后重试' })
    mockedPost.mockRejectedValueOnce(err)

    const blob = new Blob(['audio'], { type: 'audio/webm' })
    await expect(transcribeAudio(blob)).rejects.toThrow('请求超时，请稍后重试')

    // asrService 用 POST，withRetry 对 POST 不重试，仅调用 1 次
    expect(mockedPost).toHaveBeenCalledTimes(1)
  })

  it('5xx 服务不可用：mock post 抛 ApiError(status=503)，验证抛出', async () => {
    const err = new ApiError({
      status: 503,
      code: 'ASR_002',
      message: '语音识别服务不可用',
    })
    mockedPost.mockRejectedValueOnce(err)

    const blob = new Blob(['audio'], { type: 'audio/webm' })
    await expect(transcribeAudio(blob)).rejects.toThrow('语音识别服务不可用')
    expect(mockedPost).toHaveBeenCalledTimes(1)
  })

  it('400 音频格式错误：mock post 抛 ApiError(status=400, INVALID_AUDIO_001)，验证抛出', async () => {
    const err = new ApiError({
      status: 400,
      code: 'INVALID_AUDIO_001',
      message: '音频格式不支持',
    })
    mockedPost.mockRejectedValueOnce(err)

    const blob = new Blob(['audio'], { type: 'audio/webm' })
    await expect(transcribeAudio(blob)).rejects.toThrow('音频格式不支持')
    expect(mockedPost).toHaveBeenCalledTimes(1)
  })

  it('空响应兜底：mock post 返回空对象，不崩溃', async () => {
    // 后端异常返回空 body：asrService 直接 return data，运行时不校验字段
    // 验证服务层不因空响应崩溃（字段缺失由调用方在使用时处理）
    mockedPost.mockResolvedValueOnce(makeResponse({}))

    const blob = new Blob(['audio'], { type: 'audio/webm' })
    const result = await transcribeAudio(blob)

    expect(result).toEqual({})
    expect(mockedPost).toHaveBeenCalledTimes(1)
  })
})
