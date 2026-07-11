/**
 * E2E 测试共享夹具：Mock 数据 + 认证辅助 — 运营管理后台
 *
 * 设计取舍：
 *  - Mock 数据严格对齐 apps/admin/src/types 与 services 契约（字段名/枚举一致），
 *    保证测试即契约验证（宪法原则 1：契约优先）
 *  - 认证辅助用 page.addInitScript 注入 localStorage（admin_token / admin_user），
 *    模拟已登录态，使看板/用户/内容/题库测试无需每次走登录流程
 *  - API 拦截统一用 page.route 通配符匹配 /api/admin/* 路径，兼容 baseURL 前缀
 *
 * 日志脱敏（宪法 P-07）：Mock Token 为明文假值，不涉及真实凭证。
 */
import type { Page } from '@playwright/test'

// ── Mock 数据（对齐 src/types 与 services）──────────────────────────

export const MOCK_ADMIN_USER = {
  id: 1,
  username: 'admin',
  nickname: '管理员',
  role: 'admin',
  avatar_url: null,
}

export const MOCK_ADMIN_AUTH_RESPONSE = {
  access_token: 'mock-admin-token-xyz',
  token_type: 'bearer',
  user: MOCK_ADMIN_USER,
}

// ── 看板 Mock 数据 ──────────────────────────────────────────────────

export const MOCK_DASHBOARD_SUMMARY = {
  total_users: 1280,
  total_interviews: 3560,
  total_resumes: 980,
  total_articles: 45,
  today_active_users: 156,
  today_interviews: 42,
  week_growth_users: 85,
  week_growth_interviews: 120,
  today_new_users: 18,
  active_users_7d: 520,
  avg_interview_duration: 18,
}

export const MOCK_USER_GROWTH = {
  xAxis: ['07-05', '07-06', '07-07', '07-08', '07-09', '07-10', '07-11'],
  series: [
    {
      name: '新增用户',
      data: [12, 18, 15, 22, 28, 20, 18],
    },
  ],
}

export const MOCK_POSITION_DISTRIBUTION = {
  items: [
    { name: '前端工程师', value: 120 },
    { name: '后端工程师', value: 98 },
    { name: '产品经理', value: 45 },
    { name: 'UI 设计师', value: 32 },
  ],
}

export const MOCK_SCORE_DISTRIBUTION = {
  xAxis: ['0-20', '21-40', '41-60', '61-80', '81-100'],
  series: [
    {
      name: '人数',
      data: [5, 28, 120, 210, 97],
    },
  ],
}

// ── 用户列表 Mock 数据 ──────────────────────────────────────────────

export const MOCK_USER_LIST = {
  items: [
    {
      id: 1,
      username: 'tester',
      nickname: '测试用户',
      email: 'test@example.com',
      avatar_url: null,
      role: 'user',
      is_active: true,
      created_at: '2026-06-01T10:00:00Z',
    },
    {
      id: 2,
      username: 'dev01',
      nickname: '开发者一号',
      email: 'dev01@example.com',
      avatar_url: null,
      role: 'user',
      is_active: false,
      created_at: '2026-06-15T14:30:00Z',
    },
    {
      id: 3,
      username: 'admin02',
      nickname: '管理员二号',
      email: null,
      avatar_url: null,
      role: 'admin',
      is_active: true,
      created_at: '2026-06-20T09:15:00Z',
    },
  ],
  total: 3,
  page: 1,
  page_size: 20,
  count: 3,
}

// ── 文章列表 Mock 数据 ──────────────────────────────────────────────

