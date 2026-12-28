import type { BookmarkedPost } from 'src/features/bookmarks/types'
import type { FeedItemData } from 'src/types'

export function matchesText(query: string, ...fields: (string | undefined)[]) {
  const index = fields.join(' ').toLowerCase()
  return query
    .trim()
    .toLowerCase()
    .split(/\s+/)
    .every((term) => index.includes(term))
}

export type SearchHit = {
  title: string
  url: string
  source: string
  saved: boolean
  id?: string
  savedSource?: string
  matchedTag?: string
  excerpt?: string
}

// For short technology names, substring matches such as "go" in
// "Uncategorized" swamp the real results. Keep partial matches for free text.
const technologyTerms = new Map([
  ['go', /\bgo(?:lang)?\b/i],
  ['ai', /\b(?:(?:open|gen)?ai|artificial intelligence)\b/i],
  ['js', /\b(?:js|javascript)\b/i],
  ['ts', /\b(?:ts|typescript)\b/i],
  ['r', /\br\b/i],
  ['c', /\bc\b(?![+#])/i],
  ['rust', /\brust(?:lang)?\b/i],
])

function matchTerm(term: string) {
  const pattern = technologyTerms.get(term)
  return (value: string) => (pattern ? value.search(pattern) : value.toLowerCase().indexOf(term))
}

function excerptAround(text: string, position: number) {
  const start = Math.max(0, position - 34)
  const end = Math.min(text.length, position + 80)
  return (start ? '…' : '') + text.slice(start, end).trim() + (end < text.length ? '…' : '')
}

// Never interpolate the query into a network request. A saved title may differ
// from the feed headline for the same URL, so match both before deduplicating.
export function searchFeeds(
  query: string,
  posts: FeedItemData[],
  bookmarks: BookmarkedPost[],
  sourceLabel: (source: string) => string
) {
  const terms = query.trim().toLowerCase().split(/\s+/).filter(Boolean).map(matchTerm)
  const matches = (...fields: (string | undefined)[]) => {
    const index = fields.join(' ')
    return terms.every((find) => find(index) >= 0)
  }
  const saved = new Map(bookmarks.map((bookmark) => [bookmark.url, bookmark]))
  const results = new Map<string, SearchHit>()
  for (const item of posts) {
    const { title, url, description, tags, id } = item
    if (results.has(url)) continue
    const source = item.rssLabel ?? sourceLabel(item.source)
    const bookmark = saved.get(url)
    if (matches(title, bookmark?.title, url, source, description, ...tags)) {
      const hit: SearchHit = { title, url, source, saved: !!bookmark, id }
      const visible = [title, source, new URL(url).hostname].join(' ')
      const hidden = terms.filter((find) => find(visible) < 0)
      if (hidden.length) {
        hit.matchedTag = tags.find((tag) => hidden.some((find) => find(tag) >= 0))
        if (description && !hit.matchedTag) {
          const position = hidden.map((find) => find(description)).find((index) => index >= 0)
          if (position !== undefined) hit.excerpt = excerptAround(description, position)
        }
      }
      results.set(url, hit)
    }
  }
  for (const { title, url, source, storyId } of bookmarks) {
    const label = sourceLabel(source)
    if (!results.has(url) && matches(title, url, label)) {
      results.set(url, { title, url, source: label, saved: true, id: storyId, savedSource: source })
    }
  }
  return [...results.values()]
}
