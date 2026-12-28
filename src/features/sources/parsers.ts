import { type AnyNode, type Element } from 'domhandler'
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
  return byTag(node.name.startsWith('atom:') ? 'atom:' + name : name, node.children, false)
}

function field(node: Element, name: string): string {
  return text(children(node, name)[0])
}

function headline(node: Element): string {
  const title = children(node, 'title')[0]
  const value = text(title)
  return title?.attribs.type === 'html' ? text(parseDocument(value)) : value
}

function readExcerpt(item: Article, entry: Element): void {
  const description =
    field(entry, 'description') || field(entry, 'content') || field(entry, 'summary')
  if (!description) return

  const fragment = parseDocument(description.slice(0, 30_000))
  // Some feeds lead with an empty image, a pull-quote label or a repeat of the headline.
  const paragraphs = byTag('p', fragment, true)
  const candidates = paragraphs.length ? paragraphs.map(text) : [text(fragment)]
  const excerpt = candidates.find(
    (line) =>
      line && line !== item.title && !/^(quote|read more|continue reading)[.…:]*$/i.test(line)
  )
  if (excerpt)
    item.description = excerpt.length > 240 ? excerpt.slice(0, 239).trimEnd() + '…' : excerpt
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
  const root = DomUtils.findOne(() => true, doc.children, false)
  const atom = root?.name === 'feed' || root?.name === 'atom:feed'
  const rdf = root?.name === 'rdf:rdf'
  const channel = atom ? root : root && (rdf || root.name === 'rss') && children(root, 'channel')[0]
  if (!root || !channel) throw new Error('The source did not return an RSS or Atom feed.')
  const rootBase = safeLink(root.attribs['xml:base'], base) || base
  const channelBase = atom ? rootBase : safeLink(channel.attribs['xml:base'], rootBase) || rootBase
  const link = (node: Element, parent: string) => {
    for (const el of children(node, 'link')) {
      if (el.attribs.rel && el.attribs.rel !== 'alternate') continue
      const href = safeLink(
        el.attribs.href || text(el),
        safeLink(el.attribs['xml:base'], parent) || parent
      )
      if (href) return href
    }
    return ''
  }
  const entryName = atom ? (root.name === 'atom:feed' ? 'atom:entry' : 'entry') : 'item'
  const entries = byTag(entryName, (rdf ? root : channel).children, false, 100)
  const seen = new Set<string>()
  const items = entries.flatMap((entry) => {
    const parent = rdf ? rootBase : channelBase
    const entryBase = safeLink(entry.attribs['xml:base'], parent) || parent
    const guid = children(entry, 'guid')[0]
    const fallback = atom
      ? field(entry, 'id')
      : guid?.attribs.ispermalink === 'false'
        ? ''
        : text(guid)
    const url =
      link(entry, entryBase) ||
      safeLink(fallback) ||
      safeLink(entry.attribs['rdf:about'], entryBase)
    let title = headline(entry)
    if (!title && source === 'customFeed') {
      const summary = field(entry, 'description') || field(entry, 'summary')
      const plain = text(parseDocument(summary.slice(0, 2000)))
      title = plain.length > 140 ? plain.slice(0, 139).trimEnd() + '…' : plain
    }
    if (!url || !title || seen.has(url)) return []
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
    if (source === 'customFeed') seen.add(url)
    if (source === 'androidweekly') item.url = item.url.replace(/\/rss\.xml$/, '')
    // Digest excerpts often include sponsor blocks. Link to the issue itself.
    if (['androidweekly', 'thisweekinreact', 'weeklytf', 'customFeed'].includes(source)) return item
    readExcerpt(item, entry)
    return item
  })
  if (source === 'customFeed' && !items.length) {
    throw new Error('This feed has no readable entries yet.')
  }
  return {
    title: headline(channel) || new URL(base).hostname,
    link: link(channel, channelBase) || new URL(base).origin,
    items,
  }
}
