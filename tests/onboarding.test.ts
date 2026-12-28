import assert from 'node:assert/strict'
import test from 'node:test'
import { topics } from '../src/config/topics'
import { createPresets, presetChoices, selectedOptions } from '../src/features/onboarding/presets'
import { selectedSites } from '../src/features/sources/access'
import { feeds } from '../src/features/sources/endpoints'
import { useUserPreferences } from '../src/stores/preferences'
import { restorePreferences } from '../src/stores/restorePreferences'
import { useUiStore } from '../src/stores/ui'

const catalog = [
  ...Object.keys(feeds),
  'github',
  'hackernews',
  'devto',
  'medium',
  'conferences',
  'ai',
  'new-source',
].map((value) => ({ value, label: value, type: 'supported' as const }))

const presets = createPresets(catalog)

test('Custom and Everything show the catalog with opposite defaults', () => {
  const [custom, everything] = presets.slice(-2)
  assert.equal(custom.title, 'Custom')
  assert.deepEqual(presetChoices(custom), { sources: [], topics: [] })
  assert.equal(everything.title, 'Everything')
  assert.deepEqual(custom.sources, everything.sources)
  const { sources } = presetChoices(everything)
  assert.deepEqual(sources.slice(0, 5), presetChoices(presets[0]).sources)
  assert.deepEqual(sources.sort(), catalog.map((source) => source.value).sort())
  assert.deepEqual(everything.tags, topics)
  assert.equal(everything.language, undefined)
  assert.deepEqual(
    selectedOptions(catalog, ['devto', 'absent', 'devto', 'github']).map((source) => source.value),
    ['devto', 'github']
  )
})

test('each focus offers distinct feeds and relevant topics with a permission-free General preset', () => {
  const focused = presets.slice(0, -2)
  const sources = focused.map((preset) => presetChoices(preset).sources)
  assert.equal(new Set(sources.map((list) => list.toSorted().join(','))).size, 8)
  assert.ok(sources.every((list) => new Set(list).size === 5))
  assert.equal(presets[0].title, 'General')
  assert.equal(presets[0].language, undefined)
  assert.deepEqual(selectedSites(presets[0].sources), [])
  assert.ok(sources[1].includes('thisweekinreact'))
  assert.ok(['cloudflare', 'freecodecamp'].every((name) => sources[2].includes(name)))
  assert.ok(['apple', 'androidweekly'].every((name) => sources[3].includes(name)))
  assert.ok(['docker', 'weeklytf', 'sentry'].every((name) => sources[4].includes(name)))
  assert.ok(['duckdb', 'hackernews'].every((name) => sources[5].includes(name)))
  assert.ok(presetChoices(presets[5]).topics.includes('sql'))
  assert.ok(['schneier', 'freecodecamp'].every((name) => sources[6].includes(name)))
  assert.deepEqual(selectedSites(presets[6].sources), [
    'https://www.schneier.com/*',
    'https://blog.cloudflare.com/*',
  ])
  assert.ok(sources[7].includes('openai'))
  for (const preset of focused.slice(1)) assert.equal(preset.language, preset.tags[0].value)
})

test('draft choices survive rehydration and cannot overwrite a completed dashboard', (t) => {
  const store = useUserPreferences
  t.after(() => store.setState(store.initialState))
  const draft = {
    focus: 'custom',
    picks: {
      custom: { sources: ['github'], topics: ['rust'] },
      fullstack: { sources: [], topics: [] },
    },
  }
  store.getState().saveSetupDraft(draft)
  const saved = JSON.parse(JSON.stringify(store.getState()))
  assert.deepEqual(restorePreferences(saved, store.initialState).setupDraft, draft)
  saved.setupDraft.picks.invalid = { sources: 123 }
  assert.deepEqual(restorePreferences(saved, store.initialState).setupDraft, draft)
  store.getState().completeOnboarding(presets[0], [{ id: 0, type: 'supported', name: 'devto' }])
  store.getState().saveSetupDraft(draft)
  assert.equal(store.getState().setupDraft, null)
})

