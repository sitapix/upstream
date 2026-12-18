import { FiTrendingUp } from 'react-icons/fi'
import type { Pace } from 'src/types'

const averages = {
  daily: 'over 24 hours',
  weekly: 'over 7 days',
  monthly: 'over 30 days',
  age: 'since creation',
}

type PaceBadgeProps = { pace: Pace; unit: 'stars' | 'pts' }

function periodLabel({ pace, unit }: PaceBadgeProps): string {
  if (pace.basis === 'sample') {
    return `+${pace.amount.toLocaleString()} in ${Math.round(pace.hours * 60)}m`
  }
  if (pace.basis === 'age' && unit === 'pts') return 'since posting'
  return averages[pace.basis]
}

export function PaceBadge({ pace, unit }: PaceBadgeProps): React.JSX.Element {
  const { perHour, basis } = pace
  const rate =
    perHour < 0.1 ? '<0.1' : perHour.toLocaleString(undefined, { maximumFractionDigits: 1 })
  return (
    <span
      className="mt-0.5 flex flex-wrap items-center gap-x-1.5 text-xs tabular-nums text-text-secondary"
      title={
        basis === 'sample'
          ? 'Net change between two feed refreshes'
          : 'Average over this period, using a minimum of 15 minutes'
      }>
      <span className="inline-flex items-center gap-1 font-semibold text-success">
        <FiTrendingUp aria-hidden="true" /> {rate} {unit}/hr
      </span>
      <span>{periodLabel({ pace, unit })}</span>
    </span>
  )
}
