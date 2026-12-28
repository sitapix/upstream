// Modified by the Upstream project from Hackertab (Apache-2.0).
import { sha256 } from '@noble/hashes/sha2.js'
import { bytesToHex } from '@noble/hashes/utils.js'
import { retainedStoryId } from './upgradeSources'
import { createSharedStore } from './sharedStore'

const MAX_READ_POST_IDS = 5000
const encoder = new TextEncoder()

// Publisher IDs can include a full URL. Only the fingerprint belongs in the read
// list, including the synchronous edit saved when a link opens in the same tab.
export function readKey(id: string) {
  return bytesToHex(sha256(encoder.encode(id)))
}

export function isStoryRead(
  read: ReadonlySet<string>,
  item: { id: string; relatedIds?: string[] }
) {
  return read.has(readKey(item.id)) || !!item.relatedIds?.some((id) => read.has(readKey(id)))
}

type ReadPostsStore = {
  readPostIds: string[]
  readPostIdSet: Set<string>
  markAsRead: (postId: string) => void
  markAsUnread: (postId: string) => void
  clearHistory: () => void
}

type Edit = { id: string; read: boolean } | { clear: true }

// Publish the list and its lookup together, including when another tab changes the history.
function readHistory(ids: string[]) {
  const readPostIds = ids.length > MAX_READ_POST_IDS ? ids.slice(-MAX_READ_POST_IDS) : ids
  return { readPostIds, readPostIdSet: new Set(readPostIds) }
}

function isFingerprint(value: unknown): value is string {
  return typeof value === 'string' && /^[a-f0-9]{64}$/.test(value)
}

export const useReadPosts = createSharedStore<ReadPostsStore, Edit>(
  (send) => ({
    ...readHistory([]),
    markAsRead: (id) => send({ id: readKey(id), read: true }),
    markAsUnread: (id) => send({ id: readKey(id), read: false }),
    clearHistory: () => send({ clear: true }),
  }),
  {
    name: 'read_post_ids_storage',
    version: 2,
    migrate(saved) {
      const ids = (saved as { readPostIds?: unknown } | undefined)?.readPostIds
      if (!Array.isArray(ids)) return {}
      const retained = [...new Set(ids.filter(retainedStoryId))]
      return { readPostIds: retained.slice(-MAX_READ_POST_IDS).map(readKey) }
    },
    migrateEdit(edit) {
      if (typeof edit !== 'object' || !('id' in edit) || !retainedStoryId(edit.id)) return
      return { id: readKey(edit.id), read: edit.read }
    },
    partialize: (state) => ({ readPostIds: state.readPostIds }),
    reduce: (state, edit) => {
      if ('clear' in edit) return readHistory([])
      const { id, read } = edit
      if (!isFingerprint(id) || typeof read !== 'boolean' || state.readPostIdSet.has(id) === read)
        return state
      return readHistory(
        read ? [...state.readPostIds, id] : state.readPostIds.filter((item) => item !== id)
      )
    },
    merge: (saved, current) => {
      const ids = (saved as Partial<ReadPostsStore> | undefined)?.readPostIds
      if (!Array.isArray(ids)) return current
      const unique = new Set(ids.filter(isFingerprint))
      return { ...current, ...readHistory([...unique]) }
    },
  }
)
