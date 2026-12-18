import assert from 'node:assert/strict'
import test from 'node:test'
import { gunzipSync } from 'node:zlib'
import { feedServer } from '../script/feedServer.mjs'

test('the relay trims GitHub navigation and compresses results only when gzip is accepted', async (t) => {
  const payload = '<article>Repository news</article>'.repeat(200)
  t.mock.method(globalThis, 'fetch', async () => new Response('<nav>Languages</nav>' + payload))

  const request = async (acceptEncoding: string) => {
    const headers = new Headers()
    let body: string | Buffer
    const req = {
      method: 'GET',
      url: '/?source=github',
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
        use: (_path: string, handler: (req: unknown, res: unknown) => Promise<void>) => {
          done = handler(req, res)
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
