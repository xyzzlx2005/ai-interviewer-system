/**
 * 题库管理 E2E 测试 — 运营管理后台
 *
 * 覆盖场景（验收标准 A-04 题库管理）：
 *  - 题目列表加载并显示表格
 *  - 题目数据正确展示（题干、题型、分类、难度、状态）
 *  - 新建题目按钮跳转
 *  - 搜索功能正常
 *  - 重置筛选条件
 *  - 分类筛选下拉框
 *  - 难度筛选下拉框
 *  - 分页信息展示
 *
 * Mock 策略：page.route 拦截 /api/admin/questions/*，不依赖真实后端。
 */
import { expect, test } from '@playwright/test'
import {
  gotoAuthedAdmin,
  mockAdminAuthMe,
  mockQuestionListApis,
  MOCK_QUESTION_LIST_RAW,
} from './fixtures'

test.describe('题库管理 - 题目列表', () => {
  test.beforeEach(async ({ page }) => {
    await mockAdminAuthMe(page)
    await mockQuestionListApis(page)
  })

  test('题目列表加载并显示表格', async ({ page }) => {
    await gotoAuthedAdmin(page, '/question-bank/questions')

    // 标题
    await expect(page.getByRole('heading', { name: '题目列表' })).toBeVisible()
    await expect(page.getByText('管理面试题库中的所有题目')).toBeVisible()

    // 表头
    await expect(page.getByRole('columnheader', { name: 'ID' })).toBeVisible()
    await expect(page.getByRole('columnheader', { name: '题干' })).toBeVisible()
    await expect(page.getByRole('columnheader', { name: '题型' })).toBeVisible()
    await expect(page.getByRole('columnheader', { name: '分类' })).toBeVisible()
    await expect(page.getByRole('columnheader', { name: '难度' })).toBeVisible()
    await expect(page.getByRole('columnheader', { name: '状态' })).toBeVisible()
    await expect(page.getByRole('columnheader', { name: '操作' })).toBeVisible()

    // 统计（Badge 中的统计文本，使用 exact 匹配避免与分页文本冲突）
    await expect(
      page.getByText(`共 ${MOCK_QUESTION_LIST_RAW.total} 条`, { exact: true }),
    ).toBeVisible()
  })

  test('题目数据正确展示在表格中', async ({ page }) => {
    await gotoAuthedAdmin(page, '/question-bank/questions')

    // 第一道题目
    await expect(page.getByText('请简单介绍一下你自己，包括教育背景和项目经历。')).toBeVisible()
    // 题型在表格中（使用 exact 匹配避免与题干部分匹配）
    await expect(page.locator('table').getByText('简答题', { exact: true })).toBeVisible()
    await expect(page.locator('table').getByText('综合能力', { exact: true })).toBeVisible()
    // 难度"简单"：题1和题3均为 easy，表格中有 2 个"简单"Badge，使用 first 避免多匹配
    await expect(page.locator('table').getByText('简单', { exact: true }).first()).toBeVisible()

    // 第二道题目
    await expect(page.getByText('请描述一个你遇到过的技术难题及解决过程。')).toBeVisible()
    await expect(page.locator('table').getByText('论述题', { exact: true })).toBeVisible()
    await expect(page.locator('table').getByText('技术深度', { exact: true })).toBeVisible()
    await expect(page.locator('table').getByText('中等', { exact: true })).toBeVisible()

    // 第三道题目（已禁用）
    await expect(page.getByText('以下哪个不是 JavaScript 的基本数据类型？')).toBeVisible()
    await expect(page.locator('table').getByText('单选题', { exact: true })).toBeVisible()
    await expect(page.locator('table').getByText('已禁用', { exact: true })).toBeVisible()
  })

  test('新增题目按钮跳转到新建页面', async ({ page }) => {
    await gotoAuthedAdmin(page, '/question-bank/questions')

    await page.getByRole('button', { name: '新增题目' }).click()

    await expect(page).toHaveURL(/\/question-bank\/questions\/new$/)
  })

  test('搜索功能可输入关键词', async ({ page }) => {
    await gotoAuthedAdmin(page, '/question-bank/questions')

    const searchInput = page.getByPlaceholder('题干关键词')
    await searchInput.fill('自我介绍')
    await page.getByRole('button', { name: '搜索' }).click()

    // 搜索框保持输入值
    await expect(searchInput).toHaveValue('自我介绍')
  })

  test('重置筛选条件', async ({ page }) => {
    await gotoAuthedAdmin(page, '/question-bank/questions')

    // 先输入搜索关键词
    await page.getByPlaceholder('题干关键词').fill('技术')
    await page.getByRole('button', { name: '搜索' }).click()

    // 点击重置
    await page.getByRole('button', { name: '重置' }).click()

    // 搜索框清空
    await expect(page.getByPlaceholder('题干关键词')).toHaveValue('')
  })

  test('分类筛选下拉框包含分类选项', async ({ page }) => {
    await gotoAuthedAdmin(page, '/question-bank/questions')

    // 分类筛选下拉（页面有 4 个 select，按顺序：分类=第1个）
    const categorySelect = page.locator('select').nth(0)
    await expect(categorySelect).toBeVisible()
    // 验证 option 存在（用 count 验证，option 在未展开时不可见）
    await expect(categorySelect.locator('option', { hasText: '综合能力' })).toHaveCount(1)
    await expect(categorySelect.locator('option', { hasText: '技术深度' })).toHaveCount(1)
  })

  test('题型筛选下拉框包含题型选项', async ({ page }) => {
    await gotoAuthedAdmin(page, '/question-bank/questions')

    // 题型筛选下拉（页面有 4 个 select，按顺序：题型=第2个）
    const typeSelect = page.locator('select').nth(1)
    await expect(typeSelect).toBeVisible()
    await expect(typeSelect.locator('option', { hasText: '单选题' })).toHaveCount(1)
    await expect(typeSelect.locator('option', { hasText: '多选题' })).toHaveCount(1)
    await expect(typeSelect.locator('option', { hasText: '简答题' })).toHaveCount(1)
    await expect(typeSelect.locator('option', { hasText: '论述题' })).toHaveCount(1)
  })

  test('难度筛选下拉框包含难度选项', async ({ page }) => {
    await gotoAuthedAdmin(page, '/question-bank/questions')

    // 难度筛选下拉（页面有 4 个 select，按顺序：难度=第3个）
    const difficultySelect = page.locator('select').nth(2)
    await expect(difficultySelect).toBeVisible()
    await expect(difficultySelect.locator('option', { hasText: '简单' })).toHaveCount(1)
    await expect(difficultySelect.locator('option', { hasText: '中等' })).toHaveCount(1)
    await expect(difficultySelect.locator('option', { hasText: '困难' })).toHaveCount(1)
  })

  test('状态筛选下拉框包含状态选项', async ({ page }) => {
    await gotoAuthedAdmin(page, '/question-bank/questions')

    // 状态筛选下拉（页面有 4 个 select，按顺序：状态=第4个）
    const statusSelect = page.locator('select').nth(3)
    await expect(statusSelect).toBeVisible()
    await expect(statusSelect.locator('option', { hasText: '已禁用' })).toHaveCount(1)
  })

  test('题目列表分页信息展示', async ({ page }) => {
    await gotoAuthedAdmin(page, '/question-bank/questions')

    await expect(page.getByText(/第 1 \/ 1 页/)).toBeVisible()
    await expect(
      page.getByText(`共 ${MOCK_QUESTION_LIST_RAW.total} 条`, { exact: true }),
    ).toBeVisible()
  })

  test('批量导入按钮可见', async ({ page }) => {
    await gotoAuthedAdmin(page, '/question-bank/questions')

    await expect(page.getByRole('button', { name: '批量导入' })).toBeVisible()
  })
})

test.describe('题库管理 - 分类管理', () => {
  test.beforeEach(async ({ page }) => {
    await mockAdminAuthMe(page)
    await mockQuestionListApis(page)
  })

  test('分类管理页面加载', async ({ page }) => {
    await gotoAuthedAdmin(page, '/question-bank/categories')

    // 页面标题
    await expect(page.getByRole('heading', { name: '分类管理' })).toBeVisible()
  })
})
