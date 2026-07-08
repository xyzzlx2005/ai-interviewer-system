import { useEffect, useState } from 'react'
import { toast } from 'sonner'
import { RefreshCw, ChevronLeft, ChevronRight } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Select } from '@/components/ui/select'
import { Badge } from '@/components/ui/badge'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import {
  getUserOperationLogs,
  type UserOperationLogItem,
} from '@/services/user-logs'
import { formatDateTime } from '@/lib/format'

const operationTypeMap: Record<string, { label: string; variant: string }> = {
  register: { label: '注册', variant: 'default' },
  login: { label: '登录', variant: 'default' },
  interview_start: { label: '开始面试', variant: 'success' },
  interview_end: { label: '结束面试', variant: 'warning' },
  resume_create: { label: '创建简历', variant: 'success' },
  resume_update: { label: '更新简历', variant: 'warning' },
  assessment_start: { label: '开始测评', variant: 'success' },
  assessment_end: { label: '完成测评', variant: 'warning' },
}

const targetTypeMap: Record<string, string> = {
  interview: '面试',
  resume: '简历',
  assessment: '测评',
  position: '职位',
}

export default function UserLogsPage() {
  const [logs, setLogs] = useState<UserOperationLogItem[]>([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [pageSize] = useState(20)
  const [loading, setLoading] = useState(false)
  const [operationType, setOperationType] = useState('')
  const [targetType, setTargetType] = useState('')

  useEffect(() => {
    loadLogs()
  }, [page, operationType, targetType])

  async function loadLogs() {
    setLoading(true)
    try {
      const result = await getUserOperationLogs({
        page,
        page_size: pageSize,
        operation_type: operationType || undefined,
        target_type: targetType || undefined,
      })
      setLogs(result.items)
      setTotal(result.total)
    } catch (err) {
      const message = err instanceof Error ? err.message : '加载失败'
      toast.error(message)
    } finally {
      setLoading(false)
    }
  }

  function handleReset() {
    setOperationType('')
    setTargetType('')
    setPage(1)
    setTimeout(loadLogs, 0)
  }

  const totalPages = Math.ceil(total / pageSize)

  function getOperationBadge(type: string) {
    const config = operationTypeMap[type] || { label: type, variant: 'secondary' }
    return <Badge variant={config.variant as any}>{config.label}</Badge>
  }

  function getTargetTypeLabel(type: string | null | undefined) {
    if (!type) return '-'
    return targetTypeMap[type] || type
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">用户操作日志</h1>
        <p className="text-muted-foreground mt-1">查看用户操作记录</p>
      </div>

      <Card>
        <CardContent className="p-4">
          <div className="flex flex-wrap gap-4 items-end">
            <div className="w-40">
              <label className="text-sm text-muted-foreground mb-1 block">操作类型</label>
              <Select
                value={operationType}
                onChange={(e) => setOperationType(e.target.value)}
              >
                <option value="">全部</option>
                <option value="register">注册</option>
                <option value="login">登录</option>
                <option value="interview_start">开始面试</option>
                <option value="interview_end">结束面试</option>
                <option value="resume_create">创建简历</option>
                <option value="resume_update">更新简历</option>
                <option value="assessment_start">开始测评</option>
                <option value="assessment_end">完成测评</option>
              </Select>
            </div>

            <div className="w-40">
              <label className="text-sm text-muted-foreground mb-1 block">操作对象</label>
              <Select value={targetType} onChange={(e) => setTargetType(e.target.value)}>
                <option value="">全部</option>
                <option value="interview">面试</option>
                <option value="resume">简历</option>
                <option value="assessment">测评</option>
              </Select>
            </div>

            <div className="flex gap-2">
              <Button variant="outline" onClick={handleReset}>
                <RefreshCw className="w-4 h-4" />
                重置
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle>日志列表</CardTitle>
          <Badge variant="secondary">共 {total} 条</Badge>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>ID</TableHead>
                <TableHead>用户名</TableHead>
                <TableHead>操作类型</TableHead>
                <TableHead>操作对象</TableHead>
                <TableHead>对象ID</TableHead>
                <TableHead>IP地址</TableHead>
                <TableHead>操作时间</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading && (
                <TableRow>
                  <TableCell colSpan={7} className="text-center py-8 text-muted-foreground">
                    加载中...
                  </TableCell>
                </TableRow>
              )}

              {!loading && logs.length === 0 && (
                <TableRow>
                  <TableCell colSpan={7} className="text-center py-8 text-muted-foreground">
                    暂无数据
                  </TableCell>
                </TableRow>
              )}

              {!loading &&
                logs.map((log) => (
                  <TableRow key={log.id}>
                    <TableCell>{log.id}</TableCell>
                    <TableCell>{log.username || '-'}</TableCell>
                    <TableCell>{getOperationBadge(log.operation_type)}</TableCell>
                    <TableCell>{getTargetTypeLabel(log.target_type)}</TableCell>
                    <TableCell>{log.target_id || '-'}</TableCell>
                    <TableCell>{log.ip_address || '-'}</TableCell>
                    <TableCell>
                      {formatDateTime(log.created_at)}
                    </TableCell>
                  </TableRow>
                ))}
            </TableBody>
          </Table>
        </CardContent>

        <div className="flex items-center justify-between p-4 border-t">
          <p className="text-sm text-muted-foreground">
            第 {page} / {totalPages || 1} 页，共 {total} 条
          </p>
          <div className="flex gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={page <= 1 || loading}
            >
              <ChevronLeft className="w-4 h-4" />
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              disabled={page >= totalPages || loading}
            >
              <ChevronRight className="w-4 h-4" />
            </Button>
          </div>
        </div>
      </Card>
    </div>
  )
}
