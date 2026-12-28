import assert from 'node:assert/strict'
import test, { type TestContext } from 'node:test'
import { dehydrate, QueryClient } from '@tanstack/react-query'
import { persistFeedCache } from '../src/lib/feedCache'
import { useBookmarks } from '../src/stores/bookmarks'
import { useUserPreferences } from '../src/stores/preferences'
import { readKey, useReadPosts } from '../src/stores/readPosts'
import { restorePreferences } from '../src/stores/restorePreferences'
import { showToast, useUiStore } from '../src/stores/ui'
import localStateStore, { FEED_CACHE_KEY, syncLocalStores } from '../src/utils/LocalStateStorage'
import { installTestWindow } from './testWindow'

function browserStorage(t: TestContext) {
  const saved = new Map<string, string>()
  const localStorage = {
    getItem: (key: string) => saved.get(key) ?? null,
    setItem(key: string, value: string) {
      saved.set(key, value)
    },
    removeItem(key: string) {
      saved.delete(key)
    },
  }
  const tab = Object.assign(new EventTarget(), { localStorage })
  installTestWindow(t, tab)
  const fromOtherTab = (key: string, state: unknown, version = 0) => {
    saved.set(key, JSON.stringify({ version, state }))
    tab.dispatchEvent(Object.assign(new Event('storage'), { storageArea: localStorage, key }))
  }
  return { saved, localStorage, fromOtherTab }
}

test('upgrading a saved dashboard rewrites only supported preferences on first load', (t) => {
  const { saved } = browserStorage(t)
  const { storageKey: name, version } = useUserPreferences
  assert.ok(name)
  const state = { theme: 'light', layout: 'grid', cards: [], onboardingCompleted: true }
  saved.set(name, JSON.stringify({ version: 4, state: { ...state, obsoleteSetting: true } }))
  useUserPreferences.rehydrate()

  const upgraded = JSON.parse(saved.get(name)!)
  assert.equal(upgraded.version, version)
  assert.ok(!Object.hasOwn(upgraded.state, 'obsoleteSetting'))
  for (const [key, value] of Object.entries(state)) assert.deepEqual(upgraded.state[key], value)
})

test('live preference updates sync without repeatedly migrating another release’s data', (t) => {
  const { saved, fromOtherTab } = browserStorage(t)
  const { storageKey: name, version } = useUserPreferences
  assert.ok(name && version)
  const stop = syncLocalStores(useUserPreferences)
  fromOtherTab(name, { theme: 'light' }, version)
  assert.equal(useUserPreferences.getState().theme, 'light')
  fromOtherTab(name, { theme: 'dark' }, version - 1)
  stop()
  assert.equal(JSON.parse(saved.get(name)!).version, version - 1)
  assert.equal(useUserPreferences.getState().theme, 'light')
})

test('partial preferences keep valid selections and cannot overwrite actions or crash the dashboard', () => {
  const initial = useUserPreferences.initialState
  const rss = { label: 'News', value: 'rss:1', type: 'rss', feedUrl: 'https://example.org/news' }
  const settings = restorePreferences(
    {
      theme: 'light',
      onboardingCompleted: true,
      userSelectedTags: [null, 'gone', { label: 'Go', value: 'go' }],
      activeUserTag: 'gone',
      maxVisibleCards: 0,
      userCustomCards: [null, { ...rss, icon: {}, link: 42, component: 'bad-component' }, rss],
      cards: [
        null,
        { name: 'github' },
        { name: 'github' },
        { name: 'missing', type: 'rss' },
        { name: 'rss:1', type: 'rss' },
      ],
      cardsSettings: {
        github: { dateRange: 'weekly', under1k: 'false', language: {} },
        hackernews: { projectsOnly: false, hnView: 'rising' },
        devto: null,
      },
      setTheme: null,
    },
    initial
  )
  assert.equal(settings.theme, 'light')
  assert.equal(settings.onboardingCompleted, true)
  assert.equal(settings.maxVisibleCards, initial.maxVisibleCards)
  assert.equal(settings.activeUserTag, null)
  assert.deepEqual(settings.userSelectedTags, [{ label: 'Go', value: 'go' }])
  assert.deepEqual(settings.cards, [
    { id: 0, name: 'github', type: 'supported' },
    { id: 1, name: 'rss:1', type: 'rss' },
  ])
  assert.deepEqual(settings.userCustomCards, [rss])
  assert.deepEqual(settings.cardsSettings, {
    github: { dateRange: 'weekly' },
    hackernews: { projectsOnly: false, hnView: 'rising' },
  })
  assert.equal(settings.setTheme, initial.setTheme)
  assert.deepEqual(restorePreferences({ cards: null, cardsSettings: null }, initial), initial)
  assert.deepEqual(restorePreferences({ cards: [] }, initial).cards, [])
})

