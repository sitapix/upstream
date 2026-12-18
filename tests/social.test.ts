import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import {
  blueskyPosts,
  collectMentions,
  day,
  extract,
  type Mention,
  parseBluesky,
  parseFederated,
  rankProjects,
  repoBatches,
  repository,
  smallRepo,
  threadsUsername,
} from '../src/features/social/model'
import { techPosts, rankTechPosts } from '../src/features/social/tech'

const federatedPosts = (...args: Parameters<typeof parseFederated>) =>
  parseFederated(...args).flatMap(extract)

const createdAt = '2026-12-01T12:00:00Z'
const now = Date.parse(createdAt)
const uri = 'https://github.com/Example/Project.git?ref=social'
const blue = {
  uri: 'at://did:plc:abc/app.bsky.feed.post/123abc',
  author: { did: 'did:plc:abc', handle: 'alex.bsky.social' },
  record: {
    text: 'Try this! github.com/Example/Proj…',
    createdAt,
    facets: [{ features: [{ uri }] }],
  },
  embed: { external: { uri } },
  likeCount: 4,
  replyCount: 2,
}
const toot = {
  visibility: 'public',
  url: 'https://mastodon.social/@ash/123',
  account: { acct: 'ash' },
  created_at: createdAt,
  content: '<p>Test &amp; demo</p><p><a href="' + uri + '">github.com/Ex…</a></p>',
  card: { url: uri },
}
const base: Mention = {
  network: 'Bluesky',
  repo: 'example/project',
  actor: 'did:plc:abc',
  author: 'alex.bsky.social',
  url: 'https://bsky.app/profile/did:plc:abc/post/a',
  time: now,
  text: 'hello',
  responses: 0,
}

test('tech discussion and project discovery accept different inputs', () => {
  const textOnly = {
    ...blue,
    embed: undefined,
    record: { createdAt, text: 'How do you debug this in Swift?' },
  }
  const feed = { feed: [{ post: textOnly }] }
  const posts = techPosts(parseBluesky(feed))
  assert.equal(posts.length, 1)
  assert.equal(posts[0].text, textOnly.record.text)
  assert.equal(posts[0].link, undefined)
  assert.deepEqual(blueskyPosts(feed), [])
  assert.deepEqual(
    techPosts(
      parseBluesky({ feed: [{ post: { ...textOnly, record: { ...textOnly.record, reply: {} } } }] })
    ),
    []
  )
})

test('tech posts preserve direct article links, strip markup and skip paid posts and bots', () => {
  const status = {
    ...toot,
    content:
      '<p>Test &amp; demo <a href="https://example.org/tags/dev" class="mention hashtag">#dev</a></p>',
    card: { url: 'https://example.org/article', title: 'What changed' },
  }
  const posts = techPosts(
    parseFederated([
      status,
      { ...status, content: '#ad New laptop' },
      { ...status, account: { acct: 'a', bot: true } },
    ])
  )
  assert.equal(posts.length, 1)
  assert.equal(posts[0].text, 'Test & demo #dev')
  assert.equal(posts[0].link, status.card.url)
  assert.equal(posts[0].title, status.card.title)
  assert.equal(
    techPosts(parseFederated([{ ...status, card: { url: 'javascript:alert(1)' } }]))[0].link,
    undefined
  )
})

test('Threads profiles contribute relevant text posts without a URL', () => {
  const status = {
    ...toot,
    account: { acct: 'jamie@threads.net' },
    url: 'https://www.threads.com/@jamie/post/hello',
    card: undefined,
    content: 'Trying a new CSS layout.',
  }
  const posts = techPosts(
    parseFederated([status, { ...status, content: 'Time for lunch.' }], 'jamie')
  )
  assert.equal(posts.length, 1)
  assert.equal(posts[0].network, 'Threads')
  assert.equal(posts[0].text, status.content)
})

