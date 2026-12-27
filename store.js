import { DatabaseSync } from 'node:sqlite'
import { mkdirSync } from 'node:fs'
import { join } from 'node:path'
import { digest } from './digest.js'

export class BoardError extends Error {}
export function ensure(valid, code = 'invalid') {
  if (!valid) throw new BoardError(code)
}
function text(value, max, required = false) {
  ensure(typeof value === 'string' && value.trim().length <= max && !value.includes('\0'))
  ensure(!required || value.trim().length > 0)
  return value.trim()
}
function id(value) {
  ensure(Number.isSafeInteger(value) && value > 0)
  return value
}
function event(row) {
  if (!row) return null
  return { ...row, data: JSON.parse(row.data) }
}

// An entry is the durable unit of progress and the read receipt's high-water mark.
// A binding is a per-session checklist, never a replacement for another session's work.
const schema = `
  CREATE TABLE IF NOT EXISTS items (
    id INTEGER PRIMARY KEY, title TEXT NOT NULL, stage TEXT NOT NULL DEFAULT 'todo',
    next TEXT NOT NULL DEFAULT '', created INTEGER NOT NULL, updated INTEGER NOT NULL,
    seen INTEGER NOT NULL DEFAULT 0, version INTEGER NOT NULL DEFAULT 0
  );
  CREATE TABLE IF NOT EXISTS links (
    session TEXT PRIMARY KEY, item INTEGER NOT NULL REFERENCES items(id),
    label TEXT NOT NULL, since INTEGER NOT NULL, cursor INTEGER NOT NULL,
    plan TEXT NOT NULL DEFAULT '[]', generation INTEGER NOT NULL, via TEXT NOT NULL
  );
  CREATE INDEX IF NOT EXISTS by_item ON links(item);
  CREATE TABLE IF NOT EXISTS entries (
    id INTEGER PRIMARY KEY, item INTEGER NOT NULL REFERENCES items(id),
    at INTEGER NOT NULL, kind TEXT NOT NULL, data TEXT NOT NULL,
    session TEXT, label TEXT, notify INTEGER NOT NULL
  );
  CREATE INDEX IF NOT EXISTS by_history ON entries(item, id DESC);
  CREATE INDEX IF NOT EXISTS by_day ON entries(at DESC, id DESC);
  CREATE INDEX IF NOT EXISTS by_notice ON entries(item, id) WHERE notify = 1;
  CREATE INDEX IF NOT EXISTS by_result_time ON entries(item, at DESC, id DESC) WHERE kind IN ('plan','reply','note','halt');
  PRAGMA user_version = 1;
`

export class Workboard {
  constructor(directory, clock = Date.now) {
    this.clock = clock
    if (directory) mkdirSync(directory, { recursive: true, mode: 0o700 })
    this.db = new DatabaseSync(directory ? join(directory, 'board.sqlite') : ':memory:')
    this.queries = new Map()
    try {
      this.db.exec('PRAGMA foreign_keys = ON; PRAGMA busy_timeout = 750; PRAGMA journal_mode = WAL;')
      ensure(this.db.prepare('PRAGMA user_version').get().user_version <= 1, 'newer')
      this.transaction(() => this.db.exec(schema))
    } catch (error) { this.db.close(); throw error }
  }

