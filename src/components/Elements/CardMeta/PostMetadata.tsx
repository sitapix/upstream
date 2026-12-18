import { useState } from 'react'
import { BiDotsHorizontalRounded, BiX } from 'react-icons/bi'

type PostMetadataProps = {
  children?: React.ReactNode
  toolbar: React.ReactNode
}

export const PostMetadata = ({ children, toolbar }: PostMetadataProps) => {
  const [expanded, setExpanded] = useState(false)
  const label = expanded ? 'Hide post actions' : 'Show post actions'

  return (
    <div className={children ? 'post-metadata flex min-w-0 flex-wrap items-center' : 'contents'}>
      {children && (
        <div className="post-details flex min-w-0 flex-1 flex-wrap items-center gap-x-2 gap-y-1 py-3 text-xs text-text-secondary [@media(hover:hover)_and_(pointer:fine)]:py-1">
          {children}
        </div>
      )}
      <button
        type="button"
        aria-label={label}
        title={label}
        aria-expanded={expanded}
        className="post-actions-toggle pressable -mr-2 inline-flex size-11 shrink-0 items-center justify-center rounded text-lg text-card-action-fg hover:bg-card-action-bg focus-visible:outline-2 focus-visible:outline-offset-2"
        onClick={() => setExpanded(!expanded)}>
        {expanded ? <BiX /> : <BiDotsHorizontalRounded />}
      </button>
      <div
        role="group"
        aria-label="Post actions"
        className="post-actions flex items-center justify-end">
        {toolbar}
      </div>
    </div>
  )
}
