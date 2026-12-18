import type { Article, BaseEntry, Pace, Repository } from 'src/types'

const HOUR = 3_600_000

export function isProjectPost(item: Article) {
  return (
    /^Show HN:/i.test(item.title) ||
    /^https?:\/\/github\.com\/(?!advisories\/|topics\/|orgs\/|features\/)[\w-]+\/[\w.-]+\/?(?:[?#].*)?$/i.test(
      item.url
    )
  )
}

// Compare the same counters on the same page. Never compare GitHub Search
// totals to Trending totals, which may be cached at different times.
export function measureGains<T extends BaseEntry>(
  items: T[],
  previous: T[],
  updatedAt: number,
  now = Date.now()
): T[] {
  const hours = (now - updatedAt) / HOUR
  if (hours < 1 / 6 || hours > 6) return items
  const counts = new Map(previous.map((item) => [item.id, item.points_count]))
  return items.map((item) => {
    const last = counts.get(item.id)
    if (last === undefined) return item
    return { ...item, sample: { amount: item.points_count - last, hours } }
  })
}

const periodHours = { daily: 24, weekly: 168, monthly: 720 }

function paceFor(item: Repository | Article, now: number): Pace | undefined {
  if (item.sample) {
    const { amount, hours } = item.sample
    return { amount, hours, perHour: amount / hours, basis: 'sample' }
  }
  if ('period' in item && item.period && item.stars_in_range !== undefined) {
    const hours = periodHours[item.period]
    return {
      amount: item.stars_in_range,
      hours,
      perHour: item.stars_in_range / hours,
      basis: item.period,
    }
  }
  if (!item.published_at || item.published_at >= now) return
  // Ignore the initial submission point on HN. Give very new items at least
  // 15 minutes of exposure before extrapolating a full hour.
  const amount = 'stars_count' in item ? item.stars_count : item.points_count - 1
  const hours = Math.max(0.25, (now - item.published_at) / HOUR)
  return { amount, hours, perHour: amount / hours, basis: 'age' }
}

export function rankRising<T extends Article | Repository>(items: T[], now = Date.now()): T[] {
  const unique = new Map<string, T & { pace: Pace }>()
  for (const item of items) {
    const isRepo = 'stars_count' in item
    if (
      !isRepo &&
      (!item.published_at || item.published_at > now || now - item.published_at > 24 * HOUR)
    )
      continue
    const pace = paceFor(item, now)
    if (!pace || !Number.isFinite(pace.perHour)) continue
    const id = isRepo ? item.url.toLowerCase() : item.id
    const other = unique.get(id)
    // A new measurement takes precedence even when a project has stopped growing.
    if (!other || (other.pace.basis !== 'sample' && pace.basis === 'sample')) {
      unique.set(id, { ...item, pace })
    }
  }
  return [...unique.values()]
    .filter((item) => item.pace.perHour > 0)
    .sort((a, b) => b.pace.perHour - a.pace.perHour || b.points_count - a.points_count)
}
