import { useEffect, useRef, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { toast } from 'sonner'
import {
  ArrowLeft,
  FileText,
  Clock,
  Calendar,
  Target,
  MessageSquare,
  Award,
  User,
  Loader2,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { getInterviewDetail } from '@/services/interviews'
import { formatDateTime } from '@/lib/format'
import {
  interviewStatusMap,
  reportStatusMap,
  ReportStatus,
  type InterviewDetail as InterviewDetailType,
  type InterviewMessage,
} from '@/types/interview'

function formatDuration(seconds: number | null | undefined): string {
  if (!seconds) return '-'
  const mins = Math.floor(seconds / 60)
  const secs = seconds % 60
  return `${mins}分${secs}秒`
}

export default function InterviewDetailPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const [detail, setDetail] = useState<InterviewDetailType | null>(null)
  const [loading, setLoading] = useState(true)
  const messagesEndRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (id) {
      loadDetail()
    }
  }, [id])

  async function loadDetail() {
    setLoading(true)
    try {
      const result = await getInterviewDetail(Number(id))
      setDetail(result)
    } catch (err) {
      const message = err instanceof Error ? err.message : '加载失败'
      toast.error(message)
    } finally {
      setLoading(false)
    }
  }

  // 按题目分组消息
  function groupMessagesByQuestion(messages: InterviewMessage[]) {
    const groups: { questionIndex: number | null; messages: InterviewMessage[] }[] = []
    let currentGroup: { questionIndex: number | null; messages: InterviewMessage[] } | null =
      null

    for (const msg of messages) {
      const qIndex = msg.question_index ?? null
      if (!currentGroup || currentGroup.questionIndex !== qIndex) {
        currentGroup = { questionIndex: qIndex, messages: [msg] }
        groups.push(currentGroup)
      } else {
        currentGroup.messages.push(msg)
      }
    }

    return groups
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="w-8 h-8 animate-spin text-muted-foreground" />
      </div>
    )
  }

  if (!detail) {
    return (
      <div className="space-y-6">
        <Button variant="outline" onClick={() => navigate('/interviews')}>
          <ArrowLeft className="w-4 h-4 mr-2" />
          返回列表
        </Button>
        <div className="text-center py-12 text-muted-foreground">面试记录不存在</div>
      </div>
    )
  }

  const statusInfo = interviewStatusMap[detail.status]
  const reportInfo = reportStatusMap[detail.report_status]
  const messageGroups = groupMessagesByQuestion(detail.messages)

  return (
    <div className="space-y-6">
      {/* 顶部操作栏 */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Button variant="outline" onClick={() => navigate('/interviews')}>
            <ArrowLeft className="w-4 h-4 mr-2" />
            返回列表
          </Button>
          <div>
            <h1 className="text-2xl font-bold">面试详情 #{detail.id}</h1>
            <p className="text-muted-foreground text-sm mt-1">
              {detail.position.name} - {detail.user.nickname}
            </p>
          </div>
        </div>
        <Button
          onClick={() => navigate(`/interviews/${detail.id}/report`)}
          disabled={detail.report_status !== ReportStatus.COMPLETED}
        >
          <FileText className="w-4 h-4 mr-2" />
          查看报告
        </Button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* 左侧基本信息 */}
        <div className="lg:col-span-1 space-y-4">
          {/* 用户信息 */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base flex items-center gap-2">
                <User className="w-4 h-4" />
                求职者信息
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-full bg-secondary flex items-center justify-center text-lg font-semibold">
                  {detail.user.nickname?.charAt(0) || '?'}
                </div>
                <div>
                  <p className="font-medium">{detail.user.nickname}</p>
                  {detail.user.username && (
                    <p className="text-sm text-muted-foreground">@{detail.user.username}</p>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>

          {/* 面试信息 */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base flex items-center gap-2">
                <Target className="w-4 h-4" />
                面试信息
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex justify-between items-center">
                <span className="text-sm text-muted-foreground">岗位</span>
                <span className="text-sm font-medium">{detail.position.name}</span>
              </div>
              <div className="h-px bg-border" />
              <div className="flex justify-between items-center">
                <span className="text-sm text-muted-foreground">状态</span>
                <Badge variant={statusInfo.variant}>{statusInfo.label}</Badge>
              </div>
              <div className="h-px bg-border" />
              <div className="flex justify-between items-center">
                <span className="text-sm text-muted-foreground">最终得分</span>
                <span className="text-sm font-semibold">
                  {detail.final_score != null ? (
                    <span className="text-lg">{detail.final_score.toFixed(1)}</span>
                  ) : (
                    '-'
                  )}
                </span>
              </div>
              <div className="h-px bg-border" />
              <div className="flex justify-between items-center">
                <span className="text-sm text-muted-foreground">题目数量</span>
                <span className="text-sm font-medium">{detail.question_count} 题</span>
              </div>
              <div className="h-px bg-border" />
              <div className="flex justify-between items-center">
                <span className="text-sm text-muted-foreground">面试时长</span>
                <span className="text-sm font-medium">
                  {formatDuration(detail.duration_seconds)}
                </span>
              </div>
              <div className="h-px bg-border" />
              <div className="flex justify-between items-center">
                <span className="text-sm text-muted-foreground">报告状态</span>
                <Badge variant={reportInfo.variant}>{reportInfo.label}</Badge>
              </div>
            </CardContent>
          </Card>

          {/* 时间信息 */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base flex items-center gap-2">
                <Calendar className="w-4 h-4" />
                时间信息
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex justify-between items-center">
                <span className="text-sm text-muted-foreground">开始时间</span>
                <span className="text-sm">{formatDateTime(detail.started_at)}</span>
              </div>
              <div className="h-px bg-border" />
              <div className="flex justify-between items-center">
                <span className="text-sm text-muted-foreground">结束时间</span>
                <span className="text-sm">{formatDateTime(detail.ended_at)}</span>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* 右侧对话日志 */}
        <div className="lg:col-span-3">
          <Card className="h-full flex flex-col">
            <CardHeader className="pb-3 flex-shrink-0">
              <CardTitle className="text-base flex items-center gap-2">
                <MessageSquare className="w-4 h-4" />
                对话日志
                <Badge variant="secondary" className="ml-2">
                  共 {detail.messages_total} 条消息
                </Badge>
              </CardTitle>
            </CardHeader>
            <CardContent className="flex-1 overflow-auto p-4 space-y-6">
              {detail.messages.length === 0 ? (
                <div className="text-center py-12 text-muted-foreground">
                  暂无对话记录
                </div>
              ) : (
                messageGroups.map((group, groupIndex) => (
                  <div key={groupIndex} className="space-y-3">
                    {/* 题目分隔 */}
                    {group.questionIndex !== null && (
                      <div className="flex items-center gap-3">
                        <div className="flex-1 h-px bg-border" />
                        <Badge variant="outline" className="flex-shrink-0">
                          <Award className="w-3 h-3 mr-1" />
                          第 {group.questionIndex + 1} 题
                        </Badge>
                        <div className="flex-1 h-px bg-border" />
                      </div>
                    )}

                    {/* 消息列表 */}
                    {group.messages.map((msg) => (
                      <div
                        key={msg.id}
                        className={`flex ${msg.role === 'candidate' ? 'justify-end' : 'justify-start'}`}
                      >
                        <div
                          className={`max-w-[75%] rounded-2xl px-4 py-2.5 ${
                            msg.role === 'candidate'
                              ? 'bg-primary text-primary-foreground rounded-tr-sm'
                              : 'bg-secondary text-secondary-foreground rounded-tl-sm'
                          }`}
                        >
                          <p className="text-sm whitespace-pre-wrap leading-relaxed">
                            {msg.content}
                          </p>
                          <p
                            className={`text-xs mt-1 ${
                              msg.role === 'candidate'
                                ? 'text-primary-foreground/60'
                                : 'text-muted-foreground'
                            }`}
                          >
                            {formatDateTime(msg.created_at)}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                ))
              )}

              {/* 加载更多提示 */}
              {detail.messages.length > 0 && detail.messages.length < detail.messages_total && (
                <div className="text-center">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      toast.info('滚动加载功能待完善')
                    }}
                    disabled={false}
                  >
                    {false ? (
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    ) : (
                      <Clock className="w-4 h-4 mr-2" />
                    )}
                    加载更早消息
                  </Button>
                </div>
              )}

              <div ref={messagesEndRef} />
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}
