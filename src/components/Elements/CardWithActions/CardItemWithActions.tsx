import { type ComponentProps, useState } from 'react'
import { BiBookmarkMinus, BiBookmarkPlus, BiCheckDouble, BiCopy } from 'react-icons/bi'
import type { BookmarkedPost } from 'src/features/bookmarks/types'
import { useBookmarks } from 'src/stores/bookmarks'
import { useReadPosts } from 'src/stores/readPosts'
import type { BaseEntry } from 'src/types'
import { classes } from 'src/utils/classes'
import { getSafeHttpUrl } from 'src/utils/UrlUtils'
import { PostMetadata } from '../CardMeta/PostMetadata'
import { ColoredLanguagesBadge } from '../ColoredLanguagesBadge'
import { showToast } from '../Toast'

const POST_ACTION_BUTTON_CLASS =
  'post-action inline-flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-md border-0 bg-transparent p-0 text-lg text-card-action-fg hover:bg-card-action-bg hover:text-text-primary focus-visible:outline-2 focus-visible:-outline-offset-2'

type PostActionButtonProps = ComponentProps<'button'> & { label: string }

export function PostActionButton({ label, ...props }: PostActionButtonProps): React.JSX.Element {
  return (
    <button
      type="button"
      className={POST_ACTION_BUTTON_CLASS}
      title={label}
      aria-label={label}
      {...props}
    />
  )
}

type CardItemWithActionsProps = {
  item: BaseEntry
  rssSource?: string
  children: React.ReactNode
  metadata?: React.ReactNode
  tags?: string[]
  renderAction?: (onOpenChange: (open: boolean) => void) => React.ReactNode
  containerClassName?: string
}

export function CardItemWithActions({
  children,
  metadata,
  tags,
  item,
  rssSource,
  renderAction,
  containerClassName,
}: CardItemWithActionsProps): React.JSX.Element {
  // Portaled menus are not descendants for CSS hover/focus selectors.
  const [actionMenuOpen, setActionMenuOpen] = useState(false)

  const isBookmarked = useBookmarks(
    (state) => !renderAction && state.userBookmarks.some((bookmark) => bookmark.url === item.url)
  )
  const isRead = useReadPosts((state) => state.readPostIdSet.has(item.id))
  const bookmarkLabel = isBookmarked ? 'Remove bookmark' : 'Bookmark post'
  const readLabel = isRead ? 'Mark as unread' : 'Mark as read'

  function toggleRead() {
    const { markAsUnread, markAsRead } = useReadPosts.getState()
    if (isRead) markAsUnread(item.id)
    else markAsRead(item.id)
  }

  function toggleBookmark() {
    const { bookmarkPost, unbookmarkPost } = useBookmarks.getState()
    const post: BookmarkedPost = {
      title: item.title,
      url: item.url,
      source: rssSource ?? item.source,
      sourceType: rssSource === undefined ? 'supported' : 'rss',
    }
    if (isBookmarked) unbookmarkPost(post)
    else bookmarkPost(post)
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

  const toolbar = (
    <>
      {renderAction ? (
        renderAction(setActionMenuOpen)
      ) : (
        <PostActionButton
          label={bookmarkLabel}
          onClick={toggleBookmark}
          aria-pressed={isBookmarked}>
          {isBookmarked ? <BiBookmarkMinus /> : <BiBookmarkPlus />}
        </PostActionButton>
      )}
      <PostActionButton label={readLabel} onClick={toggleRead} aria-pressed={isRead}>
        <BiCheckDouble />
      </PostActionButton>
      <PostActionButton label="Copy link" onClick={copyLink}>
        <BiCopy />
      </PostActionButton>
    </>
  )

  return (
    <div
      data-actions-open={actionMenuOpen || undefined}
      className={classes(
        'post-row @container relative px-4 transition-colors hover:bg-card-focus',
        !metadata && 'compact-row py-2',
        !!metadata &&
          (tags?.length
            ? 'py-3.5'
            : 'pt-3.5 pb-0.5 [@media(hover:hover)_and_(pointer:fine)]:pb-2.5'),
        isRead && '[&_a]:text-text-secondary',
        containerClassName
      )}>
      {children}
      <PostMetadata toolbar={toolbar}>{metadata}</PostMetadata>
      {!!tags?.length && <ColoredLanguagesBadge languages={tags} />}
    </div>
  )
}
