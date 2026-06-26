/**
 * 简历录入 E2E 测试
 *
 * 覆盖场景（checklist §4 + §10.3）：
 *  - 加载已有简历：GET /api/resume 200，表单回显 + 最后保存时间
 *  - 保存简历成功：PUT /api/resume 200，Toast 成功提示
 *  - 必填字段校验：教育/项目/技能为空时阻止提交并提示
 *  - 首次录入（404）：GET /api/resume 404 NOT_FOUND_002 → 新建态横幅 + 空表单
 *  - 加载骨架屏：请求期间显示 Skeleton
 *
 * 契约对齐：404 error_code = NOT_FOUND_002（ResumePage 据此进入新建态）。
 */
import { expect, test } from '@playwright/test'

import { gotoAuthed, MOCK_RESUME } from './fixtures'

test.describe('简历录入', () => {
  test('加载已有简历并回显到表单', async ({ page }) => {
    await page.route('**/api/resume', (route) =>
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(MOCK_RESUME),
      }),
    )

    await gotoAuthed(page, '/resume')

    // 表单回显已有数据
    await expect(page.locator('#education')).toHaveValue(MOCK_RESUME.education)
    await expect(page.locator('#project_exp')).toHaveValue(MOCK_RESUME.project_exp)
    await expect(page.locator('#skills')).toHaveValue(MOCK_RESUME.skills)
    await expect(page.locator('#awards')).toHaveValue(MOCK_RESUME.awards)
    // 最后保存时间展示
    await expect(page.getByText(/最后保存于/)).toBeVisible()
  })

  test('保存简历成功时显示成功 Toast', async ({ page }) => {
    // 首次加载为新建态（404），保存时返回新建后的简历
    await page.route('**/api/resume', (route) => {
      if (route.request().method() === 'GET') {
        return route.fulfill({
          status: 404,
          contentType: 'application/json',
          body: JSON.stringify({
            error_code: 'NOT_FOUND_002',
            message: '简历不存在',
            details: null,
          }),
        })
      }
      // PUT
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          id: 1,
          user_id: 1,
          education: '教育背景内容',
          project_exp: '项目经历内容',
          skills: '技能特长内容',
          awards: '',
          updated_at: '2026-06-25T10:00:00Z',
        }),
      })
    })

    await gotoAuthed(page, '/resume')

    // 填写必填字段
    await page.locator('#education').fill('教育背景内容')
    await page.locator('#project_exp').fill('项目经历内容')
    await page.locator('#skills').fill('技能特长内容')
    await page.getByRole('button', { name: '保存简历' }).click()

    await expect(page.getByText('简历保存成功')).toBeVisible()
  })

  test('必填字段为空时阻止提交并显示校验提示', async ({ page }) => {
    // 新建态：空表单
    await page.route('**/api/resume', (route) =>
      route.fulfill({
        status: 404,
        contentType: 'application/json',
        body: JSON.stringify({
          error_code: 'NOT_FOUND_002',
          message: '简历不存在',
          details: null,
        }),
      }),
    )

    await gotoAuthed(page, '/resume')
    // 等待新建态横幅出现，确保表单已渲染
    await expect(page.getByText('尚未录入简历')).toBeVisible()

    // 直接点击保存（必填字段均为空）
    await page.getByRole('button', { name: '保存简历' }).click()

    await expect(page.getByText('教育背景为必填项，请完善信息')).toBeVisible()
    await expect(page.getByText('项目经历为必填项，请完善信息')).toBeVisible()
    await expect(page.getByText('技能特长为必填项，请完善信息')).toBeVisible()
  })

  test('首次录入（404）显示新建态横幅与空表单', async ({ page }) => {
    await page.route('**/api/resume', (route) =>
      route.fulfill({
        status: 404,
        contentType: 'application/json',
        body: JSON.stringify({
          error_code: 'NOT_FOUND_002',
          message: '简历不存在',
          details: null,
        }),
      }),
    )

    await gotoAuthed(page, '/resume')

    // 新建态提示横幅
    await expect(page.getByText('尚未录入简历，请完善信息以获得更好的面试体验')).toBeVisible()
    // 表单字段为空
    await expect(page.locator('#education')).toHaveValue('')
    await expect(page.locator('#project_exp')).toHaveValue('')
    await expect(page.locator('#skills')).toHaveValue('')
    await expect(page.locator('#awards')).toHaveValue('')
  })

  test('加载期间显示骨架屏', async ({ page }) => {
    // 延迟响应以观察骨架屏
    await page.route('**/api/resume', async (route) => {
      await new Promise((r) => setTimeout(r, 400))
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(MOCK_RESUME),
      })
    })

    await gotoAuthed(page, '/resume')

    // 骨架屏（Skeleton 组件 data-slot="skeleton"）
    await expect(page.locator('[data-slot="skeleton"]').first()).toBeVisible()
    // 等待加载完成，表单出现
    await expect(page.locator('#education')).toBeVisible()
  })

  test('保存期间按钮显示 loading 状态', async ({ page }) => {
    // GET 立即返回；PUT 延迟以观察 loading
    await page.route('**/api/resume', async (route) => {
      if (route.request().method() === 'PUT') {
        await new Promise((r) => setTimeout(r, 500))
      }
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(MOCK_RESUME),
      })
    })

    await gotoAuthed(page, '/resume')
    await expect(page.locator('#education')).toBeVisible()

    await page.locator('#education').fill('更新后的教育背景')
    await page.getByRole('button', { name: '保存简历' }).click()

    // loading 文案
    await expect(page.getByRole('button', { name: /保存中/ })).toBeVisible()
  })
})
