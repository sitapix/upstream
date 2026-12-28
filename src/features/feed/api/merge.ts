import { orderArticles, prioritize } from 'src/features/sources/articleSettings'
import type { Article, FeedItemData, SupportedCardType } from 'src/types'

export type FeedSource = {
  data?: FeedItemData[]
  order?: { sortBy?: string; localTags?: string[] }
  pending?: boolean
  partial?: boolean
  isLoading: boolean
  error?: unknown
  scope?: readonly unknown[]
  dataUpdatedAt?: number
  retry?: () => void
}

export function orderedItems(items: FeedItemData[], order: FeedSource['order']) {
  if (!order) return items
  const { sortBy, localTags = [] } = order
  const sorted =
    sortBy === 'stars_count' || sortBy === 'forks_count'
      ? items.toSorted((a, b) =>
          'stars_count' in a && 'stars_count' in b ? b[sortBy] - a[sortBy] : 0
        )
      : orderArticles(items, sortBy)
  return prioritize(sorted, localTags, true)
}

export function orderedSources(sources: ReadonlyMap<string, FeedSource>) {
  const ordered = new Map(sources)
  for (const [name, source] of sources) {
    if (source.data && source.order)
      ordered.set(name, { ...source, data: orderedItems(source.data, source.order) })
  }
  return ordered
}

// Search needs every publisher's title, tags and label, including other copies of a URL.
export function sourceStories(
  selected: SupportedCardType[],
  sources: ReadonlyMap<string, FeedSource>
) {
  return interleave(
    selected.map(({ type, value, label }) => {
      const items = sources.get(value)?.data ?? []
      return type === 'rss' ? withRssSource(items, value, label) : items
    })
  )
}

export function combinedFeed(
  selected: SupportedCardType[],
  sources: ReadonlyMap<string, FeedSource>
): { data: FeedItemData[]; isLoading: boolean; error: string | null } {
  // Only the combined view shares read state across copies. Keep each column independent.
  const byUrl = new Map<string, FeedItemData>()
  for (const item of sourceStories(selected, sources)) {
    const first = byUrl.get(item.url)
    if (!first) byUrl.set(item.url, item)
    else if (item.id !== first.id) {
      byUrl.set(item.url, { ...first, relatedIds: [...(first.relatedIds ?? []), item.id] })
    }
  }
  const data = [...byUrl.values()]
  const isLoading = !data.length && selected.some((card) => sources.get(card.value)?.isLoading)
  let error = null
  if (!selected.length) error = 'Choose a source in Settings to build your combined feed.'
  else if (!data.length && !isLoading && selected.every((card) => sources.get(card.value)?.error))
    error = 'Couldn’t load your feeds.'
  return { data, isLoading, error }
}

// RSS is cached by URL. Keep the user's source ID and label out of that shared cache.
export function withRssSource(items: Article[], source: string, rssLabel: string) {
  return items.map((item) => ({ ...item, source, rssLabel }))
}

// Preserve each publisher's ordering while giving every selected source a turn.
function interleave<T>(groups: T[][]) {
  const items: T[] = []
  const rows = Math.max(0, ...groups.map((group) => group.length))
  for (let i = 0; i < rows; i++) {
    for (const group of groups) {
      if (i < group.length) items.push(group[i])
    }
  }
  return items
}

export function mergeFeeds<T extends { url: string }>(
  groups: T[][],
  key: (item: T) => string = (item) => item.url
) {
  const seen = new Set<string>()
  return interleave(groups).filter((item) => {
    const id = key(item)
    if (seen.has(id)) return false
    seen.add(id)
    return true
  })
}
