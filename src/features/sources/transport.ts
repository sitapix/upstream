import { BUILD_TARGET } from 'src/config'
import { customFeedUrl, optionalSite } from './access'
import { checkSite } from './permissions'
import { feedUrl, readFeed } from './endpoints'

export const localFeedServer =
  BUILD_TARGET === 'web' && ['localhost', '127.0.0.1', '[::1]'].includes(location.hostname)

// Use one publisher request even when the site doesn't send CORS headers.
// A static localhost build without Vite can still read CORS-enabled publishers.
async function requestCustom(url: URL, options: RequestInit) {
  if (localFeedServer && !url.port) {
    const response = await fetch('/__custom-feed', {
      ...options,
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ url: url.href }),
      referrerPolicy: 'same-origin',
      redirect: 'error',
    })
    if (response.headers.has('X-Upstream-RSS')) {
      const base = response.headers.get('X-Feed-URL')
      if (response.status === 400) throw new Error('Use a public HTTPS feed on the standard port.')
      if (response.status === 413) throw new Error('This feed or its address is too large.')
      if (response.status === 502)
        throw new Error(
          'Could not read a public feed from ' + url.hostname + '. Check the address and try again.'
        )
      return { response, base: base ? customFeedUrl(base).href : url.href }
    }
    await response.body?.cancel()
  }
  const response = await fetch(url.href, options)
  const base = response.redirected ? customFeedUrl(response.url).href : url.href
  return { response, base }
}

async function download(url: string, requestUrl: string, signal?: AbortSignal, custom = false) {
  const host = new URL(url).hostname
  try {
    const deadline = AbortSignal.timeout(custom ? 20_000 : 12_000)
    const options: RequestInit = {
      signal: signal ? AbortSignal.any([signal, deadline]) : deadline,
      credentials: 'omit',
      referrerPolicy: 'no-referrer',
    }
    const { response, base } = custom
      ? await requestCustom(new URL(url), options)
      : { response: await fetch(requestUrl, options), base: url }
    if (
      host === 'api.github.com' &&
      (response.status === 429 ||
        (response.status === 403 && response.headers.get('x-ratelimit-remaining') === '0'))
    ) {
      throw new Error('GitHub’s public request limit was reached. Try again in a minute.')
    }
    if (response.status === 403) throw new Error(host + ' declined the feed request.')
    if (response.status === 429)
      throw new Error(host + ' is limiting feed requests. Try again in a few minutes.')
    if (response.status === 504)
      throw new Error(host + ' took too long to respond. Try again later.')
    if (!response.ok) {
      throw new Error(host + ' returned HTTP ' + response.status + '. Try again later.')
    }
    return { text: await readFeed(response), base }
  } catch (error) {
    signal?.throwIfAborted()
    if (error instanceof DOMException && error.name === 'TimeoutError') {
      throw new Error(`${host} took too long to respond. Try again later.`, { cause: error })
    }
    if (error instanceof TypeError || error instanceof DOMException) {
      if (BUILD_TARGET !== 'extension') {
        throw new Error(
          'Could not load ' +
            host +
            '. Check the address and connection. If the site blocks web requests, try the browser extension.'
        )
      }
      throw new Error('Could not reach ' + host + '. Check your connection or site permissions.')
    }
    throw error
  }
}

export async function fetchText(url: string, requestUrl = url, signal?: AbortSignal) {
  return (await download(url, requestUrl, signal)).text
}

export const fetchCustomFeed = (url: string, signal?: AbortSignal) =>
  download(url, url, signal, true)

export const loadSource = async (source: string, tag = '', signal?: AbortSignal) => {
  const url = feedUrl(source, tag)
  await checkSite(optionalSite(source))
  const direct =
    BUILD_TARGET === 'extension' ||
    ['devto', 'sentry', 'freecodecamp', 'thisweekinreact'].includes(source)
  const request = direct ? url : '/__feeds?' + new URLSearchParams({ source, tag })
  return fetchText(url, request, signal)
}
