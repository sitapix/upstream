import { lookup } from 'node:dns'
import { get } from 'node:https'
import { BlockList, isIP } from 'node:net'
import { Readable } from 'node:stream'
import { readFeed } from '../src/features/sources/endpoints.ts'
import pkg from '../package.json' with { type: 'json' }

// The custom endpoint is only for a browser running on the same machine as Vite.
export function localRequest({ headers, socket }) {
  if (!['127.0.0.1', '::1', '::ffff:127.0.0.1'].includes(socket.remoteAddress)) return false
  const host = headers.host
  return (
    /^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/.test(host) &&
    headers.origin === (socket.encrypted ? 'https://' : 'http://') + host &&
    headers['content-type'] === 'application/json'
  )
}

const restricted = new BlockList()
for (const range of [
  '0.0.0.0/8',
  '10.0.0.0/8',
  '100.64.0.0/10',
  '127.0.0.0/8',
  '169.254.0.0/16',
  '172.16.0.0/12',
  '192.0.0.0/24',
  '192.0.2.0/24',
  '192.88.99.0/24',
  '192.168.0.0/16',
  '198.18.0.0/15',
  '198.51.100.0/24',
  '203.0.113.0/24',
  '224.0.0.0/3',
  '2001::/23',
  '2001:db8::/32',
  '2002::/16',
  '3fff::/20',
]) {
  const [ip, size] = range.split('/')
  restricted.addSubnet(ip, Number(size), isIP(ip) === 6 ? 'ipv6' : 'ipv4')
}

export function publicAddress(address) {
  if (isIP(address) === 4) return !restricted.check(address)
  // Only IPv6 global unicast, excluding special-purpose and transition ranges.
  return (
    isIP(address) === 6 && /^[23][0-9a-f]{3}:/i.test(address) && !restricted.check(address, 'ipv6')
  )
}

export function publicFeedUrl(value, base) {
  const url = new URL(value, base)
  const host = url.hostname
  // Literal IPs skip the socket's lookup callback.
  if (
    url.protocol !== 'https:' ||
    url.port ||
    url.username ||
    url.password ||
    isIP(host) ||
    !/^[a-z0-9.-]+\.[a-z0-9-]+$/.test(host) ||
    /\.(local|localhost|internal)$/.test(host)
  ) {
    throw new Error('Expected a public HTTPS feed.')
  }
  url.hash = ''
  return url
}

// Check the actual connection addresses, including every redirect. Never do a
// second lookup between validation and connect or reuse another request's socket.
function publicLookup(host, options, done) {
  lookup(host, { all: true }, (error, answers) => {
    if (error) return done(error)
    if (!answers.length || !answers.every(({ address }) => publicAddress(address))) {
      return done(new Error('Non-public address.'))
    }
    if (options.all) return done(null, answers)
    done(null, answers[0].address, answers[0].family)
  })
}

async function load(url, signal) {
  for (let i = 0; i <= 4; i++) {
    const response = await new Promise((resolve, reject) => {
      get(
        url,
        {
          agent: false,
          lookup: publicLookup,
          signal,
          headers: {
            'User-Agent': 'Upstream/' + pkg.version + ' (RSS reader)',
            Accept:
              'application/rss+xml, application/atom+xml, application/xml, text/xml, */*;q=0.1',
            'Accept-Encoding': 'identity',
          },
        },
        resolve
      ).on('error', reject)
    })
    const status = response.statusCode
    if ([301, 302, 303, 307, 308].includes(status) && response.headers.location) {
      response.destroy()
      url = publicFeedUrl(response.headers.location, url)
      continue
    }
    if (status !== 200) {
      response.destroy()
      return { status: status >= 400 ? status : 502 }
    }
    const xml = await readFeed(new Response(Readable.toWeb(response)))
    return { status, xml, url }
  }
  throw new Error('Too many redirects.')
}

export async function localRss(req, res) {
  res.setHeader('Content-Type', 'text/plain; charset=utf-8')
  res.setHeader('X-Content-Type-Options', 'nosniff')
  res.setHeader('Cache-Control', 'no-store')
  res.setHeader('X-Upstream-RSS', '1')
  if (req.method !== 'POST') return res.writeHead(405).end()
  if (!localRequest(req)) return res.writeHead(403).end()
  let url
  try {
    let body = ''
    req.setEncoding('utf8')
    for await (const part of req) {
      body += part
      if (body.length > 4096) return res.writeHead(413).end()
    }
    const input = JSON.parse(body)
    if (typeof input.url !== 'string') return res.writeHead(400).end()
    url = publicFeedUrl(input.url)
  } catch {
    return res.writeHead(400).end()
  }
  const controller = new AbortController()
  res.once('close', () => controller.abort())
  try {
    const feed = await load(url, AbortSignal.any([controller.signal, AbortSignal.timeout(18000)]))
    if (feed.status !== 200) return res.writeHead(feed.status).end()
    res.setHeader('X-Feed-URL', feed.url.href)
    res.end(feed.xml)
  } catch (error) {
    if (controller.signal.aborted) return
    if (error.name === 'TimeoutError' || error.name === 'AbortError')
      return res.writeHead(504).end()
    res.writeHead(error.name === 'RangeError' ? 413 : 502).end()
  }
}
