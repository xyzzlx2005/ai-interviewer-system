/**
 * 面试相关类型（与 openapi.yaml interview 标签下的 schema 对齐）
 *
 * 契约对齐：
 * - QuestionWithAudio  ↔ openapi QuestionWithAudio（含 TTS 音频与数字人状态）
 * - SessionResponse    ↔ openapi SessionResponse（创建会话响应）
 * - SessionListItem    ↔ openapi SessionListItem
 * - SessionDetail      ↔ openapi SessionDetail
 * - DialogueLog        ↔ openapi DialogueLog
 * - NextQuestionResponse ↔ openapi NextQuestionResponse
 * - EndSessionResponse ↔ openapi EndSessionResponse
 */
import type { Difficulty } from './position'

/** 面试会话状态（与 openapi 枚举一致） */
export type SessionStatus = '进行中' | '已结束'

/** 数字人头像状态（与 openapi avatar_state 枚举一致，驱动前端动画） */
export type AvatarState = '说话' | '思考' | '静止'

/** 带音频的题目（TTS 音频 URL 为空字符串表示降级，仅展示文本） */
export interface QuestionWithAudio {
  question_id: number
  question_text: string
  /** TTS 音频 URL（降级时为空字符串） */
  audio_url: string
  /** 数字人头像状态 */
  avatar_state: AvatarState
}

/** 创建面试会话请求体 */
export interface CreateSessionRequest {
  /** 岗位 ID */
  position_id: number
  /** 难度等级 1-5，默认 3 */
  difficulty?: Difficulty
}

/** 创建会话响应（含第一道题目） */
export interface SessionResponse {
  session_id: number
  status: SessionStatus
  current_question: QuestionWithAudio
}

/** 面试记录列表项 */
export interface SessionListItem {
  id: number
  position_title: string
  status: SessionStatus
  /** 最终得分（未结束时为 null） */
  final_score: number | null
  start_time: string
  /** 结束时间（未结束时为 null） */
  end_time: string | null
}

/** 对话日志（单轮问答记录） */
export interface DialogueLog {
  question_id: number
  question_text: string
  answer: string
  /** 单题得分 0-100 */
  score: number
  /** 是否为追问 */
  is_follow_up?: boolean
}

/** 维度评分（结束面试响应中的分项得分） */
export interface DimensionScores {
  /** 专业能力得分 */
  professional: number
  /** 逻辑思维得分 */
  logic: number
  /** 沟通表达得分 */
  communication: number
  /** 岗位匹配度得分 */
  match: number
}

/** 面试详情（含完整对话回放） */
export interface SessionDetail {
  id: number
  position_title: string
  status: SessionStatus
  /** 最终得分（未结束时为 null） */
  final_score: number | null
  /** 面试反馈（可选） */
  feedback: string | null
  /** 对话日志 */
  dialogue_logs: DialogueLog[]
  start_time: string
  /** 结束时间（未结束时为 null） */
  end_time: string | null
}

/** 提交回答并获取下一题请求体 */
export interface NextQuestionRequest {
  session_id: number
  /** 当前题目 ID */
  question_id: number
  /** 用户回答（文字或 ASR 转文本） */
  answer: string
}

/** 提交回答响应（含下一题与当前累计得分） */
export interface NextQuestionResponse {
  next_question: QuestionWithAudio
  /** 当前累计得分 */
  current_score: number
  /** 是否题目用完 */
  is_finished: boolean
}

/** 结束面试响应（含总分与维度评分） */
export interface EndSessionResponse {
  session_id: number
  /** 最终总分 0-100 */
  final_score: number
  /** 面试反馈与建议 */
  feedback: string
  /** 维度评分（可选） */
  dimension_scores?: DimensionScores
}

/** 获取面试记录列表查询参数 */
export interface GetSessionsParams {
  /** 按状态筛选（可选） */
  status?: SessionStatus
  /** 返回数量限制，默认 20 */
  limit?: number
}
