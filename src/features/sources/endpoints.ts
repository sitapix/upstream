// Shared with the local web server. Only these fixed destinations can be relayed.
export const feeds: Record<string, string> = {
  duckdb: 'https://duckdb.org/feed.xml',
  krebs: 'https://krebsonsecurity.com/feed/',
  schneier: 'https://www.schneier.com/feed/',
  console: 'https://console.dev/reviews/feed.xml',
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
  producthunt: 'https://www.producthunt.com/feed',
  lobsters: 'https://lobste.rs/hottest.json',
  freecodecamp: 'https://www.freecodecamp.org/news/rss/',
  hackernoon: 'https://hackernoon.com/feed',
}

export const feedUrl = (source: string, tag = ''): string => {
  if (Object.hasOwn(feeds, source)) return feeds[source]
  if (tag && !/^[a-z0-9][a-z0-9_+#-]{0,44}$/.test(tag)) throw new Error('Invalid feed topic.')
  switch (source) {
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
