import assert from 'node:assert/strict'
import test from 'node:test'
import { dashboardSnapshot, storyArrivals } from '../src/features/feed/api/arrivals'
import type { FeedSource } from '../src/features/feed/api/merge'
import { article } from '../src/features/sources/parsers'
import { readKey } from '../src/stores/readPosts'
import { MAX_VISIT_SCOPES, mergeVisits } from '../src/stores/visits'

const dev = { value: 'devto', label: 'DEV.to', type: 'supported' } as const
const rss = { value: 'custom-1', label: 'Example', type: 'rss' } as const
const story = (id: string) => article('devto', 'https://example.org/' + id, id)
const a = story('a')
const b = story('b')
const c = story('c')
const source = (dataUpdatedAt: number, data = [a, b], topic = 'programming'): FeedSource => ({
  scope: ['devto', topic],
  dataUpdatedAt,
  data,
  isLoading: false,
})
const feed = (data: FeedSource) => new Map<string, FeedSource>([[dev.value, data]])
const history = storyArrivals([dev], feed(source(1)), []).initialize

test('first load and changes to topic, rank or score do not announce old stories', () => {
  assert.deepEqual(history, [
    {
      scope: readKey('["devto","programming"]'),
      updatedAt: 1,
      ids: [readKey(a.id), readKey(b.id)],
    },
  ])
  const reordered = storyArrivals([dev], feed(source(2, [b, { ...a, points_count: 5 }])), history)
  assert.deepEqual(reordered.items, [])
  assert.equal(reordered.held.size, 0)
  const filtered = storyArrivals([dev], feed(source(2, [c], 'python')), history)
  assert.deepEqual(filtered.items, [])
  assert.equal(filtered.initialize.length, 1)
  for (const incomplete of [{ error: 'offline' }, { isLoading: true }, { dataUpdatedAt: 0 }]) {
    const result = storyArrivals([dev], feed({ ...source(3, [c]), ...incomplete }), [])
    assert.deepEqual(result.initialize, [])
    assert.deepEqual(result.pending, [])
  }
})

test('refresh holds the displayed rows until review, including rolled-off stories and failed retries', () => {
  const before = dashboardSnapshot([dev], feed(source(1)), history, null)
  const fresh = feed(source(2, [c, a]))
  const update = dashboardSnapshot([dev], fresh, history, before.snapshot)
  assert.deepEqual(update.arrivals.items, [c])
  assert.deepEqual(update.sources.get('devto')?.data, [a, b])
  const otherTab = dashboardSnapshot([dev], fresh, history, null)
  assert.deepEqual(otherTab.sources.get('devto')?.data, [a])
  for (const partial of [source(0, [c, a]), { ...source(3, []), error: 'offline' }]) {
    const pending = dashboardSnapshot([dev], feed(partial), history, update.snapshot)
    assert.deepEqual(pending.arrivals.items, [c])
    assert.deepEqual(pending.sources.get('devto')?.data, [a, b])
  }
  const seen = mergeVisits(history, update.arrivals.pending)
  const opened = dashboardSnapshot([dev], fresh, seen, update.snapshot)
  assert.deepEqual(opened.arrivals.items, [])
  assert.deepEqual(opened.sources.get('devto')?.data, [c, a])
  assert.deepEqual(mergeVisits(seen, history), seen)
  assert.deepEqual(storyArrivals([dev], feed(source(1)), seen).items, [])
})

test('the review counts duplicate links once and keeps custom feed attribution', () => {
  const selected = [dev, rss]
  const sources = feed(source(1))
  const scope = ['rss', 'https://example.org/feed']
  sources.set(rss.value, { scope, dataUpdatedAt: 1, isLoading: false, data: [] })
  const first = storyArrivals(selected, sources, []).initialize
  sources.set(dev.value, source(2, [c, b]))
  sources.set(rss.value, { scope, dataUpdatedAt: 2, isLoading: false, data: [c, story('d')] })
  const update = storyArrivals(selected, sources, first)
  assert.equal(update.pending.length, 2)
  assert.deepEqual(
    update.items.map((item) => item.title),
    ['c', 'd']
  )
  assert.equal(update.items[1].source, rss.value)
  assert.equal(update.items[1].rssLabel, rss.label)
  assert.deepEqual(storyArrivals(selected, sources, mergeVisits(first, update.pending)).items, [])
})

test('visit history is bounded and expired cache entries cannot repeatedly trigger initialization', () => {
  const visits = Array.from({ length: MAX_VISIT_SCOPES + 2 }, (_, i) => ({
    scope: readKey('scope-' + i),
    updatedAt: i + 1,
    ids: [readKey('id')],
  }))
  const recent = mergeVisits([], visits)
  assert.equal(recent.length, MAX_VISIT_SCOPES)
  assert.deepEqual(recent[0], visits.at(-1))
  assert.deepEqual(storyArrivals([dev], feed(source(3)), recent).initialize, [])
  assert.deepEqual(mergeVisits([], [{ ...visits[0], ids: [a.url] }]), [])
})
