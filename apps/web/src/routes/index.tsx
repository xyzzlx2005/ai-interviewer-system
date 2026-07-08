import { lazy, Suspense } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'

import { RootLayout } from '@/layouts/RootLayout'
import { LoginPage } from '@/pages/LoginPage'
import { NotFoundPage } from '@/pages/NotFoundPage'
import { ProtectedRoute } from '@/routes/ProtectedRoute'

const AssessmentReportPage = lazy(() =>
  import('@/pages/AssessmentReportPage').then((m) => ({ default: m.AssessmentReportPage })),
)
const AssessmentHomePage = lazy(() =>
  import('@/pages/AssessmentHomePage').then((m) => ({ default: m.AssessmentHomePage })),
)
const AssessmentPlayPage = lazy(() =>
  import('@/pages/AssessmentPlayPage').then((m) => ({ default: m.AssessmentPlayPage })),
)
const AssessmentResultPage = lazy(() =>
  import('@/pages/AssessmentResultPage').then((m) => ({ default: m.AssessmentResultPage })),
)
const CoverLetterPage = lazy(() =>
  import('@/pages/CoverLetterPage').then((m) => ({ default: m.CoverLetterPage })),
)
const HistoryDetailPage = lazy(() =>
  import('@/pages/HistoryDetailPage').then((m) => ({ default: m.HistoryDetailPage })),
)
const HistoryPage = lazy(() =>
  import('@/pages/HistoryPage').then((m) => ({ default: m.HistoryPage })),
)
const IndustryComparePage = lazy(() =>
  import('@/pages/IndustryComparePage').then((m) => ({ default: m.IndustryComparePage })),
)
const IndustryPage = lazy(() =>
  import('@/pages/IndustryPage').then((m) => ({ default: m.IndustryPage })),
)
const InterviewPage = lazy(() =>
  import('@/pages/InterviewPage').then((m) => ({ default: m.InterviewPage })),
)
const PathwayPage = lazy(() => import('@/pages/PathwayPage'))
const PositionsPage = lazy(() =>
  import('@/pages/PositionsPage').then((m) => ({ default: m.PositionsPage })),
)
const RegisterPage = lazy(() =>
  import('@/pages/RegisterPage').then((m) => ({ default: m.RegisterPage })),
)
const ResumeOptimizePage = lazy(() =>
  import('@/pages/ResumeOptimizePage').then((m) => ({ default: m.ResumeOptimizePage })),
)
const ResumePage = lazy(() => import('@/pages/ResumePage').then((m) => ({ default: m.ResumePage })))
const SelfIntroPage = lazy(() =>
  import('@/pages/SelfIntroPage').then((m) => ({ default: m.SelfIntroPage })),
)
const TipsDetailPage = lazy(() =>
  import('@/pages/TipsDetailPage').then((m) => ({ default: m.TipsDetailPage })),
)
const TipsHomePage = lazy(() =>
  import('@/pages/TipsHomePage').then((m) => ({ default: m.TipsHomePage })),
)
const TipsListPage = lazy(() =>
  import('@/pages/TipsListPage').then((m) => ({ default: m.TipsListPage })),
)
const TipsSearchPage = lazy(() =>
  import('@/pages/TipsSearchPage').then((m) => ({ default: m.TipsSearchPage })),
)

function PageFallback() {
  return (
    <div className="flex h-64 items-center justify-center">
      <div className="h-8 w-8 animate-spin rounded-full border-2 border-primary border-t-transparent" />
    </div>
  )
}

/**
 * 应用路由配置
 *
 * 路由结构：
 * - 公开路由：/login、/register（不使用全局布局，全屏表单）
 * - 根路径 /：重定向到 /positions（受保护，未登录经守卫跳 /login）
 * - 受保护路由：嵌套 ProtectedRoute（守卫）> RootLayout（布局）> 业务页面
 *   - /positions        岗位选择
 *   - /resume           我的简历
 *   - /resume/optimize  简历智能优化（Task 17）
 *   - /resume/cover-letter  求职信生成（Task 17）
 *   - /resume/self-intro    自我介绍生成（Task 17）
 *   - /interview/:id    模拟面试
 *   - /history          面试记录列表
 *   - /history/:id      面试记录详情
 *   - /report/:sessionId  评估报告详情（Task 19）
 * - 兜底：* → 404
 *
 * 守卫逻辑见 ProtectedRoute：未登录重定向 /login 并记录来源路径。
 */
