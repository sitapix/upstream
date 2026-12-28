import { BUILD_TARGET } from 'src/config'
import { optionalSite } from './access'
import { checkSite } from './permissions'
import { feedUrl, readFeed } from './endpoints'

export const fetchText = async (
  url: string,
  requestUrl = url,
  signal?: AbortSignal
): Promise<string> => {
  const host = new URL(url).hostname
  try {
    const deadline = AbortSignal.timeout(12_000)
    const options: RequestInit = {
      signal: signal ? AbortSignal.any([signal, deadline]) : deadline,
      credentials: 'omit',
      referrerPolicy: 'no-referrer',
    }
    const response = await fetch(requestUrl, options)
    if (
      host === 'api.github.com' &&
      (response.status === 429 ||
        (response.status === 403 && response.headers.get('x-ratelimit-remaining') === '0'))
    ) {
      throw new Error('GitHub’s public request limit was reached. Try again in a minute.')
    }
    if (response.status === 403) throw new Error(host + ' declined the feed request.')
    if (!response.ok) {
      throw new Error(host + ' returned HTTP ' + response.status + '. Try again later.')
    }
    return await readFeed(response)
  } catch (error) {
    signal?.throwIfAborted()
    if (error instanceof DOMException && error.name === 'TimeoutError') {
      throw new Error(`${host} took too long to respond. Try again later.`, { cause: error })
    }
    if (error instanceof TypeError || error instanceof DOMException) {
      throw new Error('Could not reach ' + host + '. Check your connection or site permissions.')
    }
    throw error
  }
}

export const loadSource = async (source: string, tag = '', signal?: AbortSignal) => {
  const url = feedUrl(source, tag)
  await checkSite(optionalSite(source))
  const direct =
    BUILD_TARGET === 'extension' ||
    ['devto', 'sentry', 'datadog', 'freecodecamp', 'thisweekinreact'].includes(source)
  const request = direct ? url : '/__feeds?' + new URLSearchParams({ source, tag })
  return fetchText(url, request, signal)
}

export const customFeedUrl = (input: string) => {
  let url: URL
  try {
    url = new URL(input.trim())
  } catch {
    throw new Error('Enter the full HTTPS URL of an RSS or Atom feed.')
  }
  if (url.protocol !== 'https:' || url.username || url.password) {
    throw new Error('Use a public HTTPS feed URL without embedded credentials.')
  }
  url.hash = ''
  return url
}
