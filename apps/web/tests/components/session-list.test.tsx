import React from 'react'
import { describe, it, expect, vi } from 'vitest'
import { render, screen, within, fireEvent } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { SessionList } from '@/components/history/SessionList'
import type { SessionListItem, SessionFilter } from '@/types/interview'

const MOCK_SESSIONS: SessionListItem[] = [
  {
    id: 1,
    position_title: '前端工程师',
    status: '已结束',
    final_score: 85,
    start_time: '2026-06-28T10:00:00Z',
    end_time: '2026-06-28T10:30:00Z',
  },
  {
    id: 2,
    position_title: '后端开发工程师',
    status: '进行中',
    final_score: null,
    start_time: '2026-06-28T14:00:00Z',
    end_time: null,
  },
  {
    id: 3,
    position_title: '产品经理',
    status: '已结束',
    final_score: 62,
    start_time: '2026-06-27T09:00:00Z',
    end_time: '2026-06-27T09:25:00Z',
  },
  {
    id: 4,
    position_title: 'UI设计师',
    status: '已结束',
    final_score: 45,
    start_time: '2026-06-26T15:00:00Z',
    end_time: '2026-06-26T15:20:00Z',
  },
]

function renderSessionList(props: Partial<Parameters<typeof SessionList>[0]> = {}) {
  const defaultProps: Parameters<typeof SessionList>[0] = {
    sessions: MOCK_SESSIONS,
    loading: false,
    error: null,
    filter: '全部',
    onFilterChange: vi.fn(),
    onItemClick: vi.fn(),
    onRetry: vi.fn(),
  }
  return render(
    <MemoryRouter>
      <SessionList {...defaultProps} {...props} />
    </MemoryRouter>,
  )
}

