import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, rmSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { Workboard } from '../store.js'
import { makeCapture, references, targetOf } from '../capture.js'
import { boardTool, ownerHandler } from '../index.js'
import { matchWork } from '../match.js'
import { digest } from '../digest.js'

const session = (id, origin) => ({ id, header: { origin, createdAt: 1 }, seq: 1, isOwnSeq: n => n >= 1, inheritedEventCount: 0, readEvents: async () => [] })
const titleOf = s => `Session ${s.id}`
const target = s => ({ target: targetOf(s, titleOf(s)) })
let nextMessage = 0
const user = text => ({ id: String(++nextMessage), source: { kind: 'user', rpcId: 'prompt' }, content: [{ type: 'text', text }] })
const assistant = (text, ...more) => ({ turn: 1, message: { content: [{ type: 'text', text }, ...more] } })
const plan = (content, status = 'completed') => ({ todos: [{ content, status }] })
const end = (kind = 'completed') => ({ turn: 1, reason: { kind } })
const signal = new AbortController().signal
const owner = { principal: { kind: 'owner' } }
function fixture(t) {
  const board = new Workboard()
  t.after(() => board.close())
  const a = session('a'), b = session('b'), warnings = []
  const capture = makeCapture(board, titleOf, code => warnings.push(code))
  function send(s, type, data, seq = s.seq++) { capture.observe(s, { seq, time: 100 + seq, type, data, surfaceOp: 'append' }) }
  async function start(s, ...messages) {
    send(s, 'turn/start', { turn: 1 })
    if (!messages.length) messages.push(user('work'))
    const decision = await capture.prepare({ agent: { session: s }, signal }, async () => ({ kind: 'enter', messages, startsRequestSeries: true }))
    for (const m of decision.messages) send(s, 'user/message', m)
    return decision
  }
  const create = title => board.change('create', { title })
  const link = (id, s) => board.change('link', { id }, target(s))
  const rpc = ownerHandler(board, sid => [a, b].find(s => s.id === sid), titleOf, { warning: null }, capture)
  const call = (action, args = {}) => rpc(action, args, signal, owner)
  return { board, a, b, send, start, create, link, warnings, capture, call, rpc }
}

test('three work items in five sessions: no overwrite, replay or stale read receipt', async t => {
  const { board, create, link, send, start } = fixture(t)
  const keys = ['one', 'two', 'three'].map(create)
  const sessions = Array.from({ length: 5 }, (_, i) => session('s' + i))
  for (const [index, s] of sessions.entries()) {
    link(keys[index % 3], s)
    await start(s)
    send(s, 'todo/write', plan(s.id))
    send(s, 'todo/write', plan('different'), 1)
    send(s, 'todo/write', plan(s.id))
  }
  assert.equal(board.pulse().unread, 3)
  const row = board.list().find(r => r.id === keys[0])
  assert.equal(row.unread, 2)
  assert.deepEqual(row.digest.done.sort(), ['s0', 's3'])
  send(sessions[0], 'todo/write', plan('later'))
  board.change('read', { id: row.id, through: row.version })
  assert.equal(board.list().find(r => r.id === row.id).unread, 1)
  assert.throws(() => board.change('read', { id: row.id, through: row.version + 500 }), /invalid/)
})

test('committed human reference links; injected messages, quoted examples and forks do not', async t => {
  const { board, a, b, create, send, start, capture } = fixture(t)
  const id = create('item'), token = `[[WB-${id}]]`
  send(a, 'user/message', { ...user(token), source: { kind: 'recall' } })
  send(a, 'user/message', user(token), 0)
  send(session('child', 'subagent'), 'user/message', user(token))
  assert.deepEqual(references(user(`\`${token}\`\n> ${token}\n\`\`\`\n${token}\n\`\`\``)), [])
  assert.equal(board.list()[0].links.length, 0)
  await start(a, user('继续 ' + token))
  send(b, 'todo/write', plan('unrelated'))
  assert.equal(board.binding(a.id).item, id)
  assert.equal(board.pulse().unread, 0)
  await start(a, user(`${token} [[WB-2]]`))
  send(a, 'todo/write', plan('ambiguous'))
  assert.equal(board.pulse().unread, 0)
  assert.equal(capture.suggestion(a.id), null)
  await start(a)
  send(a, 'todo/write', plan('work', 'in_progress'))
  assert.equal(board.pulse().unread, 1)
})

