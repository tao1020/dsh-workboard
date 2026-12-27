import { join } from 'node:path'
import { Workboard, BoardError, ensure } from './store.js'
import { makeCapture, targetOf } from './capture.js'
import { conflictDetails } from './digest.js'
import { referenceText } from './match.js'

export const name = 'workboard'
export const inject = ['profileContext', 'sessions', 'sessionTitle', 'tools']

function current(board, session) {
  ensure(session && session.header.origin !== 'subagent', 'session')
  const link = board.binding(session.id)
  if (!link || link.since !== session.header.createdAt) return null
  return board.item(link.item)
}

// Never return another conversation's identity or raw transcript to a model.
function handover(board, key) {
  const row = board.item(key)
  const { id, title, stage, next, version } = row
  const { latest, done, doing, pending, conflicts, more } = board.digest(row)
  return { id, title, stage, version, next, latest: latest?.text || latest?.reason || latest?.step || '',
    done, doing, pending, conflicts, omitted: more }
}

export function boardTool(board, titleOf, capture) {
  return {
    name: 'workboard', host: 'independent',
    description: 'Personal workboard for this linked conversation. Use current to resume a referenced [[WB-…]] item. Checklists and final replies are recorded automatically. Use update for a meaningful milestone or next action, without secrets. Create, rename or change state only on explicit request. Only the user can switch, close or acknowledge an item.',
    parameters: { type: 'object', additionalProperties: false, required: ['action'], properties: {
      action: { type: 'string', enum: ['current', 'create', 'update', 'edit', 'stage'] },
      title: { type: 'string', description: 'Create/edit: 1–140 characters.' },
      note: { type: 'string', description: 'Update: verified progress, up to 1200 characters.' },
      next: { type: 'string', description: 'Create/update: next action, up to 600 characters. Omit to keep it.' },
      stage: { type: 'string', enum: ['todo', 'active', 'blocked'] },
      id: { type: 'integer', description: 'Bound item id from current, required for updates, edits and stage changes.' },
      version: { type: 'integer', description: 'Use the version from current to edit a title, next action or stage.' },
    } },
    output: { schema: { type: 'string' }, render: (_, value) => [{ type: 'text', text: value }] },
    async execute(args, exec) {
      exec.signal.throwIfAborted()
      try {
        const session = exec.agent?.session
        ensure(capture.allowed(session), 'unverifiedOrPaused')
        const row = current(board, session)
        if (args.action === 'current') return JSON.stringify(row ? handover(board, row.id) : { linked: false })
        const source = targetOf(session, titleOf(session))
        if (args.action === 'create') {
          ensure(!row, 'alreadyLinked')
          const key = board.change('create', { title: args.title, next: args.next }, { source, target: source })
          capture.adopt(session)
          return JSON.stringify(handover(board, key))
        }
        ensure(row && args.id === row.id, 'notLinked')
        ensure(['update', 'edit', 'stage'].includes(args.action) && args.stage !== 'done', 'userOnly')
        board.change(args.action, args, { source })
        return JSON.stringify(handover(board, row.id))
      } catch (error) {
        if (error instanceof BoardError) throw new Error(`Workboard: ${error.message}. Check current or use the Workboard panel.`)
        throw error
      }
    },
  }
}

export function ownerHandler(board, getSession, titleOf, health, capture) {
  return async (action, args, signal, peer) => {
    try {
      ensure(peer?.principal?.kind === 'owner', 'forbidden')
      signal.throwIfAborted()
      ensure(args && typeof args === 'object' && !Array.isArray(args))
      let value
      switch (action) {
        case 'pulse': value = { ...board.pulse(), suggestions: capture.revision(), warning: health.warning }; break
        case 'board': value = board.list(); break
        case 'day': value = board.day(args); break
        case 'steps': value = board.links(board.item(args.id).id); break
        case 'conflicts': value = conflictDetails(board.links(board.item(args.id).id)); break
        case 'history': value = board.history(args); break
        case 'reference': {
          const row = board.item(args.id)
          ensure(row.stage !== 'done', 'closed')
          // Send only the selected item's title, not other conversations' milestones.
          value = referenceText(row)
          break
        }
        case 'options': value = board.openItems(); break
        case 'linked': {
          ensure(typeof args.session === 'string')
          const link = board.binding(args.session)
          value = { item: link ? board.item(link.item) : null, via: link?.via, suggestion: capture.suggestion(args.session) }
          break
        }
        case 'review': {
          ensure(typeof args.session === 'string' && Number.isSafeInteger(args.rev))
          capture.review(args.session, args.rev, args.id, getSession(args.session))
          value = { id: args.id }
          break
        }
        case 'create': case 'link': case 'unlink': case 'update': case 'edit': case 'stage': case 'read': {
          let target = null
          if (action === 'link' || (action === 'create' && args.session !== undefined)) {
            ensure(typeof args.session === 'string' && args.session.length <= 256)
            const live = getSession(args.session)
            ensure(live, 'session')
            target = targetOf(live, titleOf(live))
          }
          const id = board.change(action, args, { target })
          if (target || action === 'unlink') capture.forget(args.session)
          value = { id }
          break
        }
        default: throw new BoardError('invalid')
      }
      return { ok: true, value }
    } catch (error) {
      if (signal.aborted) throw error
      const message = error instanceof BoardError ? error.message : 'storage'
      return { ok: false, error: { code: `workboard/${message}`, message, details: {} } }
    }
  }
}

export function apply(ctx) {
  const board = new Workboard(join(ctx.profileContext.dir, 'data', 'workboard'))
  ctx.effect(() => () => board.close(), 'workboard: local data')
  const titleOf = session => ctx.sessionTitle.get(session)?.title
  const health = { warning: null }
  const capture = makeCapture(board, titleOf, code => {
    if (health.warning !== code) ctx.logger.warn(`Workboard capture skipped: ${code}`)
    health.warning = code
  })
  ctx.on('agent/pre-step', capture.prepare, { prepend: true })
  ctx.on('session/event', capture.observe)
  ctx.tools.register(boardTool(board, titleOf, capture))
  ctx.inject(['connection', 'webServer'], scope => {
    const connection = scope.extend({ webServer: scope.get('webServer') }).get('connection')
    const handler = ownerHandler(board, sid => ctx.sessions.get(sid), titleOf, health, capture)
    scope.effect(() => connection.rpc.handle('/workboard', handler), 'workboard: owner RPC')
  })
}
