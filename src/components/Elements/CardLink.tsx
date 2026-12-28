// Modified by the Upstream project from Hackertab (Apache-2.0).
import { readKey, useReadPosts } from 'src/stores/readPosts'
import { useUserPreferences } from 'src/stores/preferences'
import { classes } from 'src/utils/classes'
import { getSafeHttpUrl } from 'src/utils/UrlUtils'
import { useQueryClient } from '@tanstack/react-query'
import type { BaseEntry } from 'src/types'

type ClickableItemProps = {
  link: string
  readId?: string
  savedSource?: string
  className?: string
  title?: string
  children: React.ReactNode
}

export function ClickableItem({
  link,
  readId,
  savedSource,
  className,
  title,
  children,
}: ClickableItemProps): React.JSX.Element {
  const openLinksNewTab = useUserPreferences((state) => state.openLinksNewTab)
  const href = getSafeHttpUrl(link) ?? undefined
  const client = useQueryClient()
  function markOpened() {
    if (!href) return
    let id = readId
    // Bookmarks exported before story IDs were saved may still match a cached item.
    if (!id && savedSource !== undefined) {
      for (const [, posts] of client.getQueriesData<BaseEntry[]>({ queryKey: ['direct'] })) {
        const match = posts?.find((post) => post.url === href)
        if (match) {
          id = match.id
          if (match.source === savedSource) break
        }
      }
    }
    const history = useReadPosts.getState()
    if (id && !history.readPostIdSet.has(readKey(id))) history.markAsRead(id)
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