test('completed steps and remaining work are deltas; clearing is local, not completion', async t => {
  const { board, a, create, link, send, start } = fixture(t)
  const id = create('item'); link(id, a)
  await start(a)
  const todos = [{ content: 'A', status: 'completed' }, { content: 'B', status: 'in_progress' }, { content: 'C', status: 'pending' }]
  send(a, 'todo/write', { todos })
  assert.deepEqual(board.history({ id }).rows[0].data, { done: ['A'], completed: ['A'], doing: ['B'], pending: ['C'], finished: 1, total: 3 })
  todos[1].status = 'completed'; send(a, 'todo/write', { todos })
  assert.deepEqual(board.history({ id }).rows[0].data.done, ['B'])
  await start(a)
  assert.equal(board.links(id)[0].todos.length, 3)
  send(a, 'todo/write', { todos: [] })
  assert.equal(board.links(id)[0].todos.length, 0)
  assert.equal(board.item(id).stage, 'active')
})

test('only a successful final answer is excerpted, without tools or reasoning', async t => {
  const { board, a, create, link, send, start } = fixture(t)
  const id = create('item'); link(id, a)
  await start(a)
  send(a, 'assistant/message', assistant('intermediate', { type: 'tool-call' }))
  send(a, 'turn/end', end())
  await start(a)
  send(a, 'assistant/message', { ...assistant('partial'), interrupted: true })
  send(a, 'turn/end', end('aborted'))
  assert.equal(board.pulse().unread, 0)
  await start(a)
  send(a, 'assistant/message', assistant('result [link](https://example.invalid/private) ```sh\nsecret\n```', { type: 'reasoning', text: 'hidden' }))
  send(a, 'turn/end', end())
  assert.equal(board.list()[0].digest.latest.text, 'result link …')
  await start(a)
  send(a, 'turn/end', end('blocked'))
  assert.equal(board.list()[0].digest.latest.kind, 'halt')
  assert.equal(board.item(id).stage, 'active')
  assert.doesNotMatch(JSON.stringify(board.history({ id })), /hidden|secret|intermediate|partial|private/)
})

test('switch and unlink never attribute a previous result to the new work', async t => {
  const { board, a, link, create, send, start } = fixture(t)
  const first = create('A'), second = create('B'); link(first, a)
  await start(a)
  send(a, 'assistant/message', assistant('A only'))
  assert.throws(() => link(second, a), /conflict/)
  board.change('link', { id: second, expected: first }, target(a))
  send(a, 'turn/end', end())
  assert.equal(board.pulse().unread, 0)
  assert.throws(() => board.change('unlink', { id: first, session: a.id }), /conflict/)
  board.change('unlink', { id: second, session: a.id })
  send(a, 'todo/write', plan('not tracked'))
  assert.equal(board.pulse().unread, 0)
})

test('RPC is owner-only; tool is session-scoped, respects cancellation and cannot close or acknowledge', async t => {
  const { board, a, b, link, create, call, rpc, capture, start } = fixture(t)
  const id = create('A'); link(id, a)
  await start(a); await start(b)
  assert.equal((await rpc('board', {}, signal, {})).error.message, 'forbidden')
  const tool = boardTool(board, titleOf, capture)
  const invoke = (s, args) => tool.execute(args, { agent: { session: s }, signal })
  assert.deepEqual(JSON.parse(await invoke(b, { action: 'current' })), { linked: false })
  await assert.rejects(invoke(b, { action: 'update', id, note: 'bad' }), /notLinked/)
  await assert.rejects(invoke(a, { action: 'stage', stage: 'done', id }), /userOnly/)
  await assert.rejects(invoke(a, { action: 'read', id }), /userOnly/)
  await assert.rejects(tool.execute({ action: 'create', title: 'not created' }, { signal: AbortSignal.abort(), agent: { session: b } }), /abort/i)
  const version = board.item(id).version
  const saved = JSON.parse(await invoke(a, { action: 'update', note: 'ready', next: 'review', version, id }))
  const row = (await call('board', {})).value[0]
  assert.equal(row.digest.latest.text, saved.latest)
  assert.equal(row.next, saved.next)
  assert.equal((await call('update', { id, version, next: 'stale' })).error.message, 'conflict')
  assert.equal((await call('stage', { id, version: row.version, stage: 'done' })).ok, true)
  assert.equal(board.binding(a.id), undefined)
  assert.equal((await call('reference', { id })).error.message, 'closed')
})

