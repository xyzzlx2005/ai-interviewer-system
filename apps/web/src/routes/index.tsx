import { Navigate, Route, Routes } from 'react-router-dom'

import { AssessmentReportPage } from '@/pages/AssessmentReportPage'
import { RootLayout } from '@/layouts/RootLayout'
import { HistoryDetailPage } from '@/pages/HistoryDetailPage'
import { HistoryPage } from '@/pages/HistoryPage'
import { InterviewPage } from '@/pages/InterviewPage'
import { LoginPage } from '@/pages/LoginPage'
import { NotFoundPage } from '@/pages/NotFoundPage'
import { PositionsPage } from '@/pages/PositionsPage'
import { RegisterPage } from '@/pages/RegisterPage'
import { ResumePage } from '@/pages/ResumePage'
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
          <Route path="/interview/:id" element={<InterviewPage />} />
          <Route path="/history" element={<HistoryPage />} />
          <Route path="/history/:id" element={<HistoryDetailPage />} />
          <Route path="/report/:sessionId" element={<AssessmentReportPage />} />
        </Route>
      </Route>
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  )
}
