import assert from 'node:assert/strict'
import test, { type TestContext } from 'node:test'
import { useBookmarks } from '../src/stores/bookmarks'
import { useUserPreferences } from '../src/stores/preferences'
import { useReadPosts } from '../src/stores/readPosts'
import { showToast, useUiStore } from '../src/stores/ui'
import localStateStore, { FEED_CACHE_KEY, syncLocalStores } from '../src/utils/LocalStateStorage'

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
  const original = Object.getOwnPropertyDescriptor(globalThis, 'window')
  Object.defineProperty(globalThis, 'window', { configurable: true, value: tab })
  t.after(() => {
    if (original) Object.defineProperty(globalThis, 'window', original)
    else Reflect.deleteProperty(globalThis, 'window')
    useBookmarks.setState(useBookmarks.getInitialState(), true)
    useUserPreferences.setState(useUserPreferences.getInitialState(), true)
    useReadPosts.setState(useReadPosts.getInitialState(), true)
    useUiStore.setState({ notice: null })
  })
  const fromOtherTab = (key: string, state: unknown, version = 0) => {
    saved.set(key, JSON.stringify({ version, state }))
    tab.dispatchEvent(Object.assign(new Event('storage'), { storageArea: localStorage, key }))
  }
  return { saved, localStorage, fromOtherTab }
}

test('upgrading a saved dashboard rewrites only supported preferences on first load', async (t) => {
  const { saved } = browserStorage(t)
  const { name, version } = useUserPreferences.persist.getOptions()
  assert.ok(name)
  const state = { theme: 'light', layout: 'grid', cards: [], onboardingCompleted: true }
  saved.set(name, JSON.stringify({ version: 4, state: { ...state, obsoleteSetting: true } }))
  await useUserPreferences.persist.rehydrate()

  const upgraded = JSON.parse(saved.get(name)!)
  assert.equal(upgraded.version, version)
  assert.ok(!Object.hasOwn(upgraded.state, 'obsoleteSetting'))
  for (const [key, value] of Object.entries(state)) assert.deepEqual(upgraded.state[key], value)
})

test('live preference updates sync without repeatedly migrating another release’s data', (t) => {
  const { saved, fromOtherTab } = browserStorage(t)
  const { name, version } = useUserPreferences.persist.getOptions()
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
  const merge = useUserPreferences.persist.getOptions().merge!
  const initial = useUserPreferences.getInitialState()
  const rss = { label: 'News', value: 'rss:1', type: 'rss', feedUrl: 'https://example.org/news' }
  const settings = merge(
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
  assert.deepEqual(merge({ cards: null, cardsSettings: null }, initial), initial)
  assert.deepEqual(merge({ cards: [] }, initial).cards, [])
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
  fromOtherTab(key, { readPostIds: [null, 'a', 'a'] })
  assert.deepEqual(notified, [['a']])
  useReadPosts.getState().markAsRead('b')
  assert.deepEqual(JSON.parse(saved.get(key)!).state.readPostIds, ['a', 'b'])
  stop()
  fromOtherTab(key, { readPostIds: [] })
  assert.equal(notified.length, 2)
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
