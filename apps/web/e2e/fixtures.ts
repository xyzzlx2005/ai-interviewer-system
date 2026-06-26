/**
 * E2E 测试共享夹具：Mock 数据 + 认证辅助
 *
 * 设计取舍：
 *  - Mock 数据严格对齐 docs/openapi.yaml 与 src/types 契约（字段名/枚举一致），
 *    保证测试即契约验证（宪法原则 1：契约优先）
 *  - 认证辅助用 page.addInitScript 注入 localStorage，模拟已登录态，
 *    使简历/岗位/面试测试无需每次走登录流程，聚焦被测功能
 *  - API 拦截统一用 page.route 通配符匹配 /api 路径，兼容 baseURL 前缀
 *
 * 日志脱敏（宪法 P-07）：Mock Token 为明文假值，不涉及真实凭证。
 */
import type { Page } from '@playwright/test'

// ── Mock 数据（对齐 src/types）──────────────────────────────
export const MOCK_USER = {
  id: 1,
  username: 'tester',
  email: null,
  nickname: '测试用户',
  avatar_url: null,
}

export const MOCK_AUTH_RESPONSE = {
  access_token: 'mock-jwt-token-xyz',
  token_type: 'bearer',
  user: MOCK_USER,
}

export const MOCK_RESUME = {
  id: 1,
  user_id: 1,
  education: '2022-2026 某大学 计算机科学与技术 本科',
  project_exp: '项目名称：在线协同文档系统\n角色：前端负责人',
  skills: '编程语言：Python、JavaScript\n框架：React、FastAPI',
  awards: '2024 年全国大学生计算机设计大赛二等奖',
  updated_at: '2026-06-01T10:00:00Z',
}

export const MOCK_POSITIONS = [
  { id: 1, title: '前端工程师', category: '技术' },
  { id: 2, title: '后端工程师', category: '技术' },
  { id: 3, title: '产品经理', category: '产品' },
  { id: 4, title: '运营专员', category: '运营' },
  { id: 5, title: '市场推广', category: '市场' },
  { id: 6, title: 'UI 设计师', category: '设计' },
]

/** 第一题（audio_url 为空 → TTS 降级，数字人 thinking 态，题目文本正常展示） */
export const MOCK_FIRST_QUESTION = {
  question_id: 1,
  question_text: '请简单介绍一下你自己，包括教育背景和项目经历。',
  audio_url: '',
  avatar_state: '思考' as const,
}

export const MOCK_SESSION_RESPONSE = {
  session_id: 100,
  status: '进行中' as const,
  current_question: MOCK_FIRST_QUESTION,
}

export const MOCK_NEXT_QUESTION = {
  next_question: {
    question_id: 2,
    question_text: '请描述一个你遇到过的技术难题及解决过程。',
    audio_url: '',
    avatar_state: '思考' as const,
  },
  current_score: 80,
  is_finished: false,
}

export const MOCK_END_SESSION = {
  session_id: 100,
  final_score: 82,
  feedback: '整体表现良好，技术基础扎实，建议在沟通表达上更精炼。',
  dimension_scores: {
    professional: 85,
    logic: 80,
    communication: 78,
    match: 83,
  },
}

/** 进行中会话详情（供 InterviewPage getSession 加载） */
export const MOCK_SESSION_DETAIL_ACTIVE = {
  id: 100,
  position_title: '前端工程师',
  status: '进行中' as const,
  final_score: null,
  feedback: null,
  dialogue_logs: [],
  start_time: '2026-06-25T09:00:00Z',
  end_time: null,
}

// ── 认证辅助 ─────────────────────────────────────────────────
// localStorage key 为 'ai_interview_token' / 'ai_interview_user'（与 src/lib/auth.ts 一致）。
// addInitScript 回调在浏览器执行，无法闭包访问此处变量，故内部使用字面量。

/**
 * 模拟已登录态：在页面首次导航前注入 localStorage。
 * 用 addInitScript 确保每次导航/刷新都携带会话，守卫放行。
 */
export async function authenticate(page: Page): Promise<void> {
  await page.addInitScript(() => {
    localStorage.setItem('ai_interview_token', 'mock-jwt-token-xyz')
    localStorage.setItem(
      'ai_interview_user',
      JSON.stringify({
        id: 1,
        username: 'tester',
        email: null,
        nickname: '测试用户',
        avatar_url: null,
      }),
    )
  })
}

/** 已登录态下直接访问受保护路径 */
export async function gotoAuthed(page: Page, path: string): Promise<void> {
  await authenticate(page)
  await page.goto(path)
}

/** 登录成功 Mock：POST /api/auth/login → 200 AuthResponse */
export async function mockLoginSuccess(page: Page): Promise<void> {
  await page.route('**/api/auth/login', (route) =>
    route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify(MOCK_AUTH_RESPONSE),
    }),
  )
}

/** 登录失败 Mock：POST /api/auth/login → 401 AUTH_004 */
export async function mockLoginFailure(page: Page): Promise<void> {
  await page.route('**/api/auth/login', (route) =>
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

/** 注册成功 Mock：POST /api/auth/register → 201 AuthResponse */
export async function mockRegisterSuccess(page: Page): Promise<void> {
  await page.route('**/api/auth/register', (route) =>
    route.fulfill({
      status: 201,
      contentType: 'application/json',
      body: JSON.stringify(MOCK_AUTH_RESPONSE),
    }),
  )
}

/** 注册失败 Mock：用户名已占用 → 409 PARAM_004 */
export async function mockRegisterConflict(page: Page): Promise<void> {
  await page.route('**/api/auth/register', (route) =>
    route.fulfill({
      status: 409,
      contentType: 'application/json',
      body: JSON.stringify({
        error_code: 'PARAM_004',
        message: '用户名已存在',
        details: null,
      }),
    }),
  )
}