test('tech filters deduplicate, search excerpts and titles, and sort by time or interactions', () => {
  const first = {
    ...base,
    text: 'A new framework',
    title: 'An iOS tool',
    time: now - day / 8,
    responses: 21,
  }
  const second = {
    ...base,
    actor: '@b',
    url: 'https://example.org/new',
    network: 'Mastodon' as const,
  }
  const old = { ...base, url: 'https://example.org/old', time: now - day * 2, responses: 90 }
  const posts = [first, first, second, old]
  assert.deepEqual(rankTechPosts(posts, now, 1, undefined, 'Latest', ''), [second, first])
  assert.deepEqual(rankTechPosts(posts, now, 1, undefined, 'Most active', ''), [first, second])
  assert.deepEqual(rankTechPosts(posts, now, 30, 'Mastodon', 'Highlights', ''), [second])
  assert.deepEqual(rankTechPosts(posts, now, 30, undefined, 'Highlights', ' ios '), [first])
  assert.deepEqual(rankTechPosts(posts, now, 30, undefined, 'Highlights', 'FRAMEWORK'), [first])
})

test('highlights give each network with recent posts a turn', () => {
  const second = {
    ...base,
    actor: '@b',
    url: 'https://example.org/new',
    network: 'Mastodon' as const,
  }
  const more = { ...base, actor: 'other', url: 'https://bsky.app/other', responses: 10 }
  const first = { ...base, responses: 11 }
  assert.deepEqual(rankTechPosts([first, second, more], now, 1, undefined, 'Highlights', ''), [
    first,
    second,
    more,
  ])
})

test('project URLs must identify a GitHub repository homepage', () => {
  assert.equal(repository(uri), 'Example/Project')
  assert.equal(repository('https://www.github.com/a-b/repo.js/#readme'), 'a-b/repo.js')
  for (const bad of [
    'https://github.com.evil.test/a/b',
    'javascript:alert(1)',
    'https://github.com@evil.test/a/b',
    'https://evil.test@github.com/a/b',
    'https://github.com/topics/rust',
    'https://github.com/a',
    'https://github.com/a/b/pull/4',
    'https://github.com/a/b/releases/tag/v1',
    'https://github.com/a/b%2fc',
    'https://github.com/orgs/org',
    'https://github.com/a/b...',
  ])
    assert.equal(repository(bad), undefined, bad)
})

test('Bluesky uses canonical facet or embed URLs and constructs the original post link', () => {
  const posts = blueskyPosts({ feed: [{ post: blue }] })
  assert.equal(posts.length, 1)
  assert.equal(posts[0].repo, 'Example/Project')
  assert.equal(posts[0].url, 'https://bsky.app/profile/did:plc:abc/post/123abc')
  assert.equal(posts[0].responses, 6)
  assert.equal(posts[0].text, 'Try this!')
  assert.equal(
    blueskyPosts({ feed: [{ post: { ...blue, record: { createdAt, text: 'preview' } } }] }).length,
    1
  )
  assert.equal(
    blueskyPosts({
      feed: [{ post: { ...blue, embed: undefined, record: { createdAt, text: uri } } }],
    }).length,
    1
  )
})

test('ignore automated alerts, HN mirrors, restricted posts, and mismatched Bluesky identities', () => {
  const feed = [
    { ...blue, uri: 'at://did:plc:other/app.bsky.feed.post/a' },
    { ...blue, author: { ...blue.author, displayName: 'Feed Bot' } },
    { ...blue, author: { ...blue.author, labels: [{ val: '!no-unauthenticated' }] } },
    { ...blue, labels: [{ val: 'porn' }] },
    {
      ...blue,
      record: {
        ...blue.record,
        facets: [{ features: [{ uri: 'https://news.ycombinator.com/item?id=13' }, { uri }] }],
      },
    },
  ].map((post) => ({ post }))
  assert.deepEqual(blueskyPosts({ feed }), [])
})

