/**
 * 职业测评 Mock 数据（便于独立开发与测试）
 *
 * 包含：
 *  - 霍兰德职业兴趣测评（6题精简版，每维度1题）
 *  - MBTI 性格类型测评（8题精简版，每维度2题）
 *  - 测评历史列表 mock 数据
 */
import type {
  AssessmentListItem,
  AssessmentQuestion,
  HollandScores,
  MbtiScores,
} from '@/types/assessment'

/** 霍兰德测评题目（6题精简版，每维度1题，likert 5级量表） */
export const hollandQuestions: AssessmentQuestion[] = [
  {
    id: 1,
    question_text: '我喜欢动手操作机器、工具或进行机械维修工作。',
    question_type: 'likert',
    dimension: 'R',
    options: [
      { value: 1, label: '非常不同意' },
      { value: 2, label: '不同意' },
      { value: 3, label: '中立' },
      { value: 4, label: '同意' },
      { value: 5, label: '非常同意' },
    ],
  },
  {
    id: 2,
    question_text: '我喜欢进行科学研究、分析数据或探索理论问题。',
    question_type: 'likert',
    dimension: 'I',
    options: [
      { value: 1, label: '非常不同意' },
      { value: 2, label: '不同意' },
      { value: 3, label: '中立' },
      { value: 4, label: '同意' },
      { value: 5, label: '非常同意' },
    ],
  },
  {
    id: 3,
    question_text: '我喜欢进行艺术创作、设计或表达创意。',
    question_type: 'likert',
    dimension: 'A',
    options: [
      { value: 1, label: '非常不同意' },
      { value: 2, label: '不同意' },
      { value: 3, label: '中立' },
      { value: 4, label: '同意' },
      { value: 5, label: '非常同意' },
    ],
  },
  {
    id: 4,
    question_text: '我喜欢帮助他人、教导别人或从事社会服务工作。',
    question_type: 'likert',
    dimension: 'S',
    options: [
      { value: 1, label: '非常不同意' },
      { value: 2, label: '不同意' },
      { value: 3, label: '中立' },
      { value: 4, label: '同意' },
      { value: 5, label: '非常同意' },
    ],
  },
  {
    id: 5,
    question_text: '我喜欢领导团队、说服他人或从事商业管理工作。',
    question_type: 'likert',
    dimension: 'E',
    options: [
      { value: 1, label: '非常不同意' },
      { value: 2, label: '不同意' },
      { value: 3, label: '中立' },
      { value: 4, label: '同意' },
      { value: 5, label: '非常同意' },
    ],
  },
  {
    id: 6,
    question_text: '我喜欢整理数据、按规章办事或从事事务性工作。',
    question_type: 'likert',
    dimension: 'C',
    options: [
      { value: 1, label: '非常不同意' },
      { value: 2, label: '不同意' },
      { value: 3, label: '中立' },
      { value: 4, label: '同意' },
      { value: 5, label: '非常同意' },
    ],
  },
]

/** MBTI 测评题目（8题精简版，每维度2题，二选一迫选） */
export const mbtiQuestions: AssessmentQuestion[] = [
  {
    id: 1,
    question_text: '在聚会中，你通常：',
    question_type: 'forced',
    dimension: 'EI',
    options: [
      { value: 'E', label: '主动与很多人交谈，感到精力充沛' },
      { value: 'I', label: '与少数人深入交流，过后需要独处恢复' },
    ],
  },
  {
    id: 2,
    question_text: '面对新环境，你更倾向于：',
    question_type: 'forced',
    dimension: 'EI',
    options: [
      { value: 'E', label: '快速融入，积极社交' },
      { value: 'I', label: '先观察，慢慢熟悉' },
    ],
  },
  {
    id: 3,
    question_text: '你更关注：',
    question_type: 'forced',
    dimension: 'SN',
    options: [
      { value: 'S', label: '具体的事实和细节' },
      { value: 'N', label: '整体的模式和可能性' },
    ],
  },
  {
    id: 4,
    question_text: '学习新事物时，你更喜欢：',
    question_type: 'forced',
    dimension: 'SN',
    options: [
      { value: 'S', label: '从实际案例和经验中学习' },
      { value: 'N', label: '从概念和理论入手' },
    ],
  },
  {
    id: 5,
    question_text: '做决定时，你更依赖：',
    question_type: 'forced',
    dimension: 'TF',
    options: [
      { value: 'T', label: '逻辑分析和客观事实' },
      { value: 'F', label: '个人价值观和他人感受' },
    ],
  },
  {
    id: 6,
    question_text: '面对冲突，你更倾向于：',
    question_type: 'forced',
    dimension: 'TF',
    options: [
      { value: 'T', label: '直接指出问题，寻求真理' },
      { value: 'F', label: '照顾情绪，寻求和谐' },
    ],
  },
  {
    id: 7,
    question_text: '你的生活方式更偏向：',
    question_type: 'forced',
    dimension: 'JP',
    options: [
      { value: 'J', label: '有计划、有条理，喜欢提前安排' },
      { value: 'P', label: '灵活随性，喜欢随机应变' },
    ],
  },
  {
    id: 8,
    question_text: '面对截止日期，你通常：',
    question_type: 'forced',
    dimension: 'JP',
    options: [
      { value: 'J', label: '提前完成，留有余量' },
      { value: 'P', label: '最后冲刺，压力下高效' },
    ],
  },
]

