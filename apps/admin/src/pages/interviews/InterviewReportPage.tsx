import { useEffect, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { toast } from 'sonner'
import {
  ArrowLeft,
  TrendingUp,
  AlertTriangle,
  Lightbulb,
  ChevronDown,
  ChevronUp,
  Award,
  ThumbsUp,
  ThumbsDown,
  Loader2,
  FileText,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { RadarChart } from '@/components/charts'
import { getInterviewReport } from '@/services/interviews'
import {
  dimensionNameMap,
  type InterviewReport as InterviewReportType,
  type DimensionScores,
} from '@/types/interview'
import { formatDateTime } from '@/lib/format'

function getScoreLevel(score: number): { label: string; color: string; bgColor: string } {
  if (score >= 90) return { label: '优秀', color: 'text-green-600', bgColor: 'bg-green-50' }
  if (score >= 80) return { label: '良好', color: 'text-blue-600', bgColor: 'bg-blue-50' }
  if (score >= 70) return { label: '中等', color: 'text-yellow-600', bgColor: 'bg-yellow-50' }
  if (score >= 60) return { label: '及格', color: 'text-orange-600', bgColor: 'bg-orange-50' }
  return { label: '待提升', color: 'text-red-600', bgColor: 'bg-red-50' }
}

function getDimensionScoreColor(score: number): string {
  if (score >= 90) return 'text-green-600'
  if (score >= 80) return 'text-blue-600'
  if (score >= 70) return 'text-yellow-600'
  if (score >= 60) return 'text-orange-600'
  return 'text-red-600'
}

export default function InterviewReportPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const [report, setReport] = useState<InterviewReportType | null>(null)
  const [loading, setLoading] = useState(true)
  const [expandedQuestions, setExpandedQuestions] = useState<Set<number>>(new Set())

  useEffect(() => {
    if (id) {
      loadReport()
    }
  }, [id])

  async function loadReport() {
    setLoading(true)
    try {
      const result = await getInterviewReport(Number(id))
      setReport(result)
      // 默认展开第一题
      if (result.question_reviews.length > 0) {
        setExpandedQuestions(new Set([result.question_reviews[0].question_index]))
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : '加载失败'
      toast.error(message)
    } finally {
      setLoading(false)
    }
  }

  function toggleQuestion(index: number) {
    setExpandedQuestions((prev) => {
      const next = new Set(prev)
      if (next.has(index)) {
        next.delete(index)
      } else {
        next.add(index)
      }
      return next
    })
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="w-8 h-8 animate-spin text-muted-foreground" />
      </div>
    )
  }

  if (!report) {
    return (
      <div className="space-y-6">
        <Button variant="outline" onClick={() => navigate(`/interviews/${id}`)}>
          <ArrowLeft className="w-4 h-4 mr-2" />
          返回详情
        </Button>
        <div className="text-center py-12 text-muted-foreground">报告不存在</div>
      </div>
    )
  }

  const scoreLevel = getScoreLevel(report.overall_score)

  // 雷达图数据
  const dimensions = Object.keys(dimensionNameMap) as (keyof DimensionScores)[]
  const radarIndicators = dimensions.map((key) => ({
    name: dimensionNameMap[key],
    max: 100,
  }))
  const radarSeries = [
    {
      name: '能力评分',
      data: dimensions.map((key) => report.dimension_scores[key]),
    },
  ]

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      {/* 顶部操作栏 */}
      <div className="flex items-center gap-3">
        <Button variant="outline" onClick={() => navigate(`/interviews/${id}`)}>
          <ArrowLeft className="w-4 h-4 mr-2" />
          返回面试详情
        </Button>
        <div>
          <h1 className="text-2xl font-bold">面试评估报告</h1>
          <p className="text-muted-foreground text-sm mt-1">
            生成时间：{formatDateTime(report.generated_at)}
          </p>
        </div>
      </div>

      {/* 综合评分 */}
      <Card className={`${scoreLevel.bgColor} border-0`}>
        <CardContent className="p-8">
          <div className="flex flex-col md:flex-row items-center justify-between gap-6">
            <div className="text-center md:text-left">
              <p className="text-muted-foreground mb-2">综合评分</p>
              <div className="flex items-baseline gap-2">
                <span className="text-6xl font-bold">{report.overall_score.toFixed(1)}</span>
                <span className="text-2xl text-muted-foreground">/ 100</span>
              </div>
              <Badge className="mt-3 text-base px-4 py-1" variant="default">
                <Award className="w-4 h-4 mr-1" />
                {scoreLevel.label}
              </Badge>
            </div>
            <div className="text-center md:text-right">
              <p className="text-sm text-muted-foreground mb-2">评定等级</p>
              <p className="text-3xl font-bold">{report.overall_level}</p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* 五维评分 + 雷达图 */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* 维度评分卡片 */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <TrendingUp className="w-4 h-4" />
              五维能力评分
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {dimensions.map((key) => {
              const score = report.dimension_scores[key]
              return (
                <div key={key}>
                  <div className="flex justify-between items-center mb-1.5">
                    <span className="text-sm font-medium">{dimensionNameMap[key]}</span>
                    <span className={`text-sm font-semibold ${getDimensionScoreColor(score)}`}>
                      {score.toFixed(1)}分
                    </span>
                  </div>
                  <div className="h-2 bg-secondary rounded-full overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-500"
                      style={{
                        width: `${score}%`,
                        backgroundColor:
                          score >= 90
                            ? '#22c55e'
                            : score >= 80
                              ? '#3b82f6'
                              : score >= 70
                                ? '#eab308'
                                : score >= 60
                                  ? '#f97316'
                                  : '#ef4444',
                      }}
                    />
                  </div>
                </div>
              )
            })}
          </CardContent>
        </Card>

        {/* 雷达图 */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <FileText className="w-4 h-4" />
              能力雷达图
            </CardTitle>
          </CardHeader>
          <CardContent>
            <RadarChart
              indicators={radarIndicators}
              series={radarSeries}
              height={320}
              fillArea
              showLegend={false}
            />
          </CardContent>
        </Card>
      </div>

      {/* 优势分析 */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <ThumbsUp className="w-4 h-4 text-green-600" />
            优势分析
          </CardTitle>
        </CardHeader>
        <CardContent>
          {report.strengths.length === 0 ? (
            <p className="text-muted-foreground text-sm">暂无优势分析</p>
          ) : (
            <ul className="space-y-2">
              {report.strengths.map((item, index) => (
                <li key={index} className="flex items-start gap-3">
                  <span className="flex-shrink-0 w-6 h-6 rounded-full bg-green-100 text-green-600 flex items-center justify-center text-sm font-medium">
                    {index + 1}
                  </span>
                  <span className="text-sm leading-relaxed pt-0.5">{item}</span>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>

      {/* 不足分析 */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <ThumbsDown className="w-4 h-4 text-red-600" />
            不足分析
          </CardTitle>
        </CardHeader>
        <CardContent>
          {report.weaknesses.length === 0 ? (
            <p className="text-muted-foreground text-sm">暂无不足分析</p>
          ) : (
            <ul className="space-y-2">
              {report.weaknesses.map((item, index) => (
                <li key={index} className="flex items-start gap-3">
                  <span className="flex-shrink-0 w-6 h-6 rounded-full bg-red-100 text-red-600 flex items-center justify-center text-sm font-medium">
                    {index + 1}
                  </span>
                  <span className="text-sm leading-relaxed pt-0.5">{item}</span>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>

      {/* 逐题点评 */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <Lightbulb className="w-4 h-4" />
            逐题点评
            <Badge variant="secondary" className="ml-2">
              共 {report.question_reviews.length} 题
            </Badge>
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {report.question_reviews.map((q) => {
            const isExpanded = expandedQuestions.has(q.question_index)
            return (
              <div
                key={q.question_index}
                className="border border-border rounded-lg overflow-hidden"
              >
                <button
                  onClick={() => toggleQuestion(q.question_index)}
                  className="w-full flex items-center justify-between p-4 hover:bg-muted/50 transition-colors text-left"
                >
                  <div className="flex items-center gap-3">
                    <Badge variant="outline">第 {q.question_index + 1} 题</Badge>
                    <span className="font-medium text-sm line-clamp-1">{q.question}</span>
                  </div>
                  <div className="flex items-center gap-3 flex-shrink-0">
                    <span
                      className={`text-sm font-semibold ${getDimensionScoreColor(q.score)}`}
                    >
                      {q.score.toFixed(1)}分
                    </span>
                    {isExpanded ? (
                      <ChevronUp className="w-4 h-4 text-muted-foreground" />
                    ) : (
                      <ChevronDown className="w-4 h-4 text-muted-foreground" />
                    )}
                  </div>
                </button>
                {isExpanded && (
                  <div className="p-4 border-t border-border bg-muted/20 space-y-4">
                    {/* 题目 */}
                    <div>
                      <p className="text-sm font-medium text-muted-foreground mb-1.5">题目</p>
                      <p className="text-sm leading-relaxed">{q.question}</p>
                    </div>

                    {/* 回答 */}
                    {q.answer && (
                      <div>
                        <p className="text-sm font-medium text-muted-foreground mb-1.5">
                          求职者回答
                        </p>
                        <p className="text-sm leading-relaxed whitespace-pre-wrap bg-background p-3 rounded-md">
                          {q.answer}
                        </p>
                      </div>
                    )}

                    {/* 得分 */}
                    <div>
                      <p className="text-sm font-medium text-muted-foreground mb-1.5">得分</p>
                      <span
                        className={`text-lg font-bold ${getDimensionScoreColor(q.score)}`}
                      >
                        {q.score.toFixed(1)} / 100
                      </span>
                    </div>

                    {/* 点评 */}
                    <div>
                      <p className="text-sm font-medium text-muted-foreground mb-1.5">点评</p>
                      <p className="text-sm leading-relaxed">{q.comment}</p>
                    </div>

                    {/* 亮点 */}
                    {q.highlights.length > 0 && (
                      <div>
                        <p className="text-sm font-medium text-green-600 mb-1.5 flex items-center gap-1">
                          <ThumbsUp className="w-3.5 h-3.5" />
                          亮点
                        </p>
                        <ul className="space-y-1 pl-5">
                          {q.highlights.map((h, i) => (
                            <li key={i} className="text-sm text-muted-foreground list-disc">
                              {h}
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {/* 改进点 */}
                    {q.improvements.length > 0 && (
                      <div>
                        <p className="text-sm font-medium text-orange-600 mb-1.5 flex items-center gap-1">
                          <AlertTriangle className="w-3.5 h-3.5" />
                          改进点
                        </p>
                        <ul className="space-y-1 pl-5">
                          {q.improvements.map((imp, i) => (
                            <li key={i} className="text-sm text-muted-foreground list-disc">
                              {imp}
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )
          })}
        </CardContent>
      </Card>

      {/* 改进建议 */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <Lightbulb className="w-4 h-4 text-amber-600" />
            改进建议
          </CardTitle>
        </CardHeader>
        <CardContent>
          {report.suggestions.length === 0 ? (
            <p className="text-muted-foreground text-sm">暂无改进建议</p>
          ) : (
            <div className="space-y-3">
              {report.suggestions.map((item, index) => (
                <div
                  key={index}
                  className="flex items-start gap-3 p-3 bg-amber-50 rounded-lg border border-amber-100"
                >
                  <span className="flex-shrink-0 w-6 h-6 rounded-full bg-amber-500 text-white flex items-center justify-center text-sm font-medium">
                    {index + 1}
                  </span>
                  <span className="text-sm leading-relaxed pt-0.5">{item}</span>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