export const MOCK_ARTICLE_LIST = {
  items: [
    {
      id: 1,
      title: '面试技巧：如何做好自我介绍',
      summary: '自我介绍是面试的第一步，本文教你如何准备一份精彩的自我介绍。',
      cover_image: null,
      status: 'published' as const,
      category_id: 1,
      category_name: '面试技巧',
      tags: [
        { id: 1, name: '面试', color: '#3b82f6' },
        { id: 2, name: '自我介绍', color: '#10b981' },
      ],
      view_count: 256,
      is_top: true,
      sort_order: 1,
      author: '管理员',
      created_at: '2026-06-20T09:00:00Z',
      updated_at: '2026-06-20T09:00:00Z',
      published_at: '2026-06-20T10:00:00Z',
    },
    {
      id: 2,
      title: '简历优化指南：STAR 法则实战',
      summary: '使用 STAR 法则让你的项目经历更加出彩。',
      cover_image: null,
      status: 'draft' as const,
      category_id: 1,
      category_name: '面试技巧',
      tags: [{ id: 3, name: '简历', color: '#f59e0b' }],
      view_count: 0,
      is_top: false,
      sort_order: 2,
      author: '管理员',
      created_at: '2026-06-22T14:00:00Z',
      updated_at: '2026-06-22T14:00:00Z',
      published_at: null,
    },
  ],
  total: 2,
  page: 1,
  page_size: 20,
  count: 2,
}

export const MOCK_CATEGORIES = {
  items: [
    {
      id: 1,
      name: '面试技巧',
      slug: 'interview-skills',
      parent_id: null,
      description: '面试相关技巧文章',
      sort_order: 1,
      article_count: 2,
      created_at: '2026-06-01T00:00:00Z',
      updated_at: '2026-06-01T00:00:00Z',
    },
    {
      id: 2,
      name: '职业规划',
      slug: 'career-planning',
      parent_id: null,
      description: '职业发展规划相关',
      sort_order: 2,
      article_count: 0,
      created_at: '2026-06-01T00:00:00Z',
      updated_at: '2026-06-01T00:00:00Z',
    },
  ],
}

export const MOCK_TAGS = {
  items: [
    {
      id: 1,
      name: '面试',
      color: '#3b82f6',
      article_count: 1,
      created_at: '2026-06-01T00:00:00Z',
      updated_at: '2026-06-01T00:00:00Z',
    },
    {
      id: 2,
      name: '自我介绍',
      color: '#10b981',
      article_count: 1,
      created_at: '2026-06-01T00:00:00Z',
      updated_at: '2026-06-01T00:00:00Z',
    },
  ],
  total: 2,
  page: 1,
  page_size: 20,
  count: 2,
}

export const MOCK_ALL_TAGS = {
  items: [
    { id: 1, name: '面试', color: '#3b82f6' },
    { id: 2, name: '自我介绍', color: '#10b981' },
    { id: 3, name: '简历', color: '#f59e0b' },
  ],
}

// ── 题目列表 Mock 数据 ──────────────────────────────────────────────

export const MOCK_QUESTION_LIST_RAW = {
  items: [
    {
      id: 1,
      question_text: '请简单介绍一下你自己，包括教育背景和项目经历。',
      question_type: 'short_answer',
      category: { id: 1, name: '综合能力' },
      difficulty: 'easy',
      is_active: true,
      created_at: '2026-06-01T10:00:00Z',
      updated_at: '2026-06-01T10:00:00Z',
    },
    {
      id: 2,
      question_text: '请描述一个你遇到过的技术难题及解决过程。',
      question_type: 'essay',
      category: { id: 2, name: '技术深度' },
      difficulty: 'medium',
      is_active: true,
      created_at: '2026-06-02T11:00:00Z',
      updated_at: '2026-06-02T11:00:00Z',
    },
    {
      id: 3,
      question_text: '以下哪个不是 JavaScript 的基本数据类型？',
      question_type: 'single_choice',
      category: null,
      difficulty: 'easy',
      is_active: false,
      created_at: '2026-06-03T12:00:00Z',
      updated_at: '2026-06-03T12:00:00Z',
    },
  ],
  total: 3,
  page: 1,
  page_size: 20,
}

export const MOCK_QUESTION_CATEGORIES = {
  items: [
    {
      id: 1,
      name: '综合能力',
      parent_id: null,
      sort_order: 1,
      question_count: 1,
      created_at: '2026-06-01T00:00:00Z',
      updated_at: '2026-06-01T00:00:00Z',
      children: [],
    },
    {
      id: 2,
      name: '技术深度',
      parent_id: null,
      sort_order: 2,
      question_count: 1,
      created_at: '2026-06-01T00:00:00Z',
      updated_at: '2026-06-01T00:00:00Z',
      children: [],
    },
  ],
}

