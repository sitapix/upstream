import type { Article, FeedItemData, SupportedCardType } from 'src/types'

export type FeedSource = {
  data?: FeedItemData[]
  isLoading: boolean
  error?: unknown
  scope?: readonly unknown[]
  dataUpdatedAt?: number
  retry?: () => void
}

export function combinedFeed(
  selected: SupportedCardType[],
  sources: ReadonlyMap<string, FeedSource>
): { data: FeedItemData[]; isLoading: boolean; error: string | null } {
  const groups = selected.map(({ type, value, label }) => {
    const items = sources.get(value)?.data ?? []
    return type === 'rss' ? withRssSource(items, value, label) : items
  })
  const data = mergeFeeds<FeedItemData>(groups)
  const isLoading = !data.length && selected.some((card) => sources.get(card.value)?.isLoading)
  let error = null
  if (!selected.length) error = 'Choose a source in Settings to build your combined feed.'
  else if (!data.length && !isLoading)
    error = 'No stories available. Check your sources or try again later.'
  return { data, isLoading, error }
}

// RSS is cached by URL. Keep the user's source ID and label out of that shared cache.
export function withRssSource(items: Article[], source: string, rssLabel: string) {
  return items.map((item) => ({ ...item, source, rssLabel }))
}

// Preserve each publisher's ordering while giving every selected source a turn.
export function mergeFeeds<T extends { url: string }>(
  groups: T[][],
  key: (item: T) => string = (item) => item.url
) {
  const seen = new Set<string>()
  const merged: T[] = []
  const rows = Math.max(0, ...groups.map((group) => group.length))
  for (let i = 0; i < rows; i++) {
    for (const group of groups) {
      const item = group[i]
      if (!item) continue
      const id = key(item)
      if (seen.has(id)) continue
      seen.add(id)
      merged.push(item)
    }
  }
  return merged
}