test('bookmarks from another tab survive the next save, import and removal', (t) => {
  const { fromOtherTab, saved } = browserStorage(t)
  const stop = syncLocalStores(useBookmarks, useReadPosts)
  const a = {
    title: 'A',
    url: 'https://example.com/a',
    source: 'devto',
    sourceType: 'supported',
  } as const
  const b = { ...a, title: 'B', url: 'https://example.com/' }
  const key = 'bookmarks_storage'
  fromOtherTab(key, { userBookmarks: [null, a, a] })
  const { bookmarkPost, importBookmarks, unbookmarkPost } = useBookmarks.getState()
  bookmarkPost(a)
  bookmarkPost(b)
  assert.equal(importBookmarks([a, b]), 0)
  assert.deepEqual(JSON.parse(saved.get(key)!).state.userBookmarks, [b, a])
  fromOtherTab(key, { userBookmarks: [b] })
  assert.equal(importBookmarks([a, b]), 1)
  unbookmarkPost({ ...b, url: 'https://EXAMPLE.com' })
  assert.deepEqual(JSON.parse(saved.get(key)!).state.userBookmarks, [a])
  stop()
})

test('a tab sees the new read lookup in the same notification as the IDs', (t) => {
  const { fromOtherTab, saved } = browserStorage(t)
  const stop = syncLocalStores(useReadPosts)
  const notified: string[][] = []
  t.after(useReadPosts.subscribe((state) => notified.push([...state.readPostIdSet])))
  const key = 'read_post_ids_storage'
  fromOtherTab(
    key,
    { readPostIds: [null, 'malformed', readKey('a'), readKey('a')] },
    useReadPosts.version
  )
  assert.deepEqual(notified, [[readKey('a')]])
  useReadPosts.getState().markAsRead('b')
  assert.deepEqual(JSON.parse(saved.get(key)!).state.readPostIds, ['a', 'b'].map(readKey))
  stop()
  fromOtherTab(key, { readPostIds: [] }, useReadPosts.version)
  assert.equal(notified.length, 2)
})

test('upgrading discards the old cache and profile queue without clearing other stores', (t) => {
  const { saved, localStorage } = browserStorage(t)
  const keys = [
    'social-threads-profiles',
    'social-threads-profiles:pending:1:123',
    'bookmarks_storage',
    'preferences_storage',
  ]
  for (const key of keys) {
    localStorage.setItem(key, 'data')
    Object.defineProperty(localStorage, key, { enumerable: true, value: 'data' })
  }
  saved.set(FEED_CACHE_KEY, JSON.stringify({ buster: 'direct-feeds-v2', timestamp: Date.now() }))
  persistFeedCache(new QueryClient())
  assert.deepEqual([...saved.keys()], ['bookmarks_storage', 'preferences_storage'])
})

test('feed cache accepts existing snapshots for one day and discards unusable data', (t) => {
  const { saved } = browserStorage(t)
  const client = new QueryClient()
  const key = ['direct', 'apple']
  client.setQueryData(key, ['cached'])
  const snapshot = {
    timestamp: Date.now(),
    buster: 'direct-feeds-v3',
    clientState: dehydrate(client),
  }
  function restore(raw: string) {
    saved.set(FEED_CACHE_KEY, raw)
    const tab = new QueryClient()
    persistFeedCache(tab)
    return tab.getQueryData(key)
  }
  assert.deepEqual(restore(JSON.stringify(snapshot)), ['cached'])
  for (const raw of [
    'broken',
    JSON.stringify({ ...snapshot, buster: 'old' }),
    JSON.stringify({ ...snapshot, timestamp: Date.now() - 86_400_001 }),
  ]) {
    assert.equal(restore(raw), undefined)
    assert.equal(saved.has(FEED_CACHE_KEY), false)
  }
})

test('feed writes coalesce, preserve the latest results, and tolerate full storage', (t) => {
  const { saved, localStorage } = browserStorage(t)
  t.mock.timers.enable({ apis: ['Date', 'setTimeout'], now: Date.now() })
  const client = new QueryClient()
  const key = ['direct', 'apple']
  persistFeedCache(client)
  client.setQueryData(key, 'initial')
  t.mock.timers.tick(0)
  const first = saved.get(FEED_CACHE_KEY)
  assert.ok(first)
  client.setQueryData(key, 'intermediate')
  client.setQueryData(key, 'latest')
  t.mock.timers.tick(999)
  assert.equal(saved.get(FEED_CACHE_KEY), first)
  t.mock.timers.tick(1)
  const previous = saved.get(FEED_CACHE_KEY)!
  assert.equal(JSON.parse(previous).clientState.queries[0].state.data, 'latest')
  localStorage.setItem = () => {
    throw new DOMException('Full', 'QuotaExceededError')
  }
  client.setQueryData(key, 'memory only')
  t.mock.timers.tick(1000)
  assert.equal(client.getQueryData(key), 'memory only')
  assert.equal(saved.get(FEED_CACHE_KEY), previous)
  assert.equal(useUiStore.getState().notice, null)
})

