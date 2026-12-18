import assert from 'node:assert/strict'
import test from 'node:test'
import { parseGithubSearch } from '../src/features/sources/github'
import { parseConferences, parseDevto, parseLobsters } from '../src/features/sources/json'

const url = 'https://example.org/post'
const title = 'First article'

test('an unreadable entry cannot take a whole publisher offline', () => {
  for (const parse of [parseDevto, parseLobsters]) {
    const entries = parse([null, {}, { url, title: 7 }, { url, title: '  ' }, { url, title }])
    assert.deepEqual(
      entries.map((entry) => entry.title),
      [title]
    )
    assert.deepEqual(entries[0].tags, [])
    assert.equal(entries[0].comments_count, 0)
    assert.equal(entries[0].points_count, 0)
    assert.throws(() => parse({ message: 'unavailable' }), /list/i)
  }
})

test('publisher metadata is safe for tag display, sorting and links', () => {
  const [dev] = parseDevto([
    { url, title, tag_list: ['css', null, 4], description: {}, comments_count: {} },
  ])
  assert.deepEqual(dev.tags, ['css'])
  assert.equal(dev.description, '')
  assert.equal(dev.comments_count, 0)
  const [story] = parseLobsters([{ title, comments_url: url, score: -1, tags: 'news' }])
  assert.deepEqual(story.tags, [])
  assert.equal(story.url, url)
  assert.equal(story.points_count, -1)
})

test('a missing GitHub count cannot break rendering or qualify a repo as small', () => {
  const repo = {
    full_name: 'team/project',
    stargazers_count: 30,
    forks_count: 4,
    language: {},
    description: 8,
  }
  const items = [null, { ...repo, stargazers_count: null }, { ...repo, forks_count: -1 }, repo]
  const projects = parseGithubSearch({ items })
  assert.equal(projects.length, 1)
  assert.equal(projects[0].stars_count, 30)
  assert.equal(projects[0].description, '')
  assert.deepEqual(projects[0].tags, [])
  assert.throws(() => parseGithubSearch({ message: 'unavailable' }), /list/i)
})

test('calendar entries skip impossible dates and keep valid leap days', () => {
  const valid = { name: title, url, startDate: '2028-02-29', city: {}, online: true }
  const events = parseConferences([null, { ...valid, startDate: '2027-02-29' }, valid], 'go', 0)
  assert.equal(events.length, 1)
  assert.equal(events[0].city, '')
  assert.equal(events[0].online, true)
})
