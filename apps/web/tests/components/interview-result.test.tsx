/**
 * InterviewResult 组件单元测试
 *
 * 覆盖范围：
 *  - 基础渲染：总分、等级标签、AI 反馈
 *  - 五维雷达图：SVG 渲染、各维度数据展示
 *  - 优劣势分析：优势/待提升区域显示
 *  - 逐题回顾：展开/收起、题目列表、回答与点评展示
 *  - 边界场景：无 dimension_scores、无 dialogueLogs、空反馈
 *  - 交互行为：再来一次、查看回放按钮回调
 *
 * Mock 策略：
 *  - 不 mock 组件本身，直接渲染测试
 *  - mock lucide-react 图标非必需，保持真实渲染
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import React from 'react'
import { screen, fireEvent } from '@testing-library/react'
import { renderWithRouter } from '../utils/test-utils'
import { InterviewResult } from '@/components/interview/InterviewResult'
import type { EndSessionResponse, DialogueLog } from '@/types/interview'

// ============ 测试数据 ============

const MOCK_RESULT_WITH_SCORES: EndSessionResponse = {
  session_id: 'sess_001',
  final_score: 82,
  feedback: '整体表现良好，专业能力扎实，建议加强项目经验的深度表达。',
  dimension_scores: {
    professional: 85,
    logical: 78,
    communication: 80,
    resilience: 75,
    fit: 88,
  },
}

const MOCK_RESULT_MINIMAL: EndSessionResponse = {
  session_id: 'sess_002',
  final_score: 65,
  feedback: '基础尚可，需要加强。',
}

const MOCK_DIALOGUE_LOGS: DialogueLog[] = [
  {
    question_id: 1,
    question_text: '请介绍你的项目经验',
    answer:
      '我参与了一个电商平台的开发，负责前端架构设计和性能优化。使用 React 和 TypeScript，将首屏加载时间优化了 40%。',
    score: 85,
    is_follow_up: false,
  },
  {
    question_id: 2,
    question_text: '你如何处理团队冲突',
    answer: '通过沟通和协商解决，保持专业态度。',
    score: 70,
    is_follow_up: false,
  },
  {
    question_id: 3,
    question_text: '能详细说说那个性能优化项目吗',
    answer: '使用了代码分割、懒加载、图片优化等技术。',
    score: 75,
    is_follow_up: true,
  },
]

describe('InterviewResult 组件', () => {
  const mockOnReplay = vi.fn()
  const mockOnRetry = vi.fn()

  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('基础渲染', () => {
    it('应正确展示总分和等级标签（82分 → 优秀）', () => {
      const { container } = renderWithRouter(
        <InterviewResult
          result={MOCK_RESULT_WITH_SCORES}
          positionTitle="前端工程师"
          onReplay={mockOnReplay}
          onRetry={mockOnRetry}
        />,
      )

      expect(screen.getByText('面试已完成')).toBeInTheDocument()
      expect(container.textContent).toContain('前端工程师')
      expect(screen.getByText('82')).toBeInTheDocument()
      expect(screen.getByText('/100')).toBeInTheDocument()
      expect(screen.getByText('优秀')).toBeInTheDocument()
    })

    it('应正确展示 AI 反馈内容', () => {
      renderWithRouter(
        <InterviewResult
          result={MOCK_RESULT_WITH_SCORES}
          onReplay={mockOnReplay}
          onRetry={mockOnRetry}
        />,
      )

      expect(screen.getByText('AI 反馈与改进建议')).toBeInTheDocument()
      expect(
        screen.getByText('整体表现良好，专业能力扎实，建议加强项目经验的深度表达。'),
      ).toBeInTheDocument()
    })

    it('无 positionTitle 时不展示岗位名称', () => {
      renderWithRouter(
        <InterviewResult
          result={MOCK_RESULT_WITH_SCORES}
          onReplay={mockOnReplay}
          onRetry={mockOnRetry}
        />,
      )

      expect(screen.queryByText('前端工程师')).not.toBeInTheDocument()
    })

    it('65分应显示「良好」等级', () => {
      renderWithRouter(
        <InterviewResult
          result={MOCK_RESULT_MINIMAL}
          onReplay={mockOnReplay}
          onRetry={mockOnRetry}
        />,
      )

      expect(screen.getByText('良好')).toBeInTheDocument()
    })

    it('95分应显示「优秀」等级', () => {
      const highScoreResult = { ...MOCK_RESULT_MINIMAL, final_score: 95 }
      renderWithRouter(
        <InterviewResult result={highScoreResult} onReplay={mockOnReplay} onRetry={mockOnRetry} />,
      )

      expect(screen.getByText('优秀')).toBeInTheDocument()
    })

    it('50分应显示「待提升」等级', () => {
      const lowScoreResult = { ...MOCK_RESULT_MINIMAL, final_score: 50 }
      renderWithRouter(
        <InterviewResult result={lowScoreResult} onReplay={mockOnReplay} onRetry={mockOnRetry} />,
      )

      expect(screen.getByText('待提升')).toBeInTheDocument()
    })
  })

  describe('五维雷达图与优劣势分析', () => {
    it('有 dimension_scores 时应展示雷达图（role=img, aria-label）', () => {
      renderWithRouter(
        <InterviewResult
          result={MOCK_RESULT_WITH_SCORES}
          onReplay={mockOnReplay}
          onRetry={mockOnRetry}
        />,
      )

      expect(screen.getByText('五维能力图谱')).toBeInTheDocument()
      const radar = screen.getByRole('img', { name: /五维能力雷达图/i })
      expect(radar).toBeInTheDocument()
    })

    it('应展示所有 5 个维度标签', () => {
      renderWithRouter(
        <InterviewResult
          result={MOCK_RESULT_WITH_SCORES}
          onReplay={mockOnReplay}
          onRetry={mockOnRetry}
        />,
      )

      // 维度标签可能在雷达图、优劣势分析、维度评分中多次出现
      expect(screen.getAllByText('专业能力').length).toBeGreaterThanOrEqual(1)
      expect(screen.getAllByText('逻辑思维').length).toBeGreaterThanOrEqual(1)
      expect(screen.getAllByText('沟通表达').length).toBeGreaterThanOrEqual(1)
      expect(screen.getAllByText('抗压能力').length).toBeGreaterThanOrEqual(1)
      expect(screen.getAllByText('岗位匹配度').length).toBeGreaterThanOrEqual(1)
    })

    it('应展示核心优势与待提升方向', () => {
      renderWithRouter(
        <InterviewResult
          result={MOCK_RESULT_WITH_SCORES}
          onReplay={mockOnReplay}
          onRetry={mockOnRetry}
        />,
      )

      expect(screen.getByText('核心优势')).toBeInTheDocument()
      expect(screen.getByText('待提升方向')).toBeInTheDocument()
    })

    it('最高分维度应出现在核心优势中', () => {
      const { container } = renderWithRouter(
        <InterviewResult
          result={MOCK_RESULT_WITH_SCORES}
          onReplay={mockOnReplay}
          onRetry={mockOnRetry}
        />,
      )

      const strengthsSection = container.querySelector('[data-role="strengths-analysis"]')
      expect(strengthsSection?.textContent).toContain('岗位匹配度')
      expect(strengthsSection?.textContent).toContain('88')
    })

    it('最低分维度应出现在待提升方向中', () => {
      const { container } = renderWithRouter(
        <InterviewResult
          result={MOCK_RESULT_WITH_SCORES}
          onReplay={mockOnReplay}
          onRetry={mockOnRetry}
        />,
      )

      const weaknessesSection = container.querySelector('[data-role="weaknesses-analysis"]')
      expect(weaknessesSection?.textContent).toContain('抗压能力')
      expect(weaknessesSection?.textContent).toContain('75')
    })

    it('无 dimension_scores 时不展示雷达图和优劣势分析', () => {
      renderWithRouter(
        <InterviewResult
          result={MOCK_RESULT_MINIMAL}
          onReplay={mockOnReplay}
          onRetry={mockOnRetry}
        />,
      )

      expect(screen.queryByText('五维能力图谱')).not.toBeInTheDocument()
      expect(screen.queryByText('核心优势')).not.toBeInTheDocument()
      expect(screen.queryByText('待提升方向')).not.toBeInTheDocument()
      expect(screen.queryByRole('img', { name: /雷达图/i })).not.toBeInTheDocument()
    })
  })

  describe('逐题回顾', () => {
    it('有 dialogueLogs 时应展示逐题回顾区域', () => {
      renderWithRouter(
        <InterviewResult
          result={MOCK_RESULT_WITH_SCORES}
          dialogueLogs={MOCK_DIALOGUE_LOGS}
          onReplay={mockOnReplay}
          onRetry={mockOnRetry}
        />,
      )

      expect(screen.getByText('逐题回顾')).toBeInTheDocument()
      expect(screen.getByText('共 2 题')).toBeInTheDocument()
    })

    it('默认只展示原题，不展示追问题', () => {
      renderWithRouter(
        <InterviewResult
          result={MOCK_RESULT_WITH_SCORES}
          dialogueLogs={MOCK_DIALOGUE_LOGS}
          onReplay={mockOnReplay}
          onRetry={mockOnRetry}
        />,
      )

      expect(screen.getByText('请介绍你的项目经验')).toBeInTheDocument()
      expect(screen.getByText('你如何处理团队冲突')).toBeInTheDocument()
      expect(screen.queryByText('能详细说说那个性能优化项目吗')).not.toBeInTheDocument()
    })

    it('点击题目可展开查看回答和点评', () => {
      renderWithRouter(
        <InterviewResult
          result={MOCK_RESULT_WITH_SCORES}
          dialogueLogs={MOCK_DIALOGUE_LOGS}
          onReplay={mockOnReplay}
          onRetry={mockOnRetry}
        />,
      )

      const questionButton = screen.getByText('请介绍你的项目经验').closest('button')
      expect(questionButton).toHaveAttribute('aria-expanded', 'false')

      fireEvent.click(questionButton!)

      expect(questionButton).toHaveAttribute('aria-expanded', 'true')
      expect(screen.getByText('你的回答')).toBeInTheDocument()
      expect(screen.getByText('本题点评')).toBeInTheDocument()
      expect(
        screen.getByText('回答优秀，要点全面，逻辑清晰，展现了扎实的专业基础。'),
      ).toBeInTheDocument()
    })

    it('再次点击可收起题目详情', () => {
      renderWithRouter(
        <InterviewResult
          result={MOCK_RESULT_WITH_SCORES}
          dialogueLogs={MOCK_DIALOGUE_LOGS}
          onReplay={mockOnReplay}
          onRetry={mockOnRetry}
        />,
      )

      const questionButton = screen.getByText('请介绍你的项目经验').closest('button')
      fireEvent.click(questionButton!)
      expect(screen.getByText('你的回答')).toBeInTheDocument()

      fireEvent.click(questionButton!)
      expect(screen.queryByText('你的回答')).not.toBeInTheDocument()
    })

    it('70分应显示「良好」档点评', () => {
      renderWithRouter(
        <InterviewResult
          result={MOCK_RESULT_WITH_SCORES}
          dialogueLogs={MOCK_DIALOGUE_LOGS}
          onReplay={mockOnReplay}
          onRetry={mockOnRetry}
        />,
      )

      const questionButton = screen.getByText('你如何处理团队冲突').closest('button')
      fireEvent.click(questionButton!)

      expect(
        screen.getByText('回答良好，核心要点基本覆盖，部分细节可进一步完善。'),
      ).toBeInTheDocument()
    })

    it('无 dialogueLogs 时不展示逐题回顾区域', () => {
      renderWithRouter(
        <InterviewResult
          result={MOCK_RESULT_WITH_SCORES}
          onReplay={mockOnReplay}
          onRetry={mockOnRetry}
        />,
      )

      expect(screen.queryByText('逐题回顾')).not.toBeInTheDocument()
    })
  })

  describe('交互行为', () => {
    it('点击「再来一次」应调用 onRetry 回调', () => {
      renderWithRouter(
        <InterviewResult
          result={MOCK_RESULT_WITH_SCORES}
          onReplay={mockOnReplay}
          onRetry={mockOnRetry}
        />,
      )

      fireEvent.click(screen.getByText('再来一次'))
      expect(mockOnRetry).toHaveBeenCalledTimes(1)
    })

    it('点击「查看对话回放」应调用 onReplay 回调', () => {
      renderWithRouter(
        <InterviewResult
          result={MOCK_RESULT_WITH_SCORES}
          onReplay={mockOnReplay}
          onRetry={mockOnRetry}
        />,
      )

      fireEvent.click(screen.getByText('查看对话回放'))
      expect(mockOnReplay).toHaveBeenCalledTimes(1)
    })
  })

  describe('数据属性与语义化', () => {
    it('根元素应设置正确的 data-role 和 data-state 属性', () => {
      const { container } = renderWithRouter(
        <InterviewResult
          result={MOCK_RESULT_WITH_SCORES}
          onReplay={mockOnReplay}
          onRetry={mockOnRetry}
        />,
      )

      const root = container.querySelector('[data-role="interview-result"]')
      expect(root).toBeInTheDocument()
      expect(root).toHaveAttribute('data-state', 'result')
    })

    it('分数展示区域应有 data-role="score-display"', () => {
      renderWithRouter(
        <InterviewResult
          result={MOCK_RESULT_WITH_SCORES}
          onReplay={mockOnReplay}
          onRetry={mockOnRetry}
        />,
      )

      const scoreDisplay = document.querySelector('[data-role="score-display"]')
      expect(scoreDisplay).toBeInTheDocument()
      expect(scoreDisplay).toHaveAttribute('data-value', '82')
    })
  })
})
