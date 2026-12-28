// Modified by the Upstream project from Hackertab (Apache-2.0).
import { QueryClient } from '@tanstack/react-query'
import { persistFeedCache } from './feedCache'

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
persistFeedCache(queryClient)
