import clsx from 'clsx'
import { BiDotsHorizontalRounded } from 'react-icons/bi'

type PostMetadataProps = {
  children?: React.ReactNode
  className?: string
  toolbar: React.ReactNode
  onShowActions: () => void
}

export const PostMetadata = ({
  children,
  className,
  toolbar,
  onShowActions,
}: PostMetadataProps) => {
  return (
    <div
      tabIndex={0}
      role="group"
      aria-label="Post metadata and actions"
      className="post-metadata relative mt-1 grid min-w-0 rounded focus-visible:outline-2 focus-visible:outline-offset-2">
      <div className="flex min-h-11 min-w-0 items-center [grid-area:1/1] [@media(hover:hover)_and_(pointer:fine)]:min-h-6">
        <div
          className={clsx(
            'post-details flex min-w-0 flex-1 flex-wrap items-center text-[13px] text-text-secondary',
            className
          )}>
          {children}
        </div>
        <button
          type="button"
          aria-label="Show post actions"
          title="Show post actions"
          className="pressable inline-flex size-11 shrink-0 items-center justify-center rounded text-lg text-card-action-fg hover:bg-card-action-bg focus-visible:outline-2 focus-visible:outline-offset-2 group-data-[actions-open=true]/card-row:invisible group-has-[:focus-visible]/card-row:invisible [@media(hover:hover)_and_(pointer:fine)]:hidden"
          onClick={onShowActions}>
          <BiDotsHorizontalRounded />
        </button>
      </div>
      <div className="post-actions pointer-events-none flex h-11 min-w-0 items-center justify-end [grid-area:1/1] [@media(hover:hover)_and_(pointer:fine)]:h-6">
        {toolbar}
      </div>
    </div>
  )
}