// ── 认证辅助 ─────────────────────────────────────────────────────────
// localStorage key 为 'admin_token' / 'admin_user'（与 src/lib/auth.ts 一致）。
// addInitScript 回调在浏览器执行，无法闭包访问此处变量，故内部使用字面量。

/**
 * 模拟已登录态：在页面首次导航前注入 localStorage。
 * 用 addInitScript 确保每次导航/刷新都携带会话，守卫放行。
 */
export async function authenticateAdmin(page: Page): Promise<void> {
  await page.addInitScript(() => {
    localStorage.setItem('admin_token', 'mock-admin-token-xyz')
    localStorage.setItem(
      'admin_user',
      JSON.stringify({
        id: 1,
        username: 'admin',
        nickname: '管理员',
        role: 'admin',
        avatar_url: null,
      }),
    )
  })
}

/** 已登录态下直接访问受保护路径 */
export async function gotoAuthedAdmin(page: Page, path: string): Promise<void> {
  await authenticateAdmin(page)
  await page.goto(path)
}

// ── API 拦截辅助 ────────────────────────────────────────────────────

/** 登录成功 Mock：POST /api/admin/auth/login → 200 AdminAuthResponse */
export async function mockAdminLoginSuccess(page: Page): Promise<void> {
  await page.route('**/api/admin/auth/login', (route) =>
    route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify(MOCK_ADMIN_AUTH_RESPONSE),
    }),
  )
}

/** 登录失败 Mock：POST /api/admin/auth/login → 401 AUTH_004 */
export async function mockAdminLoginFailure(page: Page): Promise<void> {
  await page.route('**/api/admin/auth/login', (route) =>
    route.fulfill({
      status: 401,
      contentType: 'application/json',
      body: JSON.stringify({
        error_code: 'AUTH_004',
        message: '用户名或密码错误',
        details: null,
      }),
    }),
  )
}

/**
 * 拦截 Admin Auth /me 请求：已登录态初始化时 AdminAuthProvider 会调用
 * getCurrentAdmin() 验证 Token 有效性，需 Mock 返回用户信息。
 */
export async function mockAdminAuthMe(page: Page): Promise<void> {
  await page.route('**/api/admin/auth/me', (route) =>
    route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify(MOCK_ADMIN_USER),
    }),
  )
}

/** 登出 Mock：POST /api/admin/auth/logout → 200 */
export async function mockAdminLogout(page: Page): Promise<void> {
  await page.route('**/api/admin/auth/logout', (route) =>
    route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ message: 'ok' }),
    }),
  )
}

/**
 * 一键拦截所有看板 API：summary / user-growth / position-distribution / score-distribution
 * 用于看板页面测试和已登录导航测试。
 */
export async function mockDashboardApis(page: Page): Promise<void> {
  await page.route('**/api/admin/dashboard/summary', (route) =>
    route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify(MOCK_DASHBOARD_SUMMARY),
    }),
  )
  await page.route('**/api/admin/dashboard/user-growth**', (route) =>
    route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify(MOCK_USER_GROWTH),
    }),
  )
  await page.route('**/api/admin/dashboard/position-distribution', (route) =>
    route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify(MOCK_POSITION_DISTRIBUTION),
    }),
  )
  await page.route('**/api/admin/dashboard/score-distribution', (route) =>
    route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify(MOCK_SCORE_DISTRIBUTION),
    }),
  )
}

/** 拦截用户列表 API：GET /api/admin/users → 200 UserListResponse */
export async function mockUserListApi(page: Page): Promise<void> {
  await page.route('**/api/admin/users**', (route) =>
    route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify(MOCK_USER_LIST),
    }),
  )
}

