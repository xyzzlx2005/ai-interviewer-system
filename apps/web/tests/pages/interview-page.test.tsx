/**
 * InterviewPage 状态机 catch 分支单元测试（P0 bug 修复验证）
 *
 * 背景：
 *  - WORK_HANDOFF.md §三 阻塞问题 2 指出 handleSubmit/handleEnd catch 分支
 *    错误地设置 setAvatarStatus('thinking')，导致请求失败时永久卡在"思考中"态。
 *  - handleEnd catch 分支已修复为 setAvatarStatus('idle')，本测试同时覆盖
 *    handleSubmit（本次修复）和 handleEnd（回归保护）。
 *
 * 覆盖范围（宪法 A-03 降级策略 + 状态机正确性）：
 *  - handleSubmit catch 分支：API 错误 → avatarStatus 恢复 'idle'（P0 修复点）
 *  - handleSubmit catch 分支：OfflineError → 不调用 toast.error（Req-5 §5.2）
 *  - handleEnd catch 分支：API 错误 → avatarStatus 恢复 'idle'（回归保护）
 *  - handleEnd catch 分支：OfflineError → 不调用 toast.error
 *  - 正常提交成功 → avatarStatus 切换为下一题推断状态（不回归）
 *
 * 状态机时序说明：
 *  - handleSubmit/handleEnd 开头会 setAvatarStatus('thinking')（进入处理态）
 *  - API 成功：清除超时定时器，切到下一题状态或 ended
 *  - API 错误（非 OfflineError）：catch 分支 setAvatarStatus('idle') 恢复可交互态
 *  - OfflineError：catch 分支直接 return，不额外切换状态（保持 thinking）
 *    注：thinking 态会在 Opt-1 超时保护（15s）后自动恢复 idle，本测试不验证超时路径
 *
 * Mock 策略：
 *  - vi.mock('react-router-dom')：提供 useParams/useNavigate/useLocation，无需 Router 包裹
 *  - vi.mock('sonner')：全模块 mock，避免真实 toast 渲染
 *  - vi.mock('@/services/interviewService')：mock getSession/nextQuestion/endSession
 *  - vi.mock('@/components/interview/InterviewRoom')：捕获 avatarStatus prop + 暴露回调
 *  - vi.mock('@/components/interview/InterviewResult')：简单占位
 *
 * 验证方式：
 *  - 通过 mock InterviewRoom 捕获 avatarStatus prop 变化
 *  - 触发 onSubmit/onEnd 回调模拟 API 失败/成功
 *  - 断言 catch 分支后 avatarStatus === 'idle'（而非 'thinking'）
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import React from 'react'
import { render, act, waitFor } from '@testing-library/react'

// ============ Mock 配置（必须在 import 组件之前） ============

const mockNavigate = vi.fn()
let mockParams: { id?: string } = { id: '1' }
let mockLocationState: unknown = null

vi.mock('react-router-dom', () => ({
  useParams: () => mockParams,
  useNavigate: () => mockNavigate,
  useLocation: () => ({ state: mockLocationState }),
}))

vi.mock('sonner', () => ({
  toast: {
    error: vi.fn(),
    warning: vi.fn(),
    success: vi.fn(),
    info: vi.fn(),
    loading: vi.fn(),
    dismiss: vi.fn(),
  },
}))

const mockGetSession = vi.fn()
const mockNextQuestion = vi.fn()
const mockEndSession = vi.fn()

vi.mock('@/services/interviewService', () => ({
  getSession: (...args: unknown[]) => mockGetSession(...args),
  nextQuestion: (...args: unknown[]) => mockNextQuestion(...args),
  endSession: (...args: unknown[]) => mockEndSession(...args),
}))

/**
 * 捕获 InterviewRoom 最近一次渲染的 props。
 * 用于断言 avatarStatus 状态机变化（catch 分支后应为 'idle' 而非 'thinking'）。
 */
interface CapturedRoomProps {
  avatarStatus: string
  isSubmitting: boolean
  onSubmit: (answer: string) => void
  onEnd: () => void
}
let roomProps: CapturedRoomProps | null = null

vi.mock('@/components/interview/InterviewRoom', () => ({
  InterviewRoom: (props: unknown) => {
    roomProps = props as CapturedRoomProps
    return null
  },
}))

vi.mock('@/components/interview/InterviewResult', () => ({
  InterviewResult: () => null,
}))

import { InterviewPage } from '@/pages/InterviewPage'
import { toast } from 'sonner'
import { ApiError, OfflineError } from '@/services/api'

// ============ 测试数据 ============

const QUESTION_1 = {
  question_id: 101,
  question_text: '请介绍你的项目经验',
  audio_url: 'https://example.com/q1.mp3',
  avatar_state: '说话',
}

const QUESTION_2 = {
  question_id: 102,
  question_text: '你如何处理团队冲突',
  audio_url: 'https://example.com/q2.mp3',
  avatar_state: '说话',
}

const SESSION_IN_PROGRESS = {
  id: 1,
  user_id: 1,
  position_id: 1,
  position_title: '前端工程师',
  status: '进行中',
  final_score: null,
  feedback: null,
  started_at: '2026-06-29T10:00:00Z',
}

