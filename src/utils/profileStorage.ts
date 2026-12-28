import { gcm } from '@noble/ciphers/aes.js'
import { showToast } from 'src/stores/ui'

export const FEED_CACHE_KEY = 'REACT_QUERY_OFFLINE_CACHE'
const prefix = 'up1.'
const encoder = new TextEncoder()
const decoder = new TextDecoder()

// Support browsers predating Uint8Array.toBase64 without spreading an entire feed into a call.
function encode(bytes: Uint8Array): string {
  if ('toBase64' in bytes && typeof bytes.toBase64 === 'function') return bytes.toBase64()
  let binary = ''
  for (let i = 0; i < bytes.length; i += 8192) {
    binary += String.fromCharCode(...bytes.subarray(i, i + 8192))
  }
  return btoa(binary)
}

function decode(value: string) {
  if ('fromBase64' in Uint8Array && typeof Uint8Array.fromBase64 === 'function')
    return Uint8Array.fromBase64(value)
  return Uint8Array.from(atob(value), (c) => c.charCodeAt(0))
}

// A tab can close immediately after a click. Keep the edit journal synchronous,
// with a fresh nonce for every write and the storage key bound to each record.
export function recordCipher(key: Uint8Array) {
  return {
    seal(name: string, value: string) {
      const nonce = crypto.getRandomValues(new Uint8Array(12))
      const sealed = gcm(key, nonce, encoder.encode(name)).encrypt(encoder.encode(value))
      return prefix + encode(nonce) + encode(sealed)
    },
    open(name: string, value: string) {
      const bytes = decode(value.slice(prefix.length))
      return decoder.decode(
        gcm(key, bytes.subarray(0, 12), encoder.encode(name)).decrypt(bytes.subarray(12))
      )
    },
  }
}

async function profileCipher() {
  // Generate the candidate before starting the transaction. Concurrent first tabs
  // serialize the get/add in IndexedDB and always use the same non-exportable root.
  const seed = crypto.getRandomValues(new Uint8Array(32))
  const candidate = await crypto.subtle.importKey('raw', seed, 'HKDF', false, ['deriveBits'])
  seed.fill(0)
  const root = await new Promise<CryptoKey>((resolve, reject) => {
    const request = indexedDB.open('upstream-profile', 1)
    request.onupgradeneeded = () => request.result.createObjectStore('keys')
    request.onblocked = () => reject(new Error('Profile storage is busy'))
    request.onerror = () => reject(request.error)
    request.onsuccess = () => {
      const db = request.result
      if (!db.objectStoreNames.contains('keys')) {
        db.close()
        reject(new Error('Profile key store is missing'))
        return
      }
      const transaction = db.transaction('keys', 'readwrite')
      const keys = transaction.objectStore('keys')
      const existing = keys.get('root')
      existing.onsuccess = () => {
        if (existing.result) return
        // Losing IndexedDB must never cause an existing profile to be silently re-keyed.
        if (
          Object.keys(localStorage).some(
            (name) =>
              /^(preferences_storage|bookmarks_storage|read_post_ids_storage|feed_visits_storage)(:pending:|$)/.test(
                name
              ) && localStorage.getItem(name)?.startsWith(prefix)
          )
        ) {
          transaction.abort()
          return
        }
        keys.add(candidate, 'root')
      }
      transaction.oncomplete = () => resolve(existing.result ?? candidate)
      transaction.onabort = () => reject(transaction.error)
      db.close()
    }
  })
  const bits = await crypto.subtle.deriveBits(
    {
      name: 'HKDF',
      hash: 'SHA-256',
      salt: new Uint8Array(32),
      info: encoder.encode('Upstream profile storage v1'),
    },
    root,
    256
  )
  return recordCipher(new Uint8Array(bits))
}

// All stores are hydrated synchronously at module initialization. Wait once here
// before any browser page can read a snapshot or write an edit.
const cipher = typeof document === 'undefined' ? undefined : await profileCipher().catch(() => null)
let unavailable = cipher === null

function disableStorage() {
  unavailable = true
  showToast(
    'Could not unlock saved data. Changes only apply to this tab. Try reopening Upstream.',
    'error'
  )
}

if (unavailable) disableStorage()

export function needsProtection(name: string): boolean {
  if (!cipher || unavailable) return false
  try {
    const value = window.localStorage.getItem(name)
    return !!value && !value.startsWith(prefix)
  } catch {
    return false
  }
}

export function readRecord(name: string): string | null {
  if (unavailable) return null
  const value = window.localStorage.getItem(name)
  // Previous releases used JSON. The stores rewrite it under their normal lock.
  if (!value || !value.startsWith(prefix)) return value
  try {
    if (!cipher) throw new Error('No profile key')
    return cipher.open(name, value)
  } catch (error) {
    // A damaged cache is disposable. Never replace unreadable user data with defaults.
    if (name !== FEED_CACHE_KEY) disableStorage()
    throw error
  }
}

export function writeRecord(name: string, value: string) {
  if (unavailable) throw new Error('Storage unavailable')
  window.localStorage.setItem(name, cipher ? cipher.seal(name, value) : value)
}

export function removeRecord(name: string) {
  if (!unavailable) window.localStorage.removeItem(name)
}
