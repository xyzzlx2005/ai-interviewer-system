/**
 * Playwright E2E 测试配置
 *
 * 设计取舍：
 *  - 仅启用 Chromium：学生项目零预算，单浏览器加速 CI；如需兼容性测试可扩展 projects
 *  - webServer 复用 Vite dev server（5173）；测试用 page.route 拦截 /api，
 *    请求不会真正打到后端代理，故无需启动 FastAPI
 *  - trace/screenshot 仅在失败或首次重试时采集，兼顾排障与资源占用
 *  - baseURL 由 webServer 启动后提供，测试用相对路径（如 /login）导航
 *
 * 验收对齐：checklist §10.1（Playwright 安装）+ §10.5（测试报告）
 */
import { defineConfig, devices } from '@playwright/test'

const PORT = 5173
const BASE_URL = `http://localhost:${PORT}`

export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  // 防止误跑时残留过多产物
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  workers: process.env.CI ? 1 : undefined,
  reporter: [['list'], ['html', { open: 'never', outputFolder: 'playwright-report' }]],
  // 全局超时放宽：含 dev server 首次编译
  globalTimeout: 180_000,
  timeout: 30_000,
  expect: { timeout: 7_000 },

  use: {
    baseURL: BASE_URL,
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
    // Mock 策略：所有 /api 请求在各测试用 page.route 拦截，不依赖真实后端
  },

  projects: [
    {
      name: 'chromium',
      // 复用系统已安装的 Google Chrome，避免在受限网络下下载 chromium 二进制。
      // 零预算原则下的务实选择；如需纯 chromium，可移除 channel 并执行
      // `pnpm exec playwright install chromium`。
      use: { ...devices['Desktop Chrome'], channel: 'chrome' },
    },
  ],

  webServer: {
    command: 'pnpm dev',
    url: BASE_URL,
    reuseExistingServer: true,
    timeout: 60_000,
    stdout: 'pipe',
    stderr: 'pipe',
  },
})
