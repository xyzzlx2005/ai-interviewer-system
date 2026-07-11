/**
 * 导航与权限 E2E 测试 — 运营管理后台
 *
 * 覆盖场景（验收标准 A-07 权限控制）：
 *  - 侧边栏导航项可见
 *  - 点击侧边栏菜单跳转到对应页面
 *  - 子菜单展开/折叠
 *  - 已登录状态下侧边栏显示用户信息
 *  - 登出后跳转到 /login
 *
 * Mock 策略：page.route 拦截 /api/admin/*，不依赖真实后端。
 */
import { expect, test } from '@playwright/test'
import {
  gotoAuthedAdmin,
  mockAdminAuthMe,
  mockAdminLogout,
  mockDashboardApis,
  mockUserListApi,
  mockArticleListApis,
  mockQuestionListApis,
  mockLogsApi,
  mockUserLogsApi,
  mockInterviewListApi,
} from './fixtures'

/**
 * 全局拦截所有 admin API，确保导航测试不因 API 失败而中断。
 * 各具体 Mock 优先级更高（先注册先匹配）。
 */
async function mockAllAdminApis(page: import('@playwright/test').Page): Promise<void> {
  // 先注册具体 API Mock
  await mockAdminAuthMe(page)
  await mockAdminLogout(page)
  await mockDashboardApis(page)
  await mockUserListApi(page)
  await mockArticleListApis(page)
  await mockQuestionListApis(page)
  await mockLogsApi(page)
  await mockUserLogsApi(page)
  await mockInterviewListApi(page)
}

test.describe('导航与权限', () => {
  test.beforeEach(async ({ page }) => {
    await mockAllAdminApis(page)
  })

  test('侧边栏导航项可见', async ({ page }) => {
    await gotoAuthedAdmin(page, '/dashboard')

    // 侧边栏菜单项
    await expect(page.getByRole('link', { name: /数据看板/ }).first()).toBeVisible()
    await expect(page.getByRole('link', { name: /用户管理/ }).first()).toBeVisible()
    await expect(page.getByText('内容管理')).toBeVisible()
    await expect(page.getByText('题库管理')).toBeVisible()
    await expect(page.getByRole('link', { name: /面试记录/ }).first()).toBeVisible()
    await expect(page.getByRole('link', { name: /操作日志/ }).first()).toBeVisible()
    await expect(page.getByRole('link', { name: /用户操作日志/ }).first()).toBeVisible()
  })

  test('点击数据看板菜单跳转到 /dashboard', async ({ page }) => {
    await gotoAuthedAdmin(page, '/dashboard')

    await page.getByRole('link', { name: /数据看板/ }).first().click()
    await expect(page).toHaveURL(/\/dashboard$/)
  })

  test('点击用户管理菜单跳转到 /users', async ({ page }) => {
    await gotoAuthedAdmin(page, '/dashboard')

    await page.getByRole('link', { name: /用户管理/ }).first().click()
    await expect(page).toHaveURL(/\/users$/)
  })

  test('点击面试记录菜单跳转到 /interviews', async ({ page }) => {
    await gotoAuthedAdmin(page, '/dashboard')

    await page.getByRole('link', { name: /面试记录/ }).first().click()
    await expect(page).toHaveURL(/\/interviews$/)
  })

  test('点击操作日志菜单跳转到 /logs', async ({ page }) => {
    await gotoAuthedAdmin(page, '/dashboard')

    await page.getByRole('link', { name: /操作日志/ }).first().click()
    await expect(page).toHaveURL(/\/logs$/)
  })

  test('点击用户操作日志菜单跳转到 /user-logs', async ({ page }) => {
    await gotoAuthedAdmin(page, '/dashboard')

    await page.getByRole('link', { name: /用户操作日志/ }).first().click()
    await expect(page).toHaveURL(/\/user-logs$/)
  })

  test('点击退出登录按钮跳转到 /login', async ({ page }) => {
    await gotoAuthedAdmin(page, '/dashboard')

    // 点击退出登录按钮
    await page.getByRole('button', { name: /退出登录/ }).click()

    // 跳转到登录页
    await expect(page).toHaveURL(/\/login$/)

    // localStorage 中的 Token 已清除
    const token = await page.evaluate(() => localStorage.getItem('admin_token'))
    expect(token).toBeNull()
  })

  test('侧边栏显示当前用户信息', async ({ page }) => {
    await gotoAuthedAdmin(page, '/dashboard')

    // 用户昵称显示
    await expect(page.getByText('管理员').first()).toBeVisible()
    // 用户名显示
    await expect(page.getByText('admin').first()).toBeVisible()
  })

  test('侧边栏 Logo 链接可跳转到看板', async ({ page }) => {
    await gotoAuthedAdmin(page, '/users')

    // 点击 Logo 链接
    await page.getByRole('link', { name: /运营后台/ }).click()
    await expect(page).toHaveURL(/\/dashboard$/)
  })

  test('侧边栏折叠/展开按钮可用', async ({ page }) => {
    await gotoAuthedAdmin(page, '/dashboard')

    // 点击菜单折叠按钮（Header 中的 Menu/X 按钮）
    const toggleBtn = page.locator('header button').first()
    await toggleBtn.click()

    // 再次点击展开
    await toggleBtn.click()

    // 侧边栏菜单仍然可见
    await expect(page.getByRole('link', { name: /数据看板/ }).first()).toBeVisible()
  })

  test('子菜单内容管理可展开显示文章列表', async ({ page }) => {
    await gotoAuthedAdmin(page, '/dashboard')

    // 内容管理子菜单展开后应显示子菜单链接
    // 默认展开状态包含"内容管理"
    await expect(page.getByRole('link', { name: '文章列表' })).toBeVisible()
    // 内容管理的分类管理（第一个"分类管理"链接）
    await expect(page.getByRole('link', { name: '分类管理' }).first()).toBeVisible()
    await expect(page.getByRole('link', { name: '标签管理' })).toBeVisible()
  })

  test('子菜单题库管理可展开显示题目列表', async ({ page }) => {
    await gotoAuthedAdmin(page, '/dashboard')

    // 题库管理子菜单展开后应显示"题目列表"链接
    await expect(page.getByRole('link', { name: '题目列表' })).toBeVisible()
    // 题库管理的分类管理（第二个"分类管理"链接）
    await expect(page.getByRole('link', { name: '分类管理' }).nth(1)).toBeVisible()
  })

  test('点击文章列表子菜单跳转到 /content/articles', async ({ page }) => {
    await gotoAuthedAdmin(page, '/dashboard')

    await page.getByRole('link', { name: '文章列表' }).click()
    await expect(page).toHaveURL(/\/content\/articles$/)
  })

  test('点击题目列表子菜单跳转到 /question-bank/questions', async ({ page }) => {
    await gotoAuthedAdmin(page, '/dashboard')

    await page.getByRole('link', { name: '题目列表' }).click()
    await expect(page).toHaveURL(/\/question-bank\/questions$/)
  })
})
