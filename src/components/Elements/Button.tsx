// Modified by the Upstream project from Hackertab (Apache-2.0).
import type { ComponentProps } from 'react'
import { classes } from 'src/utils/classes'

export const Button = ({ className, ...props }: ComponentProps<'button'>) => (
  <button
    type="button"
    className={classes(
      'pressable inline-flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-md border-0 px-4 text-center text-sm font-medium md:min-h-10',
      'bg-button-bg text-button-fg hover:bg-button-bg-hover hover:text-button-fg-hover',
      className
    )}
    {...props}
  />
)
