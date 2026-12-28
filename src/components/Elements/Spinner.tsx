// Modified by the Upstream project from Hackertab (Apache-2.0).
import { classes } from 'src/utils/classes'

export const Spinner = ({ className }: { className: string }) => {
  return (
    <span
      aria-hidden="true"
      className={classes(
        'relative inline-block rounded-full border-2 border-transparent border-t-current border-r-current border-b-current motion-safe:animate-spin',
        className
      )}
    />
  )
}