/** 计算霍兰德得分（每题得分直接作为维度分，范围5-25，此处演示用） */
export function calculateHollandScores(answers: Record<string, number | string>): HollandScores {
  const scores: HollandScores = { R: 0, I: 0, A: 0, S: 0, E: 0, C: 0 }
  for (const q of hollandQuestions) {
    const answer = answers[q.id]
    if (typeof answer === 'number') {
      scores[q.dimension as keyof HollandScores] += answer
    }
  }
  return scores
}

/** 计算 MBTI 得分（统计每个维度左右极的选择次数） */
export function calculateMbtiScores(answers: Record<string, number | string>): MbtiScores {
  const count = { E: 0, I: 0, S: 0, N: 0, T: 0, F: 0, J: 0, P: 0 }
  for (const q of mbtiQuestions) {
    const answer = answers[q.id]
    if (typeof answer === 'string') {
      count[answer as keyof typeof count] += 1
    }
  }
  return {
    EI: { left: 'E', right: 'I', left_score: count.E, right_score: count.I },
    SN: { left: 'S', right: 'N', left_score: count.S, right_score: count.N },
    TF: { left: 'T', right: 'F', left_score: count.T, right_score: count.F },
    JP: { left: 'J', right: 'P', left_score: count.J, right_score: count.P },
  }
}

/** 霍兰德 3 字母代码（取得分最高的前 3 个维度） */
export function getHollandCode(scores: HollandScores): string {
  const entries = Object.entries(scores) as [keyof HollandScores, number][]
  entries.sort((a, b) => b[1] - a[1])
  return entries
    .slice(0, 3)
    .map(([key]) => key)
    .join('')
}

/** MBTI 4 字母类型 */
export function getMbtiType(scores: MbtiScores): string {
  const e = scores.EI.left_score >= scores.EI.right_score ? 'E' : 'I'
  const s = scores.SN.left_score >= scores.SN.right_score ? 'S' : 'N'
  const t = scores.TF.left_score >= scores.TF.right_score ? 'T' : 'F'
  const j = scores.JP.left_score >= scores.JP.right_score ? 'J' : 'P'
  return e + s + t + j
}

/** Mock 测评历史列表 */
export const mockAssessmentHistory: AssessmentListItem[] = [
  {
    id: 1,
    type: 'holland',
    status: 'completed',
    report_status: 'completed',
    result_code: 'ASE',
    progress: 100,
    created_at: '2024-01-15T10:30:00Z',
    updated_at: '2024-01-15T10:45:00Z',
    completed_at: '2024-01-15T10:45:00Z',
  },
  {
    id: 2,
    type: 'mbti',
    status: 'completed',
    report_status: 'completed',
    result_code: 'INFJ',
    progress: 100,
    created_at: '2024-01-10T14:20:00Z',
    updated_at: '2024-01-10T14:35:00Z',
    completed_at: '2024-01-10T14:35:00Z',
  },
  {
    id: 3,
    type: 'holland',
    status: 'in_progress',
    report_status: 'none',
    result_code: null,
    progress: 50,
    created_at: '2024-01-20T09:00:00Z',
    updated_at: '2024-01-20T09:15:00Z',
    completed_at: null,
  },
]
