/**
 * 时间格式化工具
 *
 * 职责：将 ISO 8601 时间字符串格式化为中文友好的「YYYY-MM-DD HH:mm」格式。
 * 用于面试记录列表与详情页的时间展示，避免多处重复实现。
 *
 * 设计取舍：使用浏览器原生 Intl.DateTimeFormat（zh-CN），
 * 无需引入 dayjs / date-fns 等额外依赖，符合零预算与最小依赖原则。
 */

/**
 * 格式化 ISO 时间为中文友好格式：2026-06-25 14:30
 *
 * - null / undefined / 空字符串 → '—'（表示暂无）
 * - 非法日期 → 原样返回，避免误导
 * - 不带时区的 ISO 字符串 → 按 UTC 解析（后端统一存 UTC 时间）
 *
 * @param iso ISO 8601 时间字符串（如 "2026-06-25T14:30:00Z" 或 "2026-06-25T14:30:00"）
 */
export function formatDateTime(iso: string | null | undefined): string {
  if (!iso) return '—'
  let dateStr = iso
  if (!/Z|[+-]\d{2}:\d{2}$/.test(iso)) {
    dateStr = iso + 'Z'
  }
  const date = new Date(dateStr)
  if (Number.isNaN(date.getTime())) return iso
  const pad = (n: number) => n.toString().padStart(2, '0')
  const y = date.getFullYear()
  const m = pad(date.getMonth() + 1)
  const d = pad(date.getDate())
  const h = pad(date.getHours())
  const min = pad(date.getMinutes())
  return `${y}-${m}-${d} ${h}:${min}`
}
