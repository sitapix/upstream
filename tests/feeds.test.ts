import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { relativeTime } from '../src/utils/relativeTime'
import { articleFilters, orderArticles, prioritize } from '../src/features/sources/articleSettings'
import { optionalSite, selectedSites, sitePattern } from '../src/features/sources/access'
import { feedUrl, feeds, MAX_BYTES, readFeed } from '../src/features/sources/endpoints'
import { parseConferences, parseDevto, parseLobsters } from '../src/features/sources/json'
import {
  article,
  parseHackerNews,
  parseHashnode,
  parseSyndication,
  parseTrending,
} from '../src/features/sources/parsers'
import {
  combinedFeed,
  type FeedSource,
  mergeFeeds,
  withRssSource,
} from '../src/features/feed/api/merge'

test('the web helper accepts only configured sources, tags and time ranges', () => {
  for (const source of ['https://example.org', 'constructor', '__proto__', 'not-a-source']) {
    assert.throws(() => feedUrl(source))
  }
  assert.throws(() => feedUrl('github', '../settings'))
  assert.throws(() => feedUrl('github', 'swift', 'weekly&top=1'))
  assert.equal(feedUrl('github', 'c#', 'monthly'), 'https://github.com/trending/c%23?since=monthly')
})

test('site access is limited to core sources and specific publishers chosen by the user', () => {
  const manifest = JSON.parse(readFileSync('public/base.manifest.json', 'utf8'))
  const core = ['hackernews', 'github', 'kickstarter', 'producthunt']
  const expected = [...core.map((id) => feedUrl(id)), feedUrl('kickstarter-launches', '1')].map(
    (url) => new URL(url).origin + '/*'
  )
  assert.deepEqual(manifest.host_permissions.toSorted(), expected.toSorted())
  assert.deepEqual(manifest.optional_host_permissions, ['https://*/*'])
  const cors = new Set([
    'terminaltrove',
    'crowdsupply',
    'devto',
    'freecodecamp',
    'datadog',
    'sentry',
    'thisweekinreact',
    'weeklytf',
  ])
  for (const id of [...Object.keys(feeds), 'medium', 'github', 'devto']) {
    const url = new URL(feedUrl(id))
    assert.equal(url.protocol, 'https:')
    const site = url.origin + '/*'
    assert.equal(optionalSite(id), cors.has(id) || expected.includes(site) ? undefined : site)
  }
  assert.deepEqual(
    selectedSites([
      { value: 'devto', type: 'supported' },
      { value: 'github', type: 'supported' },
      { value: 'apple', type: 'supported' },
      { value: 'rss:test', type: 'rss', feedUrl: 'https://example.org/feed?abc=123' },
      { value: 'rss:more', type: 'rss', feedUrl: 'https://example.org/more' },
    ]),
    ['https://developer.apple.com/*', 'https://example.org/*']
  )
})

test('custom feed addresses can never request a wildcard host grant', () => {
  for (const value of [
    'https://*/',
    'https://*.example.org/rss',
    'https://%2a/feed',
    'http://example.org/',
    'https://user@example.org/',
  ]) {
    assert.throws(() => sitePattern(new URL(value)))
  }
  assert.equal(
    sitePattern(new URL('https://feeds.example.org/rss?filter=*')),
    'https://feeds.example.org/*'
  )
})

test('the response size limit also applies without a content-length header', async () => {
  await assert.rejects(readFeed(new Response(new Uint8Array(MAX_BYTES + 1))), /too large/)
})

test('RSS resolves article URLs, rejects unsafe links and skips marked sponsorships', () => {
  const xml = `<rss><channel><title>A &amp; B</title><link>https://example.org</link>
    <item><title><![CDATA[One & two]]></title><link>/news/1</link><pubDate>2025-03-14</pubDate>
      <description><![CDATA[<img src="https://tracker.example/pixel"><p>Text</p>]]></description></item>
    <item><title>Unsafe</title><link>javascript:alert(1)</link></item>
    <item><title>Paid</title><link>/offer</link><category>Sponsored</category></item>
    <item><title>[Ad] Try this</title><link>/sale</link></item>
    </channel></rss>`
  const feed = parseSyndication(xml, 'https://example.org/feed', 'customFeed')
  assert.equal(feed.title, 'A & B')
  assert.equal(feed.items.length, 1)
  const [post] = feed.items
  assert.equal(post.title, 'One & two')
  assert.equal(post.url, 'https://example.org/news/1')
  assert.equal(post.published_at, Date.parse('2025-03-14'))
  assert.equal(post.image_url, '')
  assert.throws(
    () => parseSyndication('<html>Login</html>', feed.link, 'customFeed'),
    /RSS or Atom/
  )
})

test('Atom selects the alternate link and extracts the product tagline as plain text', () => {
  const xml = `<feed><title>Products</title><entry><link rel="self" href="/api/1"/>
    <link rel="alternate" href="/products/item"/><title>New product</title>
    <content type="html">&lt;p&gt;A tool&lt;/p&gt;&lt;p&gt;Discussion&lt;/p&gt;</content>
    <published>2026-01-01T12:00:00Z</published></entry></feed>`
  const [post] = parseSyndication(xml, 'https://www.producthunt.com/feed', 'producthunt').items
  assert.equal(post.url, 'https://www.producthunt.com/products/item')
  assert.equal(post.description, 'A tool')
})