test('persist across reopen, isolate dates, paginate and roll back invalid changes', () => {
  const path = mkdtempSync(join(tmpdir(), 'workboard-test-'))
  let now = 1000, board = new Workboard(path, () => now)
  try {
    const id = board.change('create', { title: 'A' })
    assert.throws(() => board.change('create', { title: '   ' }), /invalid/)
    assert.throws(() => board.change('create', { title: 'B' }, { target: {} }), /invalid/)
    now = 2000
    for (let i = 0; i < 60; i++) board.change('update', { id, note: String(i) })
    board.close(); board = new Workboard(path)
    assert.equal(board.list().length, 1)
    assert.equal(board.history({ from: 1000, to: 2000 }).rows.length, 1)
    const page = board.history({ from: 2000, to: 3000 })
    assert.equal(page.rows.length, 50)
    assert.equal(board.history({ id, before: page.before }).rows.length, 11)
  } finally { board.close(); rmSync(path, { recursive: true }) }
})

test('high evidence is unique; generic, negative, ambiguous and partial identifiers cannot auto-link', () => {
  const items = ['修复发票导出失败', 'OPS-35 退款对账', 'OPS-36 跟踪退款', '排查问题', '支付状态同步'].map((title, i) => ({ title, id: i + 1 }))
  assert.equal(matchWork('帮我修复发票导出失败', items).auto, true)
  assert.equal(matchWork('接着看 ops-35', items).auto, true)
  assert.equal(matchWork('OPS-350', items), null)
  assert.equal(matchWork('排查问题', items), null)
  assert.equal(matchWork('不要关联 OPS-35', items), null)
  assert.equal(matchWork('比如修复发票导出失败', items).auto, false)
  assert.equal(matchWork('先别处理 OPS-35', items).auto, false)
  for (const prompt of ['不做 OPS-35 了', '跳过 OPS-35', '不用管 OPS-35，今天看网关', '背景说明：OPS-35', 'skip OPS-35']) {
    assert.equal(matchWork(prompt, items).auto, false, prompt)
  }
  assert.equal(matchWork('处理发票导出的问题', items).auto, false)
  assert.equal(matchWork('OPS-35 和 OPS-36', items).auto, false)
  assert.equal(matchWork('OPS-35', [...items, { id: 8, title: 'OPS-35 写文档' }]).auto, false)
  assert.equal(matchWork('OPS-35', [{ ...items[1], stage: 'done' }]), null)
})

test('a serialized @ label is not an instruction but surrounding intent still counts', async t => {
  const { board, a, b, create, start, call, capture } = fixture(t)
  const id = create('对比“不记录进展”的两种配置')
  const ref = (await call('reference', { id })).value
  await start(a, user(`${ref} 继续`))
  assert.equal(board.binding(a.id).item, id)
  await start(b, user(`不要关联 ${ref}`))
  assert.equal(board.binding(b.id), undefined)
  assert.equal(capture.suggestion(b.id), null)
  await start(b, user(`举例 ${ref}`))
  assert.equal(board.binding(b.id), undefined)
  assert.equal(capture.suggestion(b.id).items[0].id, id)
})

