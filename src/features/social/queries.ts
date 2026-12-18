import { skipToken, useQueries, useQuery, useQueryClient } from '@tanstack/react-query'
import { useEffect } from 'react'
import { createSharedStore } from 'src/stores/sharedStore'
import { syncLocalStores } from 'src/utils/LocalStateStorage'
import { fetchText } from '../sources/transport'
import {
  blueskyPosts,
  collectMentions,
  day,
  extract,
  type Mention,
  parseBluesky,
  parseFederated,
  type Project,
  rankProjects,
  repoBatches,
  threadsUsername,
} from './model'
import { techPosts, type TechPost } from './tech'

const mastodon = 'https://mastodon.social/api/v1/'
const bluesky = 'https://public.api.bsky.app/xrpc/app.bsky.feed.getFeed?'
export const tags = ['github', 'opensource', 'foss', 'cli', 'selfhosted']
export const techTags = ['programming', 'webdev', 'opensource', 'technology']
export const techFeeds = [
  [
    'Tech by Flipboard',
    'at://did:plc:cndfx4udwgvpjaakvxvh7wm5/app.bsky.feed.generator/flipboard-tech',
  ],
  ['Web Developers', 'at://did:plc:m2sjv3wncvsasdapla35hzwj/app.bsky.feed.generator/aaadfyyizlxhi'],
  ['Mac & iOS Dev', 'at://did:plc:oio4hkxaop4ao4wz2pp3f4cr/app.bsky.feed.generator/apple'],
]
const feeds = [
  [
    'GitHub projects news',
    'at://did:plc:evs3r7x66yqpvlqkwfzku2dw/app.bsky.feed.generator/aaalw7uk52n5c',
  ],
  [
    'GitLab/GitHub repos',
    'at://did:plc:gc7pqgc337bwj2n5mbnkixzk/app.bsky.feed.generator/aaag5mmikqtgm',
  ],
]
const defaults = [
  { handle: 'shanselman', id: '112282301320466497' },
  { handle: 'wesbos', id: '112206269687710882' },
  { handle: 'techcrunch', id: '112356190952319601' },
  { handle: 'verge', id: '116296705081217661' },
]
type Profile = (typeof defaults)[number]
const maxProfiles = 8

function checkProfile(profiles: Profile[], handle: string) {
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
      const account = await fetchText(
        mastodon + 'accounts/lookup?acct=' + encodeURIComponent(handle + '@threads.net')
      )
        .then(JSON.parse)
        .catch((error) => {
          if (error.message.includes('404'))
            throw new Error(
              'Profile unavailable on mastodon.social. It may not be sharing to the fediverse.'
            )
          throw error
        })
      if (
        typeof account?.id !== 'string' ||
        !/^\d+$/.test(account.id) ||
        typeof account.acct !== 'string' ||
        account.acct.toLowerCase() !== handle + '@threads.net'
      )
        throw new Error('Could not verify that federated Threads profile.')
      // Another tab may have updated the list during the account lookup.
      checkProfile(get().profiles, handle)
      send({ add: { handle, id: account.id } })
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

async function readBlueFeed(feed: string, prior: Mention[], pages: number) {
  const params = new URLSearchParams({ limit: '100', feed })
  const seen = new Set(prior.map((m) => m.url))
  const posts: Mention[] = []
  // Backfill a short history once. Stop as soon as the feed overlaps the local sample.
  for (let i = 0; i < pages; i++) {
    try {
      const data = JSON.parse(await fetchText(bluesky + params))
      const page = blueskyPosts(data)
      posts.push(...page)
      if (!data.cursor || page.some((m) => seen.has(m.url))) break
      params.set('cursor', data.cursor)
    } catch (error) {
      if (!i) throw error
      break
    }
  }
  return posts
}

type Sample = { mentions: Mention[]; tech: TechPost[] }
type Feed = { label: string; read: (prior: Mention[]) => Promise<Sample> }

async function readFederated(path: string, handle?: string): Promise<Sample> {
  const parsed = parseFederated(JSON.parse(await fetchText(mastodon + path)), handle)
  return { mentions: parsed.flatMap(extract), tech: techPosts(parsed) }
}

function sources(profiles: Profile[], tech: boolean): Feed[] {
  const blue: Feed[] = tech
    ? techFeeds.map(([label, feed]) => ({
        label,
        read: async () => {
          const params = new URLSearchParams({ limit: '40', feed })
          const parsed = parseBluesky(JSON.parse(await fetchText(bluesky + params)))
          return { mentions: [], tech: techPosts(parsed) }
        },
      }))
    : feeds.map(([label, feed], i) => ({
        label,
        read: async (prior) => ({
          mentions: await readBlueFeed(feed, prior, i === 0 ? 4 : 1),
          tech: [],
        }),
      }))
  return [
    ...blue,
    ...(tech ? techTags : tags).map((tag) => ({
      label: '#' + tag,
      read: () => readFederated('timelines/tag/' + tag + '?limit=40'),
    })),
    ...profiles.map(({ handle, id }) => ({
      label: '@' + handle,
      read: () =>
        readFederated(
          'accounts/' +
            encodeURIComponent(id) +
            '/statuses?limit=40&exclude_replies=true&exclude_reblogs=true',
          handle
        ),
    })),
  ]
}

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

type ProjectDetails = {
  info: Record<string, RepoInfo>
  checkingStars: boolean
  starError: boolean
}

function useRepoInfo(projects: Project[], busy: boolean, selection?: string): ProjectDetails {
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
  const cached = client.getQueriesData<Record<string, RepoInfo>>({ queryKey: repoKey })
  const info: Record<string, RepoInfo> = Object.assign(
    {},
    ...cached.map(([, data]) => data),
    ...details.map((r) => r.data)
  )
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

export function useSocialFeeds(tech: boolean, selection?: string) {
  useEffect(() => {
    // Social discovery is lazy-loaded and the user may have left this route open elsewhere.
    void useWatchlist.persist.rehydrate()
    return syncLocalStores(useWatchlist)
  }, [])
  const profiles = useWatchlist((state) => state.profiles)
  const client = useQueryClient()
  const inputs = sources(profiles, tech)
  const results = useQueries({
    queries: inputs.map(({ label, read }) => {
      const queryKey = ['direct', 'social-feed', label]
      return {
        queryKey,
        queryFn: async () => {
          const prior =
            client.getQueryData<Sample>(queryKey)?.mentions ||
            client.getQueryData<Mention[]>(['direct', 'social', label]) ||
            []
          const fresh = await read(prior)
          return { ...fresh, mentions: collectMentions([...fresh.mentions, ...prior], Date.now()) }
        },
        gcTime: day,
      }
    }),
  })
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
  const projects = rankProjects(posts, now, 30)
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
