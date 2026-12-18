import clsx from 'clsx'

export const Spinner = ({ className }: { className: string }) => {
  return (
    <span
      aria-hidden="true"
      className={clsx(
        'relative inline-block rounded-full border-2 border-transparent border-t-current border-r-current border-b-current motion-safe:animate-spin',
        className
      )}
    />
  )
}