test('only committed new owner prompts auto-link; admission alone, retries and resumed history never do', async t => {
  const { a, b, create, board, capture, send, start } = fixture(t)
  const id = create('OPS-35 修复导入')
  const m = user('检查 OPS-35 的状态')
  send(a, 'turn/start', { turn: 1 })
  const decision = await capture.prepare({ agent: { session: a }, signal }, async () => ({ kind: 'enter', messages: [m], startsRequestSeries: true }))
  assert.equal(decision.startsRequestSeries, true)
  assert.doesNotMatch(decision.messages[1].content[0].text, /修复导入/)
  assert.equal(board.binding(a.id), undefined)
  send(a, 'user/message', m)
  assert.equal(board.binding(a.id).item, id)
  assert.equal(board.binding(a.id).via, 'number')
  assert.equal(board.pulse().unread, 1)
  b.readEvents = async () => [{ type: 'user/message', data: user('earlier'), surfaceOp: 'append' }]
  await start(b, m)
  assert.equal(board.binding(b.id), undefined)
  await start(b, { ...m, source: { kind: 'retry', rpcId: 'r' } })
  assert.equal(capture.allowed(b), false)
})

test('proposed association stores nothing until accepted, imports only first-turn outcome and handles stale choices', async t => {
  const { board, a, b, start, send, call, create } = fixture(t)
  const id = create('修复发票导出失败')
  for (const s of [a, b]) {
    await start(s, user('继续做发票导出'))
    send(s, 'todo/write', plan('准备'))
    send(s, 'todo/write', plan('已联调'))
    send(s, 'assistant/message', assistant('确认结果'))
    send(s, 'turn/end', end())
  }
  assert.equal(board.history({ id }).rows.length, 1)
  const request = async s => ({ session: s.id, rev: (await call('linked', { session: s.id })).value.suggestion.rev })
  const accept = { ...await request(a), id }
  assert.equal((await call('review', accept)).ok, true)
  assert.equal((await call('review', accept)).error.message, 'conflict')
  assert.equal((await call('review', { ...await request(b), id: null })).ok, true)
  assert.equal(board.binding(b.id), undefined)
  assert.equal(board.list()[0].digest.latest.text, '确认结果')
  assert.deepEqual(board.list()[0].digest.done, ['已联调'])
  await start(b, user('修复发票导出失败'))
  assert.equal(board.binding(b.id), undefined)
})

test('non-owner, mixed references, negation and mid-flight reassignment pause tools AND automatic recording', async t => {
  const { board, a, capture, create, link, start, send } = fixture(t)
  const one = create('first'), two = create('second'); link(one, a)
  const tool = boardTool(board, titleOf, capture)
  for (const messages of [[{ ...user('[[WB-2]]'), source: { kind: 'user', rpcId: 'c', principal: { kind: 'guest' } } }],
    [user('[[WB-1]]'), user('[[WB-2]]')], [user('不要切换到 [[WB-2]]')], [user('不要把这次对话关联到 [[WB-2]]')],
    [user('例如 [[WB-2]] 是什么意思？')], [user('Do not ever link this to [[WB-2]]')],
    [{ ...user('[[WB-2]]'), source: { kind: 'user' } }]]) {
    await start(a, ...messages)
    await assert.rejects(tool.execute({ action: 'current' }, { agent: { session: a }, signal }), /unverifiedOrPaused/)
    send(a, 'todo/write', plan('do not adopt'))
    assert.equal(board.binding(a.id).item, one)
  }
  await start(a)
  board.change('link', { id: two, expected: one }, target(a))
  send(a, 'assistant/message', assistant('only belongs in first'))
  send(a, 'turn/end', end())
  assert.equal(board.pulse().unread, 0)
})

test('different item mentions in a linked chat wait for consent; refusing or approving cannot move other turns', async t => {
  const { a, board, link, create, start, send, call, capture } = fixture(t)
  const one = create('first'), two = create('second'); link(one, a)
  assert.deepEqual(references(user('https://example.invalid/[[WB-2]]')), [])
  for (const id of [null, two]) {
    await start(a, user('继续 [[WB-2]]'))
    assert.equal(board.binding(a.id).item, one)
    assert.equal(capture.allowed(a), false)
    const { rev, switching } = (await call('linked', { session: a.id })).value.suggestion
    assert.equal(switching, true)
    send(a, 'todo/write', plan(id ? 'accepted' : 'refused'))
    send(a, 'turn/end', end())
    assert.equal((await call('review', { session: a.id, rev, id })).ok, true)
    assert.equal(board.binding(a.id).item, id ?? one)
  }
  assert.deepEqual(board.digest(board.item(two)).done, ['accepted'])
  assert.deepEqual(board.digest(board.item(one)).done, [])
  assert.doesNotMatch(JSON.stringify(board.history({})), /refused/)
})

