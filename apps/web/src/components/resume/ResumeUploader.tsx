import { FileUp, Loader2, UploadCloud, X, AlertCircle, CheckCircle2 } from 'lucide-react'
import { useCallback, useRef, useState } from 'react'

import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { cn } from '@/lib/utils'
import { parseResume } from '@/services/resumeParserService'
import { ApiError } from '@/services/api'
import type { ParseResumeResponse } from '@/types/resume'

const MAX_FILE_SIZE = 5 * 1024 * 1024
const ACCEPTED_TYPES = [
  'application/pdf',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
]
const ACCEPTED_EXTENSIONS = ['.pdf', '.docx']

export interface ResumeUploaderProps {
  onParseSuccess: (result: ParseResumeResponse) => void
  disabled?: boolean
}

type UploadStatus = 'idle' | 'uploading' | 'success' | 'error'

export function ResumeUploader({ onParseSuccess, disabled = false }: ResumeUploaderProps) {
  const [isDragging, setIsDragging] = useState(false)
  const [status, setStatus] = useState<UploadStatus>('idle')
  const [fileName, setFileName] = useState('')
  const [errorMessage, setErrorMessage] = useState('')
  const fileInputRef = useRef<HTMLInputElement>(null)

  const validateFile = useCallback((file: File): string | null => {
    const extension = '.' + file.name.split('.').pop()?.toLowerCase()
    if (!ACCEPTED_EXTENSIONS.includes(extension) && !ACCEPTED_TYPES.includes(file.type)) {
      return '仅支持 PDF 和 DOCX 格式的文件'
    }
    if (file.size > MAX_FILE_SIZE) {
      return '文件大小不能超过 5MB'
    }
    return null
  }, [])

  const handleFile = useCallback(
    async (file: File) => {
      const validationError = validateFile(file)
      if (validationError) {
        setStatus('error')
        setErrorMessage(validationError)
        setFileName(file.name)
        return
      }

      setStatus('uploading')
      setFileName(file.name)
      setErrorMessage('')

      try {
        const result = await parseResume(file)
        setStatus('success')
        onParseSuccess(result)
      } catch (err) {
        setStatus('error')
        if (err instanceof ApiError) {
          setErrorMessage(err.message)
        } else {
          setErrorMessage('解析失败，请稍后重试')
        }
      }
    },
    [onParseSuccess, validateFile],
  )

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    setIsDragging(true)
  }, [])

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    setIsDragging(false)
  }, [])

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault()
      e.stopPropagation()
      setIsDragging(false)

      if (disabled || status === 'uploading') return

      const files = e.dataTransfer.files
      if (files.length > 0) {
        void handleFile(files[0])
      }
    },
    [disabled, handleFile, status],
  )

  const handleClick = useCallback(() => {
    if (disabled || status === 'uploading') return
    fileInputRef.current?.click()
  }, [disabled, status])

  const handleInputChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const files = e.target.files
      if (files && files.length > 0) {
        void handleFile(files[0])
      }
      if (fileInputRef.current) {
        fileInputRef.current.value = ''
      }
    },
    [handleFile],
  )

  const handleReset = useCallback(() => {
    setStatus('idle')
    setFileName('')
    setErrorMessage('')
  }, [])

  const formatFileSize = (bytes: number): string => {
    if (bytes < 1024) return bytes + ' B'
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB'
    return (bytes / (1024 * 1024)).toFixed(1) + ' MB'
  }

  return (
    <Card
      className={cn(
        'transition-all duration-200',
        isDragging && 'ring-2 ring-primary ring-offset-2',
        disabled && 'opacity-60 pointer-events-none',
      )}
      data-zone="resume-uploader"
    >
      <CardContent className="pt-6">
        <div
          className={cn(
            'relative flex flex-col items-center justify-center rounded-xl border-2 border-dashed px-6 py-8 text-center transition-all duration-200 cursor-pointer',
            isDragging
              ? 'border-primary bg-primary/5'
              : status === 'error'
                ? 'border-destructive/50 bg-destructive/5'
                : status === 'success'
                  ? 'border-emerald-500/50 bg-emerald-500/5'
                  : 'border-border hover:border-primary/50 hover:bg-muted/30',
            disabled && 'cursor-not-allowed',
          )}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          onClick={handleClick}
          role="button"
          tabIndex={disabled ? -1 : 0}
          aria-disabled={disabled}
          data-role="drop-zone"
          data-state={status}
        >
          <input
            ref={fileInputRef}
            type="file"
            accept=".pdf,.docx"
            onChange={handleInputChange}
            className="hidden"
            disabled={disabled || status === 'uploading'}
            data-role="file-input"
          />

          {status === 'idle' && (
            <>
              <div className="mb-3 flex size-14 items-center justify-center rounded-full bg-muted">
                <UploadCloud className="size-7 text-muted-foreground" aria-hidden="true" />
              </div>
              <div className="flex flex-col gap-1">
                <p className="text-sm font-medium text-foreground">
                  拖拽文件到此处，或点击选择文件
                </p>
                <p className="text-xs text-muted-foreground">支持 PDF、DOCX 格式，最大 5MB</p>
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="mt-4"
                onClick={(e) => {
                  e.stopPropagation()
                  handleClick()
                }}
                data-role="select-file-button"
              >
                <FileUp className="size-4" aria-hidden="true" />
                选择文件
              </Button>
            </>
          )}

          {status === 'uploading' && (
            <div className="flex flex-col items-center gap-3">
              <div className="flex size-14 items-center justify-center rounded-full bg-primary/10">
                <Loader2 className="size-7 animate-spin text-primary" aria-hidden="true" />
              </div>
              <div className="flex flex-col gap-1">
                <p className="text-sm font-medium text-foreground">正在解析简历...</p>
                <p className="text-xs text-muted-foreground">{fileName}</p>
              </div>
            </div>
          )}

          {status === 'success' && (
            <div className="flex flex-col items-center gap-3">
              <div className="flex size-14 items-center justify-center rounded-full bg-emerald-500/10">
                <CheckCircle2 className="size-7 text-emerald-500" aria-hidden="true" />
              </div>
              <div className="flex flex-col gap-1">
                <p className="text-sm font-medium text-foreground">解析成功</p>
                <p className="text-xs text-muted-foreground">{fileName}</p>
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="mt-1"
                onClick={(e) => {
                  e.stopPropagation()
                  handleReset()
                }}
                data-role="reupload-button"
              >
                <X className="size-4" aria-hidden="true" />
                重新上传
              </Button>
            </div>
          )}

          {status === 'error' && (
            <div className="flex flex-col items-center gap-3">
              <div className="flex size-14 items-center justify-center rounded-full bg-destructive/10">
                <AlertCircle className="size-7 text-destructive" aria-hidden="true" />
              </div>
              <div className="flex flex-col gap-1">
                <p className="text-sm font-medium text-foreground">解析失败</p>
                <p className="text-xs text-destructive">{errorMessage}</p>
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="mt-1"
                onClick={(e) => {
                  e.stopPropagation()
                  handleReset()
                }}
                data-role="retry-button"
              >
                <X className="size-4" aria-hidden="true" />
                重新上传
              </Button>
            </div>
          )}
        </div>

        {status === 'idle' && (
          <div className="mt-3 flex items-center justify-center gap-4 text-xs text-muted-foreground">
            <div className="flex items-center gap-1">
              <span className="inline-block size-1 rounded-full bg-blue-500" />
              PDF
            </div>
            <div className="flex items-center gap-1">
              <span className="inline-block size-1 rounded-full bg-blue-600" />
              DOCX
            </div>
            <div className="flex items-center gap-1">
              <span className="inline-block size-1 rounded-full bg-emerald-500" />
              最大 {formatFileSize(MAX_FILE_SIZE)}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  )
}
