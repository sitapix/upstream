import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import storage, { pendingPrefix, withStorageLock } from 'src/utils/LocalStateStorage'
import { showToast } from './ui'

type Options<State, Change> = {
  name: string
  version?: number
  merge: (saved: unknown, current: State) => State
  migrate?: (saved: unknown, version: number) => Partial<State>
  partialize?: (state: State) => Partial<State>
  reduce: (state: State, change: Change) => Partial<State>
}

function readJSON(key: string) {
  const value = storage.getItem(key)
  try {
    return value ? JSON.parse(value) : null
  } catch {
    return null
  }
}

function pendingKeys(prefix: string) {
  try {
    return Object.keys(window.localStorage)
      .filter((key) => key.startsWith(prefix))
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
    partialize = (state: State) => state,
    reduce,
  } = options
  const prefix = pendingPrefix(name, version)
  const unsaved = new Map<string, Change>()
  let initial: State
  let queued = false
  let sequence = 0

  function read() {
    // List edits before reading the snapshot. If another tab consolidated them
    // in between, the snapshot includes their IDs and we won't replay them twice.
    const keys = pendingKeys(prefix)
    const edits = new Map<string, Change>()
    for (const key of keys) {
      // A subsequent edit must sort after every edit already visible to this tab.
      const time = Number(key.slice(prefix.length).split(':', 1)[0])
      if (Number.isSafeInteger(time)) sequence = Math.max(sequence, time)
      const change = readJSON(key)
      if (change) edits.set(key, change)
    }
    const saved = readJSON(name) as {
      state: Partial<State>
      version?: number
      applied?: string[]
    } | null
    if (Array.isArray(saved?.applied)) {
      for (const key of saved.applied) edits.delete(key)
    }
    return { saved, edits, keys }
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

  function restore({ saved, edits }: ReturnType<typeof read>) {
    const previous = saved?.version ?? version
    const data = previous < version && migrate ? migrate(saved?.state, previous) : saved?.state
    return apply(merge(data, initial), edits)
  }

  function compact() {
    // Read again inside the lock. Never publish a snapshot captured by the caller.
    const snapshot = read()
    const { saved, keys } = snapshot
    const oldVersion = saved?.version ?? version
    if (oldVersion > version || (!keys.length && oldVersion === version)) return
    const value = JSON.stringify({
      state: partialize(restore(snapshot)),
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
    if (typeof window === 'undefined' || !window.navigator) {
      store.setState((state) => reduce(state, change))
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
    void store.persist.rehydrate()
  }

  const store = create<State>()(
    persist<State, [], [], Partial<State>>(
      (_, get) => {
        initial = init(send, get)
        return initial
      },
      {
        name,
        version,
        migrate,
        partialize,
        storage: {
          getItem: () => {
            const snapshot = read()
            if (!snapshot.keys.length && !unsaved.size) return snapshot.saved
            if (snapshot.keys.length) schedule()
            const state = apply(restore(snapshot), unsaved)
            return { state: partialize(state), version }
          },
          setItem: (key, value) => {
            // Zustand also writes on migration. Serialize that write alongside edits.
            if (typeof window !== 'undefined' && window.navigator) schedule()
            else storage.setItem(key, JSON.stringify(value))
          },
          removeItem: storage.removeItem,
        },
        merge,
      }
    )
  )
  return store
}
