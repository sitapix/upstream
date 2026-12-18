import clsx from 'clsx'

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
      className={clsx(
        'mr-3 text-[13px] tabular-nums text-text-secondary last:mr-0',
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
      className={clsx(
        'mr-1 flex w-8 min-w-8 flex-col items-center text-center text-text-secondary',
        className
      )}>
      <span className="leading-none">{icon}</span>
      <span className="mt-1 text-sm leading-none">{value}</span>
    </span>
  )
}
