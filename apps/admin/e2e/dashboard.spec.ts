/**
 * 数据看板 E2E 测试 — 运营管理后台
 *
 * 覆盖场景（验收标准 A-05 数据看板）：
 *  - 看板页面加载并显示标题
 *  - 核心统计卡片正确展示（用户数、面试数、简历数、文章数）
 *  - 趋势指标卡片展示
 *  - 图表区域可见（用户增长趋势、岗位分布、面试得分分布）
 *
 * Mock 策略：page.route 拦截 /api/admin/dashboard/*，不依赖真实后端。
 */
import { expect, test } from '@playwright/test'
import {
  gotoAuthedAdmin,
  mockAdminAuthMe,
  mockDashboardApis,
  MOCK_DASHBOARD_SUMMARY,
} from './fixtures'

test.describe('数据看板', () => {
  test.beforeEach(async ({ page }) => {
    await mockAdminAuthMe(page)
    await mockDashboardApis(page)
  })

  test('看板页面加载并显示标题', async ({ page }) => {
    await gotoAuthedAdmin(page, '/dashboard')

    await expect(page.getByRole('heading', { name: '数据看板' })).toBeVisible()
    await expect(page.getByText('查看系统核心数据概览')).toBeVisible()
  })

  test('核心统计卡片正确展示统计数据', async ({ page }) => {
    await gotoAuthedAdmin(page, '/dashboard')

    // 用户总数
    await expect(page.getByText('用户总数')).toBeVisible()
    await expect(page.getByText('1,280')).toBeVisible()

    // 面试总次数
    await expect(page.getByText('面试总次数')).toBeVisible()
    await expect(page.getByText('3,560')).toBeVisible()

    // 简历总数
    await expect(page.getByText('简历总数')).toBeVisible()
    await expect(page.getByText('980')).toBeVisible()

    // 文章总数
    await expect(page.getByText('文章总数')).toBeVisible()
    await expect(page.getByText('45')).toBeVisible()
  })

  test('趋势指标卡片展示', async ({ page }) => {
    await gotoAuthedAdmin(page, '/dashboard')

    // 今日新增用户
    await expect(page.getByText('今日新增用户')).toBeVisible()
    await expect(page.getByText(`18 人`)).toBeVisible()

    // 今日面试次数
    await expect(page.getByText('今日面试次数')).toBeVisible()
    await expect(page.getByText('42 次')).toBeVisible()

    // 7日活跃用户
    await expect(page.getByText('7日活跃用户')).toBeVisible()
    await expect(page.getByText('520 人')).toBeVisible()

    // 平均面试时长
    await expect(page.getByText('平均面试时长')).toBeVisible()
    await expect(page.getByText('18 分钟')).toBeVisible()
  })

  test('图表区域标题可见', async ({ page }) => {
    await gotoAuthedAdmin(page, '/dashboard')

    // 用户增长趋势
    await expect(page.getByText('用户增长趋势')).toBeVisible()
    // 岗位分布
    await expect(page.getByText('岗位分布')).toBeVisible()
    // 面试得分分布
    await expect(page.getByText('面试得分分布')).toBeVisible()
  })

  test('统计卡片趋势标签显示', async ({ page }) => {
    await gotoAuthedAdmin(page, '/dashboard')

    // 趋势标签"较上周"
    const trendLabels = page.getByText('较上周')
    await expect(trendLabels.first()).toBeVisible()

    // 周增长用户数展示
    await expect(page.getByText(`+${MOCK_DASHBOARD_SUMMARY.week_growth_users}`).first()).toBeVisible()
  })
})
