import { readKey } from 'src/stores/readPosts'
import { MAX_VISIT_SCOPES, type Visit } from 'src/stores/visits'
import type { FeedItemData, SupportedCardType } from 'src/types'
import { orderedItems, orderedSources, mergeFeeds, withRssSource, type FeedSource } from './merge'

// Compare each successful publisher result independently. A slow or failed
// publisher doesn't establish an empty baseline for its next successful load.
export function storyArrivals(
  selected: SupportedCardType[],
  sources: ReadonlyMap<string, FeedSource>,
  history: Visit[]
) {
  const previous = new Map(history.map((visit) => [visit.scope, visit]))
  const initialize: Visit[] = []
  const pending: Visit[] = []
  const groups: FeedItemData[][] = []
  const held = new Map<string, FeedItemData[]>()
  for (const card of selected) {
    const source = sources.get(card.value)
    if (!source?.scope || !source.dataUpdatedAt || source.error || source.isLoading || !source.data)
      continue
    const scope = readKey(JSON.stringify(source.scope))
    const last = previous.get(scope)
    const updatedAt = source.dataUpdatedAt
    if (last && last.updatedAt >= updatedAt) continue
    // Older entries outside the retained window won't fit in a full history.
    if (
      !last &&
      history.length >= MAX_VISIT_SCOPES &&
      updatedAt <= history[history.length - 1].updatedAt
    )
      continue
    const ids = source.data.map((story) => readKey(story.id))
    const visit = { scope, updatedAt, ids }
    if (!last) {
      initialize.push(visit)
      continue
    }
    const known = new Set(last.ids)
    const incoming = source.data.filter((_, i) => !known.has(ids[i]))
    if (!incoming.length) continue
    held.set(
      card.value,
      source.data.filter((_, i) => known.has(ids[i]))
    )
    pending.push(visit)
    groups.push(
      card.type === 'rss'
        ? withRssSource(incoming, card.value, card.label)
        : orderedItems(incoming, source.order)
    )
  }
  // The review shows each URL once. Local search can still find every publisher's title.
  return { initialize, pending, held, incoming: groups.flat(), items: mergeFeeds(groups) }
}

export type DashboardSnapshot = {
  complete: ReadonlyMap<string, FeedSource>
  displayed: ReadonlyMap<string, FeedSource>
}

// A refresh can complete in batches or fail. Keep comparing the last complete
// version so pending stories never flicker into the list during another check.
export function dashboardSnapshot(
  selected: SupportedCardType[],
  latest: ReadonlyMap<string, FeedSource>,
  history: Visit[],
  previous: DashboardSnapshot | null
) {
  const complete = new Map(latest)
  const displayed = new Map(latest)
  function sameScope(name: string, source: FeedSource) {
    return JSON.stringify(previous?.complete.get(name)?.scope) === JSON.stringify(source.scope)
  }
  for (const [name, source] of latest) {
    if (source.dataUpdatedAt && !source.error && !source.isLoading) continue
    const last = previous?.complete.get(name)
    if (last && sameScope(name, source)) complete.set(name, last)
  }
  const arrivals = storyArrivals(selected, complete, history)
  for (const [name, known] of arrivals.held) {
    const source = latest.get(name)!
    // Prefer the exact rows being read, even when some have rolled off the
    // first page. A newly opened tab can reconstruct the known rows by ID.
    const before = sameScope(name, source) ? previous?.displayed.get(name)?.data : undefined
    const data = before?.length ? before : known
    if (data.length) displayed.set(name, { ...source, data })
  }
  // Keep the publisher order in the snapshot so even a reset to Top is reversible.
  return { arrivals, sources: orderedSources(displayed), snapshot: { complete, displayed } }
}
