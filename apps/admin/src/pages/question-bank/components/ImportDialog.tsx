import { useState, useRef } from 'react'
import { toast } from 'sonner'
import { X, Upload, Download, FileText, CheckCircle, XCircle, RefreshCw } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { importQuestions } from '@/services/questionBank'
import type { ImportResult, ImportDetail } from '@/types/questionBank'

interface ImportDialogProps {
  open: boolean
  onClose: () => void
  onSuccess: () => void
}

export function ImportDialog({ open, onClose, onSuccess }: ImportDialogProps) {
  const [file, setFile] = useState<File | null>(null)
  const [importing, setImporting] = useState(false)
  const [result, setResult] = useState<ImportResult | null>(null)
  const [dragOver, setDragOver] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)

  function handleReset() {
    setFile(null)
    setResult(null)
    if (fileInputRef.current) {
      fileInputRef.current.value = ''
    }
  }

  function handleClose() {
    handleReset()
    onClose()
  }

  function handleFileSelect(e: React.ChangeEvent<HTMLInputElement>) {
    const selectedFile = e.target.files?.[0]
    if (selectedFile) {
      if (!selectedFile.name.endsWith('.csv')) {
        toast.error('请上传 CSV 格式的文件')
        return
      }
      setFile(selectedFile)
      setResult(null)
    }
  }

  function handleDrop(e: React.DragEvent<HTMLDivElement>) {
    e.preventDefault()
    setDragOver(false)
    const droppedFile = e.dataTransfer.files?.[0]
    if (droppedFile) {
      if (!droppedFile.name.endsWith('.csv')) {
        toast.error('请上传 CSV 格式的文件')
        return
      }
      setFile(droppedFile)
      setResult(null)
    }
  }

  function downloadTemplate() {
    const template =
      '题型,题干,选项A,选项B,选项C,选项D,正确答案,难度,分类,解析,关键词\n' +
      'single_choice,以下哪个是Python的关键字?,for,loop,iterate,repeat,A,easy,Python基础,Python中for是关键字,关键字;Python\n' +
      'true_false,JavaScript是一种强类型语言。,,,A,medium,JavaScript基础,JS是弱类型语言,JavaScript;类型系统\n'

    const blob = new Blob(['\ufeff' + template], { type: 'text/csv;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = '题目导入模板.csv'
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)

    toast.success('模板下载成功')
  }

  async function handleImport() {
    if (!file) {
      toast.error('请选择要导入的文件')
      return
    }

    setImporting(true)
    try {
      const importResult = await importQuestions(file)
      setResult(importResult)
      if (importResult.success_count > 0) {
        toast.success(`成功导入 ${importResult.success_count} 道题目`)
        onSuccess()
      }
      if (importResult.fail_count > 0) {
        toast.warning(`${importResult.fail_count} 道题目导入失败`)
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : '导入失败'
      toast.error(message)
    } finally {
      setImporting(false)
    }
  }

  if (!open) return null

  const successDetails = result?.details.filter((d: ImportDetail) => d.success) || []
  const failDetails = result?.details.filter((d: ImportDetail) => !d.success) || []

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
      <div className="bg-card rounded-xl shadow-xl w-full max-w-2xl mx-4 max-h-[80vh] flex flex-col">
        <div className="flex items-center justify-between p-4 border-b flex-shrink-0">
          <h3 className="text-lg font-semibold flex items-center gap-2">
            <Upload className="w-5 h-5" />
            批量导入题目
          </h3>
          <Button variant="ghost" size="icon" onClick={handleClose}>
            <X className="w-5 h-5" />
          </Button>
        </div>

        <div className="p-4 flex-1 overflow-auto">
          {!result ? (
            <div className="space-y-4">
              {/* 模板下载 */}
              <div className="flex items-center justify-between p-3 rounded-lg bg-muted/50">
                <div className="flex items-center gap-3">
                  <FileText className="w-5 h-5 text-muted-foreground" />
                  <div>
                    <p className="text-sm font-medium">下载导入模板</p>
                    <p className="text-xs text-muted-foreground">CSV 格式，支持多种题型</p>
                  </div>
                </div>
                <Button variant="outline" size="sm" onClick={downloadTemplate}>
                  <Download className="w-4 h-4" />
                  下载模板
                </Button>
              </div>

              {/* 文件上传区域 */}
              <div
                className={`border-2 border-dashed rounded-xl p-8 text-center transition-colors cursor-pointer ${
                  dragOver
                    ? 'border-primary bg-primary/5'
                    : 'border-border hover:border-primary/50 hover:bg-muted/30'
                }`}
                onDragOver={(e) => {
                  e.preventDefault()
                  setDragOver(true)
                }}
                onDragLeave={() => setDragOver(false)}
                onDrop={handleDrop}
                onClick={() => fileInputRef.current?.click()}
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".csv"
                  className="hidden"
                  onChange={handleFileSelect}
                />
                {file ? (
                  <div className="space-y-2">
                    <FileText className="w-12 h-12 mx-auto text-primary" />
                    <p className="font-medium">{file.name}</p>
                    <p className="text-sm text-muted-foreground">
                      {(file.size / 1024).toFixed(2)} KB
                    </p>
                    <p className="text-xs text-muted-foreground">点击重新选择文件</p>
                  </div>
                ) : (
                  <div className="space-y-2">
                    <Upload className="w-12 h-12 mx-auto text-muted-foreground" />
                    <p className="font-medium">拖拽文件到此处，或点击选择文件</p>
                    <p className="text-sm text-muted-foreground">支持 CSV 格式文件</p>
                  </div>
                )}
              </div>

              {/* 格式说明 */}
              <div className="p-3 rounded-lg bg-muted/30 text-sm text-muted-foreground">
                <p className="font-medium text-foreground mb-2">CSV 格式说明：</p>
                <ul className="space-y-1 list-disc list-inside">
                  <li>题型：single_choice / multiple_choice / true_false / short_answer / essay / coding</li>
                  <li>正确答案：单选/判断填选项字母，多选填字母组合（如 AC）</li>
                  <li>难度：easy / medium / hard</li>
                  <li>关键词：多个关键词用分号分隔</li>
                </ul>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              {/* 导入结果统计 */}
              <div className="grid grid-cols-3 gap-4">
                <div className="p-4 rounded-lg bg-muted/50 text-center">
                  <p className="text-2xl font-bold">{result.total_count}</p>
                  <p className="text-sm text-muted-foreground">总题数</p>
                </div>
                <div className="p-4 rounded-lg bg-success/10 text-center">
                  <p className="text-2xl font-bold text-success">{result.success_count}</p>
                  <p className="text-sm text-muted-foreground">成功</p>
                </div>
                <div className="p-4 rounded-lg bg-destructive/10 text-center">
                  <p className="text-2xl font-bold text-destructive">{result.fail_count}</p>
                  <p className="text-sm text-muted-foreground">失败</p>
                </div>
              </div>

              {/* 失败详情 */}
              {failDetails.length > 0 && (
                <div className="space-y-2">
                  <p className="font-medium flex items-center gap-2">
                    <XCircle className="w-4 h-4 text-destructive" />
                    失败详情
                  </p>
                  <div className="max-h-48 overflow-auto rounded-lg border">
                    <table className="w-full text-sm">
                      <thead className="bg-muted/50 sticky top-0">
                        <tr>
                          <th className="text-left p-2 w-16">行号</th>
                          <th className="text-left p-2">题干</th>
                          <th className="text-left p-2">错误原因</th>
                        </tr>
                      </thead>
                      <tbody>
                        {failDetails.map((detail: ImportDetail, index: number) => (
                          <tr key={index} className="border-t">
                            <td className="p-2">{detail.row}</td>
                            <td className="p-2 truncate max-w-[200px]">{detail.title || '-'}</td>
                            <td className="p-2 text-destructive">{detail.error_message}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* 成功列表 */}
              {successDetails.length > 0 && (
                <div className="space-y-2">
                  <p className="font-medium flex items-center gap-2">
                    <CheckCircle className="w-4 h-4 text-success" />
                    成功导入
                  </p>
                  <div className="max-h-32 overflow-auto rounded-lg border">
                    <table className="w-full text-sm">
                      <thead className="bg-muted/50 sticky top-0">
                        <tr>
                          <th className="text-left p-2 w-16">行号</th>
                          <th className="text-left p-2">题干</th>
                        </tr>
                      </thead>
                      <tbody>
                        {successDetails.map((detail: ImportDetail, index: number) => (
                          <tr key={index} className="border-t">
                            <td className="p-2">{detail.row}</td>
                            <td className="p-2 truncate max-w-[300px]">{detail.title}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              <div className="flex justify-center pt-2">
                <Button variant="outline" onClick={handleReset}>
                  <RefreshCw className="w-4 h-4" />
                  重新导入
                </Button>
              </div>
            </div>
          )}
        </div>

        <div className="flex justify-end gap-2 p-4 border-t flex-shrink-0">
          <Button variant="outline" onClick={handleClose} disabled={importing}>
            关闭
          </Button>
          {!result && (
            <Button onClick={handleImport} disabled={!file || importing}>
              {importing ? '导入中...' : '开始导入'}
            </Button>
          )}
        </div>
      </div>
    </div>
  )
}
