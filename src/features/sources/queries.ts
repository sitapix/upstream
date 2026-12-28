import { queryClient } from 'src/lib/react-query'
import type { Article, BaseEntry, Conference, Repository } from 'src/types'
import { articleFilters, orderArticles, prioritize } from './articleSettings'
import { feeds, feedUrl } from './endpoints'
import { type GithubWindow, githubSearchUrl, parseGithubSearch } from './github'
import { parseConferences, parseDevto, parseLobsters } from './json'
import { measureGains } from './pace'
import { parseConsole } from './console'
import { loadHackerNews, type NewsPage } from './hackernews'
import { isPublisherStory, parseSyndication } from './parsers'
import { sitePattern } from './access'
import { checkSite, requestSites } from './permissions'
import { customFeedUrl, fetchText, loadSource } from './transport'

function unique<T extends { id: string }>(items: T[]) {
  return [...new Map(items.map((item) => [item.id, item])).values()]
}

function query<T extends BaseEntry>(key: string[], load: (signal: AbortSignal) => Promise<T[]>) {
  const queryKey = ['direct', ...key]
  return {
    queryKey,
    queryFn: async ({ signal }: { signal: AbortSignal }) => {
      const results = unique(await load(signal))
      const items = key[0] === 'rss' ? results : results.filter(isPublisherStory)
      if (key[0] !== 'github' && key[0] !== 'hackernews') return items
      const previous = queryClient.getQueryState<T[]>(queryKey)
      return previous?.data ? measureGains(items, previous.data, previous.dataUpdatedAt) : items
    },
  }
}

async function loadArticles(source: string, tag: string, signal: AbortSignal) {
  const body = await loadSource(source, tag, signal)
  switch (source) {
    case 'devto':
      return parseDevto(JSON.parse(body))
    case 'lobsters':
      return parseLobsters(JSON.parse(body))
    case 'console':
      return parseConsole(body)
    default:
      return parseSyndication(body, feedUrl(source, tag), source).items
  }
}

type ArticleOptions = { tags?: string[]; sortBy?: string }

export function articlesQuery(source: string, { tags = [], sortBy }: ArticleOptions) {
  const { tag, localTags } = articleFilters(source, tags)
  // Cache one copy per publisher request. Topic and sort changes can reuse it.
  return {
    ...query([source, tag], (signal) => loadArticles(source, tag, signal)),
    select: (items: Article[]) => prioritize(orderArticles(items, sortBy), localTags),
  }
}

export function hackerNewsQuery(page: NewsPage) {
  return query(['hackernews', page], (signal) =>
    loadHackerNews(page, (url, signal) => fetchText(url, url, signal), signal)
  )
}

export function reposQuery(tag: string, range: GithubWindow) {
  return query<Repository>(['github', range, tag], async (signal) => {
    const url = githubSearchUrl(tag, Date.now(), range)
    return parseGithubSearch(JSON.parse(await fetchText(url, url, signal)))
  })
}

async function getCustomFeed({ href: url }: URL, signal?: AbortSignal) {
  const builtin = Object.keys(feeds).find((source) => feeds[source] === url)
  const xml = builtin ? await loadSource(builtin, '', signal) : await fetchText(url, url, signal)
  return parseSyndication(xml, url, 'customFeed')
}

export function rssQuery(url: string) {
  return query(['rss', url], async (signal) => {
    const feed = customFeedUrl(url)
    await checkSite(sitePattern(feed))
    return (await getCustomFeed(feed, signal)).items
  })
}

export async function addCustomFeed(url: URL, signal: AbortSignal) {
  await requestSites([sitePattern(url)])
  signal.throwIfAborted()
  const { items, title, link } = await getCustomFeed(url, signal)
  signal.throwIfAborted()
  if (!items.length) throw new Error('This feed has no readable entries yet.')
  queryClient.setQueryData(rssQuery(url.href).queryKey, items)
  return { feedUrl: url.href, label: title, link }
}

const conferenceTopics = new Set(
  'android api data devops dotnet golang ios java javascript kotlin php python ruby security typescript ux'.split(
    ' '
  )
)
const confAliases: Record<string, string> = {
  go: 'golang',
  swift: 'ios',
  react: 'javascript',
  webdev: 'javascript',
  frontend: 'javascript',
  'c#': 'dotnet',
  'data science': 'data',
}

export function conferencesQuery(tags: string[]) {
  const topics = [
    ...new Set(tags.map((t) => confAliases[t] || t).filter((t) => conferenceTopics.has(t))),
  ]
  if (!topics.length) topics.push('general', 'javascript', 'devops', 'data')
  const now = new Date()
  const year = now.getFullYear()
  const years = now.getMonth() >= 9 ? [year, year + 1] : [year]
  return query<Conference>(['conferences', String(year), ...topics], async (signal) => {
    const requests = years.flatMap((year) =>
      topics.map(async (topic) => {
        const url = `https://raw.githubusercontent.com/tech-conferences/conference-data/main/conferences/${year}/${topic}.json`
        return parseConferences(JSON.parse(await fetchText(url, url, signal)), topic)
      })
    )
    const pages = await Promise.allSettled(requests)
    const results = pages.flatMap((p) => (p.status === 'fulfilled' ? p.value : []))
    if (pages.every((p) => p.status === 'rejected'))
      throw new Error('Could not load the Confs.tech calendar.')
    return results.sort((a, b) => a.start_date - b.start_date)
  })
}
