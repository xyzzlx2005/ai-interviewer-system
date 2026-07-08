/**
 * 面试记录详情（设计规范 §4.6.3）
 *
 * 职责：
 *  - 基本信息卡片：岗位名称、状态 Badge、开始/结束时间
 *  - 成绩与反馈卡片（仅已结束）：最终得分 + 等级 Badge + AI 反馈
 *  - 对话回放卡片：完整对话日志，每轮含题号、追问标记、题目、回答、单题得分
 *  - Separator 分隔对话轮次
 *
 * 契约对齐（openapi.yaml SessionDetail）：
 *  - final_score: number | null（未结束时为 null）
 *  - feedback: string | null
 *  - dialogue_logs: DialogueLog[]
 *
 * 契约偏差说明：设计规范 §4.6.3 提到展示维度评分（专业/逻辑/沟通/匹配），
 * 但 openapi SessionDetail schema 无 dimension_scores 字段（仅 EndSessionResponse 含）。
 * 遵循宪法原则 1（契约优先），本组件不展示维度评分，仅展示 final_score + feedback。
 *
 * 设计取舍：纯展示组件，所有数据由父组件（HistoryDetailPage）传入，
 * 不含数据获取与错误处理逻辑，便于复用与测试。
 */
import { useNavigate } from 'react-router-dom'
import { Award, BarChart3, Clock, MessageSquare, Play } from 'lucide-react'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Separator } from '@/components/ui/separator'
import { formatDateTime } from '@/lib/format'
import { getScoreBadge, getStatusBadge } from '@/lib/scores'
import type { DialogueLog, SessionDetail as SessionDetailData } from '@/types/interview'

export interface SessionDetailProps {
  /** 面试详情数据（来自 GET /api/interview/sessions/{id}） */
  session: SessionDetailData
}

export function SessionDetail({ session }: SessionDetailProps) {
  const navigate = useNavigate()
  const statusBadge = getStatusBadge(session.status)
  const scoreBadge = session.final_score !== null ? getScoreBadge(session.final_score) : null
  const isFinished = session.status === '已结束'

  return (
    <div
      className="flex flex-col gap-6"
      data-role="session-detail"
      data-session-id={session.id}
      data-status={session.status}
    >
      {/* 基本信息 */}
      <Card>
        <CardHeader>
          <div className="flex items-start justify-between gap-3">
            <div className="flex flex-col gap-1">
              <CardTitle className="text-xl">{session.position_title}</CardTitle>
              <CardDescription>面试基本信息</CardDescription>
            </div>
            <Badge variant={statusBadge.variant}>{statusBadge.label}</Badge>
          </div>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <dl className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="flex items-center gap-2">
              <Clock className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
              <dt className="text-sm text-muted-foreground">开始时间</dt>
              <dd className="text-sm font-medium">{formatDateTime(session.start_time)}</dd>
            </div>
            <div className="flex items-center gap-2">
              <Clock className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
              <dt className="text-sm text-muted-foreground">结束时间</dt>
              <dd className="text-sm font-medium">
                {session.end_time ? formatDateTime(session.end_time) : '进行中'}
              </dd>
            </div>
          </dl>
          {!isFinished ? (
            <Button
              onClick={() => navigate(`/interview/${session.id}`)}
              className="w-fit gap-2 bg-brand-gradient hover:opacity-90 transition-opacity"
              data-role="continue-interview-btn"
            >
              <Play className="size-4" aria-hidden="true" />
              继续面试
            </Button>
          ) : null}
        </CardContent>
      </Card>

      {/* 成绩与反馈（仅已结束） */}
      {isFinished ? (
        <Card data-role="score-card">
          <CardHeader>
            <div className="flex items-center gap-2">
              <Award className="size-5 text-muted-foreground" aria-hidden="true" />
              <CardTitle>面试成绩与反馈</CardTitle>
            </div>
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            {session.final_score !== null && scoreBadge ? (
              <div
                className="flex items-baseline gap-2"
                data-role="score-display"
                data-value={session.final_score}
              >
                <span className="text-3xl font-bold tabular-nums">{session.final_score}</span>
                <span className="text-sm text-muted-foreground">/ 100 分</span>
                <Badge variant={scoreBadge.variant}>{scoreBadge.label}</Badge>
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">暂无得分数据</p>
            )}
            <div className="flex flex-col gap-2" data-role="ai-feedback">
              <p className="text-sm font-medium">AI 反馈与改进建议</p>
              {session.feedback ? (
                <p className="whitespace-pre-wrap text-sm text-muted-foreground">
                  {session.feedback}
                </p>
              ) : (
                <p className="text-sm text-muted-foreground">暂无反馈</p>
              )}
            </div>
            <Button
              variant="default"
              onClick={() => navigate(`/report/${session.id}`)}
              className="w-fit gap-2 bg-brand-gradient hover:opacity-90 transition-opacity"
            >
              <BarChart3 className="size-4" />
              查看完整评估报告
            </Button>
          </CardContent>
        </Card>
      ) : null}

      {/* 对话回放 */}
      <Card data-role="dialogue-replay" data-stream="true">
        <CardHeader>
          <div className="flex items-center gap-2">
            <MessageSquare className="size-5 text-muted-foreground" aria-hidden="true" />
            <CardTitle>对话回放</CardTitle>
            <CardDescription>共 {session.dialogue_logs.length} 轮问答</CardDescription>
          </div>
        </CardHeader>
        <CardContent className="flex flex-col gap-0">
          {session.dialogue_logs.length === 0 ? (
            <p className="text-sm text-muted-foreground">暂无对话记录</p>
          ) : (
            session.dialogue_logs.map((log, index) => (
              <div key={`${log.question_id}-${index}`}>
                {index > 0 ? <Separator className="my-4" /> : null}
                <DialogueLogItem log={log} index={index + 1} />
              </div>
            ))
          )}
        </CardContent>
      </Card>
    </div>
  )
}

/** 单轮对话日志项（题号 + 追问标记 + 题目 + 回答 + 单题得分） */
function DialogueLogItem({ log, index }: { log: DialogueLog; index: number }) {
  const scoreBadge = getScoreBadge(log.score)

  return (
    <div className="flex flex-col gap-3 py-1">
      <div className="flex flex-wrap items-center gap-2">
        <Badge variant="outline">第 {index} 题</Badge>
        {log.is_follow_up ? <Badge variant="secondary">追问</Badge> : null}
        <Badge variant={scoreBadge.variant}>{log.score} 分</Badge>
      </div>
      <div className="flex flex-col gap-1">
        <p className="text-sm font-medium">问题</p>
        <p className="text-sm text-muted-foreground">{log.question_text}</p>
      </div>
      <div className="flex flex-col gap-1">
        <p className="text-sm font-medium">你的回答</p>
        <p className="whitespace-pre-wrap text-sm text-muted-foreground">{log.answer}</p>
      </div>
    </div>
  )
}
