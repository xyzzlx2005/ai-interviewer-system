import { test, expect } from '@playwright/test'

const BASE_URL = 'http://localhost:5173'

const MOCK_USER = { id: 1, username: 'demo_user', nickname: '演示用户' }
const MOCK_TOKEN = 'mock-jwt-token-for-screenshot'

async function injectAuth(page: import('@playwright/test').Page) {
  await page.addInitScript(
    (token, user) => {
      localStorage.setItem('ai_interview_token', token)
      localStorage.setItem('ai_interview_user', user)
    },
    MOCK_TOKEN,
    JSON.stringify(MOCK_USER),
  )
}

test.describe('Web 端界面展示', () => {
  test('登录页', async ({ page }) => {
    await page.goto(`${BASE_URL}/login`)
    await page.waitForLoadState('networkidle')
    await page.waitForTimeout(800)
    await page.screenshot({ path: 'screenshots/01-login.png', fullPage: true })
  })

  test('注册页', async ({ page }) => {
    await page.goto(`${BASE_URL}/register`)
    await page.waitForLoadState('networkidle')
    await page.waitForTimeout(800)
    await page.screenshot({ path: 'screenshots/02-register.png', fullPage: true })
  })

  test('岗位选择页（Mock 数据）', async ({ page }) => {
    await injectAuth(page)
    await page.route('**/api/auth/me', (route) =>
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(MOCK_USER),
      }),
    )
    await page.route('**/api/positions**', (route) =>
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          items: [
            {
              id: 1,
              name: '前端开发工程师',
              category: '技术',
              icon: '💻',
              description: '负责 Web 前端开发',
            },
            {
              id: 2,
              name: '后端开发工程师',
              category: '技术',
              icon: '⚙️',
              description: '负责服务端开发',
            },
            {
              id: 3,
              name: '产品经理',
              category: '产品',
              icon: '📋',
              description: '负责产品规划与设计',
            },
            {
              id: 4,
              name: 'UI 设计师',
              category: '设计',
              icon: '🎨',
              description: '负责界面视觉设计',
            },
            { id: 5, name: '运营专员', category: '运营', icon: '📈', description: '负责用户运营' },
            { id: 6, name: '市场专员', category: '市场', icon: '📊', description: '负责市场推广' },
          ],
        }),
      }),
    )

    await page.goto(`${BASE_URL}/positions`)
    await page.waitForLoadState('networkidle')
    await page.waitForTimeout(1000)
    await page.screenshot({ path: 'screenshots/03-positions.png', fullPage: true })
  })

  test('简历录入页（Mock 数据）', async ({ page }) => {
    await injectAuth(page)
    await page.route('**/api/auth/me', (route) =>
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(MOCK_USER),
      }),
    )
    await page.route('**/api/resume', (route) =>
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          education:
            '2022-2026 某大学 计算机科学与技术 本科\n主修课程：数据结构、算法、操作系统、计算机网络、数据库原理',
          project_exp:
            'AI 模拟面试官系统\n- 技术栈：FastAPI + React + DeepSeek\n- 负责后端 API 开发与数据库设计\n- 实现 JWT 认证与面试引擎',
          skills: 'Python / FastAPI / SQLAlchemy / React / TypeScript / PostgreSQL',
          awards: '2024 年校级编程竞赛一等奖',
        }),
      }),
    )

    await page.goto(`${BASE_URL}/resume`)
    await page.waitForLoadState('networkidle')
    await page.waitForTimeout(1000)
    await page.screenshot({ path: 'screenshots/04-resume.png', fullPage: true })
  })

  test('面试记录页（Mock 数据）', async ({ page }) => {
    await injectAuth(page)
    await page.route('**/api/auth/me', (route) =>
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(MOCK_USER),
      }),
    )
    await page.route('**/api/interview/sessions**', (route) =>
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          items: [
            {
              id: 1,
              position_name: '前端开发工程师',
              status: 'completed',
              total_score: 82,
              created_at: '2026-06-25T10:30:00Z',
              updated_at: '2026-06-25T10:55:00Z',
            },
            {
              id: 2,
              position_name: '后端开发工程师',
              status: 'completed',
              total_score: 76,
              created_at: '2026-06-24T14:00:00Z',
              updated_at: '2026-06-24T14:25:00Z',
            },
            {
              id: 3,
              position_name: '产品经理',
              status: 'in_progress',
              total_score: 0,
              created_at: '2026-06-26T09:00:00Z',
              updated_at: '2026-06-26T09:15:00Z',
            },
          ],
        }),
      }),
    )

    await page.goto(`${BASE_URL}/history`)
    await page.waitForLoadState('networkidle')
    await page.waitForTimeout(1000)
    await page.screenshot({ path: 'screenshots/05-history.png', fullPage: true })
  })

  test('模拟面试页（Mock 数据）', async ({ page }) => {
    await injectAuth(page)
    await page.route('**/api/auth/me', (route) =>
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(MOCK_USER),
      }),
    )
    await page.route('**/api/interview/sessions**', (route) =>
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          id: 100,
          position_id: 1,
          position_name: '前端开发工程师',
          status: 'in_progress',
          total_score: 0,
          current_question: {
            id: 201,
            question_text:
              '请介绍一下你对 React Hooks 的理解，以及 useState 和 useReducer 的使用场景区别。',
            question_type: 'technical',
            difficulty: 'medium',
            audio_url: '',
          },
          question_number: 1,
          total_questions: 8,
        }),
      }),
    )

    await page.goto(`${BASE_URL}/interview/100`)
    await page.waitForLoadState('networkidle')
    await page.waitForTimeout(1500)
    await page.screenshot({ path: 'screenshots/06-interview.png', fullPage: true })
  })

  test('404 页面', async ({ page }) => {
    await page.goto(`${BASE_URL}/nonexistent-page`)
    await page.waitForLoadState('networkidle')
    await page.waitForTimeout(500)
    await page.screenshot({ path: 'screenshots/07-404.png', fullPage: true })
  })
})
