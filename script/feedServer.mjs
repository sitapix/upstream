import { promisify } from 'node:util'
import { gzip } from 'node:zlib'
import { feedUrl, readFeed, trendingResults } from '../src/features/sources/endpoints.ts'

const compress = promisify(gzip)

// Local development and preview only. Never forward the browser's headers, cookies
// or an arbitrary URL. Serve the result as inert text, even for HTML sources.
const configure = (server) => {
  server.middlewares.use('/__feeds', async (req, res) => {
    res.setHeader('Content-Type', 'text/plain; charset=utf-8')
    res.setHeader('X-Content-Type-Options', 'nosniff')
    if (req.method !== 'GET') return res.writeHead(405).end()
    let url, source
    try {
      const { searchParams } = new URL(req.url, 'http://localhost')
      source = searchParams.get('source')
      url = feedUrl(source, searchParams.get('tag') || '', searchParams.get('range') || 'daily')
    } catch {
      return res.writeHead(400).end()
    }

    try {
      const upstream = await fetch(url, { redirect: 'error', signal: AbortSignal.timeout(10000) })
      if (!upstream.ok) {
        await upstream.body?.cancel()
        return res.writeHead(upstream.status).end()
      }
      const body = await readFeed(upstream)
      const text = source === 'github' ? trendingResults(body) : body
      res.setHeader('Cache-Control', 'private, max-age=300')
      res.setHeader('Vary', 'Accept-Encoding')
      const encodings = req.headers['accept-encoding']?.split(',') || []
      if (text.length >= 1024 && encodings.some((value) => value.trim() === 'gzip')) {
        const compressed = await compress(text, { level: 3 })
        res.setHeader('Content-Encoding', 'gzip')
        res.end(compressed)
      } else {
        res.end(text)
      }
    } catch {
      res.writeHead(502).end()
    }
  })
}

export const feedServer = {
  name: 'local-source-feeds',
  configureServer: configure,
  configurePreviewServer: configure,
}
