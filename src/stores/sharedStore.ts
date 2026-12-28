// Modified by the Upstream project from Hackertab (Apache-2.0).
import storage, { pendingPrefix, readJSON, withStorageLock } from 'src/utils/LocalStateStorage'
import { needsProtection } from 'src/utils/profileStorage'
import { createStore } from './store'
import { showToast } from './ui'

type Options<State, Change> = {
  name: string
  version?: number
  merge: (saved: unknown, current: State) => State
  migrate?: (saved: unknown, version: number) => Partial<State>
  migrateEditsFrom?: number
  migrateEdit?: (change: Change) => Change | undefined
  partialize?: (state: State) => Partial<State>
  reduce: (state: State, change: Change) => Partial<State>
}

type SavedState<State> = {
  state: Partial<State>
  version?: number
  applied?: string[]
}

function inBrowser(): boolean {
  return typeof window !== 'undefined' && !!window.navigator
}

function pendingKeys(prefix: string, legacyPrefixes: string[]): string[] {
  try {
    return Object.keys(window.localStorage)
      .filter((key) => key.startsWith(prefix) || legacyPrefixes.some((p) => key.startsWith(p)))
      .sort()
  } catch {
    return []
  }
}

// Record each edit synchronously under its own key. Any tab can finish the save,
// even if the one that initiated it closes while waiting for the Web Lock.
export function createSharedStore<State extends object, Change>(
  init: (send: (change: Change) => void, get: () => State) => State,
  options: Options<State, Change>
) {
  const {
    name,
    version = 0,
    merge,
    migrate,
    migrateEdit,
    partialize = (state: State) => state,
    reduce,
  } = options
  const prefix = pendingPrefix(name, version)
  const legacyPrefixes = migrateEdit
    ? Array.from({ length: version }, (_, v) => pendingPrefix(name, v)).slice(
        options.migrateEditsFrom
      )
    : []
  const unsaved = new Map<string, Change>()
  const initial: State = init(send, () => store.getState())
  const store = createStore(initial)
  let queued = false
  let sequence = 0

  function read() {
    // List edits before reading the snapshot. If another tab consolidated them
    // in between, the snapshot includes their IDs and we won't replay them twice.
    const keys = pendingKeys(prefix, legacyPrefixes)
    const edits = new Map<string, Change>()
    for (const key of keys) {
      // A subsequent edit must sort after every edit already visible to this tab.
      const time = Number(key.split(':').at(-2))
      if (Number.isSafeInteger(time)) sequence = Math.max(sequence, time)
      const record = readJSON<Change>(key)
      if (record) {
        const change = migrateEdit && !key.startsWith(prefix) ? migrateEdit(record) : record
        if (change !== undefined) edits.set(key, change)
      }
    }
    const saved = readJSON<SavedState<State>>(name)
    if (Array.isArray(saved?.applied)) {
      for (const key of saved.applied) edits.delete(key)
    }
    return {
      state: saved?.state,
      previous: saved?.version ?? (saved ? 0 : version),
      edits,
      keys,
      plaintext: !!saved && needsProtection(name),
    }
  }

  function apply(state: State, edits: Map<string, Change>) {
    for (const change of edits.values()) {
      try {
        state = { ...state, ...reduce(state, change) }
      } catch {
        // A damaged record must not prevent later edits from being recovered.
        showToast('Could not restore one saved edit.', 'error')
      }
    }
    return state
  }

  function restore({ state, previous, edits }: ReturnType<typeof read>, base: State): State {
    const data = previous < version && migrate ? migrate(state, previous) : state
    return apply(merge(data, base), edits)
  }

  function compact() {
    // Read again inside the lock. Never publish a snapshot captured by the caller.
    const snapshot = read()
    const { previous, keys } = snapshot
    if (previous > version || (!keys.length && previous === version && !snapshot.plaintext)) return
    const value = JSON.stringify({
      state: partialize(restore(snapshot, initial)),
      version,
      applied: keys,
    })
    // Only retire the exact edits included in a successfully saved snapshot.
    if (storage.setItem(name, value, 'Changes are queued until more storage is available.')) {
      for (const key of keys) storage.removeItem(key)
    }
  }

  function schedule() {
    if (queued) return
    queued = true
    void withStorageLock(name, () => {
      // A new edit can arrive before an IndexedDB transaction's completion event.
      queued = false
      compact()
    }).catch(() => {
      queued = false
      showToast('Changes are queued. Reopen the dashboard to finish saving.', 'error')
    })
  }

  function send(change: Change) {
    if (!inBrowser()) {
      const state = store.getState()
      const patch = reduce(state, change)
      if (patch !== state) store.setState({ ...state, ...patch })
      saveSnapshot()
      return
    }
    sequence = Math.max(Date.now(), sequence + 1)
    const id = crypto.getRandomValues(new Uint32Array(4)).join('-')
    unsaved.set(prefix + sequence + ':' + id, change)
    for (const [key, edit] of unsaved) {
      if (!storage.setItem(key, JSON.stringify(edit))) break
      unsaved.delete(key)
    }
    // A storage event never fires in the tab that originally wrote the key.
    rehydrate()
  }

  function saveSnapshot() {
    const state = partialize(store.getState())
    storage.setItem(name, JSON.stringify({ state, version }))
  }

  function rehydrate() {
    const snapshot = read()
    const { keys, previous } = snapshot
    let next: State
    try {
      if (keys.length || unsaved.size) {
        // Replay from the saved baseline so repeated storage events cannot apply an edit twice.
        const updated = apply(restore(snapshot, initial), unsaved)
        next = merge(partialize(updated), store.getState())
      } else {
        next = restore(snapshot, store.getState())
      }
    } catch {
      // Keep the current state if a damaged snapshot cannot be restored.
      return
    }
    store.setState(next)
    if (keys.length || snapshot.plaintext || (previous < version && migrate)) {
      if (inBrowser()) schedule()
      else saveSnapshot()
    }
  }

  rehydrate()
  return Object.assign(store, { storageKey: name, version, rehydrate })
}
