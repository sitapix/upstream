import { queryClient } from 'src/lib/react-query'
import type { Article, BaseEntry, Conference, Repository } from 'src/types'
import { articleFilters, orderArticles, prioritize } from './articleSettings'
import { feeds, feedUrl, isBuildSource } from './endpoints'
import { type GithubWindow, githubSearchUrl, parseGithubSearch } from './github'
import { parseConferences, parseDevto, parseLobsters } from './json'
import { measureGains } from './pace'
import { parseHackerNews, parseHashnode, parseSyndication, parseTrending } from './parsers'
import { sitePattern } from './access'
import { checkSite, requestSites } from './permissions'
import { customFeedUrl, fetchText, loadSource } from './transport'

function unique<T extends { id: string }>(items: T[]) {
  return [...new Map(items.map((item) => [item.id, item])).values()]
}

function query<T extends BaseEntry>(key: string[], load: () => Promise<T[]>) {
  const queryKey = ['direct', ...key]
  return {
    queryKey,
    queryFn: async () => {
      const items = unique(await load())
      if (key[0] !== 'github' && key[0] !== 'hackernews') return items
      const previous = queryClient.getQueryState<T[]>(queryKey)
      return previous?.data ? measureGains(items, previous.data, previous.dataUpdatedAt) : items
    },
  }
}

async function loadArticles(source: string, tag: string) {
  if (isBuildSource(source)) {
    const [{ parseBuilds }, body] = await Promise.all([import('./builds'), loadSource(source)])
    return parseBuilds(source, body)
  }
  const body = await loadSource(source, tag)
  switch (source) {
    case 'devto':
      return parseDevto(JSON.parse(body))
    case 'lobsters':
      return parseLobsters(JSON.parse(body))
    case 'hackernews':
      return parseHackerNews(body)
    case 'hashnode':
      return parseHashnode(body)
    default:
      return parseSyndication(body, feedUrl(source, tag), source).items
  }
}

type ArticleOptions = { tags?: string[]; sortBy?: string; page?: string }

export function articlesQuery(source: string, { tags = [], sortBy, page = '' }: ArticleOptions) {
  const { tag, localTags } = articleFilters(source, tags, page)
  // Cache one copy per publisher request. Topic and sort changes can reuse it.
  return {
    ...query([source, tag], async () => {
      const items = await loadArticles(source, tag)
      if (!items.length && ['hackernews', 'hashnode'].includes(source)) {
        throw new Error('This source did not return any readable stories.')
      }
      return items
    }),
    select: (items: Article[]) => prioritize(orderArticles(items, sortBy), localTags),
  }
}

export function reposQuery(tag: string, range: GithubWindow) {
  return query<Repository>(['github', range, tag], async () => {
    if (range === 'new' || range === '6h' || range === '48h') {
      const body = await fetchText(githubSearchUrl(tag, Date.now(), range))
      return parseGithubSearch(JSON.parse(body))
    }
    const items = parseTrending(await loadSource('github', tag, range), range)
    if (!items.length)
      throw new Error('GitHub returned no trending repositories for this selection.')
    return items
  })
}

async function getCustomFeed({ href: url }: URL, signal?: AbortSignal) {
  const builtin = Object.keys(feeds).find((source) => feeds[source] === url)
  const xml = builtin
    ? await loadSource(builtin, '', 'daily', signal)
    : await fetchText(url, url, signal)
  return parseSyndication(xml, url, 'customFeed')
}

export function rssQuery(url: string) {
  return query(['rss', url], async () => {
    const feed = customFeedUrl(url)
    await checkSite(sitePattern(feed))
    return (await getCustomFeed(feed)).items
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
  return query<Conference>(['conferences', String(year), ...topics], async () => {
    const requests = years.flatMap((year) =>
      topics.map(async (topic) => {
        const url = `https://raw.githubusercontent.com/tech-conferences/conference-data/main/conferences/${year}/${topic}.json`
        return parseConferences(JSON.parse(await fetchText(url)), topic)
      })
    )
    const pages = await Promise.allSettled(requests)
    const results = pages.flatMap((p) => (p.status === 'fulfilled' ? p.value : []))
    if (pages.every((p) => p.status === 'rejected'))
      throw new Error('Could not load the Confs.tech calendar.')
    return results.sort((a, b) => a.start_date - b.start_date)
  })
}
