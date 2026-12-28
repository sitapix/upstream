import assert from 'node:assert/strict'
import test from 'node:test'

test('read lookups stay in sync with persisted history after eviction and unmarking', async (t) => {
  const ids = Array.from({ length: 5000 }, (_, i) => String(i))
  let saved = JSON.stringify({
    state: { readPostIds: [...ids, 'kickstarter:/project', 'hackaday:https://example.org/post'] },
    version: 0,
  })
  const original = Object.getOwnPropertyDescriptor(globalThis, 'window')
  Object.defineProperty(globalThis, 'window', {
    configurable: true,
    value: {
      localStorage: {
        getItem: () => saved,
        setItem: (_key: string, value: string) => {
          saved = value
        },
      },
    },
  })
  t.after(() => {
    if (original) Object.defineProperty(globalThis, 'window', original)
    else Reflect.deleteProperty(globalThis, 'window')
  })

  const { readKey, useReadPosts } = await import('../src/stores/readPosts')
  const { markAsRead, markAsUnread } = useReadPosts.getState()
  assert.ok(useReadPosts.getState().readPostIdSet.has(readKey('0')))
  markAsRead('new')
  markAsRead('new')
  const { readPostIds, readPostIdSet } = useReadPosts.getState()
  assert.equal(readPostIds.length, ids.length)
  assert.equal(readPostIds[0], readKey('1'))
  assert.equal(readPostIdSet.has(readKey('0')), false)
  assert.deepEqual(readPostIdSet, new Set(readPostIds))
  markAsUnread('new')
  assert.equal(useReadPosts.getState().readPostIdSet.has(readKey('new')), false)
  assert.deepEqual(JSON.parse(saved).state.readPostIds, ids.slice(1).map(readKey))
})
