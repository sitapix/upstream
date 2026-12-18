import { showToast } from 'src/stores/ui'

// Keep the existing TanStack cache key across upgrades.
export const FEED_CACHE_KEY = 'REACT_QUERY_OFFLINE_CACHE'

type LocalStore = {
  persist: { getOptions(): { name?: string; version?: number }; rehydrate(): Promise<void> }
}

export function syncLocalStores(...stores: LocalStore[]) {
  const sync = (event: StorageEvent) => {
    try {
      if (event.storageArea !== window.localStorage) return
    } catch {
      return
    }
    for (const { persist } of stores) {
      const { name, version } = persist.getOptions()
      if (!name) continue
      if (event.key?.startsWith(pendingPrefix(name, version)) && event.newValue) {
        void persist.rehydrate()
        continue
      }
      if (event.key !== name) continue
      // Only migrate on startup. Otherwise tabs on different releases rewrite each other's data.
      if (version) {
        try {
          const latest = window.localStorage.getItem(name)
          if (!latest || JSON.parse(latest)?.version !== version) return
        } catch {
          return
        }
      }
      void persist.rehydrate()
    }
  }
  const resume = (event: PageTransitionEvent) => {
    if (event.persisted) {
      for (const { persist } of stores) void persist.rehydrate()
    }
  }
  window.addEventListener('storage', sync)
  window.addEventListener('pageshow', resume)
  return () => {
    window.removeEventListener('storage', sync)
    window.removeEventListener('pageshow', resume)
  }
}

export function pendingPrefix(name: string, version = 0) {
  return `${name}:pending:${version}:`
}

export async function withStorageLock(name: string, save: () => void) {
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
