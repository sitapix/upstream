const relative = new Intl.RelativeTimeFormat('en')
// Retain the feed's average month length of one twelfth of a 365-day year.
const units = [
  ['second', 60, 's'],
  ['minute', 60, 'm'],
  ['hour', 24, 'h'],
  ['day', 7, 'd'],
  ['week', 365 / 7 / 12, 'w'],
  ['month', 12, 'mo'],
] as const

export function relativeTime(
  timestamp: number,
  now = Date.now(),
  format: 'long' | 'short' = 'long'
) {
  const compact = format === 'short'
  let value = (timestamp - now) / 1000
  if (Math.abs(value) < 10) return compact ? 'now' : value > 0 ? 'right now' : 'just now'
  const short = (suffix: string) => (value > 0 ? 'in ' : '') + Math.trunc(Math.abs(value)) + suffix
  for (const [unit, limit, suffix] of units) {
    if (Math.abs(value) < limit)
      return compact ? short(suffix) : relative.format(Math.trunc(value), unit)
    value /= limit
  }
  return compact ? short('y') : relative.format(Math.trunc(value), 'year')
}
