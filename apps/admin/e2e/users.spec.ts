/**
 * 用户管理 E2E 测试 — 运营管理后台
 *
 * 覆盖场景（验收标准 A-02 用户管理）：
 *  - 用户列表加载并显示表格
 *  - 用户数据正确展示（用户名、昵称、角色、状态）
 *  - 搜索功能正常
 *  - 重置筛选条件
 *  - 禁用/启用用户操作
 *  - 分页信息展示
 *
 * Mock 策略：page.route 拦截 /api/admin/users，不依赖真实后端。
 */
import { expect, test } from '@playwright/test'
import {
  gotoAuthedAdmin,
  mockAdminAuthMe,
  mockUserListApi,
  MOCK_USER_LIST,
} from './fixtures'

test.describe('用户管理', () => {
  test.beforeEach(async ({ page }) => {
    await mockAdminAuthMe(page)
    await mockUserListApi(page)
  })

  test('用户列表加载并显示表格', async ({ page }) => {
    await gotoAuthedAdmin(page, '/users')

    // 标题
    await expect(page.getByRole('heading', { name: '用户管理' })).toBeVisible()
    await expect(page.getByText('管理系统用户账号')).toBeVisible()

    // 表头
    await expect(page.getByRole('columnheader', { name: 'ID' })).toBeVisible()
    await expect(page.getByRole('columnheader', { name: '用户名' })).toBeVisible()
    await expect(page.getByRole('columnheader', { name: '昵称' })).toBeVisible()
    await expect(page.getByRole('columnheader', { name: '角色' })).toBeVisible()
    await expect(page.getByRole('columnheader', { name: '状态' })).toBeVisible()
    await expect(page.getByRole('columnheader', { name: '注册时间' })).toBeVisible()
    await expect(page.getByRole('columnheader', { name: '操作' })).toBeVisible()

    // 统计（Badge 中的统计文本，使用 exact 匹配避免与分页文本冲突）
    await expect(page.getByText(`共 ${MOCK_USER_LIST.total} 条`, { exact: true })).toBeVisible()
  })

  test('用户数据正确展示在表格中', async ({ page }) => {
    await gotoAuthedAdmin(page, '/users')

    // 第一行用户数据
    await expect(page.locator('table').getByText('tester')).toBeVisible()
    await expect(page.locator('table').getByText('测试用户')).toBeVisible()

    // 第二行用户数据
    await expect(page.locator('table').getByText('dev01')).toBeVisible()
    await expect(page.locator('table').getByText('开发者一号')).toBeVisible()

    // 第三行管理员数据
    await expect(page.locator('table').getByText('admin02')).toBeVisible()
    await expect(page.locator('table').getByText('管理员二号')).toBeVisible()

    // 角色标签（在表格中，2 个用户为"普通用户"，使用 exact + first 避免多匹配）
    await expect(page.locator('table').getByText('普通用户', { exact: true }).first()).toBeVisible()
    await expect(page.locator('table').getByText('管理员', { exact: true })).toBeVisible()

    // 状态标签（2 个用户为"已启用"，使用 exact + first 避免多匹配）
    await expect(page.locator('table').getByText('已启用', { exact: true }).first()).toBeVisible()
    await expect(page.locator('table').getByText('已禁用', { exact: true })).toBeVisible()
  })

  test('搜索功能输入关键词后触发请求', async ({ page }) => {
    // 使用动态 Mock：根据 query 参数返回不同数据
    await page.route('**/api/admin/users**', (route) => {
      const url = route.request().url()
      const hasKeyword = url.includes('keyword=tester')
      if (hasKeyword) {
        return route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            items: [MOCK_USER_LIST.items[0]],
            total: 1,
            page: 1,
            page_size: 20,
            count: 1,
          }),
        })
      }
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(MOCK_USER_LIST),
      })
    })

    await gotoAuthedAdmin(page, '/users')

    // 输入搜索关键词
    await page.getByPlaceholder('用户名/昵称').fill('tester')
    await page.getByRole('button', { name: '搜索' }).click()

    // 只显示匹配的一条数据（使用 exact 匹配避免与分页文本冲突）
    await expect(page.getByText('共 1 条', { exact: true })).toBeVisible()
    await expect(page.getByText('测试用户')).toBeVisible()
    // 不应显示开发者一号
    await expect(page.getByText('开发者一号')).toBeHidden()
  })

  test('重置筛选条件恢复完整列表', async ({ page }) => {
    await gotoAuthedAdmin(page, '/users')

    // 先输入搜索关键词
    await page.getByPlaceholder('用户名/昵称').fill('tester')
    await page.getByRole('button', { name: '搜索' }).click()

    // 点击重置
    await page.getByRole('button', { name: '重置' }).click()

    // 搜索框清空
    await expect(page.getByPlaceholder('用户名/昵称')).toHaveValue('')

    // 恢复全部数据
    await expect(page.getByText(`共 ${MOCK_USER_LIST.total} 条`, { exact: true })).toBeVisible()
  })

  test('状态筛选下拉框可选', async ({ page }) => {
    await gotoAuthedAdmin(page, '/users')

    // 状态筛选下拉（通过"已启用"选项定位，排除只含"全部"的 select）
    const statusSelect = page.locator('select').filter({ hasText: '已启用' })
    await expect(statusSelect).toBeVisible()
    // 验证选项存在
    await expect(statusSelect.locator('option', { hasText: '已禁用' })).toHaveCount(1)
  })

  test('禁用用户操作弹出确认对话框', async ({ page }) => {
    // Mock toggle status API
    await page.route('**/api/admin/users/*/status', (route) =>
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          ...MOCK_USER_LIST.items[0],
          is_active: false,
        }),
      }),
    )

    await gotoAuthedAdmin(page, '/users')

    // 点击第一行的禁用按钮（已启用用户的禁用按钮 title="禁用"）
    const disableBtn = page.locator('button[title="禁用"]').first()

    // UsersPage 使用原生 confirm() 对话框（非 DOM 元素）。
    // 原生对话框会阻塞浏览器主线程，await click() 无法返回（死锁）。
    // 必须用 page.once('dialog') 注册回调，在对话框出现时立即 accept()，
    // 解除主线程阻塞后 click() 才能完成。
    let dialogMessage = ''
    page.once('dialog', (dialog) => {
      dialogMessage = dialog.message()
      void dialog.accept()
    })

    await disableBtn.click()

    // 验证确认对话框消息内容
    expect(dialogMessage).toContain('确定要禁用用户')
    expect(dialogMessage).toContain('测试用户')
  })

  test('分页信息正确展示', async ({ page }) => {
    await gotoAuthedAdmin(page, '/users')

    // 分页信息
    await expect(page.getByText(/第 1 \/ 1 页/)).toBeVisible()
    await expect(page.getByText(`共 ${MOCK_USER_LIST.total} 条`, { exact: true })).toBeVisible()

    // 上一页按钮禁用（第一页时）
    const prevBtn = page.locator('button').filter({ has: page.locator('svg.lucide-chevron-left') })
    await expect(prevBtn).toBeDisabled()
  })
})
