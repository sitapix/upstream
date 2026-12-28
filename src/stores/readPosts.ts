import { upgradeReadHistory } from './upgradeSources'
import { createSharedStore } from './sharedStore'

const MAX_READ_POST_IDS = 5000

type ReadPostsStore = {
  readPostIds: string[]
  readPostIdSet: Set<string>
  markAsRead: (postId: string) => void
  markAsUnread: (postId: string) => void
}

// Publish the list and its lookup together, including when another tab changes the history.
function readHistory(ids: string[]) {
  const readPostIds = ids.length > MAX_READ_POST_IDS ? ids.slice(-MAX_READ_POST_IDS) : ids
  return { readPostIds, readPostIdSet: new Set(readPostIds) }
}

export const useReadPosts = createSharedStore<ReadPostsStore, { id: string; read: boolean }>(
  (send) => ({
    ...readHistory([]),
    markAsRead: (id) => send({ id, read: true }),
    markAsUnread: (id) => send({ id, read: false }),
  }),
  {
    name: 'read_post_ids_storage',
    version: 1,
    migrate: upgradeReadHistory,
    partialize: (state) => ({ readPostIds: state.readPostIds }),
    reduce: (state, { id, read }) => {
      if (typeof id !== 'string' || state.readPostIdSet.has(id) === read) return state
      return readHistory(
        read ? [...state.readPostIds, id] : state.readPostIds.filter((item) => item !== id)
      )
    },
    merge: (saved, current) => {
      const ids = (saved as Partial<ReadPostsStore> | undefined)?.readPostIds
      if (!Array.isArray(ids)) return current
      const unique = new Set(ids.filter((id) => typeof id === 'string'))
      return { ...current, ...readHistory([...unique]) }
    },
  }
)
