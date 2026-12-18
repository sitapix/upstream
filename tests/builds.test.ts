import assert from 'node:assert/strict'
import test from 'node:test'
import { parseBuilds } from '../src/features/sources/builds'
import { buildPublishers, feedUrl, isBuildSource } from '../src/features/sources/endpoints'

test('Builds sources only fetch fixed destinations, including the two publisher accounts', () => {
  for (const source of ['handmade', 'hackaday', 'terminaltrove', 'crowdsupply', 'console']) {
    assert.ok(isBuildSource(source))
    assert.equal(feedUrl(source, 'other'), feedUrl(source))
  }
  for (const [source, actor] of Object.entries(buildPublishers)) {
    const url = new URL(feedUrl(source))
    assert.equal(url.origin, 'https://public.api.bsky.app')
    assert.equal(url.searchParams.get('actor'), actor)
  }
  assert.equal(isBuildSource('constructor'), false)
  assert.equal(feedUrl('console'), 'https://console.dev/reviews/feed.xml')
})

test('Handmade uses the featured project cards once and preserves creator credits', () => {
  const projects = parseBuilds(
    'handmade',
    `
    <div class="gallery-project"><a href="https://paint.handmade.network">Duplicate</a></div>
    <a class="project-card flex" href="https://paint.handmade.network">
      <h3>Paint &amp; Ink</h3><div class="blurb">Draw <b>layers</b></div>
      <span>Rin</span><span>Lee</span>
    </a>
    <a class="project-card" href="https://paint.handmade.network.example.org"><h3>Fake</h3></a>
    <a class="project-card" href="javascript:void(0)"><h3>Bad</h3></a>`
  )
  assert.equal(projects.length, 1)
  const [project] = projects
  assert.equal(project.id, 'handmade:https://paint.handmade.network/')
  assert.equal(project.title, 'Paint & Ink')
  assert.equal(project.description, 'Draw layers')
  assert.equal(project.creator, 'Rin, Lee')
  assert.equal(project.published_at, 0)
})

test('Hackaday accepts both photo layouts and only loads thumbnails from its CDN', () => {
  const thumb = 'https://cdn.hackaday.io/images/resize/600x600/light.png'
  const markup = (href: string, cover: string) => `
    <div class="project-item">
      <div class="project-item-cover" ${cover}></div>
      <div class="project-item-title">A small solar watch</div>
      <h3><a href="${href}">Light</a></h3>
      <span class="identity-card"><a href="/author">Kai</a></span>
    </div>`
  const items = parseBuilds(
    'hackaday',
    markup('/project/42-light', `style="background-image: url(${thumb})"`) +
      markup('/project/43-watch', `data-src="${thumb}"`) +
      markup('/project/44-clock', 'data-src="https://example.org/unrelated.png"') +
      markup('https://example.org/project/45-other', '')
  )
  assert.equal(items.length, 3)
  assert.equal(items[0].url, 'https://hackaday.io/project/42-light')
  assert.equal(items[0].creator, 'Kai')
  assert.equal(items[0].description, 'A small solar watch')
  assert.equal(items[0].image_url, thumb.replace('600x600', '150x150'))
  assert.equal(items[1].image_url, items[0].image_url)
  assert.equal(items[2].image_url, '')
})

test('Console shows one review per tool by publication date and omits ads and review text', () => {
  const entry = (title: string, path: string, date: string) => `
    <entry><title>${title} — reviewed ${date}</title><link href="${path}"/>
      <updated>2026-08-01</updated><published>${date}</published>
      <content type="text">UI framework.&#10;&#10;What we like&#10;The review itself.</content>
    </entry>`
  const items = parseBuilds(
    'console',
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

function announcement(
  did: string,
  text: string,
  links: string[],
  preview?: { uri: string; title: string; description?: string }
) {
  return {
    post: {
      uri: 'at://' + did + '/app.bsky.feed.post/abc123',
      author: { handle: 'publisher.bsky.social', did },
      record: {
        text,
        createdAt: '2026-06-15T09:00:00Z',
        facets: links.map((uri) => ({ features: [{ uri }] })),
      },
      embed: { external: preview },
    },
  }
}

test('Terminal Trove accepts its own tool previews, excluding reposts, ads and blog links', () => {
  const publisher = buildPublishers.terminaltrove
  const preview = {
    uri: 'https://terminaltrove.com/sound/',
    title: 'sound - Mix audio. - Terminal Trove',
  }
  const tool = announcement(publisher, 'Try sound', [], preview)
  const feed = [
    tool,
    tool,
    announcement('did:plc:other', 'Repost', [], {
      ...preview,
      uri: 'https://terminaltrove.com/another/',
    }),
    announcement(publisher, 'Sponsored', [], { ...preview, uri: 'https://terminaltrove.com/ad/' }),
    announcement(publisher, 'Q&A', [], {
      ...preview,
      uri: 'https://terminaltrove.com/blog/q-and-a/',
    }),
  ]
  const items = parseBuilds('terminaltrove', JSON.stringify({ feed }))
  assert.equal(items.length, 1)
  assert.equal(items[0].title, 'sound')
  assert.equal(items[0].description, 'Mix audio.')
  assert.equal(items[0].url, preview.uri)
})

test('Crowd Supply splits roundup posts into direct project links and favors publisher previews', () => {
  const publisher = buildPublishers.crowdsupply
  const base = 'https://www.crowdsupply.com/maker/'
  const feed = [
    announcement(publisher, 'Coming soon! A board', [base + 'board'], {
      uri: base + 'board',
      title: 'Mini Board',
      description: 'A tiny board.',
    }),
    announcement(
      publisher,
      'COMING SOON!!\n1. A-B - open hardware www.crowdsupply.com/maker/a...\n2. Mixer - a synth www.crowdsupply.com/maker/m...',
      [base + 'a-b', base + 'mixer'],
      { uri: base + 'mixer', title: 'Mixer', description: 'A synth' }
    ),
    announcement(publisher, 'Already available', [base + 'old']),
    announcement(publisher, 'Coming soon! Demo', [base + 'demo/updates']),
    announcement(publisher, 'Coming soon! Another', ['https://example.org/maker/other']),
  ]
  const items = parseBuilds('crowdsupply', JSON.stringify({ feed }))
  assert.deepEqual(
    items.map((item) => item.title),
    ['Mini Board', 'A-B', 'Mixer']
  )
  assert.equal(items[0].description, 'A tiny board.')
  assert.equal(items[1].url, base + 'a-b')
  assert.equal(items[1].description, 'open hardware')
  assert.equal(items[2].description, 'A synth')
})

test('unreadable Builds responses surface an error instead of a successful empty feed', () => {
  assert.throws(() => parseBuilds('handmade', '<html>Hold on</html>'), /readable projects/)
  assert.throws(() => parseBuilds('terminaltrove', '{"feed":[]}'), /readable projects/)
})
