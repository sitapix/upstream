import { DomUtils, parseDocument } from 'htmlparser2'
import { safeLink } from '../sources/parsers'

export const networks = ['Bluesky', 'Mastodon', 'Threads'] as const
export type Network = (typeof networks)[number]
export type Post = {
  network: Network
  url: string
  author: string
  actor: string
  text: string
  time: number
  responses: number
}
export type Mention = Post & { repo: string }
export type ParsedPost = {
  post: Post
  links: unknown[]
  title?: string
  description?: string
  reply?: boolean
}
export type Project = {
  repo: string
  key: string
  mentions: Mention[]
  authors: number
  networks: Network[]
  latest: number
  score: number
}

const hour = 3_600_000
export const day = 24 * hour

export function smallRepo(info?: { stars: number }): boolean {
  return !!info && info.stars < 1000
}

const reserved = new Set(
  'about account accounts actions apps collections contact copilot customer-stories discussions enterprise events explore features gist issues login marketplace notifications orgs organizations pricing projects pull pulls search security settings site sponsors stars topics trending users'.split(
    ' '
  )
)

// Limit discovery to homepages so automated issue, release and PR alerts stay out.
export function repository(link: unknown) {
  const url = safeLink(link)
  if (!url) return
  const { host, pathname } = new URL(url)
  if (host !== 'github.com' && host !== 'www.github.com') return
  const match = pathname.match(/^\/([a-z\d](?:[a-z\d-]{0,37}[a-z\d])?)\/([\w.-]{1,104})\/?$/i)
  if (!match || reserved.has(match[1].toLowerCase())) return
  const name = match[2].replace(/\.git$/i, '')
  if (!name || name.length > 100 || name.endsWith('.')) return
  return match[1] + '/' + name
}

export function extract({ links, post }: ParsedPost): Mention[] {
  if (!post.url || !post.author || !Number.isFinite(post.time)) return []
  // A single HN submission is often mirrored by many different accounts.
  if (
    links.some(
      (link) => typeof link === 'string' && /^https?:\/\/news\.ycombinator\.com\/item\?/i.test(link)
    )
  )
    return []
  const repos = new Map<string, string>()
  for (const link of links) {
    const repo = repository(link)
    if (repo) repos.set(repo.toLowerCase(), repo)
  }
  const text = post.text
    .replace(/(?:https?:\/\/|(?:www\.)?github\.com\/)\S+/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 480)
  return [...repos.values()].map((repo) => ({ ...post, repo, text }))
}

const responses = (...counts: (number | undefined)[]) =>
  counts.reduce<number>((n, v) => n + (typeof v === 'number' && v > 0 ? v : 0), 0)

type External = { uri?: string; title?: string; description?: string }
type Embed = { external?: External; media?: { external?: External } }
type Label = { val: string }
const hiddenLabels = new Set([
  'bot',
  'porn',
  'sexual',
  'graphic-media',
  '!hide',
  '!no-unauthenticated',
])

function hasHiddenLabel(labels?: Label[]): boolean {
  return !!labels?.some(({ val }) => hiddenLabels.has(val))
}

type BluePost = {
  uri: string
  author: { handle: string; did: string; displayName?: string; labels?: Label[] }
  record: {
    createdAt: string
    text: string
    reply?: unknown
    facets?: { features?: { uri?: string }[] }[]
    embed?: Embed
  }
  embed?: Embed
  likeCount?: number
  repostCount?: number
  replyCount?: number
  labels?: Label[]
}

