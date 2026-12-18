import { fetchText } from '../sources/transport'
import { blueskyPosts, extract, type Mention, parseBluesky, parseFederated } from './model'
import { techPosts, type TechPost } from './tech'

const mastodon = 'https://mastodon.social/api/v1/'
const bluesky = 'https://public.api.bsky.app/xrpc/app.bsky.feed.getFeed?'

export type Profile = { handle: string; id: string }
export type Sample = { mentions: Mention[]; tech: TechPost[] }
export type Feed = { label: string; read: (prior: Mention[]) => Promise<Sample> }

export const techSources = {
  tags: ['programming', 'webdev', 'opensource', 'technology'],
  feeds: [
    techFeed(
      'Tech by Flipboard',
      'at://did:plc:cndfx4udwgvpjaakvxvh7wm5/app.bsky.feed.generator/flipboard-tech'
    ),
    techFeed(
      'Web Developers',
      'at://did:plc:m2sjv3wncvsasdapla35hzwj/app.bsky.feed.generator/aaadfyyizlxhi'
    ),
    techFeed(
      'Mac & iOS Dev',
      'at://did:plc:oio4hkxaop4ao4wz2pp3f4cr/app.bsky.feed.generator/apple'
    ),
  ],
}

export const projectSources = {
  tags: ['github', 'opensource', 'foss', 'cli', 'selfhosted'],
  feeds: [
    projectFeed(
      'GitHub projects news',
      'at://did:plc:evs3r7x66yqpvlqkwfzku2dw/app.bsky.feed.generator/aaalw7uk52n5c',
      4
    ),
    projectFeed(
      'GitLab/GitHub repos',
      'at://did:plc:gc7pqgc337bwj2n5mbnkixzk/app.bsky.feed.generator/aaag5mmikqtgm',
      1
    ),
  ],
}

function techFeed(label: string, feed: string): Feed {
  return {
    label,
    async read() {
      const params = new URLSearchParams({ limit: '40', feed })
      const parsed = parseBluesky(JSON.parse(await fetchText(bluesky + params)))
      return { mentions: [], tech: techPosts(parsed) }
    },
  }
}

function projectFeed(label: string, feed: string, pages: number): Feed {
  return { label, read: (prior) => readProjectFeed(feed, prior, pages) }
}

export async function lookupThreadsProfile(handle: string): Promise<Profile> {
  const address = handle + '@threads.net'
  const account = await fetchText(mastodon + 'accounts/lookup?acct=' + encodeURIComponent(address))
    .then(JSON.parse)
    .catch((error) => {
      if (error.message.includes('404')) {
        throw new Error(
          'Profile unavailable on mastodon.social. It may not be sharing to the fediverse.'
        )
      }
      throw error
    })
  if (
    typeof account?.id !== 'string' ||
    !/^\d+$/.test(account.id) ||
    typeof account.acct !== 'string' ||
    account.acct.toLowerCase() !== address
  ) {
    throw new Error('Could not verify that federated Threads profile.')
  }
  return { handle, id: account.id }
}

async function readProjectFeed(feed: string, prior: Mention[], pages: number): Promise<Sample> {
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
      if (i === 0) throw error
      break
    }
  }
  return { mentions: posts, tech: [] }
}

async function readFederated(path: string, handle?: string): Promise<Sample> {
  const parsed = parseFederated(JSON.parse(await fetchText(mastodon + path)), handle)
  return { mentions: parsed.flatMap(extract), tech: techPosts(parsed) }
}

export function sources(profiles: Profile[], tech: boolean): Feed[] {
  const { feeds, tags } = tech ? techSources : projectSources
  return [
    ...feeds,
    ...tags.map((tag) => ({
      label: '#' + tag,
      read: () => readFederated('timelines/tag/' + tag + '?limit=40'),
    })),
    ...profiles.map(({ handle, id }) => ({
      label: '@' + handle,
      read: () =>
        readFederated(
          `accounts/${encodeURIComponent(id)}/statuses?limit=40&exclude_replies=true&exclude_reblogs=true`,
          handle
        ),
    })),
  ]
}
