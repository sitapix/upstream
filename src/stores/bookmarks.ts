import { newBookmarks } from 'src/features/bookmarks/importBookmarks'
import type { BookmarkedPost } from 'src/features/bookmarks/types'
import { getSafeHttpUrl } from 'src/utils/UrlUtils'
import { createSharedStore } from './sharedStore'

type BookmarksStore = {
  userBookmarks: BookmarkedPost[]
  bookmarkPost: (post: BookmarkedPost) => void
  unbookmarkPost: (post: BookmarkedPost) => void
  importBookmarks: (data: unknown) => number
}

type Edit = { remove: string } | { add: BookmarkedPost[]; prepend: boolean }

export const useBookmarks = createSharedStore<BookmarksStore, Edit>(
  (send, get) => ({
    userBookmarks: [],
    bookmarkPost: (post) => send({ add: [post], prepend: true }),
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
