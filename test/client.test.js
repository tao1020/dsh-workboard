import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { runInNewContext } from 'node:vm'

test('client registers panel and composer slots and resolves @ references via owner RPC', async () => {
  let client, source
  const window = { __ModuleLoader__: { load(def) {
    assert.equal(def.id, 'dsh-workboard')
    client = def.factory(name => { assert.equal(name, 'react'); return {} })
  } } }
  runInNewContext(readFileSync(new URL('../client.js', import.meta.url), 'utf8'), { window, AbortSignal })
  const slots = new Map()
  const calls = []
  client.apply({
    effect: fn => fn(),
    locale: { register() {}, bind: () => key => key },
    slots: {
      inject: (_, fn) => fn(),
      register: (slot, component) => { assert.equal(typeof component, 'function'); slots.set(slot.name, slot) },
    },
    inject: (deps, fn) => {
      assert.deepEqual([...deps], ['inputTriggers'])
      fn({ effect: f => f(), inputTriggers: { registerSource: value => { source = value } } })
    },
    connection: { rpc: { call(path, endpoint, args, signal) {
      assert.equal(path, '/workboard')
      signal.throwIfAborted()
      calls.push([endpoint, args.id])
      return { ok: true, value: endpoint === 'options' ? [{ id: 7, title: 'Example', stage: 'todo' }] : '[[WB-7]] Example' }
    } } },
  })
  assert.equal(slots.get('main').key, slots.get('sidebar.panellist').id)
  assert.ok(slots.has('conversation.input.left') && slots.has('conversation.composer.dock'))
  const signal = new AbortController().signal
  const [candidate] = await source.candidates(null, { query: 'wb-7', signal })
  const { insert } = source.onPick({ candidate })
  assert.equal(insert.clipboardText, '[[WB-7]]')
  assert.equal(await source.codec.serialize(insert.ref, signal), '[[WB-7]] Example')
  await assert.rejects(source.codec.serialize(insert.ref, AbortSignal.abort()), { name: 'AbortError' })
  assert.deepEqual(calls, [['options', undefined], ['reference', 7]])
})
