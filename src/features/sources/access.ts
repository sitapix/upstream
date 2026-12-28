import type { SupportedCardType } from 'src/types'
import { feedUrl } from './endpoints'

// Public APIs that support anonymous cross-origin requests need no site permissions.
const optionalPublishers = new Set([
  'androidweekly',
  'apple',
  'cloudflare',
  'console',
  'docker',
  'hackernoon',
  'medium',
  'meta',
  'netflix',
  'openai',
  'producthunt',
  'schneier',
])

export function sitePattern(url: URL) {
  // Chromium serializes a wildcard as %2A. Neither form can identify one site.
  if (url.protocol !== 'https:' || url.username || url.password || /[*%]/.test(url.hostname)) {
    throw new Error('Enter one public HTTPS feed address without wildcards or credentials.')
  }
  return 'https://' + url.hostname + '/*'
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
  sitePattern(url)
  url.hash = ''
  return url
}

// Only remember a redirect that adds or removes a trailing slash. Other targets
// may be temporary, signed, or outside the site the reader granted access to.
export function subscriptionUrl(requested: URL, resolved: string) {
  const final = new URL(resolved)
  if (
    final.origin === requested.origin &&
    final.search === requested.search &&
    (final.pathname === requested.pathname + '/' || requested.pathname === final.pathname + '/')
  ) {
    return final.href
  }
  return requested.href
}

export function optionalSite(source: string) {
  return optionalPublishers.has(source) ? sitePattern(new URL(feedUrl(source))) : undefined
}

export function selectedSites(sources: Pick<SupportedCardType, 'value' | 'feedUrl' | 'type'>[]) {
  const sites = new Set<string>()
  for (const { type, feedUrl, value } of sources) {
    const site = type === 'rss' && feedUrl ? sitePattern(new URL(feedUrl)) : optionalSite(value)
    if (site) sites.add(site)
  }
  return [...sites]
}

export class SiteAccessError extends Error {
  readonly site: string

  constructor(site: string) {
    super('Allow access to ' + new URL(site).hostname + ' to read this feed.')
    this.site = site
  }
}
