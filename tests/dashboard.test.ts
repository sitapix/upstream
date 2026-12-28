import assert from 'node:assert/strict'
import test from 'node:test'
import { topics } from '../src/config/topics'
import { dashboardFilters } from '../src/features/feed/api/filters'
import { combinedFeed, orderedItems, sourceStories } from '../src/features/feed/api/merge'
import { searchFeeds } from '../src/features/search/matches'
import { article } from '../src/features/sources/parsers'
import { useUserPreferences } from '../src/stores/preferences'
import { readKey, isStoryRead } from '../src/stores/readPosts'
import { useUiStore } from '../src/stores/ui'
import { matchingOptions } from '../src/utils/matchingOptions'

const hn = { value: 'hackernews', label: 'Hacker News', type: 'supported' } as const
const dev = { value: 'devto', label: 'DEV.to', type: 'supported' } as const
const github = { value: 'github', label: 'GitHub Projects', type: 'supported' } as const
const rust = { value: 'rust', label: 'Rust' }
const python = { value: 'python', label: 'Python' }
const swift = { value: 'swift', label: 'Swift' }
const go = { value: 'go', label: 'Golang' }

test('topic abbreviations rank first and bulk edits can exclude substring matches', () => {
  for (const [term, expected] of [
    ['JS', 'JavaScript'],
    ['ts', 'TypeScript'],
    [' go ', 'Golang'],
    ['ai', 'Artificial Intelligence'],
  ]) {
    const { exact, all } = matchingOptions(topics, term)
    assert.deepEqual(
      exact.map((item) => item.label),
      [expected]
    )
    assert.equal(all[0].label, expected)
  }
  assert.deepEqual(
    matchingOptions(topics, 'go').all.map((tag) => tag.label),
    ['Golang', 'Django']
  )
  assert.deepEqual(
    matchingOptions(topics, 'sql').all.map((tag) => tag.label),
    ['SQL', 'PostgreSQL']
  )
})

test('search sees either copy, Feed shares read status and columns keep separate IDs', () => {
  const url = 'https://example.com/shared'
  const hnStory = article('hackernews', url, 'HN headline')
  const devStory = { ...article('devto', url, 'DEV headline'), tags: ['python'] }
  const sources = new Map([
    [dev.value, { data: [devStory], isLoading: false }],
    [hn.value, { data: [hnStory], isLoading: false }],
  ])
  const read = new Set([readKey(hnStory.id)])
  for (const selected of [
    [hn, dev],
    [dev, hn],
  ]) {
    const combined = combinedFeed(selected, sources)
    assert.equal(combined.data.length, 1)
    assert.equal(isStoryRead(read, combined.data[0]), true)
    assert.equal(isStoryRead(read, devStory), false)
    const posts = sourceStories(selected, sources)
    for (const term of ['HN headline', 'DEV headline', 'python', 'headline', 'DEV.to']) {
      const hits = searchFeeds(term, posts, [], (source) =>
        source === 'devto' ? dev.label : hn.label
      )
      assert.deepEqual(
        hits.map((hit) => hit.url),
        [url]
      )
    }
  }
})

test('GitHub sorts within topic groups and marks their boundary without mutating the cache', () => {
  const repos = [4, 8, 2].map((forks_count, i) => ({
    ...article('github', 'https://example.com/' + i, 'Repo ' + i),
    forks_count,
    stars_count: 10 - i,
    technology: '',
    description: '',
    tags: i === 1 ? ['go'] : ['rust'],
  }))
  const sorted = orderedItems(repos, { sortBy: 'forks_count' })
  assert.deepEqual(sorted, [repos[1], repos[0], repos[2]])
  const ranked = orderedItems(repos, { sortBy: 'forks_count', localTags: ['rust'] })
  assert.deepEqual(
    ranked.map((repo) => repo.title),
    ['Repo 0', 'Repo 2', 'Repo 1']
  )
  assert.deepEqual(
    ranked.map((repo) => repo.topicMatch),
    [true, true, undefined]
  )
  assert.equal('topicMatch' in repos[0], false)
})

test('All topics exposes saved overrides and removing a filter leaves topics and sort intact', (t) => {
  const store = useUserPreferences
  t.after(() => store.setState(store.initialState))
  const selected = [github, hn]
  store.setState({
    ...store.initialState,
    userSelectedTags: [python, rust],
    activeUserTag: 'python',
    cardsSettings: {
      github: { language: 'rust', dateRange: 'weekly', sortBy: 'forks_count', under1k: true },
      hackernews: { hnView: 'rising', projectsOnly: true },
    },
  })
  const filters = () =>
    dashboardFilters(selected, store.getState()).filters.map((filter) => filter.label)
  assert.deepEqual(filters(), [
    'GitHub · 7 days',
    'Hacker News · Rising',
    'Hacker News · Projects only',
  ])
  store.getState().setActiveUserTag(null)
  assert.ok(filters().includes('GitHub · Rust'))
  store.getState().clearFilters(['github'], { kind: 'language' })
  store.getState().clearFilters(['hackernews'], { kind: 'rising' })
  assert.deepEqual(filters(), ['GitHub · 7 days', 'Hacker News · Rising'])
  assert.deepEqual(store.getState().userSelectedTags, [python, rust])
  assert.equal(store.getState().cardsSettings.github.sortBy, 'forks_count')
  store.getState().clearFilters(['github', 'hackernews'], { keepViews: true })
  assert.deepEqual(filters(), ['GitHub · 7 days', 'Hacker News · Rising'])
  store.getState().clearFilters(['github', 'hackernews'])
  assert.deepEqual(filters(), [])
  assert.deepEqual(store.getState().cardsSettings, { github: { sortBy: 'forks_count' } })
})

test('Undo restores topic order, dashboard and overrides without undoing unrelated changes', (t) => {
  const store = useUserPreferences
  t.after(() => {
    store.setState(store.initialState)
    useUiStore.setState(useUiStore.initialState)
  })
  store.setState({
    ...store.initialState,
    userSelectedTags: [swift, rust, python],
    activeUserTag: 'python',
    cardsSettings: {
      github: { language: 'rust', languageForTopic: 'python' },
      devto: { language: 'myLangs' },
      medium: { language: 'python' },
    },
  })
  store.getState().updateTopics([swift, rust, python], false)
  assert.deepEqual(store.getState().cardsSettings, {})
  assert.equal(store.getState().activeUserTag, null)
  store.getState().updateTopics([go], true)
  store.getState().setCardSettings('github', { sortBy: 'forks_count' })
  store.getState().setCardSettings('medium', { language: 'go' })
  useUiStore.getState().notice?.undo?.()
  assert.deepEqual(store.getState().userSelectedTags, [swift, rust, python, go])
  assert.equal(store.getState().activeUserTag, 'python')
  assert.deepEqual(store.getState().cardsSettings, {
    github: { language: 'rust', languageForTopic: 'python', sortBy: 'forks_count' },
    devto: { language: 'myLangs' },
    medium: { language: 'go' },
  })
  store.getState().updateTopics([python], false)
  assert.deepEqual(store.getState().userSelectedTags, [swift, rust, go])
  store.getState().setActiveUserTag('swift')
  useUiStore.getState().notice?.undo?.()
  assert.equal(store.getState().activeUserTag, 'swift')
  assert.deepEqual(store.getState().userSelectedTags, [swift, rust, python, go])
  assert.deepEqual(store.getState().cardsSettings.github, {
    language: 'rust',
    sortBy: 'forks_count',
  })
})
