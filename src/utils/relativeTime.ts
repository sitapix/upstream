const relative = new Intl.RelativeTimeFormat('en')
// Retain the feed's average month length of one twelfth of a 365-day year.
const units = [
  ['second', 60],
  ['minute', 60],
  ['hour', 24],
  ['day', 7],
  ['week', 365 / 7 / 12],
  ['month', 12],
] as const

export function relativeTime(timestamp: number, now = Date.now()) {
  let value = (timestamp - now) / 1000
  if (Math.abs(value) < 10) return value > 0 ? 'right now' : 'just now'
  for (const [unit, limit] of units) {
    if (Math.abs(value) < limit) return relative.format(Math.trunc(value), unit)
    value /= limit
  }
  return relative.format(Math.trunc(value), 'year')
}