  close() { this.db.close() }
  sql(query) {
    if (!this.queries.has(query)) this.queries.set(query, this.db.prepare(query))
    return this.queries.get(query)
  }
  transaction(operation) {
    this.db.exec('BEGIN IMMEDIATE')
    try {
      const result = operation()
      this.db.exec('COMMIT')
      return result
    } catch (error) {
      this.db.exec('ROLLBACK')
      throw error
    }
  }
  item(key) {
    const row = this.sql('SELECT * FROM items WHERE id = ?').get(id(key))
    ensure(row, 'missing')
    return row
  }
  binding(session) {
    return this.sql('SELECT * FROM links WHERE session = ?').get(session)
  }
  relabel(link, label) {
    return this.sql('UPDATE links SET label = ? WHERE session = ? AND generation = ?')
      .run(text(label, 160, true), link.session, link.generation).changes > 0
  }
  add(key, kind, data, source = null, notify = false, at = this.clock()) {
    const { lastInsertRowid } = this.sql(`INSERT INTO entries(item,at,kind,data,session,label,notify)
      VALUES(?,?,?,?,?,?,?)`).run(key, at, kind, JSON.stringify(data), source?.session ?? null, source?.label ?? null, Number(notify))
    this.sql('UPDATE items SET updated = max(updated, ?), version = ? WHERE id = ?').run(at, lastInsertRowid, key)
    return lastInsertRowid
  }
  // One transaction covers both sides of a switch. Explicit compare-and-set protects stale tabs.
  bind(key, { session, label, since, cursor }, expected, via = 'manual') {
    ensure(this.item(key).stage !== 'done', 'closed')
    const sid = text(session, 256, true)
    ensure(Number.isSafeInteger(since) && Number.isSafeInteger(cursor) && cursor >= -1)
    const old = this.binding(sid)
    if (old?.item === key) return
    if (expected !== undefined) ensure((old?.item ?? null) === expected, 'conflict')
    if (old) this.unlink(old.item, sid)
    const name = text(label, 160, true)
    const generation = this.add(key, 'link', { via }, { session: sid, label: name }, via === 'number' || via === 'title')
    this.sql('INSERT INTO links(session,item,label,since,cursor,generation,via) VALUES(?,?,?,?,?,?,?)')
      .run(sid, key, name, since, cursor, generation, via)
  }
  unlink(key, sid) {
    const old = this.binding(text(sid, 256, true))
    ensure(old?.item === key, 'conflict')
    this.sql('DELETE FROM links WHERE session = ? AND item = ?').run(sid, key)
    this.add(key, 'unlink', {}, old)
  }
  change(action, args, { source = null, target = null } = {}) {
    ensure(args && typeof args === 'object' && !Array.isArray(args))
    return this.transaction(() => {
      if (action === 'create') {
        const title = text(args.title, 140, true), next = text(args.next ?? '', 600)
        const now = this.clock()
        const key = this.sql('INSERT INTO items(title,next,created,updated) VALUES(?,?,?,?)').run(title, next, now, now).lastInsertRowid
        this.add(key, 'create', { title, next }, source, !!source)
        if (target) this.bind(key, target, args.expected ?? null)
        return key
      }
      const row = this.item(args.id), key = row.id
      switch (action) {
        case 'link':
          ensure(target)
          this.bind(key, target, args.expected ?? null)
          break
        case 'unlink':
          this.unlink(key, args.session)
          break
        case 'read':
          ensure(id(args.through) <= row.version)
          this.sql('UPDATE items SET seen = max(seen, ?) WHERE id = ?').run(args.through, key)
          break
        case 'edit': {
          ensure(args.version === row.version, 'conflict')
          const title = text(args.title, 140, true)
          if (title !== row.title) {
            this.sql('UPDATE items SET title = ? WHERE id = ?').run(title, key)
            this.add(key, 'rename', { title }, source, !!source)
          }
          break
        }
        case 'update': {
          ensure(row.stage !== 'done', 'closed')
          const note = text(args.note ?? '', 1200)
          const next = args.next === undefined ? row.next : text(args.next, 600)
          if (next !== row.next) ensure(args.version === row.version, 'conflict')
          ensure(note || next !== row.next)
          this.sql("UPDATE items SET next = ?, stage = CASE WHEN stage = 'todo' THEN 'active' ELSE stage END WHERE id = ?").run(next, key)
          this.add(key, 'note', { text: note, next }, source, !!source)
          break
        }
        case 'stage': {
          ensure(['todo', 'active', 'blocked', 'done'].includes(args.stage))
          ensure(args.version === row.version, 'conflict')
          if (args.stage === row.stage) break
          // Keep a bounded closing snapshot before releasing every live binding.
          // Reopening never reactivates chats that may have moved on to other work.
          const data = { stage: args.stage }
          if (args.stage === 'done') data.snapshot = this.digest(row)
          this.sql('UPDATE items SET stage = ? WHERE id = ?').run(args.stage, key)
          this.add(key, 'stage', data, source, !!source)
          if (args.stage === 'done') this.sql('DELETE FROM links WHERE item = ?').run(key)
          break
        }
        default: throw new BoardError('invalid')
      }
      return key
    })
  }
  // Synchronous transaction: a concurrent unlink, switch or re-delivery cannot move a plan twice.
  capture(session, seq, at, kind, data) {
    return this.transaction(() => this.record(session, seq, at, kind, data))
  }
  record(session, seq, at, kind, data) {
      const link = this.binding(session)
      if (!link || link.item !== data.item || seq <= link.cursor) return false
      this.sql('UPDATE links SET cursor = ? WHERE session = ?').run(seq, session)
      let body
      if (kind === 'plan') {
        const plan = JSON.stringify(data.todos)
        if (link.plan === plan) return false
        const previous = new Set(JSON.parse(link.plan).filter(t => t.status === 'completed').map(t => t.content))
        const completed = data.todos.filter(t => t.status === 'completed')
        body = {
          done: completed.map(t => t.content).filter(line => !previous.has(line)),
          completed: completed.map(t => t.content),
          doing: data.todos.filter(t => t.status === 'in_progress').map(t => t.content),
          pending: data.todos.filter(t => t.status === 'pending').map(t => t.content),
          finished: completed.length, total: data.todos.length,
        }
        this.sql('UPDATE links SET plan = ? WHERE session = ?').run(plan, session)
      } else if (kind === 'reply') body = { text: data.text }
      else if (kind === 'halt') body = { reason: data.reason }
      else throw new BoardError('invalid')
      this.sql("UPDATE items SET stage = 'active' WHERE id = ? AND stage = 'todo'").run(link.item)
      this.add(link.item, kind, body, link, true, at)
      return true
  }
  openItems() {
    return this.sql("SELECT id,title,stage FROM items WHERE stage != 'done' ORDER BY updated DESC, version DESC").all()
  }
  links(id) {
    return this.sql('SELECT session,label,plan,via FROM links WHERE item = ? ORDER BY generation DESC').all(id)
      .map(({ session, label, plan, via }) => ({ session, label, todos: JSON.parse(plan), via }))
  }
  digest(row, links = this.links(row.id)) {
    if (row.stage === 'done') {
      const close = this.sql(`SELECT data FROM entries WHERE item = ? AND kind = 'stage' ORDER BY id DESC LIMIT 1`).get(row.id)
      const snapshot = close && JSON.parse(close.data).snapshot
      if (snapshot) return snapshot
    }
    // A late approval can insert an older result. Its delivery is unread, but
    // the handover must still lead with the newest actual work across chats.
    const recent = this.sql(`SELECT at,kind,label,data FROM entries WHERE item = ? AND kind IN ('plan','reply','note','halt')
      ORDER BY at DESC, id DESC LIMIT 16`).all(row.id).map(event)
    return digest(links, recent, row.next)
  }
  // Small invalidation key shared by every sidebar, composer and open board.
  pulse() {
    return this.sql(`SELECT coalesce(max(version),0) AS version, coalesce(sum(seen),0) AS receipts,
      count(*) FILTER (WHERE EXISTS (SELECT 1 FROM entries WHERE item = items.id AND notify = 1 AND id > items.seen)) AS unread
      FROM items`).get()
  }
  list() {
    const rows = this.sql(`SELECT i.*, (SELECT count(*) FROM entries WHERE item = i.id AND notify = 1 AND id > i.seen) AS unread
      FROM items i ORDER BY i.updated DESC, i.version DESC`).all()
    return rows.map(row => {
      const links = this.links(row.id)
      return { ...row, digest: this.digest(row, links), links: links.map(({ session, label, via }) => ({ session, label, via })) }
    })
  }
  day({ from, to }) {
    ensure(Number.isSafeInteger(from) && from >= 0 && Number.isSafeInteger(to) && from < to && to - from <= 26 * 3600000)
    const byId = new Map()
    const changes = this.sql(`SELECT e.*, i.title FROM entries e JOIN items i ON i.id=e.item
      WHERE at >= ? AND at < ? ORDER BY at DESC, e.id DESC`).iterate(from, to)
    for (const e of changes) {
      const data = JSON.parse(e.data)
      if (!byId.has(e.item)) byId.set(e.item, { id: e.item, title: e.title, at: e.at, total: 0,
        change: { kind: e.kind, via: data.via, stage: data.stage },
        stage: null, next: null, recent: [], plans: new Map(), milestones: new Set() })
      const row = byId.get(e.item)
      row.total++
      if (e.kind === 'stage' && !row.stage) row.stage = data.stage
      if (data.next !== undefined && row.next === null) row.next = data.next
      if (['note', 'plan', 'halt', 'reply'].includes(e.kind) && row.recent.length < 16) row.recent.push(event(e))
      if (e.kind === 'plan') {
        for (const step of data.done) row.milestones.add(step)
        if (!row.plans.has(e.session)) row.plans.set(e.session, { todos: [
          ...data.completed.map(content => ({ content, status: 'completed' })),
          ...data.doing.map(content => ({ content, status: 'in_progress' })),
          ...data.pending.map(content => ({ content, status: 'pending' })),
        ] })
      }
    }
    return [...byId.values()].map(({ plans, recent, milestones, ...row }) => ({ ...row,
      digest: digest(plans.values(), recent, row.next, milestones) }))
  }
  history({ id: key, before = Number.MAX_SAFE_INTEGER, from = 0, to = Number.MAX_SAFE_INTEGER }) {
    ensure(Number.isSafeInteger(from) && from >= 0 && Number.isSafeInteger(to) && from < to)
    const page = key === undefined
      ? this.sql('SELECT * FROM entries WHERE id < ? AND at >= ? AND at < ? ORDER BY id DESC LIMIT 51').all(id(before), from, to)
      : this.sql('SELECT * FROM entries WHERE item = ? AND id < ? AND at >= ? AND at < ? ORDER BY id DESC LIMIT 51').all(id(key), id(before), from, to)
    return { rows: page.slice(0, 50).map(event), before: page.length > 50 ? page[49].id : null }
  }
}
