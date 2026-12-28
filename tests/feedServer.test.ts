import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import test from 'node:test'
import { gunzipSync } from 'node:zlib'
import { feedServer } from '../script/feedServer.mjs'
import { localRequest, localRss, publicAddress, publicFeedUrl } from '../script/localRss.mjs'

test('the relay preserves feed data and only compresses when gzip is accepted', async (t) => {
  const payload = '<feed>' + '<entry>News</entry>'.repeat(200) + '</feed>'
  t.mock.method(globalThis, 'fetch', async (url: string) => {
    assert.equal(url, 'https://console.dev/reviews/feed.xml')
    return new Response(payload)
  })

  const request = async (acceptEncoding: string) => {
    const headers = new Headers()
    let body: string | Buffer
    const req = {
      method: 'GET',
      url: '/?source=console',
      headers: { 'accept-encoding': acceptEncoding },
    }
    const res = {
      setHeader: (name: string, value: string) => headers.set(name, value),
      end: (value: string | Buffer) => {
        body = value
      },
    }
    let done: Promise<void>
    feedServer.configurePreviewServer({
      middlewares: {
        use: (path: string, handler: (req: unknown, res: unknown) => Promise<void>) => {
          if (path === '/__feeds') done = handler(req, res)
        },
      },
    })
    await done!
    assert.equal(headers.get('Vary'), 'Accept-Encoding')
    assert.equal(headers.get('Content-Type'), 'text/plain; charset=utf-8')
    return { encoding: headers.get('Content-Encoding'), body: body! }
  }

  const compressed = await request('br, gzip, deflate')
  assert.equal(compressed.encoding, 'gzip')
  assert.ok(compressed.body.length < payload.length)
  assert.equal(gunzipSync(compressed.body).toString(), payload)

  const plain = await request('gzip;q=0, identity')
  assert.equal(plain.encoding, null)
  assert.equal(plain.body, payload)
})

test('custom feed reads are confined to JSON submitted by the local app', () => {
  const request = {
    headers: {
      host: 'localhost:4173',
      origin: 'http://localhost:4173',
      'content-type': 'application/json',
    },
    socket: { remoteAddress: '127.0.0.1' },
  }
  assert.ok(localRequest(request))
  for (const headers of [
    { origin: 'http://localhost:4174' },
    { origin: 'null' },
    { origin: 'https://example.org' },
    { 'content-type': 'text/plain' },
    { host: 'other.example', origin: 'http://other.example' },
  ]) {
    assert.ok(!localRequest({ ...request, headers: { ...request.headers, ...headers } }))
  }
  assert.ok(!localRequest({ ...request, socket: { remoteAddress: '192.168.1.33' } }))
})

test('the local feed server checks destinations on initial requests and redirects', () => {
  const url = publicFeedUrl('https://publisher.example/blog/rss?format=atom#top')
  assert.equal(url.href, 'https://publisher.example/blog/rss?format=atom')
  assert.equal(publicFeedUrl('../feed/', url).href, 'https://publisher.example/feed/')
  for (const address of [
    'http://example.org/rss',
    'https://user:password@example.org/',
    'https://localhost/',
    'https://printer.local/',
    'https://example.org:8443/',
    'https://127.0.0.1/',
    'https://2130706433/',
    'https://[::1]/feed',
    'file:///feed.xml',
  ]) {
    assert.throws(() => publicFeedUrl(address))
    assert.throws(() => publicFeedUrl(address, url))
  }
  for (const address of [
    '0.0.0.0',
    '127.1.2.3',
    '10.1.1.1',
    '100.64.0.2',
    '169.254.1.1',
    '172.31.0.1',
    '192.168.0.1',
    '224.0.0.1',
    '255.255.255.255',
    '::1',
    '2::1',
    'fc00::1',
    'fe80::1',
    '::ffff:127.0.0.1',
    '2001:db8::1',
    '2002:7f00:1::1',
    'invalid',
  ]) {
    assert.equal(publicAddress(address), false, address)
  }
  assert.ok(publicAddress('1.1.1.1'))
  assert.ok(publicAddress('2606:4700:4700::1111'))
})

test('the custom RSS route rejects other origins, credentials and oversized input before connecting', async (t) => {
  const server = createServer(localRss)
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve))
  t.after(() => {
    server.close()
  })
  const address = server.address()
  assert.ok(address && typeof address !== 'string')
  const origin = 'http://127.0.0.1:' + address.port
  const post = (body: string, sender = origin) =>
    fetch(origin + '/__custom-feed', {
      method: 'POST',
      headers: { origin: sender, 'Content-Type': 'application/json' },
      body,
    })
  assert.equal((await fetch(origin)).status, 405)
  assert.equal((await post('{}', 'https://example.org')).status, 403)
  assert.equal((await post('invalid')).status, 400)
  assert.equal(
    (await post(JSON.stringify({ url: 'https://user:pass@example.org/rss' }))).status,
    400
  )
  const oversized = await post(' '.repeat(4200))
  assert.equal(oversized.status, 413)
  assert.equal(oversized.headers.get('cache-control'), 'no-store')
  assert.equal(oversized.headers.get('x-content-type-options'), 'nosniff')
})
