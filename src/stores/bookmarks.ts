// Modified by the Upstream project from Hackertab (Apache-2.0).
import { newBookmarks } from 'src/features/bookmarks/importBookmarks'
import type { BookmarkedPost } from 'src/features/bookmarks/types'
import { getSafeHttpUrl } from 'src/utils/UrlUtils'
import { showToast } from './ui'
import { createSharedStore } from './sharedStore'

type BookmarksStore = {
  userBookmarks: BookmarkedPost[]
  bookmarkPost: (post: BookmarkedPost, before?: string) => void
  unbookmarkPost: (post: BookmarkedPost) => void
  importBookmarks: (data: unknown) => number
}

type Edit = { remove: string } | { add: BookmarkedPost[]; prepend: boolean; before?: string }

export const useBookmarks = createSharedStore<BookmarksStore, Edit>(
  (send, get) => ({
    userBookmarks: [],
    bookmarkPost: (post, before) => send({ add: [post], prepend: true, before }),
    unbookmarkPost: (post) => {
      const remove = getSafeHttpUrl(post.url)
      if (remove) send({ remove })
    },
    importBookmarks: (data) => {
      const add = newBookmarks(data, get().userBookmarks)
      if (add.length) send({ add, prepend: false })
      return add.length
    },
  }),
  {
    name: 'bookmarks_storage',
    reduce: ({ userBookmarks }, edit) => {
      if ('remove' in edit) {
        return { userBookmarks: userBookmarks.filter((item) => item.url !== edit.remove) }
      }
      const additions = newBookmarks(edit.add, userBookmarks)
      if (edit.before !== undefined) {
        const index = userBookmarks.findIndex((item) => item.url === edit.before)
        return {
          userBookmarks: userBookmarks.toSpliced(
            index < 0 ? userBookmarks.length : index,
            0,
            ...additions
          ),
        }
      }
      return {
        userBookmarks: edit.prepend
          ? [...additions, ...userBookmarks]
          : [...userBookmarks, ...additions],
      }
    },
    merge: (saved, current) => {
      const bookmarks = (saved as Partial<BookmarksStore> | undefined)?.userBookmarks
      if (!Array.isArray(bookmarks)) return current
      return { ...current, userBookmarks: newBookmarks(bookmarks, []) }
    },
  }
)

export function removeBookmark(post: BookmarkedPost) {
  const { userBookmarks, unbookmarkPost, bookmarkPost } = useBookmarks.getState()
  const url = getSafeHttpUrl(post.url)
  const index = userBookmarks.findIndex((entry) => entry.url === url)
  if (index < 0) return
  const original = userBookmarks[index]
  const next = userBookmarks[index + 1]?.url ?? ''
  unbookmarkPost(original)
  showToast('Bookmark removed', 'info', () => bookmarkPost(original, next))
}
