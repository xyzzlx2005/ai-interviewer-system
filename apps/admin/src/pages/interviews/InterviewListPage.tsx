import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { toast } from 'sonner'
import {
  Search,
  RefreshCw,
  Eye,
  FileText,
  Download,
  ChevronLeft,
  ChevronRight,
  MessageSquare,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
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
  getInterviewList,
  exportInterviewsCsv,
  downloadCsv,
} from '@/services/interviews'
import { formatDateTime } from '@/lib/format'
import {
  InterviewStatus,
  ReportStatus,
  interviewStatusMap,
  reportStatusMap,
  type InterviewListItem,
} from '@/types/interview'

function formatDuration(seconds: number | null | undefined): string {
  if (!seconds) return '-'
  const mins = Math.floor(seconds / 60)
  const secs = seconds % 60
  return `${mins}分${secs}秒`
}

export default function InterviewListPage() {
  const navigate = useNavigate()
  const [interviews, setInterviews] = useState<InterviewListItem[]>([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [pageSize] = useState(20)
  const [loading, setLoading] = useState(false)
  const [exporting, setExporting] = useState(false)

  // 筛选条件
  const [keyword, setKeyword] = useState('')
  const [positionId, setPositionId] = useState<string>('')
  const [statusFilter, setStatusFilter] = useState<string>('')
  const [reportStatusFilter, setReportStatusFilter] = useState<string>('')
  const [startDate, setStartDate] = useState('')
  const [endDate, setEndDate] = useState('')
  const [minScore, setMinScore] = useState('')
  const [maxScore, setMaxScore] = useState('')

  useEffect(() => {
    loadInterviews()
  }, [page, statusFilter, reportStatusFilter, positionId, startDate, endDate, minScore, maxScore])

  async function loadInterviews() {
    setLoading(true)
    try {
      const result = await getInterviewList({
        page,
        page_size: pageSize,
        keyword: keyword || undefined,
        position_id: positionId ? Number(positionId) : undefined,
        status: statusFilter as InterviewStatus | '',
        report_status: reportStatusFilter as ReportStatus | '',
        start_date: startDate || undefined,
        end_date: endDate || undefined,
        min_score: minScore ? Number(minScore) : undefined,
        max_score: maxScore ? Number(maxScore) : undefined,
      })
      setInterviews(result.items)
      setTotal(result.total)
    } catch (err) {
      const message = err instanceof Error ? err.message : '加载失败'
      toast.error(message)
    } finally {
      setLoading(false)
    }
  }

  function handleSearch() {
    setPage(1)
    loadInterviews()
  }

  function handleReset() {
    setKeyword('')
    setPositionId('')
    setStatusFilter('')
    setReportStatusFilter('')
    setStartDate('')
    setEndDate('')
    setMinScore('')
    setMaxScore('')
    setPage(1)
    setTimeout(loadInterviews, 0)
  }

  async function handleExport() {
    setExporting(true)
    try {
      const blob = await exportInterviewsCsv({
        keyword: keyword || undefined,
        position_id: positionId ? Number(positionId) : undefined,
        status: statusFilter as InterviewStatus | '',
        report_status: reportStatusFilter as ReportStatus | '',
        start_date: startDate || undefined,
        end_date: endDate || undefined,
        min_score: minScore ? Number(minScore) : undefined,
        max_score: maxScore ? Number(maxScore) : undefined,
      })
      const dateStr = new Date().toISOString().slice(0, 10)
      downloadCsv(blob, `interviews_${dateStr}.csv`)
      toast.success('导出成功')
    } catch (err) {
      const message = err instanceof Error ? err.message : '导出失败'
      toast.error(message)
    } finally {
      setExporting(false)
    }
  }

  const totalPages = Math.ceil(total / pageSize)

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">面试记录</h1>
        <p className="text-muted-foreground mt-1">查看和管理所有面试会话记录</p>
      </div>

      {/* 筛选栏 */}
      <Card>
        <CardContent className="p-4">
          <div className="flex flex-wrap gap-4 items-end">
            {/* 搜索框 */}
            <div className="flex-1 min-w-[200px]">
              <label className="text-sm text-muted-foreground mb-1 block">搜索</label>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input
                  placeholder="用户昵称/用户名"
                  value={keyword}
                  onChange={(e) => setKeyword(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
                  className="pl-10"
                />
              </div>
            </div>

            {/* 岗位 */}
            <div className="w-40">
              <label className="text-sm text-muted-foreground mb-1 block">岗位</label>
              <Select value={positionId} onChange={(e) => setPositionId(e.target.value)}>
                <option value="">全部岗位</option>
                <option value="1">前端开发</option>
                <option value="2">后端开发</option>
                <option value="3">产品经理</option>
                <option value="4">UI设计</option>
                <option value="5">数据分析</option>
                <option value="6">测试工程师</option>
              </Select>
            </div>

            {/* 面试状态 */}
            <div className="w-36">
              <label className="text-sm text-muted-foreground mb-1 block">面试状态</label>
              <Select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
                <option value="">全部</option>
                <option value={InterviewStatus.IN_PROGRESS}>进行中</option>
                <option value={InterviewStatus.COMPLETED}>已完成</option>
                <option value={InterviewStatus.CANCELLED}>已取消</option>
              </Select>
            </div>

            {/* 报告状态 */}
            <div className="w-36">
              <label className="text-sm text-muted-foreground mb-1 block">报告状态</label>
              <Select
                value={reportStatusFilter}
                onChange={(e) => setReportStatusFilter(e.target.value)}
              >
                <option value="">全部</option>
                <option value={ReportStatus.PENDING}>待生成</option>
                <option value={ReportStatus.GENERATING}>生成中</option>
                <option value={ReportStatus.COMPLETED}>已完成</option>
                <option value={ReportStatus.FAILED}>失败</option>
              </Select>
            </div>
          </div>

          {/* 第二行筛选 */}
          <div className="flex flex-wrap gap-4 items-end mt-4">
            {/* 开始日期 */}
            <div className="w-44">
              <label className="text-sm text-muted-foreground mb-1 block">开始日期</label>
              <Input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
              />
            </div>

            {/* 结束日期 */}
            <div className="w-44">
              <label className="text-sm text-muted-foreground mb-1 block">结束日期</label>
              <Input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
              />
            </div>

            {/* 最低分 */}
            <div className="w-28">
              <label className="text-sm text-muted-foreground mb-1 block">最低分</label>
              <Input
                type="number"
                min="0"
                max="100"
                placeholder="0"
                value={minScore}
                onChange={(e) => setMinScore(e.target.value)}
              />
            </div>

            {/* 最高分 */}
            <div className="w-28">
              <label className="text-sm text-muted-foreground mb-1 block">最高分</label>
              <Input
                type="number"
                min="0"
                max="100"
                placeholder="100"
                value={maxScore}
                onChange={(e) => setMaxScore(e.target.value)}
              />
            </div>

            <div className="flex gap-2 ml-auto">
              <Button onClick={handleSearch}>
                <Search className="w-4 h-4" />
                搜索
              </Button>
              <Button variant="outline" onClick={handleReset}>
                <RefreshCw className="w-4 h-4" />
                重置
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* 面试列表 */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle className="flex items-center gap-2">
            <MessageSquare className="w-5 h-5" />
            面试列表
          </CardTitle>
          <div className="flex items-center gap-3">
            <Badge variant="secondary">共 {total} 条</Badge>
            <Button variant="outline" size="sm" onClick={handleExport} disabled={exporting}>
              <Download className="w-4 h-4 mr-1" />
              {exporting ? '导出中...' : '导出 CSV'}
            </Button>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>ID</TableHead>
                <TableHead>用户</TableHead>
                <TableHead>岗位</TableHead>
                <TableHead>状态</TableHead>
                <TableHead>得分</TableHead>
                <TableHead>题数</TableHead>
                <TableHead>时长</TableHead>
                <TableHead>报告状态</TableHead>
                <TableHead>开始时间</TableHead>
                <TableHead>操作</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading && (
                <TableRow>
                  <TableCell colSpan={10} className="text-center py-8 text-muted-foreground">
                    加载中...
                  </TableCell>
                </TableRow>
              )}

              {!loading && interviews.length === 0 && (
                <TableRow>
                  <TableCell colSpan={10} className="text-center py-8 text-muted-foreground">
                    暂无数据
                  </TableCell>
                </TableRow>
              )}

              {!loading &&
                interviews.map((item) => {
                  const statusInfo = interviewStatusMap[item.status] || { label: item.status, variant: 'secondary' as const }
                  const reportInfo = reportStatusMap[item.report_status] || { label: item.report_status, variant: 'secondary' as const }

                  return (
                    <TableRow key={item.id}>
                      <TableCell className="font-mono text-xs">#{item.id}</TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <div className="w-8 h-8 rounded-full bg-secondary flex items-center justify-center text-xs font-medium">
                            {item.user.nickname?.charAt(0) || '?'}
                          </div>
                          <div>
                            <p className="text-sm font-medium">{item.user.nickname}</p>
                            {item.user.username && (
                              <p className="text-xs text-muted-foreground">
                                @{item.user.username}
                              </p>
                            )}
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>{item.position.name}</TableCell>
                      <TableCell>
                        <Badge variant={statusInfo.variant}>{statusInfo.label}</Badge>
                      </TableCell>
                      <TableCell className="font-medium">
                        {item.final_score != null ? item.final_score.toFixed(1) : '-'}
                      </TableCell>
                      <TableCell>{item.question_count}</TableCell>
                      <TableCell>{formatDuration(item.duration_seconds)}</TableCell>
                      <TableCell>
                        <Badge variant={reportInfo.variant}>{reportInfo.label}</Badge>
                      </TableCell>
                      <TableCell className="text-muted-foreground text-sm">
                        {formatDateTime(item.started_at)}
                      </TableCell>
                      <TableCell>
                        <div className="flex gap-1">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => navigate(`/interviews/${item.id}`)}
                            title="查看详情"
                          >
                            <Eye className="w-4 h-4" />
                          </Button>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => navigate(`/interviews/${item.id}/report`)}
                            title="查看报告"
                            disabled={item.report_status !== ReportStatus.COMPLETED}
                          >
                            <FileText className="w-4 h-4" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  )
                })}
            </TableBody>
          </Table>
        </CardContent>

        {/* 分页 */}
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
