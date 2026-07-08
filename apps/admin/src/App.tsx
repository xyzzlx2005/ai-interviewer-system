import { Routes, Route, Navigate } from 'react-router-dom'
import LoginPage from '@/pages/LoginPage'
import DashboardPage from '@/pages/DashboardPage'
import UsersPage from '@/pages/UsersPage'
import LogsPage from '@/pages/LogsPage'
import UserLogsPage from '@/pages/UserLogsPage'
import InterviewListPage from '@/pages/interviews/InterviewListPage'
import InterviewDetailPage from '@/pages/interviews/InterviewDetailPage'
import InterviewReportPage from '@/pages/interviews/InterviewReportPage'
import ArticleListPage from '@/pages/content/ArticleListPage'
import ArticleEditPage from '@/pages/content/ArticleEditPage'
import ContentCategoryPage from '@/pages/content/CategoryPage'
import TagPage from '@/pages/content/TagPage'
import QuestionListPage from '@/pages/question-bank/QuestionListPage'
import QuestionEditPage from '@/pages/question-bank/QuestionEditPage'
import QuestionCategoryPage from '@/pages/question-bank/CategoryPage'
import SettingsPage from '@/pages/settings/SettingsPage'
import AdminsPage from '@/pages/settings/AdminsPage'
import ProfilePage from '@/pages/profile/ProfilePage'
import AdminLayout from '@/layouts/AdminLayout'
import { AdminGuard } from '@/guards/AdminGuard'

function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />

      <Route
        path="/"
        element={
          <AdminGuard>
            <AdminLayout>
              <DashboardPage />
            </AdminLayout>
          </AdminGuard>
        }
      />

      <Route
        path="/dashboard"
        element={
          <AdminGuard>
            <AdminLayout>
              <DashboardPage />
            </AdminLayout>
          </AdminGuard>
        }
      />

      <Route
        path="/users"
        element={
          <AdminGuard>
            <AdminLayout>
              <UsersPage />
            </AdminLayout>
          </AdminGuard>
        }
      />

      {/* 面试记录 */}
      <Route
        path="/interviews"
        element={
          <AdminGuard>
            <AdminLayout>
              <InterviewListPage />
            </AdminLayout>
          </AdminGuard>
        }
      />
      <Route
        path="/interviews/:id"
        element={
          <AdminGuard>
            <AdminLayout>
              <InterviewDetailPage />
            </AdminLayout>
          </AdminGuard>
        }
      />
      <Route
        path="/interviews/:id/report"
        element={
          <AdminGuard>
            <AdminLayout>
              <InterviewReportPage />
            </AdminLayout>
          </AdminGuard>
        }
      />

      {/* 内容管理 */}
      <Route
        path="/content/articles"
        element={
          <AdminGuard>
            <AdminLayout>
              <ArticleListPage />
            </AdminLayout>
          </AdminGuard>
        }
      />
      <Route
        path="/content/articles/new"
        element={
          <AdminGuard>
            <AdminLayout>
              <ArticleEditPage />
            </AdminLayout>
          </AdminGuard>
        }
      />
      <Route
        path="/content/articles/:id/edit"
        element={
          <AdminGuard>
            <AdminLayout>
              <ArticleEditPage />
            </AdminLayout>
          </AdminGuard>
        }
      />
      <Route
        path="/content/categories"
        element={
          <AdminGuard>
            <AdminLayout>
              <ContentCategoryPage />
            </AdminLayout>
          </AdminGuard>
        }
      />
      <Route
        path="/content/tags"
        element={
          <AdminGuard>
            <AdminLayout>
              <TagPage />
            </AdminLayout>
          </AdminGuard>
        }
      />

      {/* 题库管理 */}
      <Route
        path="/question-bank/questions"
        element={
          <AdminGuard>
            <AdminLayout>
              <QuestionListPage />
            </AdminLayout>
          </AdminGuard>
        }
      />
      <Route
        path="/question-bank/questions/new"
        element={
          <AdminGuard>
            <AdminLayout>
              <QuestionEditPage />
            </AdminLayout>
          </AdminGuard>
        }
      />
      <Route
        path="/question-bank/questions/:id/edit"
        element={
          <AdminGuard>
            <AdminLayout>
              <QuestionEditPage />
            </AdminLayout>
          </AdminGuard>
        }
      />
      <Route
        path="/question-bank/categories"
        element={
          <AdminGuard>
            <AdminLayout>
              <QuestionCategoryPage />
            </AdminLayout>
          </AdminGuard>
        }
      />

      <Route
        path="/logs"
        element={
          <AdminGuard>
            <AdminLayout>
              <LogsPage />
            </AdminLayout>
          </AdminGuard>
        }
      />

      <Route
        path="/user-logs"
        element={
          <AdminGuard>
            <AdminLayout>
              <UserLogsPage />
            </AdminLayout>
          </AdminGuard>
        }
      />

      {/* 系统设置 */}
      <Route
        path="/settings"
        element={
          <AdminGuard>
            <AdminLayout>
              <Navigate to="/settings/basic" replace />
            </AdminLayout>
          </AdminGuard>
        }
      />
      <Route
        path="/settings/basic"
        element={
          <AdminGuard>
            <AdminLayout>
              <SettingsPage />
            </AdminLayout>
          </AdminGuard>
        }
      />
      <Route
        path="/settings/interview"
        element={
          <AdminGuard>
            <AdminLayout>
              <SettingsPage />
            </AdminLayout>
          </AdminGuard>
        }
      />
      <Route
        path="/settings/notification"
        element={
          <AdminGuard>
            <AdminLayout>
              <SettingsPage />
            </AdminLayout>
          </AdminGuard>
        }
      />
      <Route
        path="/settings/security"
        element={
          <AdminGuard>
            <AdminLayout>
              <SettingsPage />
            </AdminLayout>
          </AdminGuard>
        }
      />
      <Route
        path="/settings/admins"
        element={
          <AdminGuard>
            <AdminLayout>
              <AdminsPage />
            </AdminLayout>
          </AdminGuard>
        }
      />

      {/* 个人中心 */}
      <Route
        path="/profile"
        element={
          <AdminGuard>
            <AdminLayout>
              <Navigate to="/profile/basic" replace />
            </AdminLayout>
          </AdminGuard>
        }
      />
      <Route
        path="/profile/basic"
        element={
          <AdminGuard>
            <AdminLayout>
              <ProfilePage />
            </AdminLayout>
          </AdminGuard>
        }
      />
      <Route
        path="/profile/security"
        element={
          <AdminGuard>
            <AdminLayout>
              <ProfilePage />
            </AdminLayout>
          </AdminGuard>
        }
      />
      <Route
        path="/profile/operations"
        element={
          <AdminGuard>
            <AdminLayout>
              <ProfilePage />
            </AdminLayout>
          </AdminGuard>
        }
      />
      <Route
        path="/profile/preferences"
        element={
          <AdminGuard>
            <AdminLayout>
              <ProfilePage />
            </AdminLayout>
          </AdminGuard>
        }
      />

      <Route path="*" element={<Navigate to="/dashboard" replace />} />
    </Routes>
  )
}

export default App
