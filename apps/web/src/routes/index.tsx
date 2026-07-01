import { Navigate, Route, Routes } from 'react-router-dom'

import { AssessmentReportPage } from '@/pages/AssessmentReportPage'
import { AssessmentHomePage } from '@/pages/AssessmentHomePage'
import { AssessmentPlayPage } from '@/pages/AssessmentPlayPage'
import { AssessmentResultPage } from '@/pages/AssessmentResultPage'
import { CoverLetterPage } from '@/pages/CoverLetterPage'
import { RootLayout } from '@/layouts/RootLayout'
import { HistoryDetailPage } from '@/pages/HistoryDetailPage'
import { HistoryPage } from '@/pages/HistoryPage'
import { InterviewPage } from '@/pages/InterviewPage'
import { LoginPage } from '@/pages/LoginPage'
import { NotFoundPage } from '@/pages/NotFoundPage'
import PathwayPage from '@/pages/PathwayPage'
import { PositionsPage } from '@/pages/PositionsPage'
import { RegisterPage } from '@/pages/RegisterPage'
import { ResumeOptimizePage } from '@/pages/ResumeOptimizePage'
import { ResumePage } from '@/pages/ResumePage'
import { SelfIntroPage } from '@/pages/SelfIntroPage'
import { TipsDetailPage } from '@/pages/TipsDetailPage'
import { TipsHomePage } from '@/pages/TipsHomePage'
import { TipsListPage } from '@/pages/TipsListPage'
import { TipsSearchPage } from '@/pages/TipsSearchPage'
import { ProtectedRoute } from '@/routes/ProtectedRoute'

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
      <Route path="/register" element={<RegisterPage />} />
      <Route element={<ProtectedRoute />}>
        <Route element={<RootLayout />}>
          <Route path="/positions" element={<PositionsPage />} />
          <Route path="/resume" element={<ResumePage />} />
          <Route path="/resume/optimize" element={<ResumeOptimizePage />} />
          <Route path="/resume/cover-letter" element={<CoverLetterPage />} />
          <Route path="/resume/self-intro" element={<SelfIntroPage />} />
          <Route path="/interview/:id" element={<InterviewPage />} />
          <Route path="/history" element={<HistoryPage />} />
          <Route path="/history/:id" element={<HistoryDetailPage />} />
          <Route path="/report/:sessionId" element={<AssessmentReportPage />} />
          <Route path="/assessment" element={<AssessmentHomePage />} />
          <Route path="/assessment/:type" element={<AssessmentPlayPage />} />
          <Route path="/assessment/result/:id" element={<AssessmentResultPage />} />
          <Route path="/pathway" element={<PathwayPage />} />
          <Route path="/tips" element={<TipsHomePage />} />
          <Route path="/tips/category/:categoryId" element={<TipsListPage />} />
          <Route path="/tips/search" element={<TipsSearchPage />} />
          <Route path="/tips/:articleId" element={<TipsDetailPage />} />
        </Route>
      </Route>
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  )
}
