import { safeLink } from '../sources/parsers'
import { day, type Network, type ParsedPost, type Post, recencyWeight } from './model'

export type TechPost = Post & { link?: string; title?: string }

// The Threads watchlist contains personal accounts, unlike the topic feeds.
const techTopics = [
  /\b(?:tech(?:nology)?|gadgets?|apps?|software|hardware|developers?|programming|cod(?:e|ing)|open source|oss|github|gitlab|apis?|sdk|webdev)\b/i,
  /\b(?:browsers?|chrome|firefox|safari|javascript|typescript|html|css|react|node\.js|python|rust|swift|xcode|linux|macos|windows|android|ios)\b/i,
  /\b(?:apple|iphone|macbook|microsoft|google|nvidia|gpus?|cpus?|servers?|security|privacy|ai|ml|llms?|agents?|openai|chatgpt|gpt|claude|gemini|copilot|codex|prompts?)\b/i,
  /\b(?:robotics|esp32|3d print\w*|raspberry pi|smart home|powershell|databases?|docker|cloud|terminal|cli|npm|sql|dotnet|vs code|computers?)\b/i,
]

const promotions =
  /\b(?:sponsored|paid partnership|promo code|remote job alert|we['’]re hiring|this feed runs on|repost this and share|affiliate link|black friday)\b|#(?:ad|jobs|hiring)\b/i

function articleLink(links: unknown[], postUrl: string): string | undefined {
  for (const value of links) {
    const url = safeLink(value)
    if (!url || url === postUrl) continue
    if (!/^https?:\/\/(?:www\.)?(?:threads\.(?:com|net)|bsky\.app)\//i.test(url)) return url
  }
}

export function techPosts(records: ParsedPost[]): TechPost[] {
  return records.flatMap(({ post, links, title, reply }) => {
    if (reply || !Number.isFinite(post.time)) return []
    const link = articleLink(links, post.url)
    const preview = link && typeof title === 'string' ? title.trim().slice(0, 180) : ''
    const text = post.text
      .replace(/https?:\/\/\S+|\b[\w.-]+\.[a-z]{2,}\/\S*(?:\.\.\.|…)/gi, ' ')
      .replace(/\bRE:\s*$/i, '')
      .replace(/\s+/g, ' ')
      .trim()
    if (!text && !preview) return []
    if (promotions.test(text)) return []
    if (post.network === 'Threads') {
      const content = [text, preview, link].join(' ')
      if (!techTopics.some((topic) => topic.test(content))) return []
    }
    const body = text || preview
    return {
      ...post,
      text: body.length > 800 ? body.slice(0, 799) + '…' : body,
      link,
      title: preview === body ? undefined : preview,
    }
  })
}

export function rankTechPosts(
  posts: TechPost[],
  now: number,
  days: number,
  network: Network | undefined,
  sort: string,
  search: string
): TechPost[] {
  const query = search.trim().toLowerCase()
  const seen = new Set<string>()
  const unique = posts.filter((p) => {
    if (
      (network && p.network !== network) ||
      p.time < now - days * day ||
      p.time > now + 5 * 60_000
    )
      return false
    if (
      query &&
      ![p.text, p.author, p.link, p.title].some((field) => field?.toLowerCase().includes(query))
    )
      return false
    if (seen.has(p.url)) return false
    seen.add(p.url)
    return true
  })
  if (sort === 'Latest') return unique.sort((a, b) => b.time - a.time)
  if (sort === 'Most active')
    return unique.sort((a, b) => b.responses - a.responses || b.time - a.time)

  return highlights(unique, now, network)
}

function highlights(posts: TechPost[], now: number, network?: Network): TechPost[] {
  // Mix the strongest recent posts, giving different authors a turn before repeats.
  const score = (p: TechPost) => (1 + Math.log1p(p.responses)) * recencyWeight(p.time, now)
  posts.sort((a, b) => score(b) - score(a) || b.time - a.time)
  const counts = new Map<string, number>()
  const rounds = posts.map((post) => {
    const turn = counts.get(post.actor) || 0
    counts.set(post.actor, turn + 1)
    return { post, turn }
  })
  const ranked = rounds.sort((a, b) => a.turn - b.turn).map((r) => r.post)
  if (network) return ranked
  // Federated posts often report fewer interactions. Surface a recent pick per network first.
  const picks = new Map<Network, TechPost>()
  for (const p of ranked) {
    if (!picks.has(p.network) && p.time >= now - day) picks.set(p.network, p)
  }
  return [...picks.values(), ...ranked.filter((p) => picks.get(p.network) !== p)]
}