test('federated links use HTML hrefs and expose text only, including for Threads', () => {
  const [post] = federatedPosts([toot])
  assert.equal(post.network, 'Mastodon')
  assert.equal(post.actor, 'ash@mastodon.social')
  assert.equal(post.text, 'Test & demo')
  assert.equal(post.repo, 'Example/Project')
  const threads = {
    ...toot,
    url: 'https://www.threads.com/@jamie/post/abc',
    account: { acct: 'jamie@threads.net' },
  }
  assert.equal(federatedPosts([threads], 'jamie')[0].network, 'Threads')
  assert.equal(federatedPosts([threads])[0].author, 'jamie')
  assert.deepEqual(federatedPosts([threads], 'different'), [])
  assert.deepEqual(federatedPosts([toot], 'ash'), [])
  assert.deepEqual(
    federatedPosts([
      { ...toot, visibility: 'private' },
      { ...toot, sensitive: true },
      { ...toot, reblog: toot },
      { ...toot, url: 'javascript:alert(1)' },
      { ...toot, account: { acct: 'ash', bot: true } },
    ]),
    []
  )
})

test('merge refreshes, deduplicate links case-insensitively and limit bursts and history', () => {
  const latest = { ...base, responses: 6, repo: 'Example/Project' }
  const old = { ...base, time: now - 31 * day, url: base.url + 'old' }
  const later = { ...base, time: now + day, url: base.url + 'future' }
  assert.deepEqual(collectMentions([latest, base, old, later], now), [latest])
  const burst = Array.from({ length: 6 }, (_, i) => ({ ...base, repo: 'bot/post' + i }))
  assert.deepEqual(collectMentions(burst, now), [])
  assert.equal(collectMentions(burst.slice(0, 5), now, 2).length, 2)
})

test('rank distinct accounts, favor multiple networks, and decay older mentions', () => {
  const other = { ...base, repo: 'Example/Project', actor: 'did:plc:other', url: base.url + '2' }
  const sameAuthor = { ...base, url: base.url + '3' }
  const cross = { ...other, network: 'Threads' as const, actor: 'a@threads.net' }
  const past = { ...base, repo: 'older/project', time: now - 2 * day }
  const [one] = rankProjects([base, sameAuthor], now, 30)
  const [two] = rankProjects([base, other], now, 30)
  const [multi, old] = rankProjects([base, cross, past], now, 30)
  assert.equal(one.score, 1)
  assert.equal(one.mentions.length, 2)
  assert.equal(multi.authors, 2)
  assert.ok(multi.score > two.score && two.score > one.score && old.score < one.score)
  assert.deepEqual(multi.networks, ['Bluesky', 'Threads'])
  assert.equal(rankProjects([base, cross, past], now, 1, 'Bluesky')[0].authors, 1)
  assert.equal(rankProjects([past], now, 1).length, 0)
})

test('small project boost requires a known star count under 1,000', () => {
  assert.equal(smallRepo(), false)
  assert.equal(smallRepo({ stars: 0 }), true)
  assert.equal(smallRepo({ stars: 1000 }), false)
  const [first] = rankProjects([base, { ...base, repo: 'tiny/app' }], now, 1, undefined, {
    'tiny/app': { stars: 50 },
  })
  assert.equal(first.repo, 'tiny/app')
  assert.equal(first.score, 1.25)
})

test('GitHub requests are bounded and include quieter networks', () => {
  const many = Array.from({ length: 60 }, (_, i) => ({
    ...base,
    repo: 'example/project-' + i + 'x'.repeat(i),
  }))
  const projects = rankProjects(
    [...many, { ...base, network: 'Threads', repo: 'tiny/app', time: now - day }],
    now,
    30
  )
  const batches = repoBatches(projects)
  assert.equal(batches.length, 4)
  assert.equal(batches.flat().length, new Set(batches.flat()).size)
  assert.ok(batches.flat().includes('repo:tiny/app'))
  assert.ok(batches.every((b) => b.length <= 8 && b.join(' ').length <= 245))
})

test('Threads profile input is limited to handles and the extension permits the public endpoints', () => {
  assert.equal(threadsUsername(' @Abc.123@threads.net '), 'abc.123')
  for (const input of ['@foo@elsewhere.org', '../abc', 'abc/test', '@', 'a'.repeat(31)])
    assert.equal(threadsUsername(input), '')
  const manifest = JSON.parse(readFileSync('public/base.manifest.json', 'utf8'))
  for (const host of ['mastodon.social', 'public.api.bsky.app', 'api.github.com'])
    assert.ok(manifest.host_permissions.includes('https://' + host + '/*'))
})
