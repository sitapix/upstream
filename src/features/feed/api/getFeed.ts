// Modified by the Upstream project from Hackertab (Apache-2.0).
import { useQueries } from '@tanstack/react-query'
import { availableCards } from 'src/config/supportedCards'
import { useGetGithubRepos } from 'src/features/cards/api/getGithubRepos'
import { useGetHackerNews } from 'src/features/cards/api/getHackerNews'
import { resolveTags, sourceLanguage } from 'src/features/cards/hooks/useSelectedTags'
import { articleTopic, globalTopic } from 'src/features/sources/articleSettings'
import { SiteAccessError } from 'src/features/sources/access'
import { articlesQuery, conferencesQuery, rssQuery } from 'src/features/sources/queries'
import { useUserPreferences } from 'src/stores/preferences'
import { combinedFeed, type FeedSource } from './merge'

export function useSources(enabled = true, allTopics = false) {
  const { cards, userCustomCards, cardsSettings, userSelectedTags, activeUserTag } =
    useUserPreferences()
  const selected = availableCards(cards, userCustomCards, 'grid')
  const active = (name: string) =>
    enabled && selected.some((card) => card.type === 'supported' && card.value === name)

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
    const query =
      name === 'conferences'
        ? conferencesQuery(queryTags)
        : articlesQuery(name, { tags: queryTags, sortBy: settings?.sortBy })
    const scope = articleTopic(name) || name === 'conferences' ? [name, ...queryTags] : [name]
    return { scope, query }
  })
  const results = useQueries({ queries: requests.map(({ query }) => ({ ...query, enabled })) })
  single.forEach((card, index) => {
    const result = results[index]
    sources.set(card.value, {
      data: result.data,
      isLoading: result.isLoading,
      error: result.error,
      retry: () => void result.refetch(),
      scope: requests[index].scope,
      dataUpdatedAt: result.isFetching ? 0 : result.dataUpdatedAt,
    })
  })
  const failed: string[] = []
  const sites = new Set<string>()
  for (const card of selected) {
    const error = sources.get(card.value)?.error
    if (error) failed.push(card.label)
    if (error instanceof SiteAccessError) sites.add(error.site)
  }
  return { selected, sources, github, hackernews, failed, sites: [...sites] }
}

export function useGetFeed(enabled: boolean, allTopics: boolean) {
  const { selected, sources } = useSources(enabled, allTopics)
  return { ...combinedFeed(selected, sources), selected }
}
