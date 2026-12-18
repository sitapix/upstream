import clsx from 'clsx'
import type { ComponentProps } from 'react'

export const Button = ({ className, ...props }: ComponentProps<'button'>) => (
  <button
    type="button"
    className={clsx(
      'pressable inline-flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-md border-0 px-4 text-center text-sm font-medium md:min-h-10',
      'bg-button-bg text-button-fg hover:bg-button-bg-hover hover:text-button-fg-hover',
      className
    )}
    {...props}
  />
)
