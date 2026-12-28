import assert from 'node:assert/strict'
import test from 'node:test'
import { loadHackerNews } from '../src/features/sources/hackernews'
import { isPublisherStory } from '../src/features/sources/parsers'

const base = 'https://hacker-news.firebaseio.com/v0/'
const entry = {
  type: 'story',
  title: 'New project',
  time: 1760000000,
  score: 37,
  descendants: 5,
  url: 'https://example.org/project',
}

test('Hacker News requests a bounded first page in publisher order, using only numeric IDs', async () => {
  const requests: string[] = []
  let running = 0
  let peak = 0
  const items = await loadHackerNews(
    'front',
    async (url) => {
      requests.push(url)
      if (url === base + 'topstories.json')
        return JSON.stringify([
          1,
          1,
          -1,
          0,
          1.5,
          null,
          '2',
          '../foo',
          ...Array.from({ length: 100 }, (_, i) => i + 2),
        ])
      const id = Number(url.match(/item\/(\d+)\.json$/)?.[1])
      peak = Math.max(peak, ++running)
      await new Promise((resolve) => setTimeout(resolve, id === 1 ? 12 : 1))
      running--
      return JSON.stringify({ ...entry, id })
    },
    new AbortController().signal
  )
  assert.equal(peak, 6)
  assert.deepEqual(requests, [
    base + 'topstories.json',
    ...Array.from({ length: 24 }, (_, i) => base + 'item/' + (i + 1) + '.json'),
  ])
  assert.deepEqual(
    items.map((item) => item.id),
    Array.from({ length: 24 }, (_, i) => 'hackernews:' + (i + 1))
  )
  assert.equal(items[0].url, entry.url)
  assert.equal(items[0].canonical_url, 'https://news.ycombinator.com/item?id=1')
  assert.equal(items[0].published_at, 1760000000000)
  assert.equal(items[0].points_count, 37)
  assert.equal(items[0].comments_count, 5)
})

test('unavailable stories, removed submissions and unsafe destinations do not break a list', async () => {
  const items = await loadHackerNews(
    'show',
    async (url) => {
      if (url === base + 'showstories.json') return '[1,2,3,4,5,6,7,8]'
      const id = Number(url.match(/item\/(\d+)\.json$/)?.[1])
      if (id === 1) throw new Error('Failed request')
      if (id === 2) return 'null'
      if (id === 3) return 'bad json'
      const patch = [
        { deleted: true },
        { dead: true },
        { type: 'comment' },
        { id: 999 },
        { url: 'javascript:alert(1)' },
      ][id - 4]
      return JSON.stringify({ ...entry, id, ...patch })
    },
    new AbortController().signal
  )
  assert.equal(items.length, 1)
  assert.equal(items[0].url, 'https://news.ycombinator.com/item?id=8')
  assert.equal(items[0].url, items[0].canonical_url)
})

test('an unavailable list is an error and cancellation stops new story requests', async () => {
  const controller = new AbortController()
  await assert.rejects(
    loadHackerNews('newest', async () => '{}', controller.signal),
    /story list/
  )
  await assert.rejects(
    loadHackerNews(
      'newest',
      async (url) => (url === base + 'newstories.json' ? '[7]' : 'null'),
      controller.signal
    ),
    /readable stories/
  )
  let calls = 0
  await assert.rejects(
    loadHackerNews(
      'newest',
      async () => {
        calls++
        if (calls === 1) return '[1,2,3,4,5,6,7]'
        controller.abort()
        return 'null'
      },
      controller.signal
    ),
    { name: 'AbortError' }
  )
  assert.equal(calls, 2)
})

test('built-in stories exclude direct post and campaign links by hostname', () => {
  for (const host of [
    'X.COM',
    'mobile.twitter.com',
    'www.kickstarter.com',
    'bsky.app',
    'www.threads.net.',
    'mastodon.social',
  ]) {
    assert.equal(isPublisherStory({ url: 'https://' + host + '/example' }), false)
  }
  for (const url of [
    'https://complex.com/',
    'https://example.com/kickstarter.com',
    'https://x.com.example.org/',
  ]) {
    assert.ok(isPublisherStory({ url }))
  }
})