test('switching a preset keeps active custom feeds, preferences and sort choices and respects excluded topics', (t) => {
  const store = useUserPreferences
  t.after(() => store.setState(store.initialState))
  const feed = {
    value: 'custom-feed',
    label: 'My feed',
    type: 'rss' as const,
    feedUrl: 'https://example.org/feed',
  }
  const prefs = store.getState()
  prefs.addFeed(feed)
  prefs.setTheme('light')
  prefs.setCardSettings('devto', { language: 'mobile', sortBy: 'comments_count' })
  const frontend = presets[1]
  prefs.completeOnboarding({ ...frontend, tags: frontend.tags.slice(1) }, [
    { id: 0, name: 'devto', type: 'supported' },
  ])
  const state = store.getState()
  assert.deepEqual(state.cards, [
    { id: 0, name: 'devto', type: 'supported' },
    { id: 1, name: feed.value, type: 'rss' },
  ])
  assert.deepEqual(state.userCustomCards, [feed])
  assert.equal(state.theme, 'light')
  assert.deepEqual(state.cardsSettings.devto, { sortBy: 'comments_count' })
})

test('undo puts a source back in its original position without losing other edits or duplicating it', (t) => {
  const store = useUserPreferences
  t.after(() => {
    store.setState(store.initialState)
    useUiStore.setState({ notice: null })
  })
  const prefs = store.getState()
  prefs.removeCard('hackernews', 'Hacker News')
  const undo = useUiStore.getState().notice?.undo
  assert.ok(undo)
  prefs.addCard('devto', 'supported')
  undo()
  undo()
  assert.deepEqual(store.getState().cards, [
    ...prefs.cards,
    { id: prefs.cards.length, name: 'devto', type: 'supported' },
  ])
  prefs.addFeed({
    value: 'example',
    label: 'Example',
    feedUrl: 'https://example.org/rss',
    type: 'rss',
  })
  prefs.removeCard('example', 'Example')
  prefs.deleteFeed('example')
  useUiStore.getState().notice?.undo?.()
  assert.ok(!store.getState().cards.some((card) => card.name === 'example'))
})

test('bulk topic changes use one update, keep unrelated settings and clear stale filters', (t) => {
  const store = useUserPreferences
  const prefs = store.getState()
  prefs.updateTopics(topics, true)
  prefs.setActiveUserTag('python')
  prefs.setCardSettings('devto', { language: 'python', sortBy: 'published_at' })
  prefs.setCardSettings('github', { language: 'myLangs' })
  prefs.setCardSettings('freecodecamp', { language: 'swift' })
  let changes = 0
  const stop = store.subscribe(() => changes++)
  t.after(() => {
    stop()
    store.setState(store.initialState)
  })
  prefs.updateTopics(
    topics.filter((tag) => tag.value === 'python'),
    false
  )
  assert.equal(store.getState().activeUserTag, null)
  assert.equal(store.getState().cardsSettings.freecodecamp.language, 'swift')
  assert.equal(store.getState().userSelectedTags.length, topics.length - 1)
  prefs.updateTopics(topics, false)
  assert.deepEqual(store.getState().userSelectedTags, [])
  assert.deepEqual(store.getState().cardsSettings, { devto: { sortBy: 'published_at' } })
  assert.equal(changes, 2)
})

test('opening a dashboard applies the selected sources and topic defaults in one update', (t) => {
  const store = useUserPreferences
  const preset = createPresets(catalog).find((p) => p.value === 'frontend')!
  const cards = ['devto', 'github'].map((name, id) => ({ name, id, type: 'supported' as const }))
  let updates = 0
  const unsubscribe = store.subscribe(() => updates++)
  t.after(() => {
    unsubscribe()
    store.setState(store.initialState)
  })
  store.getState().completeOnboarding(preset, cards)
  const state = store.getState()
  assert.equal(updates, 1)
  assert.equal(state.onboardingCompleted, true)
  assert.equal(state.occupation, 'frontend')
  assert.deepEqual(state.cards, cards)
  assert.deepEqual(state.userSelectedTags, preset.tags)
  assert.deepEqual(state.cardsSettings, { devto: { language: 'frontend', sortBy: 'published_at' } })
})