test('digest replaces each snapshot, deduplicates identical steps, surfaces conflicts and bounds the daily view', async t => {
  const { board, a, b, create, link, start, send } = fixture(t)
  const id = create('same')
  for (const s of [a, b]) { link(id, s); await start(s); send(s, 'todo/write', plan('Verify')) }
  assert.equal(board.list()[0].digest.total, 1)
  send(a, 'todo/write', plan('verify', 'pending'))
  const row = board.list()[0].digest
  assert.equal(row.finished, 0); assert.equal(row.conflictCount, 1); assert.deepEqual(row.done, [])
  assert.equal(board.day({ from: 0, to: 500 }).length, 1)
  const many = digest([{ todos: Array.from({ length: 100 }, (_, i) => ({ status: 'pending', content: String(i) })) }], [])
  assert.equal(many.pending.length, 4); assert.equal(many.more, 96)
})

test('daily handover separates new milestones from carry-over and later corrections', t => {
  const { board, a, create, link } = fixture(t)
  const item = create('example'); link(item, a)
  const capture = (seq, at, ...todos) => board.capture(a.id, seq, at, 'plan', { item, todos: todos.map(([content, status]) => ({ content, status })) })
  const old = ['from yesterday', 'completed'], fresh = ['verified', 'completed']
  capture(1, 20, old)
  capture(2, 110, old, fresh, ['reopened', 'completed'])
  capture(3, 120, old, fresh, ['reopened', 'pending'])
  for (let i = 4; i < 24; i++) board.capture(a.id, i, 120 + i, 'reply', { item, text: `reply ${i}` })
  capture(24, 250, ['tomorrow', 'completed'])
  const day = board.day({ from: 100, to: 200 })[0].digest
  assert.deepEqual(day.done, ['verified'])
  assert.deepEqual(day.pending, ['reopened'])
  assert.equal(day.finished, 2); assert.equal(day.total, 3)
  assert.equal(day.latest.text, 'reply 23')
})

test('finishing takes a compact snapshot and reopening does not reclaim any chat', async t => {
  const { board, a, b, create, link, start, send } = fixture(t)
  const id = create('project'), other = create('other')
  for (const s of [a, b]) {
    link(id, s); await start(s)
    send(s, 'todo/write', plan(`${s.id} done`))
  }
  for (let i = 0; i < 21; i++) board.change('update', { id, note: `result ${i}` })
  const before = board.digest(board.item(id))
  assert.equal(before.total, 2)
  board.change('stage', { id, version: board.item(id).version, stage: 'done' })
  assert.deepEqual(board.links(id), [])
  send(b, 'todo/write', plan('too late'))
  link(other, a)
  board.change('edit', { id, title: 'past project', version: board.item(id).version })
  assert.deepEqual(JSON.parse(JSON.stringify(board.digest(board.item(id)))), JSON.parse(JSON.stringify(before)))
  board.change('stage', { id, version: board.item(id).version, stage: 'active' })
  assert.equal(board.binding(a.id).item, other)
  assert.equal(board.binding(b.id), undefined)
  assert.equal(board.digest(board.item(id)).total, 0)
})

test('five chats match three tasks, distill parallel updates, and preserve unseen changes', async t => {
  const { board, create, start, send, call, warnings } = fixture(t)
  const tasks = [101, 102, 103].map(n => create(`OPS-${n} task`))
  const chats = Array.from({ length: 5 }, (_, i) => session('chat-' + i))
  await Promise.all(chats.map((s, i) => start(s, user(`接着做 OPS-${101 + i % 3}`))))
  for (let n = 0; n < 100; n++) {
    for (const s of chats) send(s, 'todo/write', plan(`verify ${s.id} ${n}`))
  }
  const view = (await call('board')).value
  assert.equal(view.length, 3)
  assert.equal(board.pulse().unread, 3)
  for (const row of view) {
    assert.equal(row.digest.total, row.links.length)
    assert.ok(row.digest.done.length <= 4)
    assert.equal(row.unread, 101 * row.links.length)
    for (const link of row.links) {
      assert.ok(row.digest.done.includes(`verify ${link.session} 99`))
      assert.equal(tasks[Number(link.session.slice(-1)) % 3], row.id)
    }
  }
  const current = view.find(row => row.id === tasks[0])
  send(chats[3], 'assistant/message', assistant('final from chat 3'))
  send(chats[3], 'turn/end', end())
  await call('read', { id: current.id, through: current.version })
  const latest = board.list().find(row => row.id === current.id)
  assert.equal(latest.unread, 1)
  assert.equal(latest.digest.latest.text, 'final from chat 3')
  assert.deepEqual(warnings, [])
})

