// Modified by the Upstream project from Hackertab (Apache-2.0).
import { readKey, useReadPosts } from 'src/stores/readPosts'
import { useUserPreferences } from 'src/stores/preferences'
import { classes } from 'src/utils/classes'
import { getSafeHttpUrl } from 'src/utils/UrlUtils'

type ClickableItemProps = {
  link: string
  readId?: string
  className?: string
  title?: string
  children: React.ReactNode
}

export function ClickableItem({
  link,
  readId,
  className,
  title,
  children,
}: ClickableItemProps): React.JSX.Element {
  const openLinksNewTab = useUserPreferences((state) => state.openLinksNewTab)
  const href = getSafeHttpUrl(link) ?? undefined
  function markOpened() {
    if (readId && href && !useReadPosts.getState().readPostIdSet.has(readKey(readId)))
      useReadPosts.getState().markAsRead(readId)
  }
  return (
    <a
      href={href}
      onClick={markOpened}
      onAuxClick={(event) => {
        if (event.button === 1) markOpened()
      }}
      title={title}
      className={className}
      target={openLinksNewTab ? '_blank' : '_self'}
      rel="noopener noreferrer">
      {children}
    </a>
  )
}

export const CardLink = ({ className, ...props }: ClickableItemProps) => (
  <ClickableItem
    {...props}
    className={classes(
      'story-title flex min-w-0 text-text-primary no-underline transition-colors hover:text-accent wrap-anywhere',
      className
    )}
  />
)
