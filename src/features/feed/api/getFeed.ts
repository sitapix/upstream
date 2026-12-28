// Modified by the Upstream project from Hackertab (Apache-2.0).
import { useQueries } from '@tanstack/react-query'
import { availableCards } from 'src/config/supportedCards'
import { useGetGithubRepos } from 'src/features/cards/api/getGithubRepos'
import { useGetHackerNews } from 'src/features/cards/api/getHackerNews'
import { resolveTags, sourceLanguage } from 'src/features/cards/hooks/useSelectedTags'
import { articleFilters, articleTopic, globalTopic } from 'src/features/sources/articleSettings'
import { SiteAccessError } from 'src/features/sources/access'
import { articlesQuery, conferencesQuery, rssQuery } from 'src/features/sources/queries'
import { useUserPreferences } from 'src/stores/preferences'
import type { FeedSource } from './merge'

export function useSources(defaultsFor?: string[]) {
  const allTopics = defaultsFor !== undefined
  const { cards, userCustomCards, cardsSettings, userSelectedTags, activeUserTag } =
    useUserPreferences()
  const selected = availableCards(cards, userCustomCards, 'grid').filter(
    (card) => !defaultsFor || defaultsFor.includes(card.value)
  )
  const active = (name: string) =>
    selected.some((card) => card.type === 'supported' && card.value === name)

  // These sources combine multiple requests. Reuse their card hooks, including ranking and filters.
  const github = useGetGithubRepos(active('github'), allTopics)
  const hackernews = useGetHackerNews(active('hackernews'))
  const sources = new Map<string, FeedSource>([
    ['github', github],
    ['hackernews', hackernews],
  ])
  const single = selected.filter((card) => card.type === 'rss' || !sources.has(card.value))
  const requests = single.map(({ value: name, type, feedUrl }) => {
    if (type === 'rss') {
      return { scope: ['rss', feedUrl], query: rssQuery(feedUrl || '') }
    }
    const settings = cardsSettings[name]
    const { queryTags } = resolveTags(
      userSelectedTags,
      allTopics ? null : sourceLanguage(settings, activeUserTag),
      articleTopic(name) ?? globalTopic
    )
    const { tag, localTags } = articleFilters(name, queryTags)
    const query = name === 'conferences' ? conferencesQuery(queryTags) : articlesQuery(name, tag)
    const scope = articleTopic(name) || name === 'conferences' ? [name, ...queryTags] : [name]
    return { scope, query, order: { sortBy: settings?.sortBy, localTags } }
  })
  const results = useQueries({ queries: requests.map(({ query }) => query) })
  single.forEach((card, index) => {
    const result = results[index]
    sources.set(card.value, {
      data: result.data,
      isLoading: result.isLoading,
      error: result.error,
      retry: () => void result.refetch(),
      scope: requests[index].scope,
      order: requests[index].order,
      dataUpdatedAt: result.isFetching ? 0 : result.dataUpdatedAt,
    })
  })
  const failed: string[] = []
  const sites = new Set<string>()
  for (const card of selected) {
    const error = sources.get(card.value)?.error
    if (error || sources.get(card.value)?.partial) failed.push(card.label)
    if (error instanceof SiteAccessError) sites.add(error.site)
  }
  return { selected, sources, github, hackernews, failed, sites: [...sites] }
}
