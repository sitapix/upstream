import assert from 'node:assert/strict'
import { globSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import test from 'node:test'
import { parseConsole } from '../src/features/sources/console'
import { relativeTime } from '../src/utils/relativeTime'
import { articleFilters, orderArticles, prioritize } from '../src/features/sources/articleSettings'
import {
  customFeedUrl,
  optionalSite,
  selectedSites,
  sitePattern,
  subscriptionUrl,
} from '../src/features/sources/access'
import { feedUrl, feeds, MAX_BYTES, readFeed } from '../src/features/sources/endpoints'
import { parseConferences, parseDevto } from '../src/features/sources/json'
import { article, parseSyndication } from '../src/features/sources/parsers'
import {
  combinedFeed,
  type FeedSource,
  mergeFeeds,
  withRssSource,
} from '../src/features/feed/api/merge'

test('the web helper accepts only configured feeds and topics', () => {
  for (const source of [
    'https://example.org',
    'constructor',
    '__proto__',
    'not-a-source',
    'datadog',
    'logrocket',
    'lobsters',
    'krebs',
    'github',
    'hackernews',
    'hashnode',
    'handmade',
    'hackaday',
    'terminaltrove',
    'crowdsupply',
    'kickstarter',
    'kickstarter-movers',
    'kickstarter-launches',
    'kickstarter-detail',
  ]) {
    assert.throws(() => feedUrl(source))
  }
  assert.throws(() => feedUrl('medium', '../settings'))
  assert.throws(() => feedUrl('devto', 'swift&top=1'))
  assert.equal(feedUrl('devto', 'c#'), 'https://dev.to/api/articles?per_page=40&tag=c%23')
})

test('first-party UI code avoids raw HTML insertion even without Trusted Types support', () => {
  const scripts = globSync(['src/**/*.{ts,tsx,js,jsx}', 'public/*.js'])
  assert.ok(scripts.includes(join('src', 'index.tsx')))
  for (const file of scripts) {
    assert.doesNotMatch(
      readFileSync(file, 'utf8'),
      /\b(?:dangerouslySetInnerHTML|innerHTML|outerHTML|insertAdjacentHTML|setHTMLUnsafe)\b/,
      file + ' must render publisher content as text'
    )
  }
})

test('site access is optional and limited to specific publishers chosen by the user', () => {
  const manifest = JSON.parse(readFileSync('public/base.manifest.json', 'utf8'))
  assert.deepEqual(manifest.host_permissions ?? [], [])
  assert.match(manifest.content_security_policy.extension_pages, /img-src 'self' data:(;|$)/)
  assert.deepEqual(manifest.optional_host_permissions, ['https://*/*'])
  assert.equal(optionalSite('krebs'), undefined)
  const cors = new Set(['duckdb', 'devto', 'freecodecamp', 'sentry', 'thisweekinreact', 'weeklytf'])
  for (const id of [...Object.keys(feeds), 'medium', 'devto']) {
    const url = new URL(feedUrl(id))
    assert.equal(url.protocol, 'https:')
    const site = url.origin + '/*'
    assert.equal(optionalSite(id), cors.has(id) ? undefined : site)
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
  assert.ok(!('image_url' in post))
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

test('RSS reads direct fields and skips all remote images in excerpts', () => {
  const xml = `<rss><channel><item><author><title>Author</title></author>
    <title>Post</title><link>/post</link><description><![CDATA[
    <img width="1" src="/pixel"><p>First paragraph</p><img src="/cover.jpg">
    ]]></description></item></channel></rss>`
  const [post] = parseSyndication(xml, 'https://example.org/feed', 'medium').items
  assert.equal(post.title, 'Post')
  assert.equal(post.description, 'First paragraph')
  assert.doesNotMatch(JSON.stringify(post), /pixel|cover\.jpg/)
})

test('RSS previews skip image-only paragraphs, repeated titles and quote labels', () => {
  const xml =
    '<rss><channel><item><title>Post</title><link>/post</link><description><![CDATA[' +
    '<p><img src="/media"></p><p>Post</p><blockquote><p>Quote</p><p>The actual preview.</p></blockquote>' +
    ']]></description></item></channel></rss>'
  const [post] = parseSyndication(xml, 'https://example.org/feed', 'duckdb').items
  assert.equal(post.description, 'The actual preview.')
})

test('Console shows one review per tool by publication date and omits ads and review text', () => {
  const entry = (title: string, path: string, date: string) => `
    <entry><title>${title} — reviewed ${date}</title><link href="${path}"/>
      <updated>2026-08-01</updated><published>${date}</published>
      <content type="text">UI framework.&#10;&#10;What we like&#10;The review itself.</content>
    </entry>`
  const items = parseConsole(
    `<feed>
    ${entry('Old name', '/tools/kit#old', '2023-06-02')}
    ${entry('Other', '/tools/other', '2025-05-01')}
    ${entry('Kit', '/tools/kit#new', '2026-06-02')}
    ${entry('Sponsor: Tool', '/tools/ad', '2026-06-05')}
    ${entry('Redirect', '/out/link-ad', '2026-06-05')}
  </feed>`
  )
  assert.deepEqual(
    items.map((item) => item.title),
    ['Kit', 'Other']
  )
  assert.equal(items[0].url, 'https://console.dev/tools/kit#new')
  assert.equal(items[0].description, 'UI framework.')
  assert.equal(items[0].published_at, Date.parse('2026-06-02'))
})

test('JSON sources keep metadata and omit ended conferences', () => {
  const url = 'https://example.org/story'
  const post = {
    title: 'News',
    url,
    description: 'About',
    published_at: '2020-02-02',
    tag_list: ['go'],
    cover_image: '',
    public_reactions_count: 19,
    comments_count: 2,
  }
  assert.equal(parseDevto([post])[0].points_count, 19)
  assert.equal(parseDevto([post])[0].comments_count, 2)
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
  assert.equal(combinedFeed([rss], sources).error, null)
  sources.set(rss.value, { isLoading: false, error: new Error('offline') })
  assert.match(combinedFeed([rss], sources).error!, /load your feeds/)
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

test('article filters send only supported topics to publishers', () => {
  assert.deepEqual(articleFilters('medium', []), { tag: 'programming', localTags: [] })
  assert.deepEqual(articleFilters('devto', ['c++']), { tag: 'cpp', localTags: [] })
  assert.deepEqual(articleFilters('devto', ['go', 'rust']), { tag: '', localTags: ['go', 'rust'] })
  assert.deepEqual(articleFilters('freecodecamp', ['go']), { tag: '', localTags: ['go'] })
  assert.deepEqual(articleFilters('sentry', ['go']), { tag: '', localTags: [] })
})

test('local topic priority keeps the requested order within matches and other stories', () => {
  const posts = ['New to machine learning', 'MachineLearning', 'Building a compiler', 'Rust'].map(
    (title, i) => article('freecodecamp', 'https://example.org/' + i, title, '2026-01-0' + (i + 1))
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

test('RSS subscriptions preserve filters, omit fragments and only normalize confirmed slash redirects', () => {
  const feed = customFeedUrl('  https://EXAMPLE.org:443/blog/feed?tag=rust#post  ')
  assert.equal(feed.href, 'https://example.org/blog/feed?tag=rust')
  assert.equal(
    subscriptionUrl(feed, 'https://example.org/blog/feed/?tag=rust'),
    'https://example.org/blog/feed/?tag=rust'
  )
  assert.equal(subscriptionUrl(feed, 'https://cdn.example.org/blog/feed/?tag=rust'), feed.href)
  assert.equal(subscriptionUrl(feed, 'https://example.org/blog/feed/?signed=123'), feed.href)
  assert.equal(subscriptionUrl(feed, 'https://example.org/other'), feed.href)
  for (const invalid of [
    'example.org/rss',
    'http://example.org/feed',
    'https://user:pw@example.org/rss',
    'https://*/feed',
  ]) {
    assert.throws(() => customFeedUrl(invalid))
  }
})

test('custom Atom handles XML bases, namespace prefixes, HTML titles and URL identifiers', () => {
  const xml = `<?xml version="1.0"?><atom:feed xmlns:atom="http://www.w3.org/2005/Atom" xml:base="../news/">
    <atom:title type="html">Engineering &amp;amp; &lt;i&gt;design&lt;/i&gt;</atom:title>
    <atom:link rel="self" href="feed.xml"/><atom:link rel="alternate" href="./"/>
    <atom:entry xml:base="posts/"><atom:title>Article one</atom:title>
      <atom:link href="javascript:alert(1)"/><atom:link xml:base="2026/" href="one"/></atom:entry>
    <atom:entry><atom:title>Another article</atom:title><atom:id>https://example.org/2</atom:id></atom:entry>
    <atom:entry><atom:title>No link</atom:title><atom:id>urn:uuid:123</atom:id></atom:entry>
  </atom:feed>`
  const feed = parseSyndication(xml, 'https://example.org/blog/feeds/current.xml', 'customFeed')
  assert.equal(feed.title, 'Engineering & design')
  assert.equal(feed.link, 'https://example.org/blog/news/')
  assert.deepEqual(
    feed.items.map((row) => row.url),
    ['https://example.org/blog/news/posts/2026/one', 'https://example.org/2']
  )
})

test('custom RSS keeps a single entry per link from the first load and handles titleless stories', () => {
  const xml = `<rss><channel>
    <item><description><![CDATA[<p>A short <b>summary</b> &amp; a link</p>]]></description>
    <guid>https://example.org/blog/1</guid></item>
    <item><title>Duplicate</title><link>1</link></item>
    <item><title>Not a link</title><guid isPermaLink="false">https://example.org/id</guid></item>
    </channel></rss>`
  const feed = parseSyndication(xml, 'https://example.org/blog/feed', 'customFeed')
  assert.deepEqual(
    feed.items.map((row) => row.title),
    ['A short summary & a link']
  )
  const rdf =
    '<rdf:RDF><channel><title>Older RSS</title></channel><item rdf:about="/entry"><title>Post</title></item></rdf:RDF>'
  assert.equal(
    parseSyndication(rdf, feed.link, 'customFeed').items[0].url,
    'https://example.org/entry'
  )
})

test('empty, unusable and non-feed refreshes fail instead of overwriting cached stories', () => {
  const parse = (body: string) => parseSyndication(body, 'https://example.org/feed', 'customFeed')
  assert.throws(() => parse('<rss><channel/></rss>'), /no readable entries/)
  assert.throws(
    () => parse('<feed><entry><title>Bad</title><link href="data:,bad"/></entry></feed>'),
    /no readable entries/
  )
  assert.throws(() => parse('<html><feed><entry/></feed></html>'), /RSS or Atom/)
})
