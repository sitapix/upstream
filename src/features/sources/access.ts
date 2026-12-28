import type { SupportedCardType } from 'src/types'
import { feedUrl } from './endpoints'

// Public APIs that support anonymous cross-origin requests need no site permissions.
// The general preset's other publishers are declared in the manifest. Ask for these
// additional sites only when the user chooses them.
const optionalPublishers = new Set([
  'androidweekly',
  'apple',
  'cloudflare',
  'console',
  'docker',
  'hackaday',
  'hackernoon',
  'handmade',
  'hashnode',
  'lobsters',
  'logrocket',
  'medium',
  'meta',
  'netflix',
  'openai',
])

export function sitePattern(url: URL) {
  // Chromium serializes a wildcard as %2A. Neither form can identify one site.
  if (url.protocol !== 'https:' || url.username || url.password || /[*%]/.test(url.hostname)) {
    throw new Error('Enter one public HTTPS feed address without wildcards or credentials.')
  }
  return 'https://' + url.hostname + '/*'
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
