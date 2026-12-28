import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { mergeFeeds } from '../src/features/feed/api/merge'
import { feedUrl } from '../src/features/sources/endpoints'
import {
  discoverRepos,
  githubFilters,
  githubSearchUrl,
  listsForView,
  parseGithubSearch,
} from '../src/features/sources/github'
import { parseTrending } from '../src/features/sources/parsers'
import { upgradeSources } from '../src/stores/upgradeSources'

const repo = {
  full_name: 'team/app',
  language: 'Swift',
  stargazers_count: 2400,
  forks_count: 14,
  description: null,
  created_at: '2026-01-20T13:00:00Z',
  archived: false,
  fork: false,
}

test('GitHub views request only their own lists in ranking order', () => {
  const discover = ['daily', 'weekly', 'monthly', 'new']
  assert.deepEqual(listsForView('discover'), discover)
  assert.deepEqual(listsForView('rising'), [...discover, '6h', '48h'])
  assert.deepEqual(listsForView('weekly'), ['weekly'])
  assert.deepEqual(listsForView('new'), ['new'])
})

test('GitHub filters one supported language upstream and prioritizes broader topics locally', () => {
  assert.deepEqual(githubFilters(['global']), { tag: '', localTags: [] })
  assert.deepEqual(githubFilters(['ios']), { tag: 'swift', localTags: [] })
  assert.deepEqual(githubFilters(['go', 'rust']), { tag: '', localTags: ['go', 'rust'] })
  assert.deepEqual(githubFilters(['frontend']), {
    tag: '',
    localTags: ['frontend', 'javascript', 'typescript', 'html', 'css'],
  })
})

test('new projects use a rolling date and an encoded language on the public GitHub API', () => {
  const now = Date.parse('2026-01-20T23:00:00Z')
  const url = new URL(githubSearchUrl('c++', now))
  assert.equal(url.origin, 'https://api.github.com')
  assert.equal(url.pathname, '/search/repositories')
  assert.equal(
    url.searchParams.get('q'),
    'created:>=2025-12-21 stars:>=100 fork:false archived:false language:c++'
  )
  assert.equal(url.searchParams.get('sort'), 'stars')
  assert.equal(url.searchParams.get('order'), 'desc')
  assert.equal(url.searchParams.get('per_page'), '20')
  assert.doesNotMatch(githubSearchUrl(), /language/)
  const manifest = JSON.parse(readFileSync('public/base.manifest.json', 'utf8'))
  assert.ok(!manifest.host_permissions.includes(url.origin + '/*'), 'Use the public CORS API')
})

test('new project results have creation dates and total stars without invented gains', () => {
  const projects = parseGithubSearch({
    items: [
      repo,
      { ...repo, archived: true },
      { ...repo, fork: true },
      { ...repo, full_name: 'https://not-github.example/other' },
    ],
  })
  assert.equal(projects.length, 1)
  const [project] = projects
  assert.equal(project.url, 'https://github.com/team/app')
  assert.equal(project.technology, 'Swift')
  assert.equal(project.stars_count, 2400)
  assert.equal(project.published_at, Date.parse(repo.created_at))
  assert.equal(project.stars_in_range, undefined)
  assert.equal(mergeFeeds([projects])[0], project)
})

test('Discover keeps rank across lists, deduplicates casing and never sums overlapping periods', () => {
  const [daily] = parseTrending(
    '<article class="Box-row"><h2><a href="/Team/App">App</a></h2><span>50 stars today</span></article>',
    'daily'
  )
  const [weekly] = parseTrending(
    '<article class="Box-row"><h2><a href="/Team/Tool">Tool</a></h2><span>230 stars this week</span></article>',
    'weekly'
  )
  const recent = parseGithubSearch({ items: [repo, { ...repo, full_name: 'team/recent' }] })
  const result = discoverRepos([
    [daily, weekly],
    [weekly, { ...daily, period: 'weekly', stars_in_range: 300 }],
    [],
    recent,
  ])
  assert.deepEqual(
    result.map((r) => r.title),
    ['Team/App', 'Team/Tool', 'team/recent']
  )
  assert.equal(result[0].stars_in_range, 50)
  assert.equal(result[0].period, 'daily')
  const feedItem = mergeFeeds([result])[1]
  assert.equal(feedItem.source, 'github')
  assert.equal(feedItem.period, 'weekly')
  assert.equal(feedItem.stars_in_range, 230)
  assert.deepEqual(discoverRepos([[], [], [], recent]), recent)
})

const oldLayout = {
  occupation: 'other',
  activeUserTag: null,
  userSelectedTags: [{ label: 'Webdev', value: 'webdev' }],
  cards: ['reddit', 'github', 'indiehackers', 'hackernews'].map((name, id) => ({
    name,
    id,
    type: 'supported' as const,
  })),
  cardsSettings: {
    reddit: { sortBy: 'published_at' },
    github: { language: 'webdev', sortBy: 'published_at' },
    hackernews: { sortBy: 'points_count' },
  },
}

test('saved layouts drop retired cards and implicit role defaults, preserving other settings', () => {
  const state = upgradeSources(oldLayout)
  assert.deepEqual(
    state.cards.map((c) => [c.id, c.name]),
    [
      [0, 'github'],
      [1, 'hackernews'],
    ]
  )
  assert.deepEqual(state.cardsSettings, {
    github: { sortBy: 'ranking' },
    hackernews: { sortBy: 'points_count' },
  })
  assert.equal(oldLayout.cards.length, 4)
  assert.deepEqual(upgradeSources({ ...oldLayout, cards: [oldLayout.cards[0]] }).cards, [
    { id: 0, name: 'github', type: 'supported' },
  ])
  const manifest = readFileSync('public/base.manifest.json', 'utf8')
  for (const source of ['reddit', 'indiehackers']) {
    assert.throws(() => feedUrl(source))
    assert.ok(!manifest.includes(source))
  }
})

test('upgrades keep custom feeds, active topics and explicit GitHub selections', () => {
  const github = { language: 'swift', dateRange: 'weekly', sortBy: 'stars_in_range' }
  const state = upgradeSources({
    ...oldLayout,
    cards: [{ id: 0, name: 'reddit', type: 'rss' as const }, oldLayout.cards[1]],
    cardsSettings: { ...oldLayout.cardsSettings, github },
  })
  assert.equal(state.cards[0].type, 'rss')
  assert.deepEqual(state.cardsSettings.reddit, oldLayout.cardsSettings.reddit)
  assert.deepEqual(state.cardsSettings.github, github)
  const active = upgradeSources({ ...oldLayout, activeUserTag: 'webdev' })
  assert.equal(active.cardsSettings.github.language, 'webdev')
})
