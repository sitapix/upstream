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
}

// Never interpolate the query into a network request. A saved title may differ
// from the feed headline for the same URL, so match both before deduplicating.
export function searchFeeds(
  query: string,
  posts: FeedItemData[],
  bookmarks: BookmarkedPost[],
  sourceLabel: (source: string) => string
) {
  const saved = new Map(bookmarks.map((bookmark) => [bookmark.url, bookmark]))
  const results = new Map<string, SearchHit>()
  for (const item of posts) {
    const { title, url, description, tags, id } = item
    const source = item.rssLabel ?? sourceLabel(item.source)
    const bookmark = saved.get(url)
    if (matchesText(query, title, bookmark?.title, url, source, description, ...tags)) {
      results.set(url, { title, url, source, saved: !!bookmark, id })
    }
  }
  for (const { title, url, source } of bookmarks) {
    const label = sourceLabel(source)
    if (!results.has(url) && matchesText(query, title, url, label)) {
      results.set(url, { title, url, source: label, saved: true })
    }
  }
  return [...results.values()]
}
