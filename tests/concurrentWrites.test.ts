import assert from 'node:assert/strict'
import test, { type TestContext } from 'node:test'
import { useBookmarks } from '../src/stores/bookmarks'
import { useUserPreferences } from '../src/stores/preferences'
import { readKey, useReadPosts } from '../src/stores/readPosts'
import { createSharedStore } from '../src/stores/sharedStore'
import { useUiStore } from '../src/stores/ui'
import { pendingPrefix } from '../src/utils/LocalStateStorage'
import { installTestWindow } from './testWindow'

// No storage events are delivered. Grant locks manually so writes overlap
// deterministically, including when a tab closes before its callback can run.
function browser(t: TestContext) {
  const data: Record<string, string> = {}
  const localStorage = Object.assign(data, {
    getItem: (key: string) => data[key] ?? null,
    setItem(key: string, value: string) {
      data[key] = value
    },
    removeItem(key: string) {
      delete data[key]
    },
  })
  const waiting: (() => void)[] = []
  const locks = {
    request: (_name: string, save: () => void) =>
      new Promise<void>((resolve) =>
        waiting.push(() => {
          save()
          resolve()
        })
      ),
  }
  const navigator: { locks?: typeof locks } = { locks }
  installTestWindow(t, { localStorage, navigator })
  const finish = async () => {
    while (waiting.length) waiting.shift()!()
    await new Promise<void>((resolve) => setImmediate(resolve))
  }
  return { data, localStorage, waiting, finish, navigator }
}

function openTab() {
  return createSharedStore<{ count: number; increment: () => void }, number>(
    (send) => ({ count: 0, increment: () => send(1) }),
    {
      name: 'counter',
      merge: (saved, current) => ({ ...current, ...(saved as { count: number }) }),
      reduce: (state, amount) => ({ count: state.count + amount }),
    }
  )
}

test('six stale tabs keep every edit, even when one tab closes before its lock is granted', async (t) => {
  const { data, waiting, finish } = browser(t)
  const tabs = Array.from({ length: 6 }, openTab)
  for (const tab of tabs) {
    for (let i = 0; i < 15; i++) tab.getState().increment()
  }
  assert.equal(waiting.length, tabs.length)
  waiting.shift()
  assert.equal(openTab().getState().count, 90)
  await finish()
  assert.equal(JSON.parse(data.counter).state.count, 90)
  assert.equal(Object.keys(data).filter((key) => key.includes(':pending:')).length, 0)
  tabs[1].getState().increment()
  await finish()
  assert.equal(JSON.parse(data.counter).state.count, 91)
})

test('a new tab recovers the only writer closing and interrupted cleanup never doubles an edit', async (t) => {
  const { localStorage, waiting, finish } = browser(t)
  openTab().getState().increment()
  waiting.length = 0
  const remove = localStorage.removeItem
  localStorage.removeItem = () => {}
  assert.equal(openTab().getState().count, 1)
  await finish()
  localStorage.removeItem = remove
  const next = openTab()
  assert.equal(next.getState().count, 1)
  next.getState().increment()
  await finish()
  assert.equal(openTab().getState().count, 2)
})

test('edits arriving while a snapshot is written stay queued for the next writer', async (t) => {
  const { localStorage, finish } = browser(t)
  const first = openTab()
  const second = openTab()
  const save = localStorage.setItem
  localStorage.setItem = (key, value) => {
    if (key === 'counter') {
      localStorage.setItem = save
      second.getState().increment()
    }
    save(key, value)
  }
  first.getState().increment()
  await finish()
  assert.equal(openTab().getState().count, 2)
})

test('a failed snapshot save preserves the last copy and pending changes for a retry', async (t) => {
  const { data, localStorage, finish } = browser(t)
  data.counter = JSON.stringify({ state: { count: 5 }, version: 0 })
  const save = localStorage.setItem
  localStorage.setItem = (key, value) => {
    if (key === 'counter') throw new DOMException('Full', 'QuotaExceededError')
    save(key, value)
  }
  openTab().getState().increment()
  await finish()
  assert.equal(JSON.parse(data.counter).state.count, 5)
  assert.equal(useUiStore.getState().notice?.error, true)
  localStorage.setItem = save
  assert.equal(openTab().getState().count, 6)
  await finish()
  assert.equal(JSON.parse(data.counter).state.count, 6)
})

test('without Web Locks, tabs retain the individual edits and recover them on reload', (t) => {
  const { navigator } = browser(t)
  delete navigator.locks
  const a = openTab()
  const b = openTab()
  a.getState().increment()
  b.getState().increment()
  assert.equal(openTab().getState().count, 2)
})

