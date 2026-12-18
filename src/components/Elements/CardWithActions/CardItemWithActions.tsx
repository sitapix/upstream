import clsx from 'clsx'
import { useState } from 'react'
import { BiBookmarkMinus, BiBookmarkPlus, BiCheckDouble, BiCopy, BiX } from 'react-icons/bi'
import type { BookmarkedPost } from 'src/features/bookmarks/types'
import { useBookmarks } from 'src/stores/bookmarks'
import { useReadPosts } from 'src/stores/readPosts'
import type { BaseEntry } from 'src/types'
import { getSafeHttpUrl } from 'src/utils/UrlUtils'
import { showToast } from '../Toast'
import { ColoredLanguagesBadge } from '../ColoredLanguagesBadge'
import { PostMetadata } from '../CardMeta/PostMetadata'

export const POST_ACTION_BUTTON_CLASS =
  'post-action inline-flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-md border-0 bg-transparent p-0 text-lg text-card-action-fg hover:bg-card-focus hover:text-text-primary focus-visible:outline-2 focus-visible:-outline-offset-2 [@media(hover:hover)_and_(pointer:fine)]:size-8'

type CardItemWithActionsProps = {
  item: BaseEntry
  rssSource?: string
  children: React.ReactNode
  metadata?: React.ReactNode
  metadataClassName?: string
  tags?: string[]
  renderAction?: (onOpenChange: (open: boolean) => void) => React.ReactNode
  containerClassName?: string
}

export const CardItemWithActions = ({
  children,
  metadata,
  metadataClassName,
  tags,
  item,
  rssSource,
  renderAction,
  containerClassName,
}: CardItemWithActionsProps) => {
  const [touchOpen, setTouchOpen] = useState(false)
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
    <div
      role="group"
      aria-label="Post actions"
      className="pointer-events-auto relative z-10 inline-flex w-max max-w-full min-w-0 items-center overflow-hidden rounded-md border border-card-border bg-card-bg shadow-md">
      <div className="app-scrollbar flex min-w-0 flex-1 items-center overflow-x-auto">
        {renderAction ? (
          renderAction(setActionMenuOpen)
        ) : (
          <button
            type="button"
            className={POST_ACTION_BUTTON_CLASS}
            onClick={toggleBookmark}
            title={bookmarkLabel}
            aria-label={bookmarkLabel}
            aria-pressed={isBookmarked}>
            {isBookmarked ? <BiBookmarkMinus /> : <BiBookmarkPlus />}
          </button>
        )}
        <button
          type="button"
          className={POST_ACTION_BUTTON_CLASS}
          onClick={toggleRead}
          title={readLabel}
          aria-label={readLabel}
          aria-pressed={isRead}>
          <BiCheckDouble />
        </button>
        <button
          type="button"
          className={POST_ACTION_BUTTON_CLASS}
          onClick={copyLink}
          title="Copy link"
          aria-label="Copy link">
          <BiCopy />
        </button>
      </div>
      <button
        type="button"
        className={clsx(
          POST_ACTION_BUTTON_CLASS,
          '[@media(hover:hover)_and_(pointer:fine)]:hidden'
        )}
        onClick={() => setTouchOpen(false)}
        title="Show post metadata"
        aria-label="Show post metadata">
        <BiX />
      </button>
    </div>
  )
  const details = (
    <PostMetadata
      toolbar={toolbar}
      onShowActions={() => setTouchOpen(true)}
      className={metadataClassName}>
      {metadata}
    </PostMetadata>
  )

  return (
    <div
      data-actions-open={touchOpen || actionMenuOpen || undefined}
      className={clsx(
        'post-row group/card-row relative px-4 transition-colors hover:bg-card-focus',
        metadata ? 'py-3.5' : 'py-2',
        isRead && '[&_a]:text-text-secondary',
        containerClassName
      )}>
      {children}
      {metadata && details}
      {!!tags?.length && <ColoredLanguagesBadge languages={tags} />}
      {!metadata && <div className="compact-actions">{details}</div>}
    </div>
  )
}
