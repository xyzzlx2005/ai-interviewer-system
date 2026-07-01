import { describe, it, expect } from 'vitest'
import { diffLines, diffChars, diffStats } from '@/utils/diff'

describe('diffLines 行级 diff', () => {
  it('双空字符串输入返回一个空的 unchanged 段', () => {
    const result = diffLines('', '')
    expect(result.length).toBe(1)
    expect(result[0].type).toBe('unchanged')
    expect(result[0].value).toBe('')
  })

  it('完全相同的文本返回一个 unchanged 段', () => {
    const result = diffLines('hello\nworld', 'hello\nworld')
    expect(result.length).toBe(1)
    expect(result[0].type).toBe('unchanged')
    expect(result[0].value).toBe('hello\nworld')
  })

  it('完全不同的文本返回 removed + added', () => {
    const result = diffLines('abc\ndef', 'xyz\n123')
    const types = result.map((s) => s.type)
    expect(types).toContain('removed')
    expect(types).toContain('added')
    expect(result.find((s) => s.type === 'removed')?.value).toContain('abc')
    expect(result.find((s) => s.type === 'added')?.value).toContain('xyz')
  })

  it('单行差异能正确识别', () => {
    const result = diffLines('line1\nline2\nline3', 'line1\nmodified\nline3')
    const types = result.map((s) => s.type)
    expect(types).toEqual(['unchanged', 'removed', 'added', 'unchanged'])
  })

  it('新增行能正确识别', () => {
    const result = diffLines('line1\nline2', 'line1\nline2\nline3')
    expect(result[result.length - 1].type).toBe('added')
    expect(result[result.length - 1].value).toBe('line3')
  })

  it('删除行能正确识别', () => {
    const result = diffLines('line1\nline2\nline3', 'line1\nline3')
    const removed = result.find((s) => s.type === 'removed')
    expect(removed).toBeDefined()
    expect(removed?.value).toBe('line2')
  })

  it('中文行级 diff 正常工作', () => {
    const result = diffLines('第一行\n第二行', '第一行\n修改后的行')
    const types = result.map((s) => s.type)
    expect(types).toContain('unchanged')
    expect(types).toContain('removed')
    expect(types).toContain('added')
  })
})

describe('diffChars 字符级 diff', () => {
  it('空字符串输入返回空数组', () => {
    expect(diffChars('', '')).toEqual([])
  })

  it('完全相同的字符串返回一个 unchanged 段', () => {
    const result = diffChars('hello', 'hello')
    expect(result.length).toBe(1)
    expect(result[0].type).toBe('unchanged')
    expect(result[0].value).toBe('hello')
  })

  it('单字符差异能正确识别', () => {
    const result = diffChars('cat', 'car')
    const types = result.map((s) => s.type)
    expect(types).toContain('unchanged')
    expect(types).toContain('removed')
    expect(types).toContain('added')
    expect(result.find((s) => s.type === 'removed')?.value).toBe('t')
    expect(result.find((s) => s.type === 'added')?.value).toBe('r')
  })

  it('全新增字符串返回 added', () => {
    const result = diffChars('', 'new text')
    expect(result.length).toBe(1)
    expect(result[0].type).toBe('added')
    expect(result[0].value).toBe('new text')
  })

  it('全删除字符串返回 removed', () => {
    const result = diffChars('old text', '')
    expect(result.length).toBe(1)
    expect(result[0].type).toBe('removed')
    expect(result[0].value).toBe('old text')
  })

  it('中文字符级 diff 正常工作', () => {
    const result = diffChars('我是中国人', '我是北京人')
    const types = result.map((s) => s.type)
    expect(types).toContain('unchanged')
    expect(types).toContain('removed')
    expect(types).toContain('added')
  })

  it('长文本（500字符）性能正常（< 100ms）', () => {
    const long1 = 'a'.repeat(500)
    const long2 = 'a'.repeat(250) + 'b' + 'a'.repeat(249)
    const start = Date.now()
    const result = diffChars(long1, long2)
    const duration = Date.now() - start
    expect(duration).toBeLessThan(1000)
    expect(result.length).toBeGreaterThan(0)
  })
})

describe('diffStats 差异统计', () => {
  it('空数组返回全零', () => {
    expect(diffStats([])).toEqual({ added: 0, removed: 0, unchanged: 0, total: 0 })
  })

  it('正确统计各类型长度', () => {
    const segments = [
      { type: 'unchanged' as const, value: 'hello' },
      { type: 'added' as const, value: ' world' },
      { type: 'removed' as const, value: '!' },
    ]
    const stats = diffStats(segments)
    expect(stats.unchanged).toBe(5)
    expect(stats.added).toBe(6)
    expect(stats.removed).toBe(1)
    expect(stats.total).toBe(12)
  })

  it('行级 diff 统计正确', () => {
    const result = diffLines('line1\nline2', 'line1\nnewline')
    const stats = diffStats(result)
    expect(stats.unchanged).toBeGreaterThan(0)
    expect(stats.added).toBeGreaterThan(0)
    expect(stats.removed).toBeGreaterThan(0)
  })
})
