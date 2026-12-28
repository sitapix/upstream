import assert from 'node:assert/strict'
import test from 'node:test'
import { recordCipher } from '../src/utils/profileStorage'

test('encrypted records can be read after restart, only with the original key and storage name', async () => {
  const key = crypto.getRandomValues(new Uint8Array(32))
  const cipher = recordCipher(key)
  const name = 'bookmarks_storage'
  const value = JSON.stringify({ title: 'Résumé ☕', url: 'https://example.org/?private=123' })
  const sealed = cipher.seal(name, value)
  assert.ok(!sealed.includes('example.org'))
  assert.notEqual(cipher.seal(name, value), sealed)
  assert.equal(recordCipher(key).open(name, sealed), value)
  assert.throws(() => cipher.open(name + ':pending:0:1', sealed))
  assert.throws(() => recordCipher(crypto.getRandomValues(new Uint8Array(32))).open(name, sealed))

  // Check interoperability with the browser's native AES-GCM implementation.
  const bytes = Buffer.from(sealed.slice('up1.'.length), 'base64')
  const nativeKey = await crypto.subtle.importKey('raw', key, 'AES-GCM', false, ['decrypt'])
  const data = await crypto.subtle.decrypt(
    { name: 'AES-GCM', iv: bytes.subarray(0, 12), additionalData: Buffer.from(name) },
    nativeKey,
    bytes.subarray(12)
  )
  assert.equal(new TextDecoder().decode(data), value)
})

test('large offline caches survive browser storage encoding', () => {
  const cipher = recordCipher(crypto.getRandomValues(new Uint8Array(32)))
  const value = 'large article — '.repeat(50000)
  const sealed = cipher.seal('cache', value)
  assert.equal(cipher.open('cache', sealed), value)
  assert.throws(() => cipher.open('cache', sealed.slice(0, -8)))
})
