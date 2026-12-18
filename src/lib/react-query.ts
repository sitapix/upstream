import { createAsyncStoragePersister } from '@tanstack/query-async-storage-persister'
import { QueryClient } from '@tanstack/react-query'
import { FEED_CACHE_KEY } from 'src/utils/LocalStateStorage'

const refreshInterval = 15 * 60 * 1000
const gcTime = 60 * 60 * 1000

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchInterval: refreshInterval,
      retry: false,
      staleTime: import.meta.env.DEV ? 0 : refreshInterval,
      gcTime: import.meta.env.DEV ? 0 : gcTime,
    },
  },
})

// Apply feed lifetimes during cache hydration, before cards mount on a new tab.
queryClient.setQueryDefaults(['direct'], { staleTime: refreshInterval, gcTime })

function feedStorage() {
  try {
    return window.localStorage
  } catch {
    // Storage can be disabled. Keep the in-memory query cache available.
    return undefined
  }
}

export const persister = createAsyncStoragePersister({
  storage: feedStorage(),
  key: FEED_CACHE_KEY,
})
