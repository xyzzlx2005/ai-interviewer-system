/**
 * 岗位选择 E2E 测试
 *
 * 覆盖场景（checklist §5 + §10.3）：
 *  - 岗位列表加载：GET /api/positions 200，卡片渲染
 *  - 分类筛选：点击「技术」Tab，请求带 category=技术，列表过滤
 *  - 创建面试会话跳转：点击「开始面试」→ POST /api/interview/sessions → 跳转 /interview/{id}
 *  - 加载骨架屏：请求期间显示 Skeleton
 *  - 加载失败：显示错误态与重试
 *
 * 契约对齐：
 *  - GET /api/positions → PositionItem[]
 *  - POST /api/interview/sessions → SessionResponse（含 session_id 与 current_question）
 */
import { expect, test } from '@playwright/test'

import {
  gotoAuthed,
  MOCK_POSITIONS,
  MOCK_SESSION_DETAIL_ACTIVE,
  MOCK_SESSION_RESPONSE,
} from './fixtures'

test.describe('岗位选择', () => {
  test('岗位列表加载并渲染卡片', async ({ page }) => {
    await page.route('**/api/positions', (route) =>
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(MOCK_POSITIONS),
      }),
    )

    await gotoAuthed(page, '/positions')

    // 标题
    await expect(page.getByRole('heading', { name: '岗位选择' })).toBeVisible()
    // 岗位名称渲染
    await expect(page.getByText('前端工程师')).toBeVisible()
    await expect(page.getByText('产品经理')).toBeVisible()
    await expect(page.getByText('UI 设计师')).toBeVisible()
    // 6 个「开始面试」按钮
    await expect(page.getByRole('button', { name: '开始面试' })).toHaveCount(6)
  })

  test('点击「技术」分类筛选只展示技术岗位', async ({ page }) => {
    // 根据请求 query 返回不同数据，模拟后端筛选
    await page.route('**/api/positions**', (route) => {
      const url = route.request().url()
      const isTech = url.includes('category=' + encodeURIComponent('技术'))
      const data = isTech ? MOCK_POSITIONS.filter((p) => p.category === '技术') : MOCK_POSITIONS
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(data),
      })
    })

    await gotoAuthed(page, '/positions')
    // 初始为全部
    await expect(page.getByText('产品经理')).toBeVisible()

    // 点击「技术」Tab
    await page.getByRole('tab', { name: '技术' }).click()

    // 技术岗位仍在
    await expect(page.getByText('前端工程师')).toBeVisible()
    await expect(page.getByText('后端工程师')).toBeVisible()
    // 非技术岗位被过滤
    await expect(page.getByText('产品经理')).toBeHidden()
    await expect(page.getByText('UI 设计师')).toBeHidden()
  })

  test('点击「开始面试」创建会话并跳转面试页', async ({ page }) => {
    await page.route('**/api/positions', (route) =>
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(MOCK_POSITIONS),
      }),
    )
    await page.route('**/api/interview/sessions', (route) => {
      // POST 创建会话；GET（列表）此处不触发
      if (route.request().method() === 'POST') {
        return route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify(MOCK_SESSION_RESPONSE),
        })
      }
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify([]),
      })
    })
    // 面试页加载会话详情
    await page.route('**/api/interview/sessions/100', (route) =>
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(MOCK_SESSION_DETAIL_ACTIVE),
      }),
    )

    await gotoAuthed(page, '/positions')

    // 点击第一个岗位的「开始面试」
    await page.getByRole('button', { name: '开始面试' }).first().click()

    // 跳转到面试页
    await expect(page).toHaveURL(/\/interview\/100$/)
    // 成功 Toast
    await expect(page.getByText('面试会话已创建')).toBeVisible()
    // 面试页展示第一题
    await expect(page.getByText('请简单介绍一下你自己，包括教育背景和项目经历。')).toBeVisible()
  })

  test('创建会话期间按钮显示 loading', async ({ page }) => {
    await page.route('**/api/positions', (route) =>
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(MOCK_POSITIONS),
      }),
    )
    // 延迟创建会话以观察 loading
    await page.route('**/api/interview/sessions', async (route) => {
      if (route.request().method() === 'POST') {
        await new Promise((r) => setTimeout(r, 500))
      }
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(MOCK_SESSION_RESPONSE),
      })
    })
    await page.route('**/api/interview/sessions/100', (route) =>
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(MOCK_SESSION_DETAIL_ACTIVE),
      }),
    )

    await gotoAuthed(page, '/positions')
    await page.getByRole('button', { name: '开始面试' }).first().click()

    // loading 文案
    await expect(page.getByRole('button', { name: /创建中/ })).toBeVisible()
  })

  test('加载期间显示骨架屏', async ({ page }) => {
    await page.route('**/api/positions', async (route) => {
      await new Promise((r) => setTimeout(r, 400))
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(MOCK_POSITIONS),
      })
    })

    await gotoAuthed(page, '/positions')
    await expect(page.locator('[data-slot="skeleton"]').first()).toBeVisible()
    await expect(page.getByText('前端工程师')).toBeVisible()
  })

  test('加载失败时显示错误态与重试按钮', async ({ page }) => {
    // 用 400（4xx 客户端错误）触发 ErrorState，避免 5xx 被 withRetry 重试 3 次
    // （1s/2s/4s 退避总耗时约 7s）导致与 expect 默认 7s 超时产生时序竞争
    await page.route('**/api/positions', (route) =>
      route.fulfill({
        status: 400,
        contentType: 'application/json',
        body: JSON.stringify({
          error_code: 'PARAM_001',
          message: '请求参数错误',
          details: null,
        }),
      }),
    )

    await gotoAuthed(page, '/positions')
    // 错误态展示（ErrorState 组件含「重试」按钮）
    await expect(page.getByRole('button', { name: '重试' })).toBeVisible()
  })
})
