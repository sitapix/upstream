import assert from 'node:assert/strict'
import test from 'node:test'
import { resolveTags, sourceLanguage } from '../src/features/cards/hooks/useSelectedTags'
import { programming } from '../src/features/sources/articleSettings'
import { useUserPreferences } from '../src/stores/preferences'
import { migratePreferences } from '../src/stores/upgradeSources'

test('the oldest dashboards migrate topic names before upgrading source defaults', () => {
  const saved = {
    onboardingResult: { title: 'Backend' },
    userSelectedTags: ['cpp', null, 'data-science', 'swift'],
    cards: [{ name: 'reddit' }, { name: 'github' }, { name: 'github' }],
    cardsSettings: { github: { language: 'c++', sortBy: 'published_at' } },
  }
  const upgraded = migratePreferences(saved, 0)
  assert.equal(upgraded.onboardingCompleted, true)
  assert.equal(upgraded.occupation, 'Backend')
  assert.deepEqual(upgraded.userSelectedTags, [
    { label: 'C++', value: 'c++' },
    { label: 'Data science', value: 'data science' },
    { label: 'Swift', value: 'swift' },
  ])
  assert.deepEqual(upgraded.cardsSettings, { github: { sortBy: 'ranking' } })
  assert.deepEqual(upgraded.cards, [{ id: 0, name: 'github', type: 'supported' }])
  assert.equal(saved.cards.length, 3)
})

test('upgrading preferences drops saved prompt providers without restoring removed sources', () => {
  const settings = {
    cards: [{ id: 0, name: 'hackernews', type: 'supported' }],
    theme: 'light',
    cardsSettings: {},
    userSelectedTags: [{ label: 'Swift', value: 'swift' }],
  }
  const previous = {
    ...settings,
    promptEngine: 'custom',
    promptEngines: [{ label: 'custom', url: 'https://example.org/?q=' }],
  }

  assert.deepEqual(migratePreferences(previous, 3), settings)
  assert.deepEqual(migratePreferences(previous, 2), settings)
})

test('upgrading from 2.1 removes retired built-ins and keeps user-added feeds and settings', () => {
  const names = [
    'kickstarter',
    'github',
    'hackaday',
    'handmade',
    'terminaltrove',
    'crowdsupply',
    'hashnode',
  ]
  const cards = names.map((name, id) => ({
    name,
    id,
    type: name === 'handmade' ? 'rss' : 'supported',
  }))
  const state = migratePreferences(
    {
      cards,
      cardsSettings: {
        github: { language: 'swift', dateRange: 'new', sortBy: 'stars_in_range' },
        kickstarter: { sortBy: 'newest' },
        handmade: { language: 'javascript' },
      },
    },
    5
  )
  assert.deepEqual(state.cards, [
    { id: 0, name: 'github', type: 'supported' },
    { id: 1, name: 'handmade', type: 'rss' },
  ])
  assert.deepEqual(state.cardsSettings, {
    github: { language: 'swift', dateRange: 'monthly', sortBy: 'ranking' },
    handmade: { language: 'javascript' },
  })
  assert.deepEqual(
    migratePreferences({ cards: [{ name: 'kickstarter' }, { name: 'ai' }] }, 5).cards,
    []
  )
})

test('dashboard topics temporarily override source languages and preserve sort choices', (t) => {
  const store = useUserPreferences
  t.after(() => store.setState(store.initialState))
  const swift = { label: 'Swift', value: 'swift' }
  const python = { label: 'Python', value: 'python' }
  const github = { dateRange: 'weekly', sortBy: 'forks_count' }
  store.setState({
    ...store.getState(),
    userSelectedTags: [swift, python],
    cardsSettings: { github: { ...github, language: 'python' }, apple: { language: 'swift' } },
  })
  const saved = store.getState().cardsSettings
  const language = () =>
    sourceLanguage(store.getState().cardsSettings.github, store.getState().activeUserTag)
  store.getState().setActiveUserTag('swift')
  assert.equal(language(), 'swift')
  assert.deepEqual(store.getState().cardsSettings, saved)
  store.getState().setActiveUserTag(null)
  assert.equal(language(), 'python')
  store.getState().setActiveUserTag('swift')
  store.getState().addCard('devto', 'supported')
  store.getState().removeCard('github')
  assert.equal(store.getState().activeUserTag, 'swift')
  assert.deepEqual(store.getState().cardsSettings, saved)

  store.getState().setCardSettings('devto', { language: 'python', sortBy: 'points_count' })
  assert.equal(sourceLanguage(store.getState().cardsSettings.devto, 'swift'), 'python')
  store.getState().setCardSettings('github', { language: 'swift' })
  store.getState().unfollowTag(swift)
  assert.equal(store.getState().activeUserTag, null)
  assert.deepEqual(store.getState().userSelectedTags, [python])
  assert.deepEqual(store.getState().cardsSettings, {
    github,
    devto: { language: 'python', sortBy: 'points_count' },
  })
})

test('topic queries only use followed tags and fall back when My Stack is empty', () => {
  const tags = [
    { label: 'Swift', value: 'swift' },
    { label: 'Python', value: 'python' },
  ]
  assert.deepEqual(resolveTags(tags, 'myLangs', programming).queryTags, ['swift', 'python'])
  assert.deepEqual(resolveTags(tags, 'python', programming).queryTags, ['python'])
  assert.deepEqual(resolveTags(tags, 'removed', programming).queryTags, ['programming'])
  assert.equal(resolveTags([], 'myLangs', programming).selectedTag, programming)
})

test('upgrading 2.3.1 removes unavailable publishers without adding their preset replacements', () => {
  const names = ['datadog', 'devto', 'logrocket', 'lobsters', 'github']
  const custom = {
    type: 'rss',
    value: 'personal',
    label: 'My feed',
    feedUrl: 'https://example.org/rss',
  }
  const saved = {
    cards: [
      ...names.map((name) => ({ name, type: 'supported' })),
      { name: 'personal', type: 'rss' },
    ],
    cardsSettings: Object.fromEntries(names.map((name) => [name, { sortBy: 'ranking' }])),
    userCustomCards: [custom],
    setupDraft: {
      focus: 'fullstack',
      picks: {
        fullstack: { sources: names, topics: ['go'] },
        backend: { sources: ['datadog'], topics: [] },
      },
    },
  }
  const result = migratePreferences(saved, 6)
  assert.deepEqual(result.cards, [
    { name: 'devto', id: 0, type: 'supported' },
    { name: 'github', id: 1, type: 'supported' },
    { name: 'personal', id: 2, type: 'rss' },
  ])
  assert.deepEqual(Object.keys(result.cardsSettings!), ['devto', 'github'])
  assert.deepEqual(result.userCustomCards, [custom])
  assert.deepEqual(result.setupDraft?.picks, {
    fullstack: { sources: ['devto', 'github'], topics: ['go'] },
    backend: { sources: [], topics: [] },
  })
  assert.deepEqual(
    migratePreferences({ cards: [{ name: 'ai' }, { name: 'lobsters' }] }, 6).cards,
    []
  )
})
