import type { Article } from 'src/types'
import { article, safeLink } from './parsers'

const api = 'https://hacker-news.firebaseio.com/v0/'
const lists = { front: 'topstories', newest: 'newstories', show: 'showstories' }
export type NewsPage = keyof typeof lists

function count(value: unknown): number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value > 0 ? value : 0
}

function story(data: unknown, id: number): Article | undefined {
  if (!data || typeof data !== 'object') return
  const item = data as Record<string, unknown>
  if (item.id !== id || item.deleted || item.dead) return
  if (item.type !== 'story' && item.type !== 'job' && item.type !== 'poll') return
  const title = typeof item.title === 'string' && item.title.trim()
  const published = count(item.time) * 1000
  if (!title || !published || !Number.isFinite(new Date(published).getTime())) return
  const discussion = 'https://news.ycombinator.com/item?id=' + id
  return {
    ...article('hackernews', safeLink(item.url) || discussion, title),
    id: 'hackernews:' + id,
    canonical_url: discussion,
    published_at: published,
    points_count: count(item.score),
    comments_count: count(item.descendants),
  }
}

// The API returns IDs in publisher order. Only request the first page and
// share one deadline across its workers, even if individual records time out.
export async function loadHackerNews(
  page: NewsPage,
  request: (url: string, signal: AbortSignal) => Promise<string>,
  cancel: AbortSignal
): Promise<Article[]> {
  const signal = AbortSignal.any([cancel, AbortSignal.timeout(12000)])
  const list: unknown = JSON.parse(await request(api + lists[page] + '.json', signal))
  if (!Array.isArray(list)) throw new Error('Hacker News did not return a story list.')
  const ids = [...new Set(list.map(count).filter(Boolean))].slice(0, 24)
  const results: Article[] = []
  let next = 0
  async function worker() {
    while (next < ids.length && !signal.aborted) {
      const index = next++
      const id = ids[index]
      try {
        const body = await request(api + 'item/' + id + '.json', signal)
        const item = story(JSON.parse(body), id)
        if (item) results[index] = item
      } catch {
        // An individual unavailable or malformed story shouldn't hide the rest.
        cancel.throwIfAborted()
      }
    }
  }
  await Promise.all(Array.from({ length: Math.min(6, ids.length) }, worker))
  cancel.throwIfAborted()
  if (!results.length) throw new Error('Hacker News returned no readable stories. Try again later.')
  return results.filter(Boolean)
}