describe('SessionList 组件', () => {
  describe('基础渲染', () => {
    it('应展示状态筛选 Tabs（全部/进行中/已结束）', () => {
      renderSessionList()
      expect(screen.getByRole('tab', { name: '全部' })).toBeInTheDocument()
      expect(screen.getByRole('tab', { name: '进行中' })).toBeInTheDocument()
      expect(screen.getByRole('tab', { name: '已结束' })).toBeInTheDocument()
    })

    it('应展示所有面试记录卡片', () => {
      renderSessionList()
      const cards = screen.getAllByRole('button', {
        name: /前端工程师|后端开发工程师|产品经理|UI设计师/,
      })
      expect(cards.length).toBe(4)
    })

    it('卡片应展示岗位名称和时间', () => {
      renderSessionList({ sessions: [MOCK_SESSIONS[0]] })
      const card = screen.getByRole('button', { name: /前端工程师/ })
      expect(within(card).getByText('前端工程师')).toBeInTheDocument()
    })

    it('已结束的卡片应展示最终得分', () => {
      renderSessionList({ sessions: [MOCK_SESSIONS[0]] })
      const card = screen.getByRole('button', { name: /前端工程师/ })
      expect(within(card).getByText('最终得分')).toBeInTheDocument()
      expect(within(card).getByText('85')).toBeInTheDocument()
    })

    it('进行中的卡片不应展示最终得分', () => {
      renderSessionList({ sessions: [MOCK_SESSIONS[1]] })
      const card = screen.getByRole('button', { name: /后端开发工程师/ })
      expect(within(card).queryByText('最终得分')).not.toBeInTheDocument()
    })

    it('已结束的卡片应展示状态 Badge', () => {
      renderSessionList({ sessions: [MOCK_SESSIONS[0]] })
      const card = screen.getByRole('button', { name: /前端工程师/ })
      expect(within(card).getByText('已结束')).toBeInTheDocument()
    })

    it('进行中的卡片应展示状态 Badge', () => {
      renderSessionList({ sessions: [MOCK_SESSIONS[1]] })
      const card = screen.getByRole('button', { name: /后端开发工程师/ })
      expect(within(card).getByText('进行中')).toBeInTheDocument()
    })

    it('根元素应设置正确的 data-role 和 data-state', () => {
      const { container } = renderSessionList()
      const root = container.querySelector('[data-role="content-area"]')
      expect(root).toBeInTheDocument()
      expect(root).toHaveAttribute('data-state', 'success')
    })
  })

  describe('状态筛选', () => {
    it('点击「进行中」Tab 应触发 onFilterChange', () => {
      const onFilterChange = vi.fn()
      renderSessionList({ onFilterChange })
      fireEvent.click(screen.getByRole('tab', { name: '进行中' }))
      expect(onFilterChange).toHaveBeenCalledWith('进行中')
    })

    it('点击「已结束」Tab 应触发 onFilterChange', () => {
      const onFilterChange = vi.fn()
      renderSessionList({ onFilterChange })
      fireEvent.click(screen.getByRole('tab', { name: '已结束' }))
      expect(onFilterChange).toHaveBeenCalledWith('已结束')
    })

    it('点击「全部」Tab 应触发 onFilterChange', () => {
      const onFilterChange = vi.fn()
      renderSessionList({ filter: '已结束', onFilterChange })
      fireEvent.click(screen.getByRole('tab', { name: '全部' }))
      expect(onFilterChange).toHaveBeenCalledWith('全部')
    })

    it('当前筛选应为激活状态', () => {
      renderSessionList({ filter: '进行中' })
      const activeTab = screen.getByRole('tab', { name: '进行中' })
      expect(activeTab).toHaveAttribute('aria-selected', 'true')
    })
  })

  describe('加载态', () => {
    it('加载中应展示骨架屏', () => {
      const { container } = renderSessionList({ loading: true })
      expect(container.querySelector('[data-role="skeleton-grid"]')).toBeInTheDocument()
    })

    it('加载中应展示 4 个骨架卡片', () => {
      const { container } = renderSessionList({ loading: true })
      const skeletonGrid = container.querySelector('[data-role="skeleton-grid"]')
      expect(skeletonGrid).toBeInTheDocument()
      expect(skeletonGrid?.children.length).toBe(4)
    })

    it('加载中 data-state 应为 loading', () => {
      const { container } = renderSessionList({ loading: true })
      const root = container.querySelector('[data-role="content-area"]')
      expect(root).toHaveAttribute('data-state', 'loading')
    })

    it('加载中即使有数据也不展示列表', () => {
      renderSessionList({ loading: true, sessions: MOCK_SESSIONS })
      expect(screen.queryByRole('button', { name: /前端工程师/ })).not.toBeInTheDocument()
    })
  })

  describe('空状态', () => {
    it('无数据且非搜索时应展示「还没有面试记录」', () => {
      renderSessionList({ sessions: [] })
      expect(screen.getByText('还没有面试记录')).toBeInTheDocument()
    })

    it('空状态应展示「去面试」按钮', () => {
      renderSessionList({ sessions: [] })
      expect(screen.getByText('去面试')).toBeInTheDocument()
    })

    it('空状态 data-state 应为 empty', () => {
      const { container } = renderSessionList({ sessions: [] })
      const root = container.querySelector('[data-role="content-area"]')
      expect(root).toHaveAttribute('data-state', 'empty')
    })

    it('搜索结果为空应展示搜索空状态提示', () => {
      renderSessionList({ sessions: [], searchQuery: '不存在的岗位' })
      expect(screen.getByText(/没有找到匹配的记录/)).toBeInTheDocument()
    })

    it('搜索空状态应包含搜索关键词', () => {
      renderSessionList({ sessions: [], searchQuery: '测试岗位' })
      expect(screen.getByText(/测试岗位/)).toBeInTheDocument()
    })

    it('搜索关键词为空时不展示搜索空状态', () => {
      renderSessionList({ sessions: [], searchQuery: '' })
      expect(screen.getByText('还没有面试记录')).toBeInTheDocument()
    })

    it('搜索关键词为空白字符时不展示搜索空状态', () => {
      renderSessionList({ sessions: [], searchQuery: '   ' })
      expect(screen.getByText('还没有面试记录')).toBeInTheDocument()
    })
  })

  describe('错误状态', () => {
    it('有错误时应展示错误状态', () => {
      renderSessionList({ error: '网络连接失败' })
      expect(screen.getByText(/网络连接失败/)).toBeInTheDocument()
    })

    it('错误状态应展示重试按钮', () => {
      renderSessionList({ error: '出错了' })
      expect(screen.getByRole('button', { name: /重试|重新加载/ })).toBeInTheDocument()
    })

    it('点击重试按钮应触发 onRetry', () => {
      const onRetry = vi.fn()
      renderSessionList({ error: '出错了', onRetry })
      fireEvent.click(screen.getByRole('button', { name: /重试|重新加载/ }))
      expect(onRetry).toHaveBeenCalled()
    })

    it('错误状态 data-state 应为 error', () => {
      const { container } = renderSessionList({ error: '出错了' })
      const root = container.querySelector('[data-role="content-area"]')
      expect(root).toHaveAttribute('data-state', 'error')
    })

    it('错误时即使有数据也不展示列表', () => {
      renderSessionList({ error: '出错了', sessions: MOCK_SESSIONS })
      expect(screen.queryByRole('button', { name: /前端工程师/ })).not.toBeInTheDocument()
    })
  })

  describe('卡片交互', () => {
    it('点击卡片应触发 onItemClick', () => {
      const onItemClick = vi.fn()
      renderSessionList({ sessions: [MOCK_SESSIONS[0]], onItemClick })
      fireEvent.click(screen.getByRole('button', { name: /前端工程师/ }))
      expect(onItemClick).toHaveBeenCalledWith(MOCK_SESSIONS[0])
    })

    it('按 Enter 键应触发点击', () => {
      const onItemClick = vi.fn()
      renderSessionList({ sessions: [MOCK_SESSIONS[0]], onItemClick })
      const card = screen.getByRole('button', { name: /前端工程师/ })
      fireEvent.keyDown(card, { key: 'Enter' })
      expect(onItemClick).toHaveBeenCalled()
    })

    it('按 Space 键应触发点击', () => {
      const onItemClick = vi.fn()
      renderSessionList({ sessions: [MOCK_SESSIONS[0]], onItemClick })
      const card = screen.getByRole('button', { name: /前端工程师/ })
      fireEvent.keyDown(card, { key: ' ' })
      expect(onItemClick).toHaveBeenCalled()
    })

    it('按其他键不应触发点击', () => {
      const onItemClick = vi.fn()
      renderSessionList({ sessions: [MOCK_SESSIONS[0]], onItemClick })
      const card = screen.getByRole('button', { name: /前端工程师/ })
      fireEvent.keyDown(card, { key: 'ArrowDown' })
      expect(onItemClick).not.toHaveBeenCalled()
    })

    it('卡片应设置 data-session-id 属性', () => {
      renderSessionList({ sessions: [MOCK_SESSIONS[0]] })
      const card = screen.getByRole('button', { name: /前端工程师/ })
      expect(card).toHaveAttribute('data-session-id', '1')
    })

    it('卡片应设置 data-status 属性', () => {
      renderSessionList({ sessions: [MOCK_SESSIONS[0]] })
      const card = screen.getByRole('button', { name: /前端工程师/ })
      expect(card).toHaveAttribute('data-status', '已结束')
    })
  })
})