test('RSS reads direct fields and skips one-pixel images in excerpts', () => {
  const xml = `<rss><channel><item><author><title>Author</title></author>
    <title>Post</title><link>/post</link><description><![CDATA[
    <img width="1" src="/pixel"><p>First paragraph</p><img src="/cover.jpg">
    ]]></description></item></channel></rss>`
  const [post] = parseSyndication(xml, 'https://example.org/feed', 'medium').items
  assert.equal(post.title, 'Post')
  assert.equal(post.description, 'First paragraph')
  assert.equal(post.image_url, 'https://example.org/cover.jpg')
})

test('Hashnode finds nested cover images and counts only the labeled actions', () => {
  const [post] = parseHashnode(`<article>
    <a href="https://example.org/post"><h3>Post</h3></a><img src="https://example.org/avatar">
    <a aria-label="Profile"></a><a aria-label="Cover"><picture><img src="https://example.org/cover"></picture></a>
    <button aria-label="Comment">9</button><button aria-label="Upvote">42</button>
    <a aria-label="Comment">3</a></article>`)
  assert.equal(post.url, 'https://example.org/post')
  assert.equal(post.image_url, 'https://example.org/cover')
  assert.equal(post.points_count, 42)
  assert.equal(post.comments_count, 3)
})

test('Hacker News keeps discussion links, timestamps and counts', () => {
  const [post] =
    parseHackerNews(`<table><tr class="athing submission" id="47"><td><span class="titleline">
    <span><a href="/unrelated">Site</a></span><a href="item?id=47">Ask HN</a></span></td></tr>
    <tr><td><span class="score">128 points</span><span class="age" title="2026-01-12T12:00:00 123"></span><a>23&nbsp;comments</a></td></tr></table>`)
  assert.equal(post.url, 'https://news.ycombinator.com/item?id=47')
  assert.equal(post.url, post.canonical_url)
  assert.equal(post.points_count, 128)
  assert.equal(post.comments_count, 23)
  assert.equal(post.published_at, Date.parse('2026-01-12T12:00:00Z'))
})

test('GitHub Trending separates total stars from recent stars', () => {
  const [repo] = parseTrending(`<article class="Box-row"><h2><a href="/me/tool">me/tool</a></h2>
    <p>Example</p><span itemprop="programmingLanguage">Swift</span>
    <a href="/me/tool/stargazers">1,234</a><a href="/me/tool/forks">53</a><span> 22 stars this week</span></article>`)
  assert.equal(repo.title, 'me/tool')
  assert.equal(repo.stars_count, 1234)
  assert.equal(repo.stars_in_range, 22)
  assert.equal(repo.forks_count, 53)
  assert.equal(repo.technology, 'Swift')
})

test('Trending keeps the full list after navigation and ignores unrelated articles', () => {
  const page = `<nav><h2><a href="/explore/topics">Topics</a></h2></nav>
    <ARTICLE class="featured Box-row"><h2><span><a href="/one/tool">First</a></span></h2></ARTICLE>
    <article class="Box-row-other"><h2><a href="/other/story">News</a></h2></article>
    <article class="Box-row"><h2><a href="/two/lib">Second</a></h2></article>`
  assert.deepEqual(
    parseTrending(page, 'weekly').map((repo) => [repo.title, repo.period]),
    [
      ['one/tool', 'weekly'],
      ['two/lib', 'weekly'],
    ]
  )
  assert.deepEqual(parseTrending('<main>No repositories</main>'), [])
})

test('JSON sources keep metadata and omit ended conferences', () => {
  const url = 'https://example.org/story'
  const post = {
    title: 'News',
    url,
    description: 'About',
    published_at: '2020-02-02',
    tag_list: ['go'],
    social_image: '',
    cover_image: '',
    public_reactions_count: 19,
    comments_count: 2,
  }
  assert.equal(parseDevto([post])[0].points_count, 19)
  assert.equal(
    parseLobsters([
      {
        ...post,
        comments_url: url,
        created_at: post.published_at,
        tags: [],
        score: 4,
        comment_count: 9,
      },
    ])[0].comments_count,
    9
  )
  assert.equal(
    parseConferences(
      [{ url, name: 'Old', startDate: '2024-01-01' }],
      'go',
      Date.parse('2025-01-01')
    ).length,
    0
  )
})

test('combined feed rotates through available sources and removes duplicate URLs', () => {
  const post = (title: string) => article('source', 'https://example.org/' + title, title, '')
  assert.deepEqual(
    mergeFeeds([[post('a'), post('b')], [], [post('c'), post('b'), post('d')]]).map((x) => x.title),
    ['a', 'c', 'b', 'd']
  )
})

