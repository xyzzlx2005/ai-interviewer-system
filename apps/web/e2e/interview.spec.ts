/**
 * 模拟面试流程 E2E 测试（核心业务闭环）
 *
 * 覆盖场景（checklist §6 + §10.4）：
 *  - 面试页面加载：从岗位页创建会话进入，首题展示 + 题号 + 当前得分 + 数字人状态
 *  - 提交回答：输入回答 → POST /api/interview/next_question → 下一题 + 得分 Toast
 *  - 结束面试确认：AlertDialog 确认 → POST /api/interview/sessions/{id}/end → 结果展示
 *  - 空回答拦截：未输入回答时提示，不调用 next_question
 *
 * 策略：每个用例先走「岗位页 → 创建会话 → 进入面试页」完整路径，
 * 以携带路由 state（current_question），还原真实用户流。
 *
 * 契约对齐：
 *  - POST /api/interview/sessions → SessionResponse（含 current_question）
 *  - POST /api/interview/next_question → NextQuestionResponse
 *  - POST /api/interview/sessions/{id}/end → EndSessionResponse
 */
import { expect, test, type Page } from '@playwright/test'

import {
  gotoAuthed,
  MOCK_END_SESSION,
  MOCK_NEXT_QUESTION,
  MOCK_POSITIONS,
  MOCK_SESSION_DETAIL_ACTIVE,
  MOCK_SESSION_RESPONSE,
} from './fixtures'

/**
 * 公共前置：mock 岗位/会话/详情接口，从岗位页点击「开始面试」进入面试页。
 * 还原真实跳转以携带路由 state（current_question），避免落入 interrupted 态。
 */
async function enterInterview(page: Page): Promise<void> {
  await page.route('**/api/positions', (route) =>
    route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify(MOCK_POSITIONS),
    }),
  )
  await page.route('**/api/interview/sessions', (route) => {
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
  await page.route('**/api/interview/sessions/100', (route) =>
    route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify(MOCK_SESSION_DETAIL_ACTIVE),
    }),
  )

  await gotoAuthed(page, '/positions')
  await page.getByRole('button', { name: '开始面试' }).first().click()
  // 等待进入面试页并展示首题
  await expect(page).toHaveURL(/\/interview\/100$/)
  await expect(page.getByText('请简单介绍一下你自己，包括教育背景和项目经历。')).toBeVisible()
}

