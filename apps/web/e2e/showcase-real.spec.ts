import { test } from '@playwright/test'

const BASE_URL = 'http://localhost:5173'

test.describe('Web 端真实数据展示', () => {
  test('完整流程截图（登录→岗位→简历→面试→记录）', async ({ page }) => {
    // 1. 登录页截图
    await page.goto(`${BASE_URL}/login`)
    await page.waitForLoadState('networkidle')
    await page.waitForTimeout(500)
    await page.screenshot({ path: 'screenshots/real-01-login.png', fullPage: true })

    // 2. 填写登录表单并提交
    await page.fill(
      'input[type="text"], input[id*="username"], input[placeholder*="用户名"]',
      'demo',
    )
    await page.fill('input[type="password"]', 'demo123')
    await page.waitForTimeout(300)
    await page.screenshot({ path: 'screenshots/real-02-login-filled.png', fullPage: true })

    // 点击登录按钮
    const loginBtn = page.locator('button[type="submit"]')
    await loginBtn.click()
    await page.waitForURL('**/positions', { timeout: 10000 })
    await page.waitForLoadState('networkidle')
    await page.waitForTimeout(1000)

    // 3. 岗位选择页（真实 12 岗位）
    await page.screenshot({ path: 'screenshots/real-03-positions.png', fullPage: true })

    // 4. 简历录入页
    await page.goto(`${BASE_URL}/resume`)
    await page.waitForLoadState('networkidle')
    await page.waitForTimeout(1000)
    await page.screenshot({ path: 'screenshots/real-04-resume.png', fullPage: true })

    // 5. 面试记录页
    await page.goto(`${BASE_URL}/history`)
    await page.waitForLoadState('networkidle')
    await page.waitForTimeout(1000)
    await page.screenshot({ path: 'screenshots/real-05-history.png', fullPage: true })

    // 6. 回到岗位选择页，点击第一个岗位的"开始面试"按钮
    await page.goto(`${BASE_URL}/positions`)
    await page.waitForLoadState('networkidle')
    await page.waitForTimeout(1000)

    const startBtn = page.locator('button:has-text("开始面试"), button:has-text("面试")').first()
    if ((await startBtn.count()) > 0) {
      await startBtn.click()
      await page.waitForURL('**/interview/**', { timeout: 15000 }).catch(() => {})
      await page.waitForLoadState('networkidle')
      await page.waitForTimeout(3000)
      await page.screenshot({ path: 'screenshots/real-06-interview.png', fullPage: true })
    } else {
      await page.screenshot({ path: 'screenshots/real-06-positions-no-btn.png', fullPage: true })
    }
  })
})