test('storage pressure evicts only feed data before retrying user changes', (t) => {
  const { saved, localStorage } = browserStorage(t)
  saved.set(FEED_CACHE_KEY, 'cache')
  saved.set('bookmarks_storage', 'saved')
  localStorage.setItem = (key, value) => {
    if (saved.has(FEED_CACHE_KEY)) throw new DOMException('Full', 'QuotaExceededError')
    saved.set(key, value)
  }
  localStateStore.setItem('preferences_storage', 'new')
  assert.deepEqual(Object.fromEntries(saved), {
    bookmarks_storage: 'saved',
    preferences_storage: 'new',
  })
  assert.equal(useUiStore.getState().notice, null)
})

test('a blocked save leaves the last good copy intact and reports the failure', (t) => {
  const { saved, localStorage } = browserStorage(t)
  saved.set('bookmarks_storage', 'previous')
  saved.set(FEED_CACHE_KEY, 'cache')
  localStorage.setItem = () => {
    throw new DOMException('Unavailable', 'SecurityError')
  }
  const added = useBookmarks
    .getState()
    .importBookmarks([{ title: 'A', url: 'https://example.com/a' }])
  assert.equal(added, 1)
  showToast('Imported 1 bookmark')
  assert.equal(useUiStore.getState().notice?.error, true)
  assert.equal(saved.get('bookmarks_storage'), 'previous')
  assert.equal(saved.get(FEED_CACHE_KEY), 'cache')
})

test('a successful retry replaces a previous import error immediately', async (t) => {
  t.after(() => useUiStore.setState({ notice: null }))
  showToast('Could not import this bookmarks file', 'error')
  await Promise.resolve()
  showToast('Imported 1 bookmark')
  assert.deepEqual(useUiStore.getState().notice, { message: 'Imported 1 bookmark', error: false })
})

test('a failed refresh does not discard a cached result or persist its error', async (t) => {
  const { saved } = browserStorage(t)
  const now = Date.now()
  t.mock.timers.enable({ apis: ['Date', 'setTimeout'], now })
  const client = new QueryClient()
  const queryKey = ['direct', 'hackernews']
  const stories = [{ id: 'cached' }]
  persistFeedCache(client)
  client.setQueryData(queryKey, stories)
  t.mock.timers.tick(0)
  await assert.rejects(
    client.fetchQuery({
      queryKey,
      queryFn: async () => {
        throw new Error('Unavailable')
      },
      retry: false,
    })
  )
  client.setQueryData(['direct', 'other'], ['another story'])
  t.mock.timers.tick(1000)
  assert.equal(client.getQueryState(queryKey)?.status, 'error')
  const restored = new QueryClient()
  persistFeedCache(restored)
  assert.deepEqual(restored.getQueryData(queryKey), stories)
  assert.equal(restored.getQueryState(queryKey)?.status, 'success')
  assert.equal(restored.getQueryState(queryKey)?.dataUpdatedAt, now)
  assert.ok(!saved.get(FEED_CACHE_KEY)?.includes('Unavailable'))
})

test('fresh entries cannot extend a different feed past 24 hours', (t) => {
  const { saved } = browserStorage(t)
  const client = new QueryClient()
  const old = ['direct', 'old']
  const fresh = ['direct', 'new']
  client.setQueryData(old, ['expired'], { updatedAt: Date.now() - 86_400_001 })
  client.setQueryData(fresh, ['current'])
  saved.set(
    FEED_CACHE_KEY,
    JSON.stringify({
      buster: 'direct-feeds-v3',
      timestamp: Date.now(),
      clientState: dehydrate(client),
    })
  )
  const restored = new QueryClient()
  persistFeedCache(restored)
  assert.equal(restored.getQueryData(old), undefined)
  assert.deepEqual(restored.getQueryData(fresh), ['current'])
  assert.ok(!saved.get(FEED_CACHE_KEY)?.includes('expired'))
})

test('cache migration removes only retired publisher queries, including filtered variants', (t) => {
  const { saved } = browserStorage(t)
  const previous = new QueryClient()
  for (const id of ['datadog', 'logrocket', 'lobsters', 'krebs', 'devto']) {
    previous.setQueryData(['direct', id, 'go'], [id])
  }
  previous.setQueryData(['direct', 'rss', 'https://example.org/feed'], ['personal'])
  saved.set(
    FEED_CACHE_KEY,
    JSON.stringify({
      timestamp: Date.now(),
      buster: 'direct-feeds-v3',
      clientState: dehydrate(previous),
    })
  )
  const current = new QueryClient()
  persistFeedCache(current)
  assert.deepEqual(
    current
      .getQueryCache()
      .getAll()
      .map((q) => q.state.data),
    [['devto'], ['personal']]
  )
  assert.doesNotMatch(saved.get(FEED_CACHE_KEY)!, /datadog|logrocket|lobsters|krebs/)
})
