export function formatDateTime(iso: string | null | undefined): string {
  if (!iso) return '-'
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
  const s = pad(date.getSeconds())
  return `${y}-${m}-${d} ${h}:${min}:${s}`
}

export function formatDate(iso: string | null | undefined): string {
  if (!iso) return '-'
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
  return `${y}-${m}-${d}`
}
