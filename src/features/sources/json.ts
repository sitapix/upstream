import type { Article, Conference } from 'src/types'
import { article, safeLink } from './parsers'

// Reject a changed response shape, but keep usable rows if a single entry is incomplete.
export function feedRows(data: unknown, publisher: string): Record<string, unknown>[] {
  if (!Array.isArray(data)) throw new Error(`${publisher} did not return a list of results.`)
  return data.filter((row) => row && typeof row === 'object' && !Array.isArray(row))
}

export function fieldText(value: unknown) {
  return typeof value === 'string' ? value.trim() : ''
}

function tags(value: unknown) {
  return Array.isArray(value) ? value.map(fieldText).filter(Boolean) : []
}

function integer(value: unknown) {
  return typeof value === 'number' && Number.isSafeInteger(value) ? value : 0
}

export function parseDevto(posts: unknown): Article[] {
  return feedRows(posts, 'Dev.to').flatMap((post) => {
    const url = safeLink(post.url)
    const title = fieldText(post.title)
    if (!url || !title) return []
    return [
      {
        ...article('devto', url, title, fieldText(post.published_at)),
        description: fieldText(post.description),
        tags: tags(post.tag_list),
        image_url: safeLink(post.cover_image) || safeLink(post.social_image),
        points_count: integer(post.public_reactions_count),
        comments_count: integer(post.comments_count),
      },
    ]
  })
}

export function parseLobsters(posts: unknown): Article[] {
  return feedRows(posts, 'Lobsters').flatMap((post) => {
    const comments = safeLink(post.comments_url)
    const url = safeLink(post.url) || comments
    const title = fieldText(post.title)
    if (!url || !title) return []
    return [
      {
        ...article('lobsters', url, title, fieldText(post.created_at)),
        canonical_url: comments,
        tags: tags(post.tags),
        comments_count: integer(post.comment_count),
        points_count: integer(post.score),
      },
    ]
  })
}

function conferenceDate(value: string, time: string) {
  // Date.parse silently rolls February 30 into March. Check the day before using local time.
  const date = Date.parse(value)
  if (!Number.isFinite(date) || new Date(date).toISOString().slice(0, 10) !== value) return NaN
  return Date.parse(value + 'T' + time)
}

export function parseConferences(events: unknown, topic: string, now = Date.now()): Conference[] {
  return feedRows(events, 'Confs.tech').flatMap((event) => {
    const url = safeLink(event.url)
    const name = fieldText(event.name)
    const city = fieldText(event.city)
    const date = fieldText(event.startDate)
    const start = conferenceDate(date, '00:00:00')
    const end = conferenceDate(fieldText(event.endDate) || date, '23:59:59')
    if (
      !url ||
      !name ||
      !Number.isFinite(start) ||
      !Number.isFinite(end) ||
      end < start ||
      end < now
    )
      return []
    return [
      {
        ...article('conferences', url, name, date),
        id: 'event:' + url + ':' + date,
        tags: [topic],
        start_date: start,
        end_date: end,
        country: fieldText(event.country),
        city,
        online: event.online === true && !city,
      },
    ]
  })
}