test('bookmark removals and unread marks survive a different tab adding new entries', async (t) => {
  const { data, finish } = browser(t)
  const a = {
    title: 'A',
    url: 'https://example.com/a',
    source: 'devto',
    sourceType: 'supported',
  } as const
  const b = { ...a, title: 'B', url: 'https://example.com/b' }
  const c = { ...a, title: 'C', url: 'https://example.com/c' }
  useBookmarks.getState().unbookmarkPost(a)
  useReadPosts.getState().markAsUnread('a')
  // Another snapshot reaches disk before these edits receive the lock.
  data.bookmarks_storage = JSON.stringify({ state: { userBookmarks: [b, a] }, version: 0 })
  data.read_post_ids_storage = JSON.stringify({ state: { readPostIds: ['a', 'b'] }, version: 0 })
  useBookmarks.getState().importBookmarks([c])
  useReadPosts.getState().markAsRead('c')
  await finish()
  assert.deepEqual(JSON.parse(data.bookmarks_storage).state.userBookmarks, [b, c])
  assert.deepEqual(
    JSON.parse(data.read_post_ids_storage).state.readPostIds,
    ['b', 'c'].map(readKey)
  )
  assert.deepEqual([...useReadPosts.getState().readPostIdSet], ['b', 'c'].map(readKey))
})

test('settings, sources and drag targets merge by field and source identity', async (t) => {
  const { data, finish } = browser(t)
  const store = useUserPreferences
  const { storageKey: name, version } = store
  assert.ok(name && version)
  const state = store.getState()
  const original = state.cards
  state.updateCardOrder(1, 2)
  state.addCard('devto', 'supported')
  state.setTheme('light')
  state.setCardSettings('github', { under1k: true })
  state.followTag({ label: 'Swift', value: 'swift' })
  data[name] = JSON.stringify({
    version,
    state: {
      cards: [{ name: 'apple', type: 'supported' }, ...original],
      layout: 'grid',
      cardsSettings: { github: { dateRange: 'weekly' } },
      userSelectedTags: [{ value: 'go', label: 'Go' }],
    },
  })
  await finish()
  const merged = JSON.parse(data[name]).state
  assert.deepEqual(
    merged.cards.map((c: { name: string }) => c.name),
    ['apple', 'github', 'ai', 'hackernews', 'freecodecamp', 'devto']
  )
  assert.equal(merged.layout, 'grid')
  assert.equal(merged.theme, 'light')
  assert.deepEqual(merged.cardsSettings.github, { dateRange: 'weekly', under1k: true })
  assert.deepEqual(
    merged.userSelectedTags.map((tag: { value: string }) => tag.value),
    ['go', 'swift']
  )
})

test('a malformed queued record cannot hide a later edit', async (t) => {
  const { data, finish } = browser(t)
  data[pendingPrefix('counter') + '0'] = 'broken JSON'
  openTab().getState().increment()
  await finish()
  assert.equal(openTab().getState().count, 1)
})

test('adding the same RSS URL in two tabs keeps one source and preserves a concurrent deletion', async (t) => {
  const { data, finish } = browser(t)
  const store = useUserPreferences
  const { storageKey: name, version } = store
  assert.ok(name && version)
  const feed = {
    type: 'rss',
    value: 'rss:a',
    label: 'News',
    feedUrl: 'https://example.org/rss',
  } as const
  const old = { ...feed, value: 'rss:old', feedUrl: 'https://example.org/old' }
  const actions = store.getState()
  actions.addFeed({ ...feed, value: 'rss:b' })
  actions.deleteFeed(old.value)
  data[name] = JSON.stringify({
    version,
    state: {
      cards: [feed, old].map(({ value }, id) => ({ id, type: 'rss', name: value })),
      userCustomCards: [feed, old],
    },
  })
  await finish()
  const result = JSON.parse(data[name]).state
  assert.deepEqual(result.userCustomCards, [feed])
  assert.deepEqual(result.cards, [{ name: 'rss:a', id: 0, type: 'rss' }])
})

test('a delayed settings upgrade cannot replace changes committed by another tab', async (t) => {
  const { data, finish } = browser(t)
  const store = useUserPreferences
  const { storageKey: name, version } = store
  assert.ok(name && version)
  data[name] = JSON.stringify({ version: version - 1, state: { theme: 'dark' } })
  store.rehydrate()
  data[name] = JSON.stringify({ version, state: { theme: 'light', maxVisibleCards: 3 } })
  store.getState().setLayout('grid')
  await finish()
  const result = JSON.parse(data[name]).state
  assert.equal(result.theme, 'light')
  assert.equal(result.maxVisibleCards, 3)
  assert.equal(result.layout, 'grid')
})

test('a blocked edit is retried alongside new changes without replacing another tab’s save', async (t) => {
  const { data, localStorage, finish } = browser(t)
  const save = localStorage.setItem
  localStorage.setItem = () => {
    throw new DOMException('Full', 'QuotaExceededError')
  }
  const first = openTab()
  first.getState().increment()
  assert.equal(first.getState().count, 1)
  assert.equal(useUiStore.getState().notice?.error, true)
  localStorage.setItem = save
  const second = openTab()
  second.getState().increment()
  await finish()
  first.getState().increment()
  await finish()
  assert.equal(JSON.parse(data.counter).state.count, 3)
})

