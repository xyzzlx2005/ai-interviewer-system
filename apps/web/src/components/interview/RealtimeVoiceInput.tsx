import { useCallback, useEffect, useRef, useState } from 'react'
import { MicIcon, MicOffIcon, AlertCircleIcon, Volume2Icon } from 'lucide-react'

import { Button } from '@/components/ui/button'
import type { DigitalHumanStatus } from '@/components/interview/digital-human-config'
import { cn } from '@/lib/utils'

interface RealtimeVoiceInputProps {
  onTranscriptChange: (text: string) => void
  disabled?: boolean
  className?: string
  /** 数字人当前状态，用于判断是否可以打断（全双工） */
  avatarStatus?: DigitalHumanStatus
  /** 全双工打断回调：用户说话且 avatarStatus === 'speaking' 时触发 */
  onUserInterrupt?: () => void
  /** 重置标识，变化时清空所有识别状态（用于切换题目） */
  resetKey?: string | number
}

type RecognitionStatus = 'idle' | 'listening' | 'recognizing' | 'error'

const VAD_START_THRESHOLD = 0.02
const VAD_START_DURATION_MS = 150

export function RealtimeVoiceInput({
  onTranscriptChange,
  disabled = false,
  className,
  avatarStatus = 'idle',
  onUserInterrupt,
  resetKey,
}: RealtimeVoiceInputProps) {
  const [status, setStatus] = useState<RecognitionStatus>('idle')
  const [errorMsg, setErrorMsg] = useState('')
  const [interimTranscript, setInterimTranscript] = useState('')
  const [isSupported, setIsSupported] = useState(true)
  const [volume, setVolume] = useState(0)

  const recognitionRef = useRef<SpeechRecognition | null>(null)
  const finalTextRef = useRef('')
  const interimTranscriptRef = useRef('')
  const audioContextRef = useRef<AudioContext | null>(null)
  const analyserRef = useRef<AnalyserNode | null>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const rafRef = useRef<number | null>(null)
  const statusRef = useRef<RecognitionStatus>('idle')

  const vadAboveThresholdSinceRef = useRef<number | null>(null)
  const interruptTriggeredRef = useRef(false)
  const avatarStatusRef = useRef<DigitalHumanStatus>('idle')
  const onUserInterruptRef = useRef(onUserInterrupt)
  const isRestartingRef = useRef(false)

  useEffect(() => {
    statusRef.current = status
  }, [status])

  useEffect(() => {
    interimTranscriptRef.current = interimTranscript
  }, [interimTranscript])

  useEffect(() => {
    avatarStatusRef.current = avatarStatus
  }, [avatarStatus])

  useEffect(() => {
    onUserInterruptRef.current = onUserInterrupt
  }, [onUserInterrupt])

  const stopAudioAnalysis = useCallback(() => {
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current)
      rafRef.current = null
    }
    if (analyserRef.current) {
      try {
        analyserRef.current.disconnect()
      } catch {
        // ignore
      }
      analyserRef.current = null
    }
    if (audioContextRef.current) {
      void audioContextRef.current.close().catch(() => {})
      audioContextRef.current = null
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop())
      streamRef.current = null
    }
    setVolume(0)
    vadAboveThresholdSinceRef.current = null
    interruptTriggeredRef.current = false
  }, [])

  useEffect(() => {
    if (resetKey === undefined) return
    if (statusRef.current === 'idle') return
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop()
      } catch {
        // ignore
      }
    }
    stopAudioAnalysis()
    finalTextRef.current = ''
    interimTranscriptRef.current = ''
    setInterimTranscript('')
    setErrorMsg('')
    setStatus('idle')
  }, [resetKey, stopAudioAnalysis])

  const startAudioAnalysis = useCallback(async (stream: MediaStream) => {
    try {
      const AudioContext =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
      const ctx = new AudioContext()
      audioContextRef.current = ctx

      const source = ctx.createMediaStreamSource(stream)
      const analyser = ctx.createAnalyser()
      analyser.fftSize = 256
      source.connect(analyser)
      analyserRef.current = analyser

      const dataArray = new Uint8Array(analyser.frequencyBinCount)

      const tick = () => {
        if (!analyserRef.current) return
        analyserRef.current.getByteFrequencyData(dataArray)
        let sum = 0
        for (let i = 0; i < dataArray.length; i++) {
          sum += dataArray[i]
        }
        const avg = sum / dataArray.length / 255
        setVolume(avg)

        if (
          avatarStatusRef.current === 'speaking' &&
          onUserInterruptRef.current &&
          !interruptTriggeredRef.current
        ) {
          const now = performance.now()
          if (avg > VAD_START_THRESHOLD) {
            if (vadAboveThresholdSinceRef.current === null) {
              vadAboveThresholdSinceRef.current = now
            } else if (now - vadAboveThresholdSinceRef.current >= VAD_START_DURATION_MS) {
              interruptTriggeredRef.current = true
              vadAboveThresholdSinceRef.current = null
              onUserInterruptRef.current()
            }
          } else {
            vadAboveThresholdSinceRef.current = null
          }
        }

        rafRef.current = requestAnimationFrame(tick)
      }
      tick()
    } catch {
      // ignore audio analysis errors
    }
  }, [])

  const initRecognition = useCallback(() => {
    const SpeechRecognition =
      (window as unknown as { SpeechRecognition?: typeof SpeechRecognition }).SpeechRecognition ||
      (window as unknown as { webkitSpeechRecognition?: typeof SpeechRecognition })
        .webkitSpeechRecognition

    if (!SpeechRecognition) {
      setIsSupported(false)
      return null
    }

    const recognition = new SpeechRecognition()
    recognition.continuous = true
    recognition.interimResults = true
    recognition.lang = 'zh-CN'

    recognition.onresult = (event: SpeechRecognitionEvent) => {
      let interim = ''
      let final = ''

      for (let i = event.resultIndex; i < event.results.length; i++) {
        const transcript = event.results[i][0].transcript
        if (event.results[i].isFinal) {
          final += transcript
        } else {
          interim += transcript
        }
      }

      if (final) {
        finalTextRef.current += final
        onTranscriptChange(finalTextRef.current)
      }
      setInterimTranscript(interim)
      if (statusRef.current === 'listening') {
        setStatus('recognizing')
      }
    }

    recognition.onerror = (event: SpeechRecognitionErrorEvent) => {
      console.error('Speech recognition error:', event.error)
      if (event.error === 'not-allowed') {
        setErrorMsg('麦克风权限被拒绝，请在浏览器设置中允许麦克风访问')
      } else if (event.error === 'no-speech') {
        setErrorMsg('未检测到语音，请对着麦克风说话')
      } else if (event.error === 'audio-capture') {
        setErrorMsg('无法捕获音频，请检查麦克风设备')
      } else if (event.error === 'network') {
        setErrorMsg('网络错误，语音识别需要网络连接')
      } else {
        setErrorMsg(`识别出错：${event.error}`)
      }
      setStatus('error')
      stopAudioAnalysis()
    }

    recognition.onend = () => {
      if (statusRef.current === 'listening' || statusRef.current === 'recognizing') {
        if (isRestartingRef.current) return
        isRestartingRef.current = true
        setStatus((prev) => (prev === 'recognizing' ? 'listening' : prev))
        try {
          recognition.start()
        } catch {
          // ignore
        } finally {
          setTimeout(() => {
            isRestartingRef.current = false
          }, 100)
        }
      }
    }

    return recognition
  }, [onTranscriptChange, stopAudioAnalysis])

  const startListening = useCallback(async () => {
    if (statusRef.current === 'listening' || statusRef.current === 'recognizing') {
      return
    }

    if (!recognitionRef.current) {
      recognitionRef.current = initRecognition()
    }

    if (!recognitionRef.current) {
      setErrorMsg('当前浏览器不支持语音识别，请使用 Chrome 或 Edge 浏览器')
      setStatus('error')
      return
    }

    setErrorMsg('')
    setInterimTranscript('')
    finalTextRef.current = ''
    interimTranscriptRef.current = ''
    onTranscriptChange('')
    interruptTriggeredRef.current = false
    vadAboveThresholdSinceRef.current = null
    isRestartingRef.current = false

    try {
      if (!streamRef.current) {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
        streamRef.current = stream
        void startAudioAnalysis(stream)
      }

      recognitionRef.current.start()
      setStatus('listening')
    } catch (err) {
      console.error('Failed to start speech recognition:', err)
      if (err instanceof Error && err.name === 'NotAllowedError') {
        setErrorMsg('麦克风权限被拒绝，请在浏览器设置中允许麦克风访问')
      } else {
        setErrorMsg('启动语音识别失败，请检查麦克风设备')
      }
      setStatus('error')
      stopAudioAnalysis()
    }
  }, [initRecognition, onTranscriptChange, startAudioAnalysis, stopAudioAnalysis])

  const stopListening = useCallback(() => {
    isRestartingRef.current = false
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop()
      } catch {
        // ignore
      }
    }

    const currentInterim = interimTranscriptRef.current
    if (currentInterim) {
      finalTextRef.current += currentInterim
      onTranscriptChange(finalTextRef.current)
      setInterimTranscript('')
      interimTranscriptRef.current = ''
    }

    stopAudioAnalysis()
    setStatus('idle')
  }, [onTranscriptChange, stopAudioAnalysis])

  const toggleListening = useCallback(() => {
    if (status === 'listening' || status === 'recognizing') {
      stopListening()
    } else {
      void startListening()
    }
  }, [status, startListening, stopListening])

  useEffect(() => {
    return () => {
      if (recognitionRef.current) {
        try {
          recognitionRef.current.stop()
        } catch {
          // ignore
        }
      }
      stopAudioAnalysis()
    }
  }, [stopAudioAnalysis])

  const isActive = status === 'listening' || status === 'recognizing'

  return (
    <div className={cn('flex flex-col gap-3', className)}>
      {interimTranscript && (
        <div className="text-sm text-muted-foreground italic">
          <span className="text-primary/60">正在识别：</span>
          {interimTranscript}
          <span className="animate-pulse">|</span>
        </div>
      )}

      <div className="flex items-center gap-3">
        <Button
          type="button"
          variant={isActive ? 'default' : 'outline'}
          size="lg"
          onClick={toggleListening}
          disabled={disabled}
          className={cn(
            'relative gap-2 font-medium transition-all min-w-[140px]',
            isActive && 'bg-red-600 hover:bg-red-700 text-white',
            status === 'error' && 'border-destructive text-destructive',
          )}
        >
          {status === 'error' ? (
            <AlertCircleIcon className="size-5" />
          ) : isActive ? (
            <div className="relative">
              <MicIcon className="size-5 animate-pulse" />
              <span className="absolute -top-1 -right-1 flex size-2.5">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-white opacity-75" />
                <span className="relative inline-flex size-2.5 rounded-full bg-white" />
              </span>
            </div>
          ) : (
            <MicOffIcon className="size-5" />
          )}
          <span>
            {status === 'error'
              ? '识别失败'
              : isActive
                ? status === 'recognizing'
                  ? '识别中...'
                  : '正在录音...'
                : '语音输入'}
          </span>
        </Button>

        {isActive && (
          <div className="flex items-center gap-2">
            <div className="flex items-end gap-0.5 h-6">
              {[...Array(5)].map((_, i) => (
                <div
                  key={i}
                  className="w-1 bg-red-500 rounded-full transition-all duration-75"
                  style={{
                    height: `${Math.max(4, Math.min(24, volume * 80 + i * 3))}px`,
                    opacity: 0.5 + volume * 0.5,
                  }}
                />
              ))}
            </div>
            <span className="text-xs text-muted-foreground">实时识别中</span>
          </div>
        )}

        {!isSupported && <span className="text-xs text-destructive">浏览器不支持语音识别</span>}
      </div>

      {status === 'error' && errorMsg && <p className="text-xs text-destructive">{errorMsg}</p>}

      {isActive && (
        <p className="text-xs text-muted-foreground">
          <Volume2Icon className="size-3 inline mr-1" />
          提示：说完后点击按钮结束识别，或继续说更多内容
        </p>
      )}
    </div>
  )
}
