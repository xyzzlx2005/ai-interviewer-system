function mdToNodes(md) {
  if (!md) return []
  const lines = md.split('\n')
  const nodes = []
  let i = 0
  while (i < lines.length) {
    const line = lines[i]
    if (!line.trim()) { i++; continue }
    if (line.startsWith('```')) {
      const codeLines = []; const lang = line.slice(3).trim(); i++
      while (i < lines.length && !lines[i].startsWith('```')) { codeLines.push(lines[i]); i++ }
      i++
      nodes.push({ name: 'pre', children: [{ name: 'code', attrs: { class: lang ? `language-${lang}` : '' }, children: [{ type: 'text', text: codeLines.join('\n') }] }] })
      continue
    }
    const h = line.match(/^(#{1,6})\s+(.+)$/)
    if (h) {
      const lvl = h[1].length
      const text = h[2].trim()
      const anchor = text.toLowerCase().replace(/[^\w一-龥]+/g, '-').replace(/^-|-$/g, '')
      nodes.push({ name: `h${lvl}`, attrs: { id: `h-${anchor}`, style: `font-size:${22-lvl*2}rpx;font-weight:bold;margin:16rpx 0 8rpx;color:#111827;` }, children: parseInline(text) })
      i++; continue
    }
    if (line.startsWith('> ')) {
      const ql = []; while (i < lines.length && lines[i].startsWith('> ')) { ql.push(lines[i].slice(2)); i++ }
      nodes.push({ name: 'blockquote', attrs: { style: 'border-left:4rpx solid #D1D5DB;padding:12rpx 16rpx;margin:8rpx 0;color:#6B7280;background:#F9FAFB;' }, children: parseInline(ql.join('\n')) })
      continue
    }
    if (line.match(/^[-*+]\s+/)) {
      const li = []; while (i < lines.length && lines[i].match(/^[-*+]\s+/)) { li.push(lines[i].replace(/^[-*+]\s+/, '')); i++ }
      nodes.push({ name: 'ul', attrs: { style: 'padding-left:32rpx;margin:8rpx 0;' }, children: li.map(t => ({ name: 'li', attrs: { style: 'margin:4rpx 0;color:#374151;' }, children: parseInline(t) })) })
      continue
    }
    if (line.match(/^\d+\.\s+/)) {
      const li = []; while (i < lines.length && lines[i].match(/^\d+\.\s+/)) { li.push(lines[i].replace(/^\d+\.\s+/, '')); i++ }
      nodes.push({ name: 'ol', attrs: { style: 'padding-left:32rpx;margin:8rpx 0;' }, children: li.map(t => ({ name: 'li', attrs: { style: 'margin:4rpx 0;color:#374151;' }, children: parseInline(t) })) })
      continue
    }
    if (line.match(/^[-*_]{3,}$/)) { nodes.push({ name: 'hr', attrs: { style: 'border:none;border-top:2rpx solid #E5E7EB;margin:24rpx 0;' } }); i++; continue }
    const pl = []; while (i < lines.length && lines[i].trim() && !lines[i].startsWith('#') && !lines[i].startsWith('```') && !lines[i].startsWith('> ') && !lines[i].match(/^[-*+]\s+/) && !lines[i].match(/^\d+\.\s+/) && !lines[i].match(/^[-*_]{3,}$/)) { pl.push(lines[i]); i++ }
    nodes.push({ name: 'p', attrs: { style: 'margin:8rpx 0;line-height:1.7;color:#374151;' }, children: parseInline(pl.join('\n')) })
  }
  return nodes
}

function parseInline(text) {
  const children = []; let r = text
  while (r.length > 0) {
    const img = r.match(/^!\[([^\]]*)\]\(([^)]+)\)/)
    if (img) { children.push({ name: 'img', attrs: { src: img[2], alt: img[1], style: 'max-width:100%;height:auto;margin:8rpx 0;border-radius:8rpx;' } }); r = r.slice(img[0].length); continue }
    const link = r.match(/^\[([^\]]+)\]\(([^)]+)\)/)
    if (link) { children.push({ name: 'a', attrs: { href: link[2], style: 'color:#6366F1;text-decoration:underline;' }, children: [{ type: 'text', text: link[1] }] }); r = r.slice(link[0].length); continue }
    const bold = r.match(/^\*\*(.+?)\*\*/)
    if (bold) { children.push({ name: 'strong', children: [{ type: 'text', text: bold[1] }] }); r = r.slice(bold[0].length); continue }
    const em = r.match(/^\*(.+?)\*/)
    if (em && !em[0].startsWith('**')) { children.push({ name: 'em', children: [{ type: 'text', text: em[1] }] }); r = r.slice(em[0].length); continue }
    const code = r.match(/^`([^`]+)`/)
    if (code) { children.push({ name: 'code', attrs: { style: 'background:#F3F4F6;padding:2rpx 8rpx;border-radius:4rpx;font-size:24rpx;color:#EF4444;' }, children: [{ type: 'text', text: code[1] }] }); r = r.slice(code[0].length); continue }
    const sp = r.search(/[\[!*`]/)
    if (sp === 0) { children.push({ type: 'text', text: r[0] }); r = r.slice(1) }
    else if (sp > 0) { children.push({ type: 'text', text: r.slice(0, sp) }); r = r.slice(sp) }
    else { children.push({ type: 'text', text: r }); r = '' }
  }
  return children
}

function safeMdToNodes(text) {
  try { const n = mdToNodes(text); return Array.isArray(n) ? n : [] }
  catch (e) { return [] }
}

module.exports = { mdToNodes, safeMdToNodes }
