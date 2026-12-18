import { showToast } from 'src/stores/ui'

// Keep the existing TanStack cache key across upgrades.
export const FEED_CACHE_KEY = 'REACT_QUERY_OFFLINE_CACHE'

type LocalStore = {
  storageKey: string
  version: number
  rehydrate(): void
}

export function readJSON<T>(key: string): T | null {
  const value = localStateStore.getItem(key)
  try {
    return value ? JSON.parse(value) : null
  } catch {
    return null
  }
}

export function syncLocalStores(...stores: LocalStore[]): () => void {
  function sync(event: StorageEvent): void {
    try {
      if (event.storageArea !== window.localStorage) return
    } catch {
      return
    }
    for (const { storageKey, version, rehydrate } of stores) {
      if (event.key?.startsWith(pendingPrefix(storageKey, version)) && event.newValue) {
        rehydrate()
        continue
      }
      if (event.key !== storageKey) continue
      // Only migrate on startup. Otherwise tabs on different releases rewrite each other's data.
      if (version && readJSON<{ version: number }>(storageKey)?.version !== version) return
      rehydrate()
    }
  }
  function resume(event: PageTransitionEvent): void {
    if (!event.persisted) return
    for (const store of stores) store.rehydrate()
  }
  window.addEventListener('storage', sync)
  window.addEventListener('pageshow', resume)
  return () => {
    window.removeEventListener('storage', sync)
    window.removeEventListener('pageshow', resume)
  }
}

export function pendingPrefix(name: string, version = 0): string {
  return `${name}:pending:${version}:`
}

export async function withStorageLock(name: string, save: () => void): Promise<void> {
  if (window.navigator.locks) return window.navigator.locks.request(name, save)

  // Web Locks can be unavailable on a self-hosted HTTP dashboard. IndexedDB
  // also serializes read/write transactions on the same object store across tabs.
  // If neither is available, keep the individual edits for subsequent reads.
  if (!window.indexedDB) return
  await new Promise<void>((resolve, reject) => {
    const open = window.indexedDB.open('upstream-writes', 1)
    open.onupgradeneeded = () => open.result.createObjectStore('writes')
    open.onerror = () => reject(open.error)
    open.onsuccess = () => {
      const db = open.result
      const tx = db.transaction('writes', 'readwrite')
      tx.oncomplete = () => resolve()
      tx.onabort = () => reject(tx.error)
      tx.objectStore('writes').get(name).onsuccess = save
      db.close()
    }
  })
}

const localStateStore = {
  getItem: (name: string) => {
    try {
      return window.localStorage.getItem(name) || null
    } catch {
      return null
    }
  },
  setItem: (
    name: string,
    value: string,
    failure = 'Could not save changes in this browser. They only apply to this tab.'
  ) => {
    if (typeof window === 'undefined') return false
    try {
      window.localStorage.setItem(name, value)
      return true
    } catch (error) {
      // Make room for user data by discarding only the regenerable feed cache.
      if (error instanceof DOMException && error.name === 'QuotaExceededError') {
        try {
          window.localStorage.removeItem(FEED_CACHE_KEY)
          window.localStorage.setItem(name, value)
          return true
        } catch {
          // The browser may still have too little space for the new value.
        }
      }
      showToast(failure, 'error')
      return false
    }
  },
  removeItem: (name: string) => {
    try {
      window.localStorage.removeItem(name)
    } catch {
      // Storage may be disabled by the browser.
    }
  },
}

export default localStateStore
