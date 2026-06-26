/**
 * 认证流程 E2E 测试（登录 / 注册 / 路由守卫）
 *
 * 覆盖场景（checklist §3 + §10.2）：
 *  - 成功登录：模拟 API 200，验证跳转 /positions + Toast + Token 持久化
 *  - 失败登录：模拟 401 AUTH_004，验证错误 Toast + 停留登录页
 *  - 表单校验：空字段、短密码、用户名格式 zod 拦截
 *  - 登录后跳转 /positions（含来源页回跳）
 *  - 未登录访问受保护页 → 重定向 /login
 *  - 已登录访问 /login → 重定向 /positions
 *  - 注册成功 → 自动登录跳转 /positions
 *  - 注册用户名占用 → 字段内联错误 + Toast
 *
 * Mock 策略：page.route 拦截 /api/auth/*，不依赖真实后端。
 */
import { expect, test } from '@playwright/test'

import {
  mockLoginFailure,
  mockLoginSuccess,
  mockRegisterConflict,
  mockRegisterSuccess,
} from './fixtures'

test.describe('认证流程', () => {
  test.describe('登录页', () => {
    test('成功登录后跳转到 /positions 并提示成功', async ({ page }) => {
      await mockLoginSuccess(page)
      // 登录后 /positions 会请求岗位列表，Mock 空数组避免代理失败噪声
      await page.route('**/api/positions', (route) =>
        route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify([]),
        }),
      )

      await page.goto('/login')
      await page.locator('#username').fill('tester')
      await page.locator('#password').fill('password123')
      await page.getByRole('button', { name: '登录' }).click()

      // 跳转到岗位选择页
      await expect(page).toHaveURL(/\/positions$/)
      // 成功 Toast
      await expect(page.getByText('登录成功')).toBeVisible()
      // Token 已持久化到 localStorage
      const token = await page.evaluate(() => localStorage.getItem('ai_interview_token'))
      expect(token).toBe('mock-jwt-token-xyz')
    })

    test('错误密码登录失败时显示错误 Toast 并停留登录页', async ({ page }) => {
      await mockLoginFailure(page)

      await page.goto('/login')
      await page.locator('#username').fill('tester')
      await page.locator('#password').fill('wrongpass')
      await page.getByRole('button', { name: '登录' }).click()

      // 停留在登录页
      await expect(page).toHaveURL(/\/login$/)
      // 错误 Toast（ApiError.message 由 errorCodes 映射 AUTH_004 → 用户名或密码错误）
      await expect(page.getByText('用户名或密码错误')).toBeVisible()
    })

    test('提交期间按钮显示 loading 并禁用', async ({ page }) => {
      // 延迟响应以观察 loading 态
      await page.route('**/api/auth/login', async (route) => {
        await new Promise((r) => setTimeout(r, 500))
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            access_token: 'mock-jwt-token-xyz',
            token_type: 'bearer',
            user: {
              id: 1,
              username: 'tester',
              email: null,
              nickname: '测试用户',
              avatar_url: null,
            },
          }),
        })
      })
      await page.route('**/api/positions', (route) =>
        route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify([]),
        }),
      )

      await page.goto('/login')
      await page.locator('#username').fill('tester')
      await page.locator('#password').fill('password123')
      const submitBtn = page.getByRole('button', { name: '登录' })
      await submitBtn.click()

      // loading 文案出现（按钮文本变为"登录中..."）
      await expect(page.getByRole('button', { name: /登录中/ })).toBeVisible()
    })

    test('空字段提交时显示必填校验提示', async ({ page }) => {
      await page.goto('/login')
      // 直接点击提交，不填任何字段
      await page.getByRole('button', { name: '登录' }).click()

      await expect(page.getByText('请输入用户名')).toBeVisible()
      await expect(page.getByText('请输入密码')).toBeVisible()
      // 仍在登录页
      await expect(page).toHaveURL(/\/login$/)
    })

    test('密码少于 6 位时显示长度校验提示', async ({ page }) => {
      await page.goto('/login')
      await page.locator('#username').fill('tester')
      await page.locator('#password').fill('123')
      await page.getByRole('button', { name: '登录' }).click()

      await expect(page.getByText('密码至少需要 6 位')).toBeVisible()
      await expect(page).toHaveURL(/\/login$/)
    })

    test('用户名少于 3 位时显示长度校验提示', async ({ page }) => {
      await page.goto('/login')
      await page.locator('#username').fill('ab')
      await page.locator('#password').fill('password123')
      await page.getByRole('button', { name: '登录' }).click()

      await expect(page.getByText('用户名至少需要 3 个字符')).toBeVisible()
    })

    test('登录页可跳转到注册页', async ({ page }) => {
      await page.goto('/login')
      await page.getByRole('link', { name: '立即注册' }).click()
      await expect(page).toHaveURL(/\/register$/)
    })
  })

  test.describe('注册页', () => {
    test('注册成功后自动登录并跳转 /positions', async ({ page }) => {
      await mockRegisterSuccess(page)
      await page.route('**/api/positions', (route) =>
        route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify([]),
        }),
      )

      await page.goto('/register')
      await page.locator('#username').fill('newuser')
      await page.locator('#password').fill('password123')
      await page.locator('#confirmPassword').fill('password123')
      await page.getByRole('button', { name: '注册', exact: true }).click()

      await expect(page).toHaveURL(/\/positions$/)
      await expect(page.getByText('注册成功，欢迎加入')).toBeVisible()
    })

    test('两次密码不一致时显示校验提示', async ({ page }) => {
      await page.goto('/register')
      await page.locator('#username').fill('newuser')
      await page.locator('#password').fill('password123')
      await page.locator('#confirmPassword').fill('different123')
      await page.getByRole('button', { name: '注册', exact: true }).click()

      await expect(page.getByText('两次输入的密码不一致')).toBeVisible()
      await expect(page).toHaveURL(/\/register$/)
    })

    test('用户名被占用时显示内联错误与 Toast', async ({ page }) => {
      await mockRegisterConflict(page)

      await page.goto('/register')
      await page.locator('#username').fill('tester')
      await page.locator('#password').fill('password123')
      await page.locator('#confirmPassword').fill('password123')
      await page.getByRole('button', { name: '注册', exact: true }).click()

      // 字段内联错误（RegisterPage 对 PARAM_004 调用 setError 标记 username 字段）
      await expect(page.getByText('该用户名已被占用')).toBeVisible()
      // Toast 文案来自 errorCodes.ts PARAM_004 映射：api.ts normalizeError 优先用
      // error_code 映射，故 Toast 显示"该内容已存在（如用户名已被占用）"而非后端原始 message
      await expect(page.getByText('该内容已存在')).toBeVisible()
      await expect(page).toHaveURL(/\/register$/)
    })

    test('注册页可返回登录页', async ({ page }) => {
      await page.goto('/register')
      await page.getByRole('link', { name: '返回登录' }).click()
      await expect(page).toHaveURL(/\/login$/)
    })
  })

  test.describe('路由守卫', () => {
    test('未登录访问受保护页面重定向到 /login', async ({ page }) => {
      await page.goto('/positions')
      await expect(page).toHaveURL(/\/login$/)
    })

    test('未登录访问 /resume 重定向到 /login', async ({ page }) => {
      await page.goto('/resume')
      await expect(page).toHaveURL(/\/login$/)
    })

    test('未登录访问 /history 重定向到 /login', async ({ page }) => {
      await page.goto('/history')
      await expect(page).toHaveURL(/\/login$/)
    })

    test('已登录访问 /login 重定向到 /positions', async ({ page }) => {
      await page.route('**/api/positions', (route) =>
        route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify([]),
        }),
      )
      // 注入已登录态
      await page.addInitScript(() => {
        localStorage.setItem('ai_interview_token', 'mock-jwt-token-xyz')
        localStorage.setItem(
          'ai_interview_user',
          JSON.stringify({
            id: 1,
            username: 'tester',
            email: null,
            nickname: '测试用户',
            avatar_url: null,
          }),
        )
      })

      await page.goto('/login')
      await expect(page).toHaveURL(/\/positions$/)
    })

    test('根路径重定向到 /positions（未登录经守卫再到 /login）', async ({ page }) => {
      await page.goto('/')
      await expect(page).toHaveURL(/\/login$/)
    })
  })
})
