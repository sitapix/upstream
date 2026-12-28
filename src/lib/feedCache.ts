import { dehydrate, hydrate, type DehydratedState, type QueryClient } from '@tanstack/react-query'
import { retiredSources } from 'src/features/sources/retired'
import storage, { FEED_CACHE_KEY } from 'src/utils/LocalStateStorage'
import { needsProtection, readRecord, writeRecord } from 'src/utils/profileStorage'

const buster = 'direct-feeds-v3'
const maxAge = 24 * 60 * 60 * 1000

function currentFeed(key: readonly unknown[]) {
  return key?.[0] === 'direct' && typeof key[1] === 'string' && !retiredSources.has(key[1])
}

function recent(timestamp: number, now: number) {
  return Number.isFinite(timestamp) && timestamp <= now && now - timestamp <= maxAge
}

export function persistFeedCache(client: QueryClient) {
  let cache: Storage
  try {
    cache = window.localStorage
  } catch {
    return // Storage can be disabled even when the dashboard is available.
  }

  // Retire the former profile list, including edits left by a closed tab.
  const profiles = 'social-threads-profiles'
  try {
    for (const key of Object.keys(cache)) {
      if (key === profiles || key.startsWith(profiles + ':pending:')) storage.removeItem(key)
    }
  } catch {
    // Some browser configurations disable storage enumeration.
  }

  // Opening a fresh tab must not renew unrelated feeds or persist a transient
  // network failure in place of the last successful response.
  try {
    const raw = readRecord(FEED_CACHE_KEY)
    if (raw) {
      const saved = JSON.parse(raw)
      const now = Date.now()
      if (saved.buster === buster && recent(saved.timestamp, now)) {
        const state: DehydratedState = saved.clientState
        const queries = state.queries.filter(
          (q) =>
            currentFeed(q.queryKey) &&
            q.state?.status === 'success' &&
            recent(q.state.dataUpdatedAt, now)
        )
        hydrate(client, { queries, mutations: [] })
        if (queries.length !== state.queries.length || needsProtection(FEED_CACHE_KEY)) {
          writeRecord(
            FEED_CACHE_KEY,
            JSON.stringify({ ...saved, clientState: { queries, mutations: [] } })
          )
        }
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
      const clientState = dehydrate(client, {
        shouldDehydrateQuery: ({ queryKey, state }) =>
          currentFeed(queryKey) &&
          state.data !== undefined &&
          recent(state.dataUpdatedAt, timestamp),
        shouldDehydrateMutation: () => false,
      })
      for (const { state } of clientState.queries) {
        // Dehydration returns copies of query state. Only cache the data, never errors or pending retries.
        state.status = 'success'
        state.fetchStatus = 'idle'
        state.error = null
        state.fetchFailureReason = null
        state.fetchFailureCount = 0
      }
      writeRecord(FEED_CACHE_KEY, JSON.stringify({ buster, timestamp, clientState }))
    } catch {
      // Feed data is disposable. A full or disabled store still allows in-memory queries.
    }
  }

  client.getQueryCache().subscribe((event) => {
    if (timer || event.type !== 'updated' || event.action.type !== 'success') return
    timer = setTimeout(save, Math.max(0, nextWrite - Date.now()))
  })
}