export function parseBluesky(data: { feed: { post: BluePost }[] }): ParsedPost[] {
  return data.feed.flatMap<ParsedPost>(({ post }) => {
    const author = post?.author
    const record = post?.record
    const key = post?.uri?.match(/^at:\/\/([^/]+)\/app\.bsky\.feed\.post\/([\w.-]+)$/)
    if (
      !key ||
      key[1] !== author?.did ||
      !/^did:(plc|web):[\w.:-]+$/.test(author.did) ||
      !/^[a-z0-9]+$/i.test(key[2]) ||
      !author.handle ||
      /\bbot\b/i.test(author.displayName || '') ||
      typeof record?.text !== 'string' ||
      hasHiddenLabel(post.labels) ||
      hasHiddenLabel(author.labels)
    )
      return []
    const facets =
      record.facets?.flatMap(({ features }) => features?.map(({ uri }) => uri) || []) || []
    const preview =
      post.embed?.external ||
      record.embed?.external ||
      post.embed?.media?.external ||
      record.embed?.media?.external
    const links = [preview?.uri, ...facets]
    // Display text can truncate a linked URL. Prefer the actual link targets.
    if (!links.some(Boolean)) links.push(...(record.text.match(/https?:\/\/[^\s<>"']+/gi) || []))
    return {
      links,
      title: preview?.title,
      description: preview?.description,
      reply: !!record.reply,
      post: {
        network: 'Bluesky',
        time: Date.parse(record.createdAt),
        author: author.handle,
        actor: author.did,
        url: 'https://bsky.app/profile/' + author.did + '/post/' + key[2],
        text: record.text,
        responses: responses(post.likeCount, post.repostCount, post.replyCount),
      },
    }
  })
}

type Status = {
  url: string
  created_at: string
  account: { acct: string; bot?: boolean }
  sensitive?: boolean
  visibility: string
  reblog?: unknown
  content: string
  card?: { url: string; title?: string }
  in_reply_to_id?: string | null
  favourites_count?: number
  replies_count?: number
  reblogs_count?: number
}
export function parseFederated(statuses: Status[], threadsHandle?: string): ParsedPost[] {
  return statuses.flatMap<ParsedPost>((status) => {
    const url = safeLink(status?.url)
    if (
      !url ||
      status.visibility !== 'public' ||
      status.reblog ||
      status.sensitive ||
      !status.account?.acct ||
      status.account.bot ||
      typeof status.content !== 'string'
    )
      return []
    const acct = status.account.acct.toLowerCase()
    const threads =
      /@threads\.(net|com)$/.test(acct) && /^(www\.)?threads\.(net|com)$/.test(new URL(url).host)
    const handle = acct.split('@')[0]
    if (threadsHandle && (!threads || handle !== threadsHandle)) return []
    const actor = acct.includes('@') ? acct : acct + '@mastodon.social'
    const doc = parseDocument(status.content.replace(/<br\s*\/?>|<\/p>/gi, ' '))
    const links = DomUtils.getElementsByTagName('a', doc)
      .filter((a) => !/\b(mention|hashtag)\b/.test(a.attribs.class || ''))
      .map((a) => a.attribs.href)
    if (status.card?.url) links.unshift(status.card.url)
    return {
      links,
      title: status.card?.title,
      reply: !!status.in_reply_to_id,
      post: {
        network: threads ? 'Threads' : 'Mastodon',
        time: Date.parse(status.created_at),
        author: threads ? handle : actor,
        actor,
        url,
        text: DomUtils.textContent(doc),
        responses: responses(status.favourites_count, status.reblogs_count, status.replies_count),
      },
    }
  })
}

export function blueskyPosts(data: Parameters<typeof parseBluesky>[0]): Mention[] {
  return parseBluesky(data).flatMap(extract)
}

function authorHour(post: Post): string {
  return post.actor + ' ' + Math.floor(post.time / hour)
}

// Keep a bounded sample between refreshes. Overlapping feeds often return the very same post.
export function collectMentions(mentions: Mention[], now: number, limit = 400): Mention[] {
  const unique = new Map<string, Mention>()
  const activity = new Map<string, Set<string>>()
  for (const mention of mentions) {
    if (mention.time < now - 30 * day || mention.time > now + 5 * 60_000) continue
    const repo = mention.repo.toLowerCase()
    const key = repo + ' ' + mention.url
    if (unique.has(key)) continue
    unique.set(key, mention)
    const bucket = authorHour(mention)
    const repos = activity.get(bucket)
    if (repos) repos.add(repo)
    else activity.set(bucket, new Set([repo]))
  }
  return [...unique.values()]
    .filter((mention) => activity.get(authorHour(mention))!.size <= 5)
    .sort((a, b) => b.time - a.time)
    .slice(0, limit)
}

// Highlights and project rankings both give recent posts a six-hour half-life.
export function recencyWeight(time: number, now: number): number {
  return 2 ** (-Math.max(0, now - time) / (6 * hour))
}

function scoreProject(key: string, posts: Mention[], now: number, small: boolean): Project {
  posts.sort((a, b) => b.time - a.time)
  const authors = new Set<string>()
  const sources = new Set<Network>()
  let score = 0
  for (const post of posts) {
    if (authors.has(post.actor)) continue
    const extraNetwork = sources.size > 0 && !sources.has(post.network)
    // Only the latest post per account counts. Reactions are a small tie-breaker.
    const weight = 1 + (extraNetwork ? 0.5 : 0) + Math.min(0.4, Math.log1p(post.responses) / 10)
    score += weight * recencyWeight(post.time, now)
    authors.add(post.actor)
    sources.add(post.network)
  }
  return {
    repo: posts[0].repo,
    key,
    mentions: posts,
    authors: authors.size,
    networks: [...sources],
    latest: posts[0].time,
    score: score * (small ? 1.25 : 1),
  }
}

export function rankProjects(
  mentions: Mention[],
  now: number,
  days: number,
  network?: Network,
  info: Record<string, { stars: number }> = {}
): Project[] {
  const groups = new Map<string, Mention[]>()
  for (const mention of mentions) {
    if ((network && mention.network !== network) || mention.time < now - days * day) continue
    const key = mention.repo.toLowerCase()
    const group = groups.get(key)
    if (group) group.push(mention)
    else groups.set(key, [mention])
  }
  return [...groups]
    .map(([key, posts]) => scoreProject(key, posts, now, smallRepo(info[key])))
    .sort((a, b) => b.score - a.score || b.latest - a.latest)
}

export function threadsUsername(value: string): string {
  const name = value
    .trim()
    .toLowerCase()
    .replace(/^@/, '')
    .replace(/@threads\.(net|com)$/, '')
  return /^[\w.]{1,30}$/.test(name) && !name.endsWith('.') && !name.startsWith('.') ? name : ''
}

export function repoBatches(projects: Project[]): string[][] {
  // Reserve space for smaller feeds even on busy days on Bluesky.
  const priority = networks.flatMap((network) =>
    projects.filter((project) => project.networks.includes(network)).slice(0, 3)
  )
  const batches: string[][] = []
  for (const { repo } of new Set([...priority, ...projects])) {
    let batch = batches.at(-1)
    if (!batch || batch.length >= 8 || batch.join(' ').length + repo.length + 6 > 245) {
      if (batches.length === 4) break
      batch = []
      batches.push(batch)
    }
    batch.push('repo:' + repo)
  }
  return batches
}
