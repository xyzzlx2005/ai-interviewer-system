function formatDate(date, fmt = 'YYYY-MM-DD HH:mm:ss') {
  if (!date) return ''
  const d = typeof date === 'string' || typeof date === 'number' ? new Date(date) : date
  const o = {
    'YYYY': d.getFullYear(), 'MM': String(d.getMonth()+1).padStart(2,'0'),
    'DD': String(d.getDate()).padStart(2,'0'), 'HH': String(d.getHours()).padStart(2,'0'),
    'mm': String(d.getMinutes()).padStart(2,'0'), 'ss': String(d.getSeconds()).padStart(2,'0')
  }
  let r = fmt
  for (const [k,v] of Object.entries(o)) r = r.replace(k, v)
  return r
}

function formatRelative(date) {
  if (!date) return ''
  const diff = Date.now() - new Date(date).getTime()
  const m = 60*1000, h = 60*m, d = 24*h, w = 7*d
  if (diff < m) return '刚刚'
  if (diff < h) return Math.floor(diff/m) + '分钟前'
  if (diff < d) return Math.floor(diff/h) + '小时前'
  if (diff < w) return Math.floor(diff/d) + '天前'
  return formatDate(date, 'YYYY-MM-DD')
}

function formatDuration(seconds) {
  if (!seconds || seconds < 0) return '00:00'
  return `${String(Math.floor(seconds/60)).padStart(2,'0')}:${String(Math.floor(seconds%60)).padStart(2,'0')}`
}

function formatNumber(num) {
  if (num == null) return '0'
  if (num >= 10000) return (num/10000).toFixed(1) + '万'
  if (num >= 1000) return (num/1000).toFixed(1) + 'k'
  return String(num)
}

function truncate(text, max = 50) {
  if (!text) return ''
  return text.length <= max ? text : text.slice(0, max) + '...'
}

module.exports = { formatDate, formatRelative, formatDuration, formatNumber, truncate }
