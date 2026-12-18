import {
  queryOptions,
  skipToken,
  useQueries,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query'
import { useEffect } from 'react'
import { createSharedStore } from 'src/stores/sharedStore'
import { syncLocalStores } from 'src/utils/LocalStateStorage'
import { fetchText } from '../sources/transport'
import { type Feed, lookupThreadsProfile, type Profile, type Sample, sources } from './feeds'
import {
  collectMentions,
  day,
  type Mention,
  type Project,
  rankProjects,
  repoBatches,
  threadsUsername,
} from './model'

const defaults: Profile[] = [
  { handle: 'shanselman', id: '112282301320466497' },
  { handle: 'wesbos', id: '112206269687710882' },
  { handle: 'techcrunch', id: '112356190952319601' },
  { handle: 'verge', id: '116296705081217661' },
]
const maxProfiles = 8

function checkProfile(profiles: Profile[], handle: string): void {
  if (profiles.some((p) => p.handle === handle))
    throw new Error('Already following @' + handle + ' here.')
  if (profiles.length >= maxProfiles)
    throw new Error('Remove a profile before adding another. You can track up to eight.')
}

type Watchlist = {
  profiles: Profile[]
  remove: (handle: string) => void
  add: (input: string) => Promise<void>
}

export const useWatchlist = createSharedStore<Watchlist, { remove: string } | { add: Profile }>(
  (send, get) => ({
    profiles: defaults,
    remove: (handle) => send({ remove: handle }),
    add: async (input) => {
      const handle = threadsUsername(input)
      if (!handle) throw new Error('Enter a Threads username such as @wesbos.')
      checkProfile(get().profiles, handle)
      const profile = await lookupThreadsProfile(handle)
      // Another tab may have updated the list during the account lookup.
      checkProfile(get().profiles, handle)
      send({ add: profile })
      if (!get().profiles.some((p) => p.handle === handle)) checkProfile(get().profiles, handle)
    },
  }),
  {
    name: 'social-threads-profiles',
    reduce: ({ profiles }, edit) => {
      if ('remove' in edit) return { profiles: profiles.filter((p) => p.handle !== edit.remove) }
      if (profiles.length >= maxProfiles || profiles.some((p) => p.handle === edit.add.handle))
        return { profiles }
      return { profiles: [...profiles, edit.add] }
    },
    merge: (saved, current) => {
      const profiles = (saved as { profiles?: Profile[] } | undefined)?.profiles
      if (!Array.isArray(profiles)) return current
      const valid = new Map<string, Profile>()
      for (const profile of profiles) {
        if (typeof profile?.handle !== 'string' || typeof profile.id !== 'string') continue
        const handle = threadsUsername(profile.handle)
        if (handle && /^\d+$/.test(profile.id)) valid.set(handle, { handle, id: profile.id })
      }
      return { ...current, profiles: [...valid.values()] }
    },
  }
)

export type RepoInfo = { stars: number; description: string; language?: string }
const repoKey = ['direct', 'social-repos']

async function githubInfo(batch: string[] | string): Promise<Record<string, RepoInfo>> {
  const single = typeof batch === 'string'
  const path = single
    ? 'repos/' + batch
    : 'search/repositories?' + new URLSearchParams({ q: batch.join(' ') })
  const result = JSON.parse(await fetchText('https://api.github.com/' + path))
  const byRepo: Record<string, RepoInfo> = {}
  const allowed = new Set(
    single ? [batch.toLowerCase()] : batch.map((q) => q.slice(5).toLowerCase())
  )
  for (const item of single ? [result] : result.items) {
    const name = item.full_name.toLowerCase()
    if (allowed.has(name) && Number.isInteger(item.stargazers_count)) {
      byRepo[name] = {
        stars: item.stargazers_count,
        description: item.description || '',
        language: item.language,
      }
    }
  }
  return byRepo
}

function useRepoInfo(projects: Project[], busy: boolean, selection?: string) {
  const client = useQueryClient()
  const details = useQueries({
    queries: repoBatches(projects).map((batch) => ({
      queryKey: [...repoKey, ...batch],
      queryFn: () => githubInfo(batch),
      enabled: !busy,
      refetchInterval: false as const,
    })),
  })
  // Newly arriving posts change the batches. Keep recent counts for previously seen projects.
  const info: Record<string, RepoInfo> = {}
  if (projects.length) {
    const cached = client.getQueriesData<Record<string, RepoInfo>>({ queryKey: repoKey })
    for (const [, data] of cached) Object.assign(info, data)
    for (const result of details) Object.assign(info, result.data)
  }
  // A click on an unverified project uses a single repo request, outside the search batches.
  const fetching = details.some((result) => result.isFetching)
  const chosen = projects.find((project) => project.key === selection)
  const direct = useQuery({
    queryKey: [...repoKey, 'selected', chosen?.key],
    queryFn: chosen ? () => githubInfo(chosen.repo) : skipToken,
    enabled: !!chosen && !info[chosen.key] && !busy && !fetching,
    refetchInterval: false,
  })
  return {
    info,
    checkingStars: direct.isFetching || fetching,
    starError: direct.isError || details.some((result) => result.isError),
  }
}

function feedQuery({ label, read }: Feed) {
  const queryKey = ['direct', 'social-feed', label]
  return queryOptions({
    queryKey,
    gcTime: day,
    queryFn: async ({ client }): Promise<Sample> => {
      const prior =
        client.getQueryData<Sample>(queryKey)?.mentions ||
        client.getQueryData<Mention[]>(['direct', 'social', label]) ||
        []
      const fresh = await read(prior)
      return { ...fresh, mentions: collectMentions([...fresh.mentions, ...prior], Date.now()) }
    },
  })
}

export function useSocialFeeds(tech: boolean, selection?: string) {
  useEffect(() => {
    // Social discovery is lazy-loaded and the user may have left this route open elsewhere.
    useWatchlist.rehydrate()
    return syncLocalStores(useWatchlist)
  }, [])
  const profiles = useWatchlist((state) => state.profiles)
  const inputs = sources(profiles, tech)
  const results = useQueries({ queries: inputs.map(feedQuery) })
  const busy = results.some((r) => r.isFetching)
  const now = Date.now()
  const posts = tech
    ? []
    : collectMentions(
        results.flatMap((r) => r.data?.mentions || []),
        now,
        1200
      )
  // Wait for the feeds to settle. Changing UI filters should never spend GitHub requests.
  const projects = posts.length ? rankProjects(posts, now, 30) : []
  const repoInfo = useRepoInfo(projects, busy, selection)
  return {
    posts,
    timeline: tech ? results.flatMap((r) => r.data?.tech || []) : [],
    ...repoInfo,
    busy,
    updated: Math.max(...results.map((r) => r.dataUpdatedAt)),
    failed: inputs
      .filter((_, i) => results[i].isError || results[i].isPaused)
      .map((input) => input.label),
    refresh: () => {
      for (const r of results) void r.refetch()
    },
  }
}
