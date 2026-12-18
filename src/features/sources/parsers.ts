import { type AnyNode, type Element, isTag, type ParentNode } from 'domhandler'
import { DomUtils, parseDocument } from 'htmlparser2'
import type { Article, Repository, TrendingPeriod } from 'src/types'
import { trendingResults } from './endpoints'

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

const byTag = DomUtils.getElementsByTagName

export function text(element?: AnyNode | null): string {
  return element ? DomUtils.textContent(element).replace(/\s+/g, ' ').trim() : ''
}

export function firstTag(name: string, root: ParentNode | Element[]): Element | undefined {
  return byTag(name, root, true, 1)[0]
}

export function hasClass(el: AnyNode | null, name: string): boolean {
  return !!el && isTag(el) && !!el.attribs.class?.split(/\s+/).includes(name)
}

export function byClass(row: Element, name: string): Element | null {
  return DomUtils.findOne((el) => hasClass(el, name), row.children)
}

function count(value: string): number {
  return parseInt(value.replace(/,/g, ''), 10) || 0
}

export function article(source: string, url: string, title: string, published = ''): Article {
  return {
    id: source + ':' + url,
    source,
    url,
    title: title.trim(),
    published_at: Date.parse(published) || 0,
    tags: [],
    image_url: '',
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

function readExcerpt(item: Article, entry: Element, base: string): void {
  const media =
    children(entry, 'media:thumbnail')[0] ||
    children(entry, 'media:content')[0] ||
    children(entry, 'enclosure').find((n) => n.attribs.type?.startsWith('image/'))
  item.image_url = safeLink(media?.attribs.url, base)
  const description =
    field(entry, 'description') || field(entry, 'content') || field(entry, 'summary')
  if (!description) return

  const fragment = parseDocument(description.slice(0, 30_000))
  item.description = text(firstTag('p', fragment) || fragment).slice(0, 240)
  if (item.image_url) return

  const image = DomUtils.findOne((el) => el.name === 'img' && el.attribs.width !== '1', fragment)
  item.image_url = safeLink(image?.attribs.src, base)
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
    readExcerpt(item, entry, base)
    return item
  })
  return {
    title: field(channel, 'title') || new URL(base).hostname,
    link: link(channel) || new URL(base).origin,
    items,
  }
}

export function parseHackerNews(html: string): Article[] {
  const doc = parseDocument(html)
  const rows = byTag('tr', doc).filter((el) => hasClass(el, 'athing'))
  return rows.flatMap((row) => {
    const title = DomUtils.findOne(
      (el) => el.name === 'a' && hasClass(el.parent, 'titleline'),
      row.children
    )
    const url = safeLink(title?.attribs.href, 'https://news.ycombinator.com/')
    const meta = DomUtils.nextElementSibling(row)
    if (!url || !title || !meta) return []
    const date = byClass(meta, 'age')?.attribs.title?.split(' ')[0] || ''
    const id = row.attribs.id
    const item = article('hackernews', url, text(title), date.replace(/(T\d\d:\d\d:\d\d)$/, '$1Z'))
    item.id = 'hackernews:' + id
    item.canonical_url = 'https://news.ycombinator.com/item?id=' + id
    item.points_count = count(text(byClass(meta, 'score')))
    item.comments_count = count(text(meta).match(/[\d,]+ comments?/)?.[0] || '')
    return item
  })
}

export function parseTrending(html: string, period: TrendingPeriod = 'daily'): Repository[] {
  const doc = parseDocument(trendingResults(html))
  const rows = byTag('article', doc).filter((el) => hasClass(el, 'Box-row'))
  return rows.flatMap((row) => {
    const path = firstTag('a', byTag('h2', row))?.attribs.href || ''
    if (!/^\/[\w.-]+\/[\w.-]+$/.test(path)) return []
    const technology = text(
      DomUtils.findOne((el) => el.attribs.itemprop === 'programmingLanguage', row.children)
    )
    const links = byTag('a', row)
    const linkCount = (suffix: string) =>
      count(text(links.find((el) => el.attribs.href?.endsWith(suffix))))
    const stars = linkCount('/stargazers')
    const recent = text(row).match(/([\d,]+) stars? (?:today|this week|this month)/)
    return {
      ...article('github', 'https://github.com' + path, path.slice(1)),
      technology,
      description: text(firstTag('p', row)),
      tags: technology ? [technology] : [],
      stars_count: stars,
      points_count: stars,
      period,
      stars_in_range: recent ? count(recent[1]) : undefined,
      forks_count: linkCount('/forks'),
    }
  })
}

export function parseHashnode(html: string): Article[] {
  return byTag('article', parseDocument(html)).flatMap((row) => {
    const title = firstTag('h3', row)
    const url = safeLink(title?.parent && isTag(title.parent) && title.parent.attribs.href)
    if (!url || !title) return []
    const item = article(
      'hashnode',
      url,
      text(title),
      firstTag('time', row)?.attribs.datetime || ''
    )
    const links = byTag('a', row).filter((el) => 'aria-label' in el.attribs)
    const upvote = byTag('button', row).find((el) => el.attribs['aria-label'] === 'Upvote')
    item.description = text(firstTag('p', row))
    item.image_url = safeLink(firstTag('img', links)?.attribs.src)
    item.points_count = count(text(upvote))
    item.comments_count = count(text(links.find((el) => el.attribs['aria-label'] === 'Comment')))
    return item
  })
}
