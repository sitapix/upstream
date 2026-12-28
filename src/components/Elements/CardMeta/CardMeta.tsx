// Modified by the Upstream project from Hackertab (Apache-2.0).
import { classes } from 'src/utils/classes'
import { relativeTime } from 'src/utils/relativeTime'

const fullDate = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' })

export function PostTime({ timestamp, label }: { timestamp: number; label?: string }) {
  const date = new Date(timestamp)
  if (!Number.isFinite(date.getTime())) return null
  const now = Date.now()
  return (
    <time
      className="post-time inline-flex items-center gap-1 whitespace-nowrap"
      dateTime={date.toISOString()}
      title={fullDate.format(date)}>
      <span className="sr-only">
        {label && label + ' '}
        {relativeTime(timestamp, now)}
      </span>
      <span aria-hidden="true">{relativeTime(timestamp, now, 'short')}</span>
    </time>
  )
}

type CardMetaItemProps = {
  children: React.ReactNode
  icon?: React.ReactNode
  className?: string
  noWrap?: boolean
} & React.HTMLAttributes<HTMLSpanElement>

export const CardMetaItem = ({
  children,
  icon,
  className,
  noWrap = false,
  ...props
}: CardMetaItemProps) => {
  return (
    <span
      {...props}
      className={classes(
        'tabular-nums text-text-secondary',
        noWrap && 'whitespace-nowrap',
        className
      )}>
      {icon && (
        <span className="mr-1 inline-block align-[-0.125em] text-text-secondary">{icon}</span>
      )}
      {children}
    </span>
  )
}

type CardCompactCounterProps = {
  icon: React.ReactNode
  value: React.ReactNode
  className?: string
}

export const CardCompactCounter = ({ icon, value, className }: CardCompactCounterProps) => {
  return (
    <span
      className={classes(
        'mr-2 flex w-8 shrink-0 flex-col items-center text-center text-text-secondary',
        className
      )}>
      <span className="leading-none">{icon}</span>
      <span className="mt-1 text-xs leading-none font-medium tabular-nums">{value}</span>
    </span>
  )
}
