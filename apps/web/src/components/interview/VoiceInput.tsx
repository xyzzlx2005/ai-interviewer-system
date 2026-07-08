import { useEffect, useRef, useState } from 'react'
import { MicIcon, MicOffIcon, Loader2Icon, AlertCircleIcon, Volume2Icon } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

interface VoiceInputVisualizerProps {
  volume: number
  isListening: boolean
  isRecording: boolean
  isRecognizing: boolean
  error?: string | null
}

function VoiceWaveform({ volume, isActive }: { volume: number; isActive: boolean }) {
  const barCount = 32
  const bars = useRef<number[]>(new Array(barCount).fill(0))
  const [, forceUpdate] = useState(0)

  useEffect(() => {
    if (!isActive) {
      bars.current = new Array(barCount).fill(0)
      return
    }

    let animationId: number
    const animate = () => {
      const newBars = [...bars.current]
      newBars.shift()
      const targetHeight = Math.min(1, volume * 3)
      const jitter = (Math.random() - 0.5) * 0.2
      newBars.push(Math.max(0.05, Math.min(1, targetHeight + jitter)))
      bars.current = newBars
      forceUpdate((n) => n + 1)
      animationId = requestAnimationFrame(animate)
    }

    animationId = requestAnimationFrame(animate)
    return () => cancelAnimationFrame(animationId)
  }, [volume, isActive])

  return (
    <div className="flex items-end justify-center gap-0.5 h-12">
      {bars.current.map((height, i) => (
        <div
          key={i}
          className={cn(
            'w-1 rounded-full transition-all duration-75',
            isActive ? 'bg-primary' : 'bg-muted',
          )}
          style={{
            height: `${Math.max(4, height * 48)}px`,
            opacity: isActive ? 0.6 + height * 0.4 : 0.3,
          }}
        />
      ))}
    </div>
  )
}

function VolumeMeter({ volume }: { volume: number }) {
  const percentage = Math.min(100, volume * 300)
  let color = 'bg-muted'
  if (percentage > 10) color = 'bg-green-500'
  if (percentage > 40) color = 'bg-yellow-500'
  if (percentage > 70) color = 'bg-red-500'

  return (
    <div className="flex items-center gap-2">
      <Volume2Icon className="size-4 text-muted-foreground" />
      <div className="relative w-24 h-2 bg-muted rounded-full overflow-hidden">
        <div
          className={cn(
            'absolute left-0 top-0 h-full rounded-full transition-all duration-100',
            color,
          )}
          style={{ width: `${percentage}%` }}
        />
      </div>
    </div>
  )
}

export function VoiceInputVisualizer({
  volume,
  isListening,
  isRecording,
  isRecognizing,
  error,
}: VoiceInputVisualizerProps) {
  const isActive = isListening || isRecording || isRecognizing

  let statusText = '点击开启语音输入'
  let statusColor = 'text-muted-foreground'
  let StatusIcon = MicIcon

  if (error) {
    statusText = error
    statusColor = 'text-destructive'
    StatusIcon = AlertCircleIcon
  } else if (isRecognizing) {
    statusText = '识别中...'
    statusColor = 'text-amber-500'
    StatusIcon = Loader2Icon
  } else if (isRecording) {
    statusText = '正在录音，说完自动识别'
    statusColor = 'text-green-500'
    StatusIcon = MicIcon
  } else if (isListening) {
    statusText = '监听中，等待语音输入'
    statusColor = 'text-primary'
    StatusIcon = MicIcon
  }

  return (
    <div className="flex flex-col items-center gap-3 p-4 rounded-xl border bg-card/50">
      <div className="w-full">
        <VoiceWaveform volume={volume} isActive={isActive} />
      </div>

      <div className="flex items-center gap-2">
        <StatusIcon
          className={cn(
            'size-4',
            isRecognizing && 'animate-spin',
            isRecording && 'animate-pulse',
            statusColor,
          )}
        />
        <span className={cn('text-sm font-medium', statusColor)}>{statusText}</span>
      </div>

      {isListening && <VolumeMeter volume={volume} />}
    </div>
  )
}

interface VoiceInputButtonProps {
  isActive: boolean
  isLoading: boolean
  onClick: () => void
  disabled?: boolean
  error?: string | null
  className?: string
}

export function VoiceInputButton({
  isActive,
  isLoading,
  onClick,
  disabled,
  error,
  className,
}: VoiceInputButtonProps) {
  return (
    <Button
      type="button"
      variant={isActive ? 'default' : 'outline'}
      size="lg"
      onClick={onClick}
      disabled={disabled || isLoading}
      className={cn(
        'relative gap-2 font-medium transition-all',
        isActive && 'bg-green-600 hover:bg-green-700 text-white',
        error && 'border-destructive text-destructive',
        className,
      )}
    >
      {isLoading ? (
        <Loader2Icon className="size-5 animate-spin" />
      ) : isActive ? (
        <MicIcon className="size-5 animate-pulse" />
      ) : error ? (
        <AlertCircleIcon className="size-5" />
      ) : (
        <MicOffIcon className="size-5" />
      )}
      <span>{isLoading ? '识别中...' : isActive ? '关闭麦克风' : '语音输入'}</span>

      {isActive && (
        <span className="absolute -top-1 -right-1 flex size-3">
          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-green-400 opacity-75" />
          <span className="relative inline-flex size-3 rounded-full bg-green-500" />
        </span>
      )}
    </Button>
  )
}
