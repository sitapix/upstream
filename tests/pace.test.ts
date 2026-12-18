import assert from 'node:assert/strict'
import test from 'node:test'
import { mergeFeeds } from '../src/features/feed/api/merge'
import { feedUrl } from '../src/features/sources/endpoints'
import { githubSearchUrl } from '../src/features/sources/github'
import { isProjectPost, measureGains, rankRising } from '../src/features/sources/pace'
import { article, parseTrending } from '../src/features/sources/parsers'
import type { Repository } from '../src/types'

const now = Date.parse('2026-04-01T03:20:00Z')
const hour = 3_600_000
const story = (id: string, age: number, points: number) => ({
  ...article('hackernews', 'https://example.org/' + id, id, ''),
  published_at: now - age * hour,
  points_count: points,
})
const repo = (name: string, age: number, stars: number): Repository => ({
  ...story(name, age, stars),
  source: 'github',
  stars_count: stars,
  description: '',
  technology: '',
  forks_count: 0,
})

test('Rising searches for young projects including small repos, retaining language filters', () => {
  for (const [range, cutoff] of [
    ['6h', '2026-03-31T21:20:00Z'],
    ['48h', '2026-03-30T03:20:00Z'],
  ] as const) {
    const url = new URL(githubSearchUrl('c#', now, range))
    assert.equal(
      url.searchParams.get('q'),
      'created:>=' + cutoff + ' stars:>=5 fork:false archived:false language:c#'
    )
    assert.equal(url.searchParams.get('per_page'), '50')
  }
})

test('Hacker News only permits its four known pages', () => {
  for (const tag of ['', 'newest', 'show', 'shownew']) {
    assert.equal(feedUrl('hackernews', tag), 'https://news.ycombinator.com/' + tag)
  }
  for (const tag of ['login', 'show?next=bad', '../newest', '//example.com']) {
    assert.throws(() => feedUrl('hackernews', tag))
  }
})

test('Rising compares hourly rates across windows without adding overlapping counts', () => {
  const [daily] = parseTrending(
    '<article class="Box-row"><h2><a href="/test/A">A</a></h2><span>120 stars today</span></article>',
    'daily'
  )
  const weekly = {
    ...daily,
    period: 'weekly' as const,
    stars_in_range: 16800,
    url: daily.url.toLowerCase(),
  }
  const [fast, slow] = rankRising([daily, weekly, repo('young', 2, 24)], now)
  assert.equal(fast.title, 'young')
  assert.equal(fast.pace?.perHour, 12)
  assert.equal(slow.pace?.perHour, 5)
  assert.equal(slow.pace?.basis, 'daily')
  assert.equal(mergeFeeds([[fast]])[0].pace, fast.pace)
  assert.equal(daily.pace, undefined)
})

test('measured net gains replace age estimates, including flat and falling projects', () => {
  const previous = [repo('fast', 10, 30), repo('flat', 1, 1000), repo('down', 2, 600)]
  const next = [repo('down', 2.25, 598), repo('fast', 10.25, 38), repo('flat', 1.25, 1000)]
  const measured = measureGains(next, previous, now - hour / 4, now)
  const result = rankRising([...next, ...measured], now)
  assert.equal(result.length, 1)
  assert.equal(result[0].title, 'fast')
  assert.deepEqual(result[0].pace, { perHour: 32, amount: 8, hours: 0.25, basis: 'sample' })
  assert.equal(next[0].sample, undefined)
  for (const gap of [0, 1 / 60, 8]) {
    assert.equal(measureGains(next, previous, now - gap * hour, now)[0].sample, undefined)
  }
})

test('HN ignores submission points, stale posts and duplicates and dampens minute-old spikes', () => {
  const early = story('early', 1 / 60, 3)
  const older = story('older', 2, 21)
  const ranked = rankRising(
    [early, older, story('stale', 25, 900), story('future', -2, 3), story('alone', 0.3, 1), early],
    now
  )
  assert.deepEqual(
    ranked.map((r) => [r.title, r.pace?.perHour]),
    [
      ['older', 10],
      ['early', 8],
    ]
  )
  const measured = measureGains([older], [story('older', 1.5, 18)], now - hour / 2, now)
  assert.equal(rankRising(measured, now)[0].pace?.perHour, 6)
})

test('project filter accepts Show HN and repository homepages, excluding issues and advisories', () => {
  const item = story('test', 2, 10)
  assert.ok(isProjectPost({ ...item, title: 'Show HN: New idea' }))
  assert.ok(isProjectPost({ ...item, url: 'https://github.com/owner/repo/#readme' }))
  assert.ok(!isProjectPost({ ...item, url: 'https://github.com/owner/repo/issues/1' }))
  assert.ok(
    !isProjectPost({ ...item, url: 'https://github.com/owner/repo/security/advisories/test' })
  )
  assert.ok(!isProjectPost({ ...item, url: 'https://github.com/advisories/test' }))
  assert.ok(!isProjectPost(item))
})
