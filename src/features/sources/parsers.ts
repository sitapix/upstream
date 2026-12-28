import { type AnyNode, type Element, type ParentNode } from 'domhandler'
import { DomUtils, parseDocument } from 'htmlparser2'
import type { Article } from 'src/types'

export function safeLink(value: unknown, base?: string): string {
  if (typeof value !== 'string' || !value.trim()) return ''
  try {
    const url = new URL(value.trim(), base)
    if (!['https:', 'http:'].includes(url.protocol) || url.username || url.password) return ''
    return url.href
  } catch {
    return ''
  }
}

// A curated feed can itself link directly to a post or campaign. Check the
// hostname locally, without visiting it or following redirects.
const excludedHosts = [
  'twitter.com',
  'x.com',
  't.co',
  'threads.net',
  'threads.com',
  'bsky.app',
  'bsky.social',
  'mastodon.social',
  'facebook.com',
  'instagram.com',
  'linkedin.com',
  'tiktok.com',
  'reddit.com',
  'kickstarter.com',
  'kck.st',
  'indiegogo.com',
  'crowdsupply.com',
]

export function isPublisherStory({ url }: { url: string }): boolean {
  const host = new URL(url).hostname.replace(/\.$/, '')
  return !excludedHosts.some((domain) => host === domain || host.endsWith('.' + domain))
}

const byTag = DomUtils.getElementsByTagName

function text(element?: AnyNode | null): string {
  return element ? DomUtils.textContent(element).replace(/\s+/g, ' ').trim() : ''
}

function firstTag(name: string, root: ParentNode | Element[]): Element | undefined {
  return byTag(name, root, true, 1)[0]
}

export function article(source: string, url: string, title: string, published = ''): Article {
  return {
    id: source + ':' + url,
    source,
    url,
    title: title.trim(),
    published_at: Date.parse(published) || 0,
    tags: [],
    points_count: 0,
    comments_count: 0,
  }
}

function children(node: Element, name: string): Element[] {
  return byTag(name, node.children, false)
}

function field(node: Element, name: string): string {
  return text(children(node, name)[0])
}

function readExcerpt(item: Article, entry: Element): void {
  const description =
    field(entry, 'description') || field(entry, 'content') || field(entry, 'summary')
  if (!description) return

  const fragment = parseDocument(description.slice(0, 30_000))
  item.description = text(firstTag('p', fragment) || fragment).slice(0, 240)
}

// Parse untrusted markup as data only. Never mount the source DOM or inject its HTML.
export function parseSyndication(
  xml: string,
  base: string,
  source: string
): { title: string; link: string; items: Article[] } {
  const doc = parseDocument(xml, {
    xmlMode: true,
    lowerCaseTags: true,
    lowerCaseAttributeNames: true,
  })
  const channel = DomUtils.findOne((el) => el.name === 'channel' || el.name === 'feed', doc)
  if (!channel) throw new Error('The source did not return an RSS or Atom feed.')
  const link = (node: Element) => {
    const el = children(node, 'link').find(
      (el) => !el.attribs.rel || el.attribs.rel === 'alternate'
    )
    return safeLink(el?.attribs.href || text(el), base)
  }
  const entries = byTag((name) => name === 'item' || name === 'entry', doc, true, 100)
  const items = entries.flatMap((entry) => {
    const url = link(entry) || safeLink(field(entry, 'guid'))
    const title = field(entry, 'title')
    if (!url || !title) return []
    const date =
      field(entry, 'pubdate') ||
      field(entry, 'published') ||
      field(entry, 'updated') ||
      field(entry, 'dc:date')
    const item = article(source, url, title, date)
    item.tags = children(entry, 'category')
      .map((c) => c.attribs.term || text(c))
      .filter(Boolean)
      .slice(0, 8)
    if (
      /^\[(ad|sponsored)\]/i.test(title) ||
      item.tags.some((t) => /^(ad|sponsored|advertisement)$/i.test(t))
    )
      return []
    if (source === 'androidweekly') item.url = item.url.replace(/\/rss\.xml$/, '')
    // Digest excerpts often include sponsor blocks. Link to the issue itself.
    if (['androidweekly', 'thisweekinreact', 'weeklytf', 'customFeed'].includes(source)) return item
    readExcerpt(item, entry)
    return item
  })
  return {
    title: field(channel, 'title') || new URL(base).hostname,
    link: link(channel) || new URL(base).origin,
    items,
  }
}
