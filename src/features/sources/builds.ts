import { DomUtils, parseDocument } from 'htmlparser2'
import type { Article } from 'src/types'
import { parseBluesky, type ParsedPost } from '../social/model'
import { buildPublishers, type BuildSource, feeds } from './endpoints'
import { fieldText } from './json'
import { article, byClass, firstTag, hasClass, parseSyndication, safeLink, text } from './parsers'

function parseHandmade(html: string): Article[] {
  // The carousel repeats the first few projects. The cards include the full featured list.
  const rows = DomUtils.findAll((el) => hasClass(el, 'project-card'), parseDocument(html))
  return rows.flatMap((row) => {
    const url = safeLink(row.attribs.href, feeds.handmade)
    const title = text(firstTag('h3', row))
    if (!title || !/^https:\/\/[\w-]+\.handmade\.network\/$/.test(url)) return []
    const creators = DomUtils.getElementsByTagName('span', row).map(text).filter(Boolean)
    return {
      ...article('handmade', url, title),
      description: text(byClass(row, 'blurb')),
      creator: creators.join(', '),
    }
  })
}

function parseHackaday(html: string): Article[] {
  const rows = DomUtils.findAll((el) => hasClass(el, 'project-item'), parseDocument(html))
  return rows.flatMap((row) => {
    const heading = firstTag('h3', row)
    const title = text(heading)
    const link = heading && firstTag('a', heading)
    const url = safeLink(link?.attribs.href, feeds.hackaday)
    if (!title || !/^https:\/\/hackaday\.io\/project\/\d+[-\w]*$/.test(url)) return []
    // Request a small thumbnail from the publisher. Never render the inline style.
    const cover = byClass(row, 'project-item-cover')?.attribs
    const photo = cover?.['data-src'] || cover?.style?.match(/url\(['"]?([^'")]+)['"]?\)/)?.[1]
    const file = photo?.match(
      /^https:\/\/cdn\.hackaday\.io\/images\/resize\/\d+x\d+\/([\w.-]+)$/
    )?.[1]
    return {
      ...article('hackaday', url, title),
      description: text(byClass(row, 'project-item-title')),
      creator: text(byClass(row, 'identity-card')),
      image_url: file ? 'https://cdn.hackaday.io/images/resize/150x150/' + file : '',
    }
  })
}

function parseConsole(xml: string): Article[] {
  // The update feed can include edits to old reviews. Link to the newest review per tool.
  const { items } = parseSyndication(xml, feeds.console, 'console')
  const tools = new Set<string>()
  return items
    .sort((a, b) => b.published_at - a.published_at)
    .flatMap((item) => {
      const path = item.url.split(/[?#]/)[0]
      if (!/^https:\/\/console\.dev\/tools\/[\w.-]+\/?$/.test(path) || tools.has(path)) return []
      if (/^(sponsor|ad):/i.test(item.title)) return []
      tools.add(path)
      return {
        ...item,
        title: item.title.replace(/ — reviewed \d{4}-\d\d-\d\d$/, ''),
        // Only the short tool label precedes the review. Leave the assessment on Console.
        description: item.description?.match(/^(.{1,120}?) What we like\b/)?.[1],
        image_url: '',
      }
    })
}

function terminalTool({ post, links, title }: ParsedPost): Article[] {
  // Terminal Trove usually puts the tool's link preview in a reply to its demo.
  const url = safeLink(links[0])
  const match = fieldText(title).match(/^(.+?) - (.+) - Terminal Trove$/)
  if (!match || !/^https:\/\/terminaltrove\.com\/[\w.-]+\/?$/.test(url)) return []
  return [
    {
      ...article('terminaltrove', url, match[1]),
      description: match[2],
      published_at: post.time,
    },
  ]
}

function hardwarePreviews({ post, links, title, description }: ParsedPost): Article[] {
  if (!/coming soon/i.test(post.text)) return []
  // Roundups name several projects. Pair each caption with the full URL from the
  // corresponding link facet, since the visible link text is often truncated.
  const captions = post.text.split(/(?:https?:\/\/)?(?:www\.)?crowdsupply\.com\/\S+/i)
  const projectLink = /^https:\/\/www\.crowdsupply\.com\/[\w-]+\/[\w-]+\/?$/
  const [preview, ...facets] = links.map((value) => safeLink(value))
  const urls = new Set(facets.filter((url) => projectLink.test(url)))
  if (projectLink.test(preview)) urls.add(preview)
  return [...urls].flatMap((url, index) => {
    const item = { ...article('crowdsupply', url, fieldText(title)), published_at: post.time }
    if (url === preview && item.title) return { ...item, description: fieldText(description) }
    const caption = captions[index]
      ?.trim()
      .split(/\n/)
      .at(-1)
      ?.replace(/^.*?coming soon(?: to [\w ]+)?[!: ]*/i, '')
      .replace(/^(?:\d+\.\s*)?[^\p{L}\p{N}]*/u, '')
      .trim()
    if (!caption || /^powered by\b/i.test(caption)) return []
    const [name, detail] = caption.split(/\s*[-–—]\s+(.+)/)
    if (!name || name.length > 80 || name.endsWith(':')) return []
    return { ...item, title: name, description: detail }
  })
}

function parseBuildAnnouncements(source: keyof typeof buildPublishers, body: string): Article[] {
  const data = JSON.parse(body)
  if (!Array.isArray(data?.feed)) return []
  const seen = new Set<string>()
  return parseBluesky(data).flatMap((entry) => {
    const { actor, time, text } = entry.post
    if (actor !== buildPublishers[source] || !Number.isFinite(time)) return []
    if (/\b(?:sponsored|paid partnership)\b|#ad\b/i.test(text)) return []
    const items = source === 'terminaltrove' ? terminalTool(entry) : hardwarePreviews(entry)
    return items.filter((item) => {
      if (seen.has(item.url)) return false
      seen.add(item.url)
      return true
    })
  })
}

const parsers: Record<BuildSource, (body: string) => Article[]> = {
  handmade: parseHandmade,
  hackaday: parseHackaday,
  terminaltrove: (body) => parseBuildAnnouncements('terminaltrove', body),
  crowdsupply: (body) => parseBuildAnnouncements('crowdsupply', body),
  console: parseConsole,
}

export function parseBuilds(source: BuildSource, body: string): Article[] {
  const items = parsers[source](body)
  if (!items.length) throw new Error('This source did not return any readable projects.')
  return items
}