export function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<Navigate to="/positions" replace />} />
      <Route path="/login" element={<LoginPage />} />
      <Route
        path="/register"
        element={
          <Suspense fallback={<PageFallback />}>
            <RegisterPage />
          </Suspense>
        }
      />
      <Route element={<ProtectedRoute />}>
        <Route element={<RootLayout />}>
          <Route
            path="/positions"
            element={
              <Suspense fallback={<PageFallback />}>
                <PositionsPage />
              </Suspense>
            }
          />
          <Route
            path="/resume"
            element={
              <Suspense fallback={<PageFallback />}>
                <ResumePage />
              </Suspense>
            }
          />
          <Route
            path="/resume/optimize"
            element={
              <Suspense fallback={<PageFallback />}>
                <ResumeOptimizePage />
              </Suspense>
            }
          />
          <Route
            path="/resume/cover-letter"
            element={
              <Suspense fallback={<PageFallback />}>
                <CoverLetterPage />
              </Suspense>
            }
          />
          <Route
            path="/resume/self-intro"
            element={
              <Suspense fallback={<PageFallback />}>
                <SelfIntroPage />
              </Suspense>
            }
          />
          <Route
            path="/interview/:id"
            element={
              <Suspense fallback={<PageFallback />}>
                <InterviewPage />
              </Suspense>
            }
          />
          <Route
            path="/history"
            element={
              <Suspense fallback={<PageFallback />}>
                <HistoryPage />
              </Suspense>
            }
          />
          <Route
            path="/history/:id"
            element={
              <Suspense fallback={<PageFallback />}>
                <HistoryDetailPage />
              </Suspense>
            }
          />
          <Route
            path="/report/:sessionId"
            element={
              <Suspense fallback={<PageFallback />}>
                <AssessmentReportPage />
              </Suspense>
            }
          />
          <Route
            path="/assessment"
            element={
              <Suspense fallback={<PageFallback />}>
                <AssessmentHomePage />
              </Suspense>
            }
          />
          <Route
            path="/assessment/:type"
            element={
              <Suspense fallback={<PageFallback />}>
                <AssessmentPlayPage />
              </Suspense>
            }
          />
          <Route
            path="/assessment/result/:id"
            element={
              <Suspense fallback={<PageFallback />}>
                <AssessmentResultPage />
              </Suspense>
            }
          />
          <Route
            path="/pathway"
            element={
              <Suspense fallback={<PageFallback />}>
                <PathwayPage />
              </Suspense>
            }
          />
          <Route
            path="/tips"
            element={
              <Suspense fallback={<PageFallback />}>
                <TipsHomePage />
              </Suspense>
            }
          />
          <Route
            path="/tips/category/:categoryId"
            element={
              <Suspense fallback={<PageFallback />}>
                <TipsListPage />
              </Suspense>
            }
          />
          <Route
            path="/tips/search"
            element={
              <Suspense fallback={<PageFallback />}>
                <TipsSearchPage />
              </Suspense>
            }
          />
          <Route
            path="/tips/:articleId"
            element={
              <Suspense fallback={<PageFallback />}>
                <TipsDetailPage />
              </Suspense>
            }
          />
          <Route
            path="/industry"
            element={
              <Suspense fallback={<PageFallback />}>
                <IndustryPage />
              </Suspense>
            }
          />
          <Route
            path="/industry/compare"
            element={
              <Suspense fallback={<PageFallback />}>
                <IndustryComparePage />
              </Suspense>
            }
          />
        </Route>
      </Route>
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  )
}
