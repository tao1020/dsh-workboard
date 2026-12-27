// A materialized view would need reconciliation on every correction. Instead,
// derive a compact fresh handover from each session's *current* checklist.
const key = text => text.normalize('NFKC').toLowerCase().replace(/\s+/g, ' ').trim()
const limit = 4
export function compact(text, max = 180) {
  const clean = text?.replace(/[*_]{2}|`|^#{1,6}\s*/g, '').replace(/\s+/g, ' ').trim() ?? ''
  if (clean.length <= max) return clean
  const short = clean.slice(0, max)
  const stop = Math.max(short.lastIndexOf('。'), short.lastIndexOf('. '), short.lastIndexOf('；'))
  return (stop > max / 3 ? short.slice(0, stop + 1) : short.trimEnd()) + '…'
}

function groupSteps(links, details = false) {
  const states = new Map()
  for (const { session, label, todos } of links) for (const { content, status } of todos) {
    const id = key(content)
    if (!id) continue
    const row = states.get(id) ?? { content, status }
    if (row.status !== status) row.status = 'conflict'
    if (details) (row.sources ??= []).push({ session, label, status })
    states.set(id, row)
  }
  return states
}

export function conflictDetails(links) {
  return [...groupSteps(links, true).values()].filter(step => step.status === 'conflict')
}

export function digest(links, recent, next = '', dailyMilestones = null) {
  const states = groupSteps(links), done = new Map(), doing = [], pending = [], conflicts = []
  for (const [id, { content, status }] of states) {
    if (status === 'conflict') conflicts.push(content)
    else if (status === 'in_progress') doing.push(content)
    else if (status === 'pending') pending.push(content)
    else done.set(id, content)
  }
  const history = new Map()
  let latest = null
  for (const e of recent) {
    if (!latest && ['note', 'reply', 'halt', 'plan'].includes(e.kind)) latest = e
    for (const line of e.data.done ?? []) {
      const id = key(line)
      if (!states.has(id) || done.has(id)) history.set(id, line)
      if (history.size >= limit) break
    }
    if (latest && history.size >= limit) break
  }
  // A daily review must not claim yesterday's carry-over as today's work.
  const finished = dailyMilestones ? new Map() : new Map([...history, ...done])
  if (dailyMilestones) for (const line of dailyMilestones) {
    const id = key(line)
    if (!states.has(id) || done.has(id)) finished.set(id, line)
  }
  const clipped = list => list.slice(0, limit).map(s => compact(s, 120))
  const todo = pending.filter(s => !next || key(s) !== key(next))
  return { done: clipped([...finished.values()]), doing: clipped(doing), pending: clipped(todo),
    conflicts: clipped(conflicts), conflictCount: conflicts.length, total: states.size, finished: done.size,
    more: Math.max(0, doing.length - limit) + Math.max(0, todo.length + (next ? 1 : 0) - limit) +
      Math.max(0, finished.size - limit) + Math.max(0, conflicts.length - limit),
    latest: latest ? { kind: latest.kind, at: latest.at, label: latest.label,
      text: compact(latest.data.text), reason: latest.data.reason, finished: latest.data.finished, total: latest.data.total,
      step: compact(latest.data.done?.[0] || latest.data.doing?.[0] || latest.data.pending?.[0], 120) } : null }
}