/** 拦截文章列表相关 API（列表 + 分类 + 标签） */
export async function mockArticleListApis(page: Page): Promise<void> {
  await page.route('**/api/admin/content/articles**', (route) => {
    if (route.request().method() === 'GET') {
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(MOCK_ARTICLE_LIST),
      })
    }
    return route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify(MOCK_ARTICLE_LIST.items[0]),
    })
  })
  await page.route('**/api/admin/content/categories**', (route) =>
    route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify(MOCK_CATEGORIES),
    }),
  )
  await page.route('**/api/admin/content/tags/all', (route) =>
    route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify(MOCK_ALL_TAGS),
    }),
  )
  await page.route('**/api/admin/content/tags**', (route) =>
    route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify(MOCK_TAGS),
    }),
  )
}

/** 拦截题目列表相关 API（题目列表 + 分类树） */
export async function mockQuestionListApis(page: Page): Promise<void> {
  // ⚠️ Playwright 按逆序匹配路由（最后注册的最先匹配）。
  // 必须先注册通用路由（最后匹配），再注册具体路由（最先匹配），
  // 否则 **/api/admin/questions** 会拦截 /questions/categories 等子路径。
  // 通用：题目列表 GET/POST /api/admin/questions**（含查询参数）
  await page.route('**/api/admin/questions**', (route) => {
    if (route.request().method() === 'GET') {
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(MOCK_QUESTION_LIST_RAW),
      })
    }
    return route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify(MOCK_QUESTION_LIST_RAW.items[0]),
    })
  })
  // 具体：批量删除（注册在通用路由之后 → 先于通用路由匹配）
  await page.route('**/api/admin/questions/batch-delete', (route) =>
    route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ deleted_count: 1 }),
    }),
  )
  // 具体：批量更新分类
  await page.route('**/api/admin/questions/batch-update-category', (route) =>
    route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ updated_count: 1 }),
    }),
  )
  // 具体：分类树（最后注册 → 最先匹配，确保不被通用路由拦截）
  await page.route('**/api/admin/questions/categories**', (route) =>
    route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify(MOCK_QUESTION_CATEGORIES),
    }),
  )
}

/** 拦截操作日志 API */
export async function mockLogsApi(page: Page): Promise<void> {
  await page.route('**/api/admin/logs**', (route) =>
    route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        items: [
          {
            id: 1,
            admin_user: 'admin',
            action: 'login',
            target_type: 'auth',
            target_id: null,
            detail: '管理员登录',
            ip_address: '127.0.0.1',
            created_at: '2026-07-01T10:00:00Z',
          },
        ],
        total: 1,
        page: 1,
        page_size: 20,
        count: 1,
      }),
    }),
  )
}

/** 拦截用户日志 API */
export async function mockUserLogsApi(page: Page): Promise<void> {
  await page.route('**/api/admin/user-logs**', (route) =>
    route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        items: [
          {
            id: 1,
            user_id: 1,
            username: 'tester',
            action: 'login',
            detail: '用户登录',
            ip_address: '127.0.0.1',
            created_at: '2026-07-01T10:00:00Z',
          },
        ],
        total: 1,
        page: 1,
        page_size: 20,
        count: 1,
      }),
    }),
  )
}

/**
 * 拦截面试记录列表 API
 * 返回简化的面试记录列表数据。
 */
export async function mockInterviewListApi(page: Page): Promise<void> {
  await page.route('**/api/admin/interviews**', (route) =>
    route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        items: [
          {
            id: 100,
            user_id: 1,
            username: 'tester',
            position_title: '前端工程师',
            status: '已完成',
            final_score: 82,
            start_time: '2026-06-25T09:00:00Z',
            end_time: '2026-06-25T09:25:00Z',
          },
        ],
        total: 1,
        page: 1,
        page_size: 20,
        count: 1,
      }),
    }),
  )
}

/**
 * 全局拦截：拦截所有未被具体 Mock 覆盖的 /api/admin/* 请求，
 * 返回空数据，避免请求挂起或代理失败噪声。
 */
export async function mockAdminCatchAll(page: Page): Promise<void> {
  await page.route('**/api/admin/**', (route) => {
    // 如果已被其他 route handler 匹配，这里不会触发
    const method = route.request().method()
    if (method === 'GET') {
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ items: [], total: 0, page: 1, page_size: 20, count: 0 }),
      })
    }
    return route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ message: 'ok' }),
    })
  })
}
