/**
 * VoiceInputController — 语音输入控制器组件
 *
 * 真源:
 *  - Req-1 麦克风采集与 VAD 语音活动检测
 *  - Req-2 ASR 语音识别
 *  - Req-3 全双工打断
 *  - Req-4 ASR 失败提示
 *
 * 职责:
 *  - 封装麦克风采集、VAD 语音活动检测、音频录制、ASR 识别完整流程
 *  - 提供麦克风开关 UI 控制条
 *  - 管理 ASR 加载状态与失败计数
 *  - 通过回调将识别文本和打断事件传递给父组件
 *
 * 状态机:
 *  - inactive: 麦克风未开启
 *  - active: 麦克风已开启,等待语音输入
 *  - recognizing: ASR 识别中
 *
 * 设计取舍:
 *  - 内部管理所有语音相关状态,父组件仅通过 props 传递必要信息
 *  - ASR 识别成功通过 onTranscribed 回调回填文本
 *  - 全双工打断通过 onUserInterrupt 回调通知父组件
 *  - 麦克风错误统一通过 toast 提示
 */
import { useEffect, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Loader2Icon, MicIcon } from 'lucide-react'

import type { DigitalHumanStatus } from '@/components/interview/digital-human-config'
import { Button } from '@/components/ui/button'
import { useAudioRecorder } from '@/hooks/use-audio-recorder'
import { useMicrophone } from '@/hooks/use-microphone'
import { useVad } from '@/hooks/use-vad'
import { TIMEOUT_ERROR_MESSAGE } from '@/lib/errorCodes'
import { cn } from '@/lib/utils'
import { ApiError } from '@/services/api'
import { transcribeAudio } from '@/services/asrService'

export interface VoiceInputControllerProps {
  /** 数字人当前状态，用于判断是否可以打断 */
  avatarStatus: DigitalHumanStatus
  /** 是否禁用（提交中/结束态） */
  disabled?: boolean
  /** ASR 识别成功回调，将识别的文本回填 */
  onTranscribed: (text: string) => void
  /** 全双工打断回调 */
  onUserInterrupt?: () => void
  className?: string
}

/**
 * ASR 失败提示文案归类（Req-2 子任务 2.4 loading 态与错误处理）。
 *
 * 归类规则（与 api.ts normalizeError 产出的 ApiError 字段对齐）：
 *  - status=0 且 message=TIMEOUT_ERROR_MESSAGE → 识别超时
 *  - status=0（其他）/ 5xx（500/503）→ 语音识别服务暂时不可用
 *  - 其他（4xx 等）→ 通用语音识别失败
 * 注：401 由全局拦截器处理跳转登录，调用方在 toast 前单独判定 isUnauthorized。
 */
function getAsrErrorMessage(err: ApiError): string {
  if (err.status === 0 && err.message === TIMEOUT_ERROR_MESSAGE) {
    return '识别超时，请使用文字输入'
  }
  if (err.status === 0 || err.status >= 500) {
    return '语音识别服务暂时不可用，请使用文字输入'
  }
  return '语音识别失败，请使用文字输入'
}

