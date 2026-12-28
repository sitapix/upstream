// Modified by the Upstream project from Hackertab (Apache-2.0).
import { type ComponentProps, useState } from 'react'
import { FiBookmark } from 'react-icons/fi'
import type { BookmarkedPost } from 'src/features/bookmarks/types'
import { removeBookmark, useBookmarks } from 'src/stores/bookmarks'
import { isStoryRead, useReadPosts } from 'src/stores/readPosts'
import type { BaseEntry } from 'src/types'
import { classes } from 'src/utils/classes'
import { getSafeHttpUrl } from 'src/utils/UrlUtils'
import { PostMetadata } from '../CardMeta/PostMetadata'
import { showToast } from '../Toast'

type PostActionButtonProps = ComponentProps<'button'> & { label: string }

export function PostActionButton({ label, ...props }: PostActionButtonProps): React.JSX.Element {
  return (
    <button type="button" className="post-action" title={label} aria-label={label} {...props} />
  )
}

type CardItemWithActionsProps = {
  item: BaseEntry
  rssSource?: string
  children: React.ReactNode
  metadata?: React.ReactNode
  details?: React.ReactNode
  renderAction?: (onOpenChange: (open: boolean) => void) => React.ReactNode
  containerClassName?: string
}

export function CardItemWithActions({
  children,
  metadata,
  details,
  item,
  rssSource,
  renderAction,
  containerClassName,
}: CardItemWithActionsProps): React.JSX.Element {
  // Portaled menus are not descendants for CSS hover/focus selectors.
  const [actionMenuOpen, setActionMenuOpen] = useState(false)

  const url = getSafeHttpUrl(item.url)
  const isBookmarked = useBookmarks(
    (state) => !renderAction && state.userBookmarks.some((bookmark) => bookmark.url === url)
  )
  const isRead = useReadPosts((state) => isStoryRead(state.readPostIdSet, item))
  const bookmarkLabel = isBookmarked ? 'Remove bookmark' : 'Bookmark post'

  function toggleRead() {
    const { markAsUnread, markAsRead } = useReadPosts.getState()
    if (isRead) {
      markAsUnread(item.id)
      item.relatedIds?.forEach(markAsUnread)
    } else {
      markAsRead(item.id)
      showToast('Marked as read', 'info', () => markAsUnread(item.id))
    }
  }

  function toggleBookmark() {
    if (!url) return showToast('Unable to save this link', 'error')
    const { bookmarkPost } = useBookmarks.getState()
    const post: BookmarkedPost = {
      storyId: item.id,
      title: item.title,
      url,
      source: rssSource ?? item.source,
      sourceType: rssSource === undefined ? 'supported' : 'rss',
    }
    if (isBookmarked) removeBookmark(post)
    else {
      bookmarkPost(post)
      showToast('Saved to bookmarks')
    }
  }

  async function copyLink() {
    const link = getSafeHttpUrl(item.url)
    if (!link) {
      showToast('Unable to copy this link', 'error')
      return
    }

    try {
      await navigator.clipboard.writeText(link)
    } catch {
      showToast('Could not copy the link. Please try again.', 'error')
      return
    }

    showToast('Link copied')
  }

  const primaryAction = renderAction ? (
    renderAction(setActionMenuOpen)
  ) : (
    <PostActionButton label={bookmarkLabel} onClick={toggleBookmark} aria-pressed={isBookmarked}>
      <FiBookmark aria-hidden="true" fill={isBookmarked ? 'currentColor' : 'none'} />
    </PostActionButton>
  )

  return (
    <div
      data-story-id={item.id}
      data-actions-open={actionMenuOpen || undefined}
      className={classes(
        'post-row @container relative px-4 transition-colors hover:bg-card-focus',
        metadata ? 'py-3.5' : 'compact-row py-2',
        isRead && 'is-read',
        containerClassName
      )}>
      {children}
      <PostMetadata
        primaryAction={primaryAction}
        details={details}
        read={isRead}
        toggleRead={toggleRead}
        copyLink={copyLink}
        onOpenChange={setActionMenuOpen}>
        {metadata}
      </PostMetadata>
    </div>
  )
}
