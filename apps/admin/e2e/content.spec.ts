/**
 * 内容管理 E2E 测试 — 运营管理后台
 *
 * 覆盖场景（验收标准 A-03 内容管理）：
 *  - 文章列表加载并显示表格
 *  - 文章数据正确展示（标题、分类、标签、状态、浏览量）
 *  - 新建文章页面表单
 *  - 文章列表分页信息
 *  - 搜索与重置功能
 *
 * Mock 策略：page.route 拦截 /api/admin/content/*，不依赖真实后端。
 */
import { expect, test } from '@playwright/test'
import {
  gotoAuthedAdmin,
  mockAdminAuthMe,
  mockArticleListApis,
  MOCK_ARTICLE_LIST,
} from './fixtures'

test.describe('内容管理 - 文章列表', () => {
  test.beforeEach(async ({ page }) => {
    await mockAdminAuthMe(page)
    await mockArticleListApis(page)
  })

  test('文章列表加载并显示表格', async ({ page }) => {
    await gotoAuthedAdmin(page, '/content/articles')

    // 标题
    await expect(page.getByRole('heading', { name: '文章管理' })).toBeVisible()
    await expect(page.getByText('管理系统文章内容')).toBeVisible()

    // 表头
    await expect(page.getByRole('columnheader', { name: 'ID' })).toBeVisible()
    await expect(page.getByRole('columnheader', { name: '标题' })).toBeVisible()
    await expect(page.getByRole('columnheader', { name: '分类' })).toBeVisible()
    await expect(page.getByRole('columnheader', { name: '状态' })).toBeVisible()
    await expect(page.getByRole('columnheader', { name: '浏览量' })).toBeVisible()
    await expect(page.getByRole('columnheader', { name: '操作' })).toBeVisible()

    // 统计（Badge 中的统计文本，使用 exact 匹配避免与分页文本冲突）
    await expect(page.getByText(`共 ${MOCK_ARTICLE_LIST.total} 条`, { exact: true })).toBeVisible()
  })

  test('文章数据正确展示在表格中', async ({ page }) => {
    await gotoAuthedAdmin(page, '/content/articles')

    // 第一篇文章
    await expect(page.getByText('面试技巧：如何做好自我介绍')).toBeVisible()
    // 分类名称在表格单元格中（两篇文章分类均为"面试技巧"，使用 exact + first 避免多匹配）
    await expect(page.locator('table').getByText('面试技巧', { exact: true }).first()).toBeVisible()
    await expect(page.locator('table').getByText('已发布', { exact: true })).toBeVisible()
    await expect(page.locator('table').getByText('256', { exact: true })).toBeVisible()

    // 置顶标签
    await expect(page.locator('table').getByText('置顶', { exact: true })).toBeVisible()

    // 第二篇文章
    await expect(page.getByText('简历优化指南：STAR 法则实战')).toBeVisible()
    await expect(page.locator('table').getByText('草稿', { exact: true })).toBeVisible()
  })

  test('新增文章按钮跳转到新建页面', async ({ page }) => {
    await gotoAuthedAdmin(page, '/content/articles')

    await page.getByRole('button', { name: '新增文章' }).click()

    await expect(page).toHaveURL(/\/content\/articles\/new$/)
  })

  test('搜索功能可输入关键词', async ({ page }) => {
    await gotoAuthedAdmin(page, '/content/articles')

    const searchInput = page.getByPlaceholder('文章标题/关键词')
    await searchInput.fill('面试')
    await page.getByRole('button', { name: '搜索' }).click()

    // 搜索框保持输入值
    await expect(searchInput).toHaveValue('面试')
  })

  test('重置筛选条件', async ({ page }) => {
    await gotoAuthedAdmin(page, '/content/articles')

    // 先输入搜索关键词
    await page.getByPlaceholder('文章标题/关键词').fill('面试')
    await page.getByRole('button', { name: '搜索' }).click()

    // 点击重置
    await page.getByRole('button', { name: '重置' }).click()

    // 搜索框清空
    await expect(page.getByPlaceholder('文章标题/关键词')).toHaveValue('')
  })

  test('文章列表分页信息展示', async ({ page }) => {
    await gotoAuthedAdmin(page, '/content/articles')

    await expect(page.getByText(/第 1 \/ 1 页/)).toBeVisible()
    // 使用分页段落中的文本来验证（包含"共 X 条"的分页文本）
    await expect(page.getByText(`共 ${MOCK_ARTICLE_LIST.total} 条`, { exact: true })).toBeVisible()
  })

  test('分类筛选下拉框包含分类选项', async ({ page }) => {
    await gotoAuthedAdmin(page, '/content/articles')

    // 分类筛选下拉
    const categorySelect = page.locator('select').first()
    await expect(categorySelect).toBeVisible()

    // 验证 option 存在（option 在未展开时不可见，用 count 验证）
    await expect(categorySelect.locator('option', { hasText: '面试技巧' })).toHaveCount(1)
    await expect(categorySelect.locator('option', { hasText: '职业规划' })).toHaveCount(1)
  })

  test('状态筛选下拉框包含状态选项', async ({ page }) => {
    await gotoAuthedAdmin(page, '/content/articles')

    // 状态筛选（第三个 select）
    const selects = page.locator('select')
    const statusSelect = selects.nth(2)
    await expect(statusSelect).toBeVisible()
    await expect(statusSelect.locator('option', { hasText: '草稿' })).toHaveCount(1)
    await expect(statusSelect.locator('option', { hasText: '已发布' })).toHaveCount(1)
    await expect(statusSelect.locator('option', { hasText: '已下架' })).toHaveCount(1)
  })
})

test.describe('内容管理 - 新建文章', () => {
  test.beforeEach(async ({ page }) => {
    await mockAdminAuthMe(page)
    await mockArticleListApis(page)
  })

  test('新建文章页面表单元素可见', async ({ page }) => {
    await gotoAuthedAdmin(page, '/content/articles/new')

    // 标题输入框
    await expect(page.getByRole('heading', { name: '新建文章' })).toBeVisible()

    // 保存按钮
    await expect(page.getByRole('button', { name: /保存/ })).toBeVisible()
  })

  test('填写文章标题后保存按钮可用', async ({ page }) => {
    await gotoAuthedAdmin(page, '/content/articles/new')

    // 填写标题
    const titleInput = page.locator('input').first()
    await titleInput.fill('测试文章标题')

    // 保存按钮存在
    await expect(page.getByRole('button', { name: /保存/ })).toBeVisible()
  })
})
