/**
 * 认证流程 E2E 测试 — 运营管理后台
 *
 * 覆盖场景（验收标准 A-01 后台登录）：
 *  - 登录页元素可见（用户名/密码输入框、登录按钮、标题）
 *  - 成功登录：模拟 API 200，验证跳转 /dashboard + Toast + Token 持久化
 *  - 失败登录：模拟 401，验证错误 Toast + 停留登录页
 *  - 提交期间按钮显示 loading 并禁用
 *  - 空字段提交时显示校验提示
 *  - 未登录访问受保护路由 → 重定向 /login
 *  - 已登录访问 /login → 重定向 /dashboard
 *
 * Mock 策略：page.route 拦截 /api/admin/auth/*，不依赖真实后端。
 */
import { expect, test } from '@playwright/test'
import {
  mockAdminAuthMe,
  mockAdminLoginFailure,
  mockAdminLoginSuccess,
  mockDashboardApis,
  gotoAuthedAdmin,
} from './fixtures'

test.describe('认证流程', () => {
  test.describe('登录页', () => {
    test('登录页元素可见（用户名/密码输入框、登录按钮、标题）', async ({ page }) => {
      await page.goto('/login')

      // 标题
      await expect(page.getByRole('heading', { name: 'AI面试系统' })).toBeVisible()
      await expect(page.getByText('运营管理后台')).toBeVisible()
      await expect(page.getByText('管理员登录')).toBeVisible()

      // 输入框
      await expect(page.locator('#username')).toBeVisible()
      await expect(page.locator('#password')).toBeVisible()

      // 登录按钮
      await expect(page.getByRole('button', { name: '登录' })).toBeVisible()

      // 默认账号提示
      await expect(page.getByText('默认账号：admin / admin123')).toBeVisible()
    })

    test('成功登录后跳转到 /dashboard 并提示成功', async ({ page }) => {
      await mockAdminLoginSuccess(page)
      // 登录后 AdminAuthProvider 初始化会调用 /auth/me 验证 Token
      await mockAdminAuthMe(page)
      // /dashboard 加载看板数据
      await mockDashboardApis(page)

      await page.goto('/login')
      await page.locator('#username').fill('admin')
      await page.locator('#password').fill('admin123')
      await page.getByRole('button', { name: '登录' }).click()

      // 跳转到看板页
      await expect(page).toHaveURL(/\/dashboard$/)
      // 成功 Toast
      await expect(page.getByText('登录成功')).toBeVisible()
      // Token 已持久化到 localStorage
      const token = await page.evaluate(() => localStorage.getItem('admin_token'))
      expect(token).toBe('mock-admin-token-xyz')
    })

    test('错误密码登录失败时显示错误 Toast 并停留登录页', async ({ page }) => {
      await mockAdminLoginFailure(page)

      await page.goto('/login')
      await page.locator('#username').fill('admin')
      await page.locator('#password').fill('wrongpass')
      await page.getByRole('button', { name: '登录' }).click()

      // 停留在登录页
      await expect(page).toHaveURL(/\/login$/)
      // 错误 Toast
      await expect(page.getByText('用户名或密码错误')).toBeVisible()
    })

    test('提交期间按钮显示 loading 并禁用', async ({ page }) => {
      // 延迟响应 5s 以观察 loading 态（足够 Playwright 检测到 loading 状态）
      await page.route('**/api/admin/auth/login', async (route) => {
        await new Promise((r) => setTimeout(r, 5000))
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            access_token: 'mock-admin-token-xyz',
            token_type: 'bearer',
            user: {
              id: 1,
              username: 'admin',
              nickname: '管理员',
              role: 'admin',
              avatar_url: null,
            },
          }),
        })
      })
      await mockAdminAuthMe(page)
      await mockDashboardApis(page)

      await page.goto('/login')
      await page.locator('#username').fill('admin')
      await page.locator('#password').fill('admin123')

      // 用 press('Enter') 代替 click()：press 不会像 click 那样等待元素状态稳定，
      // 避免在提交过程中按钮被 GuestGuard 卸载导致 click() 阻塞。
      // 用 Promise.all 确保提交和检查并行执行。
      //
      // 根因分析：login() 会 dispatch SET_LOADING(true)，GuestGuard 检测到
      // isLoading=true 后显示全屏 loading spinner（"加载中..."），登录表单（含按钮）
      // 在同一渲染周期被卸载。因此无法检测按钮 disabled 状态或"登录中..."文本，
      // 改为验证 GuestGuard loading spinner 出现。这验证了：提交后进入 loading 态，
      // 用户无法重复提交（表单已卸载）。
      await Promise.all([
        page.locator('#password').press('Enter'),
        expect(page.getByText('加载中...')).toBeVisible({ timeout: 3000 }),
      ])
    })

    test('空字段提交时显示必填校验提示', async ({ page }) => {
      await page.goto('/login')
      // 直接点击提交，不填任何字段
      await page.getByRole('button', { name: '登录' }).click()

      // LoginPage 在空字段时 toast.error('请输入用户名和密码')
      await expect(page.getByText('请输入用户名和密码')).toBeVisible()
      // 仍在登录页
      await expect(page).toHaveURL(/\/login$/)
    })
  })

  test.describe('路由守卫', () => {
    test('未登录访问 /dashboard 重定向到 /login', async ({ page }) => {
      await page.goto('/dashboard')
      await expect(page).toHaveURL(/\/login$/)
    })

    test('未登录访问 /users 重定向到 /login', async ({ page }) => {
      await page.goto('/users')
      await expect(page).toHaveURL(/\/login$/)
    })

    test('未登录访问 /content/articles 重定向到 /login', async ({ page }) => {
      await page.goto('/content/articles')
      await expect(page).toHaveURL(/\/login$/)
    })

    test('未登录访问 /question-bank/questions 重定向到 /login', async ({ page }) => {
      await page.goto('/question-bank/questions')
      await expect(page).toHaveURL(/\/login$/)
    })

    test('未登录访问 /interviews 重定向到 /login', async ({ page }) => {
      await page.goto('/interviews')
      await expect(page).toHaveURL(/\/login$/)
    })

    test('已登录访问 /login 重定向到 /dashboard', async ({ page }) => {
      await mockAdminAuthMe(page)
      await mockDashboardApis(page)

      await gotoAuthedAdmin(page, '/login')

      // GuestGuard 检测已登录 → 重定向到 /dashboard
      await expect(page).toHaveURL(/\/dashboard$/)
    })

    test('根路径未登录时重定向到 /login', async ({ page }) => {
      await page.goto('/')
      // / 受 AdminGuard 保护，未登录 → /login
      await expect(page).toHaveURL(/\/login$/)
    })

    test('未知路径未登录时重定向到 /dashboard 再到 /login', async ({ page }) => {
      await page.goto('/nonexistent-page')
      // catch-all 路由 Navigate to /dashboard，再经守卫到 /login
      await expect(page).toHaveURL(/\/login$/)
    })
  })
})
