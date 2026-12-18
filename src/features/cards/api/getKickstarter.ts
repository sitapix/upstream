import {
  type QueryClient,
  skipToken,
  useQueries,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query'
import { useEffect, useState } from 'react'
import {
  type Campaign,
  type CampaignUpdate,
  campaignViews,
  day,
  isCurrent,
  launchPageCount,
  parseCampaigns,
  rankCampaigns,
  updateCatalog,
} from 'src/features/sources/kickstarter'
import { parseLaunch, parseLaunchPage } from 'src/features/sources/pledgebox'
import { loadSource } from 'src/features/sources/transport'
import { useUserPreferences } from 'src/stores/preferences'
import { useInitialBatch } from '../hooks/useInitialBatch'

const catalogKey = ['direct', 'kickstarter-catalog']
const hour = day / 24
const reportInterval = 6 * hour
const pageKey = (page: number) => ['direct', 'kickstarter-launches', 'v2', page]
const reportKey = (slug: string) => ['direct', 'kickstarter-detail', 'v2', slug]

// Another tab may already have loaded these pages into the catalog.
function nextLaunchPage(client: QueryClient, page: number, now: number) {
  for (; page <= 999; page++) {
    const result = client.getQueryState<ReturnType<typeof parseLaunchPage>>(pageKey(page))
    if (!result?.data || result.dataUpdatedAt <= now - hour) return page
    for (const [slug] of result.data.projects) {
      const report = client.getQueryState(reportKey(slug))
      if (!report || report.dataUpdatedAt <= now - reportInterval) return page
    }
    if (!result.data.more) break
  }
}

// Store campaign data once, separately from fetch status. A failed refresh
// must not remove the last successful observations from the persisted cache.
function record(client: QueryClient, update: CampaignUpdate) {
  if (update.campaigns.length || update.ended.length) {
    client.setQueryData<Campaign[]>(catalogKey, (previous) => updateCatalog(previous ?? [], update))
  }
  return Math.max(0, ...update.campaigns.map((item) => item.deadline))
}

function useCampaignList(source: 'kickstarter' | 'kickstarter-movers', enabled: boolean) {
  return useQuery({
    queryKey: ['direct', source, 'v3'],
    queryFn: async ({ client, signal }) => {
      const update = parseCampaigns(
        JSON.parse(await loadSource(source, '', 'daily', signal)),
        source === 'kickstarter-movers'
      )
      const latestDeadline = record(client, update)
      if (!latestDeadline && source === 'kickstarter')
        throw new Error('No live technology campaigns in the funded list.')
      return latestDeadline
    },
    enabled,
    retry: 1,
  })
}

// Share the concurrency limit between the card and combined feed. Queries removed
// while queued (for example when switching layouts) should not start a request.
const waiting: Array<{ priority: number; start: () => void }> = []
let active = 0
async function readPledgeBox(
  source: string,
  tag: string,
  signal?: AbortSignal,
  priority = Infinity
) {
  if (active >= 4)
    await new Promise<void>((start) => {
      waiting.push({ priority, start })
      waiting.sort((a, b) => b.priority - a.priority)
    })
  else active++
  try {
    signal?.throwIfAborted()
    return await loadSource(source, tag, 'daily', signal)
  } finally {
    const next = waiting.shift()
    if (next) next.start()
    else active--
  }
}

function useLaunchReports(pageCount: number) {
  const client = useQueryClient()
  const pages = useQueries({
    queries: Array.from({ length: pageCount }, (_, index) => {
      const page = index + 1
      return {
        queryKey: pageKey(page),
        queryFn: async ({ signal }: { signal?: AbortSignal }) =>
          parseLaunchPage(await readPledgeBox('kickstarter-launches', String(page), signal), page),
        gcTime: day,
        staleTime: hour,
        refetchInterval: hour,
      }
    }),
  })
  const projects = new Map(pages.flatMap((page) => page.data?.projects || []))
  const launches = useQueries({
    queries: [...projects].map(([slug, backers]) => ({
      queryKey: reportKey(slug),
      queryFn: async ({ signal }: { signal: AbortSignal }) => {
        const html = await readPledgeBox('kickstarter-detail', slug, signal, backers)
        return record(client, parseLaunch(html))
      },
      gcTime: day,
      staleTime: reportInterval,
      refetchInterval: reportInterval,
    })),
  })
  return { pages, launches }
}

export function useGetKickstarter(enabled = true) {
  const client = useQueryClient()
  const { data: catalog = [] } = useQuery<Campaign[]>({
    queryKey: catalogKey,
    queryFn: skipToken,
    gcTime: day,
  })
  const sort = useUserPreferences((state) => state.cardsSettings.kickstarter?.sortBy)
  const view = campaignViews.find((v) => v === sort) || 'trending'
  const live = useCampaignList('kickstarter', enabled)
  const movers = useCampaignList('kickstarter-movers', enabled)
  const [requestedPages, setRequestedPages] = useState(0)
  const [openedAt] = useState(Date.now)
  // Expire projects even when the tab stays open and both trackers are offline.
  const [, setMinute] = useState(0)
  useEffect(() => {
    if (!enabled) return
    const timer = window.setInterval(() => setMinute((minute) => minute + 1), 60_000)
    return () => window.clearInterval(timer)
  }, [enabled])
  const now = Date.now()
  const summariesEmpty = [live, movers].every((list) => !list.isPending && (list.data ?? 0) <= now)
  const pageCount = launchPageCount(view, requestedPages, summariesEmpty)
  const { pages, launches } = useLaunchReports(enabled ? pageCount : 0)
  const data = rankCampaigns(catalog, view, now)
  const requests = [live, movers, ...pages, ...launches]
  const busy = enabled && requests.some((r) => r.isFetching)
  const pending = launches.filter((r) => r.isFetching).length
  const progress =
    pending && !pages.some((p) => p.isFetching)
      ? launches.length - pending + '/' + launches.length
      : ''
  const failures = requests.filter((r) => r.isError || r.isPaused)
  const batching = useInitialBatch(
    data.length > 0 &&
      (live.isLoading || movers.isLoading) &&
      !data.some((item) => item.seenAt < openedAt)
  )
  const isLoading = !enabled || batching || (!data.length && busy)
  let error = null
  if (!data.length && !isLoading) {
    if (failures.length && !catalog.some((item) => isCurrent(item, now))) {
      error = 'Couldn’t refresh Kickstarter projects.'
    } else if (view === 'early') {
      error = 'No growing first-week campaigns yet. Check Newest or load more.'
    } else {
      error = 'No live technology campaigns in these lists.'
    }
  }
  const next =
    enabled && (pageCount === 0 || pages.at(-1)?.data?.more)
      ? nextLaunchPage(client, pageCount + 1, now)
      : undefined
  return {
    view,
    data,
    isLoading,
    busy,
    progress,
    error,
    more: next !== undefined,
    loadMore: () => next && setRequestedPages(next),
    retry: failures.length
      ? () => {
          for (const r of failures) void r.refetch()
        }
      : undefined,
  }
}