test.describe('模拟面试流程', () => {
  test('面试页面加载并展示首题、题号与当前得分', async ({ page }) => {
    await enterInterview(page)

    // 题号 Badge
    await expect(page.getByText('第 1 题')).toBeVisible()
    // 岗位名称（来自 SessionDetail.position_title）
    // 限定到 question-display 区，避免与 RoleSelector 岗位切换矩阵按钮、
    // StatusFooter "岗位:前端工程师" 文本冲突导致 strict mode violation
    await expect(
      page.locator('[data-role="question-display"]').getByText('前端工程师'),
    ).toBeVisible()
    // 当前得分初始为 0（徽章式显示，标签与分值为独立元素）
    await expect(page.getByText('当前得分')).toBeVisible()
    await expect(
      page.locator('[data-role="question-display"]').locator('.bg-primary\\/10'),
    ).toContainText('0')
    // 数字人稳定状态（TTS 降级：2s speaking 后自动切 listening，稳定态为 listening）
    // 验证 StatusIndicator 组件存在且处于有效状态（选择 data-subrole 以区分 DigitalHuman 内的 figcaption）
    await expect(page.locator('[data-subrole="status-indicator"]')).toBeVisible()
  })

  test('提交回答后展示下一题与当前得分 Toast', async ({ page }) => {
    await enterInterview(page)

    await page.route('**/api/interview/next_question', (route) =>
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(MOCK_NEXT_QUESTION),
      }),
    )

    await page.locator('#answer').fill('我叫张三，毕业于某大学计算机专业...')
    await page.getByRole('button', { name: '提交回答' }).click()

    // 得分 Toast
    await expect(page.getByText('当前得分 80')).toBeVisible()
    // 题号递增
    await expect(page.getByText('第 2 题')).toBeVisible()
    // 下一题展示
    await expect(page.getByText('请描述一个你遇到过的技术难题及解决过程。')).toBeVisible()
    // 回答框清空（题目切换重置）
    await expect(page.locator('#answer')).toHaveValue('')
  })

  test('提交回答期间按钮显示 loading', async ({ page }) => {
    await enterInterview(page)

    await page.route('**/api/interview/next_question', async (route) => {
      await new Promise((r) => setTimeout(r, 500))
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(MOCK_NEXT_QUESTION),
      })
    })

    await page.locator('#answer').fill('我的回答')
    await page.getByRole('button', { name: '提交回答' }).click()

    await expect(page.getByRole('button', { name: /提交中/ })).toBeVisible()
  })

  test('结束面试确认对话框并展示最终结果', async ({ page }) => {
    await enterInterview(page)

    await page.route('**/api/interview/sessions/100/end', (route) =>
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(MOCK_END_SESSION),
      }),
    )

    // 点击「结束面试」弹出确认框（Opt-2 三选项对话框）
    await page.getByRole('button', { name: '结束面试' }).click()
    await expect(page.getByText('接下来如何处理这场面试?')).toBeVisible()
    await expect(
      page.getByText('可继续答题、稍后继续（保留当前进度）或确认结束（生成评分）。'),
    ).toBeVisible()

    // 确认结束
    await page.getByRole('button', { name: '确认结束' }).click()

    // 结果视图
    await expect(page.getByText('面试已完成')).toBeVisible()
    // 总分
    await expect(page.getByText('82')).toBeVisible()
    // 五维雷达图
    await expect(page.locator('[data-role="radar-chart"]')).toBeVisible()
    // 优劣势分析
    await expect(page.locator('[data-role="strengths-analysis"]')).toBeVisible()
    await expect(page.locator('[data-role="weaknesses-analysis"]')).toBeVisible()
    // 维度评分（限定在 dimension-scores 范围内，避免与雷达图文字冲突）
    const dimScores = page.locator('[data-role="dimension-scores"]')
    await expect(dimScores.getByText('专业能力', { exact: true })).toBeVisible()
    await expect(dimScores.getByText('逻辑思维', { exact: true })).toBeVisible()
    await expect(dimScores.getByText('沟通表达', { exact: true })).toBeVisible()
    await expect(dimScores.getByText('岗位匹配度', { exact: true })).toBeVisible()
    // AI 反馈
    await expect(page.locator('[data-role="ai-feedback"]')).toBeVisible()
    // 成功 Toast
    await expect(page.getByText('面试已结束，查看你的评分')).toBeVisible()
  })

  test('取消结束面试时继续保留在面试页', async ({ page }) => {
    await enterInterview(page)

    await page.getByRole('button', { name: '结束面试' }).click()
    await expect(page.getByText('接下来如何处理这场面试?')).toBeVisible()

    // 取消（继续答题）
    await page.getByRole('button', { name: '继续答题' }).click()

    // 对话框关闭，仍在面试页，首题仍在
    await expect(page.getByText('接下来如何处理这场面试?')).toBeHidden()
    await expect(page.getByText('第 1 题')).toBeVisible()
  })

  test('未输入回答时提示且不调用 next_question', async ({ page }) => {
    await enterInterview(page)

    // 监听是否发起 next_question 请求
    let nextCalled = false
    await page.route('**/api/interview/next_question', (route) => {
      nextCalled = true
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(MOCK_NEXT_QUESTION),
      })
    })

    // 不输入回答直接提交
    await page.getByRole('button', { name: '提交回答' }).click()

    // 提示 Toast
    await expect(page.getByText('请输入回答后再提交')).toBeVisible()
    // 仍在第 1 题
    await expect(page.getByText('第 1 题')).toBeVisible()
    // 未调用接口
    expect(nextCalled).toBe(false)
  })
})