test('full conflicts are available on demand without expanding the default digest', async t => {
  const { a, b, board, create, link, start, send, call } = fixture(t)
  const id = create('track')
  for (const s of [a, b]) {
    link(id, s); await start(s)
    send(s, 'todo/write', { todos: Array.from({ length: 7 }, (_, i) => ({
      content: (s === a ? 'Check ' : 'check ') + i, status: s === a ? 'completed' : 'in_progress',
    })) })
  }
  const d = board.digest(board.item(id))
  assert.equal(d.more, 3); assert.equal(d.conflicts.length, 4); assert.equal(d.finished, 0)
  const full = (await call('conflicts', { id })).value
  assert.equal(full.length, 7)
  assert.deepEqual(full[6].sources.map(s => [s.session, s.status]).sort(), [['a', 'completed'], ['b', 'in_progress']])
})

test('daily review describes a rename or next-only change without an invented reply', t => {
  const { board, create } = fixture(t)
  board.clock = () => 10
  const id = create('A')
  board.clock = () => 20
  board.change('edit', { id, version: board.item(id).version, title: 'B' })
  assert.equal(board.day({ from: 20, to: 30 })[0].change.kind, 'rename')
  board.clock = () => 35
  board.change('update', { id, version: board.item(id).version, next: 'follow up' })
  const row = board.day({ from: 30, to: 40 })[0]
  assert.equal(row.digest.latest.kind, 'note')
  assert.equal(row.next, 'follow up')
  assert.equal(row.digest.latest.text, '')
})

test('late approval is unread without replacing a newer result from a parallel chat', async t => {
  const { board, a, b, start, send, create, call } = fixture(t)
  const id = create('修复发票导出失败')
  await start(a, user('处理发票导出'))
  send(a, 'session/title', { title: '后台排查' })
  send(a, 'assistant/message', assistant('早期诊断'))
  send(a, 'turn/end', end())
  await start(b, user('修复发票导出失败'))
  send(b, 'assistant/message', assistant('最新修复'), 20)
  send(b, 'turn/end', end(), 21)
  const row = board.item(id)
  await call('read', { id, through: row.version })
  assert.equal(board.pulse().unread, 0)
  const { rev } = (await call('linked', { session: a.id })).value.suggestion
  assert.equal((await call('review', { session: a.id, rev, id })).ok, true)
  assert.equal(board.list()[0].digest.latest.text, '最新修复')
  assert.equal(board.list()[0].unread, 1)
  assert.equal(board.binding(a.id).label, '后台排查')
  const before = board.pulse()
  send(a, 'session/title', { title: '后端定位与复查' })
  assert.equal(board.binding(a.id).label, '后端定位与复查')
  assert.deepEqual(board.pulse(), before)
})

test('references to two items in one step offer an explicit choice instead of guessing', async t => {
  const { board, a, start, send, create, call } = fixture(t)
  const one = create('first'), two = create('second')
  await start(a, user('[[WB-1]]'), user('[[WB-2]]'))
  send(a, 'todo/write', plan('reviewed'))
  assert.equal(board.pulse().unread, 0)
  const { rev, items } = (await call('linked', { session: a.id })).value.suggestion
  assert.deepEqual(items.map(i => i.id).sort(), [one, two])
  assert.equal((await call('review', { session: a.id, id: one, rev })).ok, true)
  assert.deepEqual(board.digest(board.item(one)).done, ['reviewed'])
  assert.equal(board.digest(board.item(two)).total, 0)
})
