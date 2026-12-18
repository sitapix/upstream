import { dehydrate, hydrate, type QueryClient } from '@tanstack/react-query'
import storage, { FEED_CACHE_KEY } from 'src/utils/LocalStateStorage'

const buster = 'direct-feeds-v2'
const maxAge = 24 * 60 * 60 * 1000

export function persistFeedCache(client: QueryClient) {
  let cache: Storage
  try {
    cache = window.localStorage
  } catch {
    return // Storage can be disabled even when the dashboard is available.
  }

  // Keep the existing on-disk format and restore before the first query runs.
  try {
    const raw = cache.getItem(FEED_CACHE_KEY)
    if (raw) {
      const saved = JSON.parse(raw)
      if (saved.buster === buster && saved.timestamp && Date.now() - saved.timestamp <= maxAge) {
        hydrate(client, saved.clientState)
      } else {
        storage.removeItem(FEED_CACHE_KEY)
      }
    }
  } catch {
    storage.removeItem(FEED_CACHE_KEY)
  }

  // Coalesce bursts before serializing the cache, at most once per second.
  let nextWrite = 0
  let timer: ReturnType<typeof setTimeout> | undefined
  function save() {
    timer = undefined
    const timestamp = Date.now()
    nextWrite = timestamp + 1000
    try {
      const snapshot = { buster, timestamp, clientState: dehydrate(client) }
      cache.setItem(FEED_CACHE_KEY, JSON.stringify(snapshot))
    } catch {
      // Feed data is disposable. A full or disabled store still allows in-memory queries.
    }
  }

  client.getQueryCache().subscribe(({ type }) => {
    if (timer || (type !== 'added' && type !== 'updated' && type !== 'removed')) return
    timer = setTimeout(save, Math.max(0, nextWrite - Date.now()))
  })
}
