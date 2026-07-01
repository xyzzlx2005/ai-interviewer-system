// 轻量级 Diff 工具函数（用于简历优化前后对比）
// 不依赖第三方库，基于行级/段落级比较

export interface DiffSegment {
  type: 'unchanged' | 'added' | 'removed'
  value: string
}

// 行级 diff：比较两个文本的差异
export function diffLines(original: string, modified: string): DiffSegment[] {
  const origLines = original.split('\n')
  const modLines = modified.split('\n')
  const result: DiffSegment[] = []

  // 使用简化的 LCS（最长公共子序列）算法
  const m = origLines.length
  const n = modLines.length

  // 构建 LCS 动态规划表
  const dp: number[][] = Array(m + 1)
    .fill(null)
    .map(() => Array(n + 1).fill(0))

  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      if (origLines[i - 1] === modLines[j - 1]) {
        dp[i][j] = dp[i - 1][j - 1] + 1
      } else {
        dp[i][j] = Math.max(dp[i - 1][j], dp[i][j - 1])
      }
    }
  }

  // 回溯生成 diff
  const temp: DiffSegment[] = []
  let i = m
  let j = n

  while (i > 0 || j > 0) {
    if (i > 0 && j > 0 && origLines[i - 1] === modLines[j - 1]) {
      temp.unshift({ type: 'unchanged', value: origLines[i - 1] })
      i--
      j--
    } else if (j > 0 && (i === 0 || dp[i][j - 1] >= dp[i - 1][j])) {
      temp.unshift({ type: 'added', value: modLines[j - 1] })
      j--
    } else if (i > 0) {
      temp.unshift({ type: 'removed', value: origLines[i - 1] })
      i--
    }
  }

  // 合并连续相同类型的行
  let currentType: DiffSegment['type'] | null = null
  let currentValue = ''

  for (const seg of temp) {
    if (seg.type === currentType) {
      currentValue += (currentValue ? '\n' : '') + seg.value
    } else {
      if (currentType !== null) {
        result.push({ type: currentType, value: currentValue })
      }
      currentType = seg.type
      currentValue = seg.value
    }
  }

  if (currentType !== null) {
    result.push({ type: currentType, value: currentValue })
  }

  return result
}

// 字符级 diff（用于短文本片段对比）
export function diffChars(original: string, modified: string): DiffSegment[] {
  const result: DiffSegment[] = []
  const m = original.length
  const n = modified.length

  // 构建 LCS 表
  const dp: number[][] = Array(m + 1)
    .fill(null)
    .map(() => Array(n + 1).fill(0))

  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      if (original[i - 1] === modified[j - 1]) {
        dp[i][j] = dp[i - 1][j - 1] + 1
      } else {
        dp[i][j] = Math.max(dp[i - 1][j], dp[i][j - 1])
      }
    }
  }

  // 回溯
  const temp: DiffSegment[] = []
  let i = m
  let j = n

  while (i > 0 || j > 0) {
    if (i > 0 && j > 0 && original[i - 1] === modified[j - 1]) {
      temp.unshift({ type: 'unchanged', value: original[i - 1] })
      i--
      j--
    } else if (j > 0 && (i === 0 || dp[i][j - 1] >= dp[i - 1][j])) {
      temp.unshift({ type: 'added', value: modified[j - 1] })
      j--
    } else if (i > 0) {
      temp.unshift({ type: 'removed', value: original[i - 1] })
      i--
    }
  }

  // 合并连续相同类型的字符
  let currentType: DiffSegment['type'] | null = null
  let currentValue = ''

  for (const seg of temp) {
    if (seg.type === currentType) {
      currentValue += seg.value
    } else {
      if (currentType !== null) {
        result.push({ type: currentType, value: currentValue })
      }
      currentType = seg.type
      currentValue = seg.value
    }
  }

  if (currentType !== null) {
    result.push({ type: currentType, value: currentValue })
  }

  return result
}

// 统计 diff 信息
export function diffStats(segments: DiffSegment[]) {
  let added = 0
  let removed = 0
  let unchanged = 0

  for (const seg of segments) {
    const len = seg.value.length
    if (seg.type === 'added') added += len
    else if (seg.type === 'removed') removed += len
    else unchanged += len
  }

  return { added, removed, unchanged, total: added + removed + unchanged }
}