test('the combined feed follows dashboard order and only waits for selected sources', () => {
  const hn = { type: 'supported', value: 'hackernews', label: 'Hacker News' } as const
  const rss = { type: 'rss', value: 'rss:one', label: 'One' } as const
  const story = article('hackernews', 'https://example.org/story', 'Story', '')
  const post = article('customFeed', 'https://example.org/post', 'Post', '')
  const sources = new Map<string, FeedSource>([
    ['github', { isLoading: true }],
    [hn.value, { isLoading: true }],
    [rss.value, { isLoading: false, data: [] }],
  ])
  assert.match(combinedFeed([], sources).error!, /Choose a source/)
  assert.match(combinedFeed([rss], sources).error!, /No stories/)
  assert.deepEqual(combinedFeed([rss, hn], sources), { data: [], isLoading: true, error: null })
  sources.set(rss.value, { data: [post], isLoading: false })
  const labeled = { ...post, source: rss.value, rssLabel: rss.label }
  assert.deepEqual(combinedFeed([rss, hn], sources), {
    data: [labeled],
    isLoading: false,
    error: null,
  })
  sources.set(hn.value, { data: [story], isLoading: false })
  assert.deepEqual(combinedFeed([rss, hn], sources).data, [labeled, story])
  assert.deepEqual(combinedFeed([hn, rss], sources).data, [story, labeled])
})

test('sorting articles preserves the original order for resetting the feed', () => {
  const first = article('devto', 'https://example.org/one', 'First', '2026-01-01')
  const second = article('devto', 'https://example.org/two', 'Second', '2026-01-02')
  first.comments_count = 4
  second.points_count = 10
  const posts = [first, second]
  assert.deepEqual(orderArticles(posts, 'points_count'), [second, first])
  assert.deepEqual(orderArticles(posts, 'comments_count'), [first, second])
  assert.deepEqual(orderArticles(posts, 'published_at'), [second, first])
  assert.deepEqual(orderArticles(posts, 'ranking'), [first, second])
})

test('combined feed keeps the saved RSS source ID separate from its display name', () => {
  const post = article('customFeed', 'https://example.org/post', 'Post', '')
  const [item] = withRssSource([post], 'rss:sample', 'Sample news')
  assert.equal(post.source, 'customFeed')
  assert.ok(!('rssLabel' in post))
  assert.equal(item.source, 'rss:sample')
  assert.equal(item.rssLabel, 'Sample news')
  assert.equal(item.id, post.id)
})

test('article filters send only supported topics or pages to publishers', () => {
  assert.deepEqual(articleFilters('medium', []), { tag: 'programming', localTags: [] })
  assert.deepEqual(articleFilters('devto', ['c++']), { tag: 'cpp', localTags: [] })
  assert.deepEqual(articleFilters('devto', ['go', 'rust']), { tag: '', localTags: ['go', 'rust'] })
  assert.deepEqual(articleFilters('hashnode', ['go']), { tag: '', localTags: ['go'] })
  assert.deepEqual(articleFilters('lobsters', ['go']), { tag: '', localTags: [] })
  assert.deepEqual(articleFilters('hackernews', ['go'], 'show'), { tag: 'show', localTags: [] })
})

test('local topic priority keeps the requested order within matches and other stories', () => {
  const posts = ['New to machine learning', 'MachineLearning', 'Building a compiler', 'Rust'].map(
    (title, i) => article('hashnode', 'https://example.org/' + i, title, '2026-01-0' + (i + 1))
  )
  const newest = orderArticles(posts, 'published_at')
  assert.deepEqual(prioritize(newest, ['machine learning']), [
    posts[1],
    posts[0],
    posts[3],
    posts[2],
  ])
  assert.equal(prioritize(newest, []), newest)
})

test('feed timestamps keep their labels across past and future unit boundaries', () => {
  const now = Date.UTC(2026, 6, 1)
  const label = (seconds: number) => relativeTime(now + seconds * 1000, now)
  assert.equal(label(-9), 'just now')
  assert.equal(label(9), 'right now')
  assert.equal(label(-10), '10 seconds ago')
  assert.equal(label(60), 'in 1 minute')
  assert.equal(label(-3600), '1 hour ago')
  assert.equal(label(-6 * 86400), '6 days ago')
  assert.equal(label(7 * 86400), 'in 1 week')
  assert.equal(label(-31 * 86400), '1 month ago')
  assert.equal(label(-365 * 86400), '1 year ago')
})

test('dashboard timestamps distinguish minutes from months and preserve future dates', () => {
  const now = Date.UTC(2026, 6, 1)
  const label = (seconds: number) => relativeTime(now + seconds * 1000, now, 'short')
  assert.equal(label(-9), 'now')
  assert.equal(label(-10), '10s')
  assert.equal(label(-60), '1m')
  assert.equal(label(-3600), '1h')
  assert.equal(label(-6 * 86400), '6d')
  assert.equal(label(-7 * 86400), '1w')
  assert.equal(label(-31 * 86400), '1mo')
  assert.equal(label(-365 * 86400), '1y')
  assert.equal(label(3600), 'in 1h')
})
