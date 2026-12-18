// Publisher accounts post links to their own projects. Pin their stable Bluesky IDs.
export const buildPublishers = {
  terminaltrove: 'did:plc:qxsajjqra7swj2wj6oe4fkkz',
  crowdsupply: 'did:plc:76ilvtepb3g3hxz2uicijec6',
}
const authorFeed = 'https://public.api.bsky.app/xrpc/app.bsky.feed.getAuthorFeed?actor='

const buildFeeds = {
  handmade: 'https://handmade.network/projects',
  hackaday: 'https://hackaday.io/list/160277-featured-projects',
  terminaltrove: authorFeed + buildPublishers.terminaltrove + '&limit=100',
  crowdsupply: authorFeed + buildPublishers.crowdsupply + '&limit=100&filter=posts_no_replies',
  console: 'https://console.dev/reviews/feed.xml',
}
export type BuildSource = keyof typeof buildFeeds
export const isBuildSource = (source: string): source is BuildSource =>
  Object.hasOwn(buildFeeds, source)

// Shared with the local web server. Only these fixed destinations can be relayed.
export const feeds: Record<string, string> = {
  ...buildFeeds,
  openai: 'https://openai.com/news/rss.xml',
  docker: 'https://www.docker.com/feed/',
  apple: 'https://developer.apple.com/news/rss/',
  datadog: 'https://www.datadoghq.com/blog/index.xml',
  meta: 'https://engineering.fb.com/feed/',
  logrocket: 'https://blog.logrocket.com/feed/',
  netflix: 'https://netflixtechblog.com/feed',
  sentry: 'https://blog.sentry.io/feed.xml',
  androidweekly: 'https://androidweekly.net/rss',
  weeklytf: 'https://rss.beehiiv.com/feeds/4FnlUFPRgf.xml',
  thisweekinreact: 'https://thisweekinreact.com/newsletter/rss.xml',
  cloudflare: 'https://blog.cloudflare.com/rss/',
  hackernews: 'https://news.ycombinator.com/',
  kickstarter:
    'https://kicksonar.com/api/projects?page=1&limit=20&sort=usd_pledged&sortDir=desc&platform=kickstarter&state=live',
  'kickstarter-movers': 'https://kicksonar.com/api/live-intel?limit=12&platform=kickstarter',
  producthunt: 'https://www.producthunt.com/feed',
  lobsters: 'https://lobste.rs/hottest.json',
  hashnode: 'https://hashnode.com/feed',
  freecodecamp: 'https://www.freecodecamp.org/news/rss/',
  hackernoon: 'https://hackernoon.com/feed',
}

export const feedUrl = (source: string, tag = '', range = 'daily'): string => {
  if (source === 'kickstarter-launches') {
    if (!/^[1-9]\d{0,2}$/.test(tag)) throw new Error('Invalid technology campaign page.')
    return 'https://www.pledgebox.com/tracker-list?category=technology&page=' + tag
  }
  if (source === 'kickstarter-detail') {
    if (!/^[a-z0-9_-]{1,160}$/i.test(tag)) throw new Error('Invalid technology campaign slug.')
    return 'https://www.pledgebox.com/projects/' + tag
  }
  if (source === 'hackernews' && tag) {
    if (!['newest', 'show', 'shownew'].includes(tag)) throw new Error('Invalid Hacker News page.')
    return feeds.hackernews + tag
  }
  if (Object.hasOwn(feeds, source)) return feeds[source]
  if (tag && !/^[a-z0-9][a-z0-9_+#-]{0,44}$/.test(tag)) throw new Error('Invalid feed topic.')
  switch (source) {
    case 'github': {
      if (!['daily', 'weekly', 'monthly'].includes(range)) throw new Error('Invalid date range.')
      const language = tag ? '/' + encodeURIComponent(tag) : ''
      return 'https://github.com/trending' + language + '?since=' + range
    }
    case 'devto':
      return (
        'https://dev.to/api/articles?per_page=40' + (tag ? '&tag=' + encodeURIComponent(tag) : '')
      )
    case 'medium':
      return 'https://medium.com/feed/tag/' + (tag || 'programming')
    default:
      throw new Error('Unknown feed.')
  }
}

// GitHub sends a large navigation and language picker before the results.
// Trim it in the local relay before compression and on direct extension loads.
export function trendingResults(html: string) {
  const start = html.search(/<article\b/i)
  return start < 0 ? '' : html.slice(start)
}

export const MAX_BYTES = 6 * 1024 * 1024

export const readFeed = async (response: Response): Promise<string> => {
  const reader = response.body?.getReader()
  if (!reader) throw new Error('Empty feed response.')
  const decoder = new TextDecoder()
  let size = 0
  let result = ''
  while (true) {
    const { done, value } = await reader.read()
    if (done) break
    size += value.byteLength
    if (size > MAX_BYTES) {
      await reader.cancel()
      throw new Error('This feed is too large to display.')
    }
    result += decoder.decode(value, { stream: true })
  }
  return result + decoder.decode()
}