/** 等待 useEffect 加载会话完成，InterviewRoom 被渲染 */
async function waitForRoomMounted() {
  await waitFor(() => {
    expect(roomProps).not.toBeNull()
  })
}

// ============ 测试用例 ============

describe('InterviewPage 状态机 catch 分支（P0 bug 修复验证）', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    roomProps = null
    mockParams = { id: '1' }
    // 通过路由 state 传递首题（与 PositionsPage createSession 后跳转一致）
    mockLocationState = { current_question: QUESTION_1 }
    mockGetSession.mockResolvedValue(SESSION_IN_PROGRESS)
  })

  describe('handleSubmit catch 分支', () => {
    it('API 错误时：avatarStatus 应恢复为 idle（P0 修复点）', async () => {
      // nextQuestion 抛出 ApiError（如 500 服务异常）
      mockNextQuestion.mockRejectedValue(
        new ApiError({ message: '服务异常', status: 500, code: 'SERVER_001' }),
      )

      render(<InterviewPage />)
      await waitForRoomMounted()

      // 提交前：avatarStatus 应为 speaking（首题 avatar_state='说话' → 'speaking'）
      expect(roomProps?.avatarStatus).toBe('speaking')

      // 触发提交：调用 onSubmit 回调
      await act(async () => {
        await roomProps!.onSubmit('我使用 React 五年了')
      })

      // P0 修复验证：catch 分支后 avatarStatus 应为 'idle'，而非 'thinking'
      // 原代码错误：setAvatarStatus('thinking') 导致永久卡在"思考中"
      // 修复后：setAvatarStatus('idle') 恢复可交互态，用户可重试
      await waitFor(() => {
        expect(roomProps?.avatarStatus).toBe('idle')
      })
      // toast.error 应被调用（错误提示）
      expect(toast.error).toHaveBeenCalled()
      // isSubmitting 应恢复（finally 块）
      expect(roomProps?.isSubmitting).toBe(false)
    })

    it('OfflineError 时：不调用 toast.error（全局已有离线提示）', async () => {
      mockNextQuestion.mockRejectedValue(new OfflineError())

      render(<InterviewPage />)
      await waitForRoomMounted()

      await act(async () => {
        await roomProps!.onSubmit('回答内容')
      })

      // OfflineError 分支直接 return，不调用 toast.error
      // 全局 useOnlineStatus 已触发"网络已断开"持久提示
      expect(toast.error).not.toHaveBeenCalled()
      // isSubmitting 应恢复（finally 块仍执行）
      expect(roomProps?.isSubmitting).toBe(false)
    })

    it('401 鉴权失败时：avatarStatus 应恢复为 idle（与 5xx 一致）', async () => {
      mockNextQuestion.mockRejectedValue(
        new ApiError({ message: 'Token 无效', status: 401, code: 'AUTH_002' }),
      )

      render(<InterviewPage />)
      await waitForRoomMounted()

      await act(async () => {
        await roomProps!.onSubmit('回答内容')
      })

      await waitFor(() => {
        expect(roomProps?.avatarStatus).toBe('idle')
      })
    })
  })

  describe('handleEnd catch 分支（回归保护）', () => {
    it('API 错误时：avatarStatus 应恢复为 idle', async () => {
      mockEndSession.mockRejectedValue(
        new ApiError({ message: '服务异常', status: 500, code: 'SERVER_001' }),
      )

      render(<InterviewPage />)
      await waitForRoomMounted()

      await act(async () => {
        await roomProps!.onEnd()
      })

      // handleEnd catch 分支已修复为 idle，回归验证
      await waitFor(() => {
        expect(roomProps?.avatarStatus).toBe('idle')
      })
      expect(toast.error).toHaveBeenCalled()
    })

    it('OfflineError 时：不调用 toast.error', async () => {
      mockEndSession.mockRejectedValue(new OfflineError())

      render(<InterviewPage />)
      await waitForRoomMounted()

      await act(async () => {
        await roomProps!.onEnd()
      })

      // OfflineError 分支直接 return，不调用 toast.error
      expect(toast.error).not.toHaveBeenCalled()
      // isSubmitting 应恢复（finally 块仍执行）
      expect(roomProps?.isSubmitting).toBe(false)
    })
  })

  describe('正常流程（不回归验证）', () => {
    it('提交成功时：avatarStatus 切换为下一题推断状态', async () => {
      mockNextQuestion.mockResolvedValue({
        next_question: QUESTION_2,
        current_score: 80,
        is_finished: false,
        degraded: false,
      })

      render(<InterviewPage />)
      await waitForRoomMounted()

      await act(async () => {
        await roomProps!.onSubmit('我使用 React 五年了')
      })

      // 正常路径：avatarStatus 切换为下一题的推断状态（avatar_state='说话' → 'speaking'）
      await waitFor(() => {
        expect(roomProps?.avatarStatus).toBe('speaking')
      })
      // toast.info 应被调用（当前得分提示）
      expect(toast.info).toHaveBeenCalledWith(expect.stringContaining('80'))
    })
  })
})