test('read history upgrades old snapshots and interrupted edits once, retaining no article URLs', async (t) => {
  const { data, finish, waiting } = browser(t)
  const name = useReadPosts.storageKey
  const saved = 'devto:https://example.org/a?query=private'
  const old = 'github:https://example.org/b'
  const added = 'rss:https://example.org/c'
  const applied = pendingPrefix(name, 1) + '1:applied'
  data[name] = JSON.stringify({
    state: { readPostIds: [saved, old] },
    version: 1,
    applied: [applied],
  })
  data[applied] = JSON.stringify({ id: saved, read: false })
  data[pendingPrefix(name, 0) + '2:a'] = JSON.stringify({ id: old, read: false })
  data[pendingPrefix(name, 1) + '3:b'] = JSON.stringify({ id: added, read: true })
  data[pendingPrefix(name, 1) + '4:c'] = JSON.stringify({
    id: 'reddit:https://example.org',
    read: true,
  })
  useReadPosts.rehydrate()
  assert.deepEqual(useReadPosts.getState().readPostIds, [saved, added].map(readKey))
  assert.equal(waiting.length, 1)
  await finish()
  assert.equal(JSON.parse(data[name]).version, 2)
  assert.ok(!JSON.stringify(data).includes('example.org'))
  assert.equal(Object.keys(data).filter((key) => key.includes(':pending:')).length, 0)
  useReadPosts.rehydrate()
  assert.deepEqual(useReadPosts.getState().readPostIds, [saved, added].map(readKey))
  useReadPosts.getState().clearHistory()
  useReadPosts.getState().markAsRead(old)
  assert.ok(!JSON.stringify(data).includes('example.org'))
  await finish()
  assert.deepEqual(JSON.parse(data[name]).state.readPostIds, [readKey(old)])
})

test('closing the first tab with only an old pending read still migrates that story', async (t) => {
  const { data, finish } = browser(t)
  const name = useReadPosts.storageKey
  const id = 'devto:https://example.org/a'
  data[pendingPrefix(name, 1) + '1:closed'] = JSON.stringify({ id, read: true })
  useReadPosts.rehydrate()
  await finish()
  assert.deepEqual(JSON.parse(data[name]).state.readPostIds, [readKey(id)])
  assert.equal(JSON.stringify(data).includes('example.org'), false)
})

test('a pending 2.3.1 setup and later edits cannot restore a retired publisher', async (t) => {
  const { data, finish } = browser(t)
  const name = useUserPreferences.storageKey
  data[name] = JSON.stringify({ version: 6, state: { cards: [], theme: 'dark' } })
  const edits = [
    {
      type: 'onboard',
      value: 'backend',
      tags: [],
      cards: [
        { name: 'datadog', type: 'supported', id: 0 },
        { name: 'github', type: 'supported', id: 1 },
      ],
    },
    { type: 'add', kind: 'supported', name: 'logrocket' },
    { type: 'settings', card: 'lobsters', settings: { sortBy: 'ranking' } },
    { type: 'preference', patch: { theme: 'light' } },
  ]
  edits.forEach((edit, i) => {
    data[pendingPrefix(name, 6) + i + ':edit'] = JSON.stringify(edit)
  })
  useUserPreferences.rehydrate()
  await finish()
  const updated = JSON.parse(data[name])
  assert.equal(updated.version, useUserPreferences.version)
  assert.deepEqual(updated.state.cards, [{ id: 0, name: 'github', type: 'supported' }])
  assert.equal(updated.state.theme, 'light')
  assert.doesNotMatch(JSON.stringify(data), /datadog|logrocket|lobsters/)
})

test('upgrading 2.3.2 retires Krebs from saved sources, draft choices and pending edits', async (t) => {
  const { data, finish } = browser(t)
  const name = useUserPreferences.storageKey
  const sources = ['krebs', 'schneier']
  data[name] = JSON.stringify({
    version: 7,
    state: {
      cards: sources.map((name, id) => ({ name, id, type: 'supported' })),
      cardsSettings: { krebs: { sortBy: 'ranking' } },
      setupDraft: { focus: 'security', picks: { security: { sources, topics: ['privacy'] } } },
    },
  })
  data[pendingPrefix(name, 7) + '1:closed'] = JSON.stringify({
    type: 'add',
    kind: 'supported',
    name: 'krebs',
  })
  useUserPreferences.rehydrate()
  await finish()
  const updated = JSON.parse(data[name])
  assert.equal(updated.version, useUserPreferences.version)
  assert.deepEqual(updated.state.cards, [{ name: 'schneier', type: 'supported', id: 0 }])
  assert.deepEqual(updated.state.setupDraft.picks.security, {
    sources: ['schneier'],
    topics: ['privacy'],
  })
  assert.doesNotMatch(JSON.stringify(data), /krebs/)
})