export function VoiceInputController({
  avatarStatus,
  disabled = false,
  onTranscribed,
  onUserInterrupt,
  className,
}: VoiceInputControllerProps) {
  // 麦克风采集(Req-1 子任务 1.1):为后续 ASR 与全双工打断提供输入源
  // VAD 语音活动检测(Req-1 子任务 1.2):双阈值 + 持续时间判定语音起止
  const microphone = useMicrophone()
  // 音频片段录制(Req-2 子任务 2.2):VAD 检测到说话时录制,结束后产出 Blob 供 ASR 上传
  const recorder = useAudioRecorder()
  // ASR 识别中标记:驱动麦克风按钮 loading 态与禁用(Req-2 子任务 2.4)
  const [isAsrLoading, setIsAsrLoading] = useState(false)

  // Req-4: ASR 连续失败计数器
  //  - 单次失败(text 为空或 confidence < 0.5):计数 +1,提示改用文字输入
  //  - 连续 3 次失败:提示建议关闭麦克风
  //  - 成功识别 / 用户手动关闭麦克风:重置为 0
  const asrFailureCountRef = useRef(0)

  /**
   * ASR 上传与结果回填(Req-2 子任务 2.3/2.4 + Req-4 失败提示):
   *  - toast.loading 跟随识别过程,成功/失败时替换为对应 toast
   *  - 成功:识别文本追加至回答输入区(支持多次说话累加),重置失败计数
   *  - Req-4:低置信度(confidence < 0.5)或空文本视为未识别到有效语音,
   *           不回填文本,计数 +1,连续 3 次后建议关闭麦克风
   *  - 异常失败:按错误类型(超时/网络/5xx/其他)给出差异化中文提示
   *  - 401 由全局拦截器处理(跳转登录),此处仅 dismiss loading toast
   */
  async function handleAsrTranscribe(blob: Blob) {
    setIsAsrLoading(true)
    const toastId = toast.loading('识别中...')
    try {
      const result = await transcribeAudio(blob)

      // Req-4: 低置信度/空文本识别失败判断
      // - confidence < 0.5 或 text 为空 → 视为未识别到有效语音,不回填
      // - 连续 3 次失败 → 提示建议关闭麦克风改用文字输入
      if (!result.text || result.confidence < 0.5) {
        asrFailureCountRef.current += 1
        if (asrFailureCountRef.current >= 3) {
          toast.warning('语音识别多次失败，建议关闭麦克风使用文字输入', {
            id: toastId,
            duration: 6000,
          })
        } else {
          toast.warning('未识别到有效语音，请尝试文字输入', {
            id: toastId,
            duration: 4000,
          })
        }
        return // 不回填文本
      }

      // 成功:重置失败计数器
      asrFailureCountRef.current = 0
      toast.success('识别完成', { id: toastId })
      onTranscribed(result.text)
    } catch (err) {
      if (err instanceof ApiError && err.isUnauthorized) {
        // 401 由全局拦截器处理(跳转登录),不重复提示
        toast.dismiss(toastId)
      } else if (err instanceof ApiError) {
        toast.error(getAsrErrorMessage(err), { id: toastId })
      } else {
        toast.error('语音识别失败，请使用文字输入', { id: toastId })
      }
    } finally {
      setIsAsrLoading(false)
    }
  }

  /** VAD 语音结束回调:停止录制,有 Blob 则触发 ASR 上传 */
  async function handleSpeechEnd() {
    const blob = await recorder.stopRecording()
    if (blob) {
      await handleAsrTranscribe(blob)
    }
  }

  // 解构 start/stop 使其作为稳定依赖(useCallback),避免 effect 引用整个 vad 对象导致重跑
  // onSpeechStart/onSpeechEnd 由 useVad 内部以 ref 持有最新值(advanced-event-handler-refs),
  // 回调闭包每次渲染刷新,可安全引用 microphone.stream/recorder/handleSpeechEnd/avatarStatus/onUserInterrupt
  const { start: startVad, stop: stopVad } = useVad({
    onSpeechStart: () => {
      if (microphone.stream) {
        recorder.startRecording(microphone.stream)
      }
      // 全双工打断(Req-3 子任务 3.2):speaking 态时用户说话 → 通知 InterviewPage 切 listening + 停止 TTS
      if (avatarStatus === 'speaking' && onUserInterrupt) {
        onUserInterrupt()
      }
    },
    onSpeechEnd: () => {
      void handleSpeechEnd()
    },
  })

  // 麦克风流就绪后自动启动 VAD(stream 为 null 时不触发,停止时由 toggle 显式调用 stopVad)
  useEffect(() => {
    if (microphone.stream) {
      startVad(microphone.stream)
    }
  }, [microphone.stream, startVad])

  // 麦克风错误统一 toast 提示(权限拒绝/无设备/被占用)
  useEffect(() => {
    if (microphone.error) {
      toast.error(microphone.error)
    }
  }, [microphone.error])

  /**
   * 麦克风开关切换(Req-1 子任务 1.3):
   *  - 未激活 → 启动采集,VAD 由 stream 变化的 useEffect 自动启动
   *  - 已激活 → 停止采集 + 停止 VAD
   *  - 错误由 microphone.error 变化的 useEffect 统一 toast
   */
  function handleToggleMic() {
    if (microphone.isActive) {
      microphone.stop()
      stopVad()
      // 停止麦克风时同步停止录制,丢弃未完成的片段(用户主动中断,不上传)
      void recorder.stopRecording()
      asrFailureCountRef.current = 0 // Req-4: 重置失败计数器
    } else {
      void microphone.start()
    }
  }

  return (
    <div
      data-role="mic-control-bar"
      data-zone="mic-control"
      className={cn(
        'flex items-center justify-end gap-2 border-t border-border bg-card/60 px-4 py-1.5',
        className,
      )}
    >
      <Button
        type="button"
        variant="ghost"
        size="sm"
        data-role="microphone-toggle"
        data-state={isAsrLoading ? 'recognizing' : microphone.isActive ? 'active' : 'inactive'}
        aria-label={isAsrLoading ? '语音识别中' : microphone.isActive ? '关闭麦克风' : '开启麦克风'}
        aria-pressed={microphone.isActive}
        onClick={handleToggleMic}
        disabled={isAsrLoading || disabled}
        className={cn(
          'gap-1.5',
          microphone.isActive &&
            'border-primary bg-primary/10 text-primary hover:bg-primary/15 hover:text-primary',
        )}
      >
        {isAsrLoading ? (
          <>
            <Loader2Icon className="size-4 animate-spin" aria-hidden="true" />
            <span className="text-xs">识别中...</span>
          </>
        ) : (
          <>
            <MicIcon className="size-4" aria-hidden="true" />
            <span className="text-xs">{microphone.isActive ? '麦克风已开' : '麦克风'}</span>
          </>
        )}
      </Button>
    </div>
  )
}
